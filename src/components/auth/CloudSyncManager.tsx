"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/config";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import { toAuthUserProfile, type AuthUserProfile } from "@/lib/firebase/auth";
import { refreshAiQuotaFromServer } from "@/lib/ai/client-fetch";
import {
  isCloudSessionPersisted,
  useResumeStore,
} from "@/store/use-resume-store";

const CLOUD_SYNC_DEBOUNCE_MS = 1500;

/**
 * Module-scoped singleton state shared across route navigations (`/editor`, `/dashboard`,
 * `/settings`) so unmounting one page and mounting another never drops pending debounced
 * edits, never flashes skeleton loading, and never fires duplicate concurrent Firestore syncs.
 */
let hydratedUid: string | null = null;
let hydratingUid: string | null = null;
let isApplyingCloud = false;
const dirtyDocIds = new Set<string>();
const deletedDocIds = new Set<string>();
const lastSyncedUpdatedAt = new Map<string, string>();
let metaDirty = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let syncQueue: Promise<void> = Promise.resolve();

function enqueueSyncTask(task: () => Promise<void>): Promise<void> {
  const next = syncQueue.then(task, task);
  syncQueue = next.catch(() => {});
  return next;
}

function clearModuleSyncTracking(): void {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  hydratedUid = null;
  hydratingUid = null;
  dirtyDocIds.clear();
  deletedDocIds.clear();
  lastSyncedUpdatedAt.clear();
  metaDirty = false;
}

async function hydrateAndMergeCloudWorkspace(
  profile: AuthUserProfile
): Promise<void> {
  const { setCloudSyncStatus, applyCloudWorkspace } = useResumeStore.getState();
  hydratingUid = profile.uid;
  setCloudSyncStatus("syncing");

  let stage: "fetch" | "save" = "fetch";

  try {
    const {
      buildMergedWorkspaceState,
      fetchUserCloudWorkspace,
      saveUserWorkspaceToCloud,
    } = await import("@/lib/firebase/firestore-sync");

    const cloudSnapshot = await fetchUserCloudWorkspace(profile.uid);
    const activeUser = useResumeStore.getState().authUser;
    if (!activeUser || activeUser.uid !== profile.uid) {
      return;
    }

    const current = useResumeStore.getState();
    const { workspace, toUploadIds } = buildMergedWorkspaceState(
      {
        documents: current.documents,
        activeDocumentId: current.activeDocumentId,
        openTabIds: current.openTabIds,
        fileOrder: current.fileOrder,
      },
      cloudSnapshot
    );

    isApplyingCloud = true;
    useResumeStore.temporal.getState().pause();
    try {
      applyCloudWorkspace(workspace);
    } finally {
      useResumeStore.temporal.getState().resume();
      isApplyingCloud = false;
    }

    if (toUploadIds.length > 0 || !cloudSnapshot.meta) {
      stage = "save";
      await saveUserWorkspaceToCloud(profile, workspace, toUploadIds);
    }

    hydratedUid = profile.uid;
    lastSyncedUpdatedAt.clear();
    for (const [id, resume] of Object.entries(workspace.documents)) {
      lastSyncedUpdatedAt.set(id, resume.updatedAt);
    }
    setCloudSyncStatus("synced");
  } catch (err) {
    console.error(
      `[Craftfolio CloudSync] Initial hydration failed (stage=${stage}):`,
      err
    );
    const { mapFirestoreSyncError } = await import(
      "@/lib/firebase/firestore-sync"
    );
    setCloudSyncStatus("error", mapFirestoreSyncError(err));
  } finally {
    if (hydratingUid === profile.uid) {
      hydratingUid = null;
    }
  }
}

async function flushPendingSync(): Promise<void> {
  const currentUser = useResumeStore.getState().authUser;
  if (!currentUser) return;

  // If initial hydration previously failed, perform full fetch+merge first so we never overwrite Cloud
  if (hydratedUid !== currentUser.uid) {
    await hydrateAndMergeCloudWorkspace(currentUser);
    return;
  }

  const dirtyIds = Array.from(dirtyDocIds);
  const deletedIds = Array.from(deletedDocIds);
  const shouldWriteMeta = metaDirty;

  if (dirtyIds.length === 0 && deletedIds.length === 0 && !shouldWriteMeta) {
    return;
  }

  dirtyDocIds.clear();
  deletedDocIds.clear();
  metaDirty = false;

  const { setCloudSyncStatus } = useResumeStore.getState();
  setCloudSyncStatus("syncing");

  try {
    const { deleteResumeFromCloud, saveUserWorkspaceToCloud } = await import(
      "@/lib/firebase/firestore-sync"
    );
    const state = useResumeStore.getState();
    await saveUserWorkspaceToCloud(
      currentUser,
      {
        documents: state.documents,
        activeDocumentId: state.activeDocumentId,
        openTabIds: state.openTabIds,
        fileOrder: state.fileOrder,
      },
      dirtyIds
    );

    if (deletedIds.length > 0) {
      await Promise.all(
        deletedIds.map((id) => deleteResumeFromCloud(currentUser.uid, id))
      );
    }

    for (const id of dirtyIds) {
      const syncedDoc = state.documents[id];
      if (syncedDoc) {
        lastSyncedUpdatedAt.set(id, syncedDoc.updatedAt);
      }
    }
    for (const id of deletedIds) {
      lastSyncedUpdatedAt.delete(id);
    }

    setCloudSyncStatus("synced");
  } catch (err) {
    console.error("[Craftfolio CloudSync] Background sync failed:", err);
    for (const id of dirtyIds) dirtyDocIds.add(id);
    for (const id of deletedIds) deletedDocIds.add(id);
    metaDirty = true;

    const { mapFirestoreSyncError } = await import(
      "@/lib/firebase/firestore-sync"
    );
    setCloudSyncStatus("error", mapFirestoreSyncError(err));
  }
}

async function performManualSync(): Promise<void> {
  const currentUser = useResumeStore.getState().authUser;
  if (!currentUser) return;

  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }

  // If initial cloud hydration hasn't succeeded yet for this uid, hydrate + merge safely first
  if (hydratedUid !== currentUser.uid) {
    await hydrateAndMergeCloudWorkspace(currentUser);
    return;
  }

  const { setCloudSyncStatus } = useResumeStore.getState();
  setCloudSyncStatus("syncing");

  const pendingDeletes = Array.from(deletedDocIds);
  const changedIds = new Set<string>(dirtyDocIds);
  const state = useResumeStore.getState();

  for (const [id, resume] of Object.entries(state.documents)) {
    if (lastSyncedUpdatedAt.get(id) !== resume.updatedAt) {
      changedIds.add(id);
    }
  }
  const idsToUpload = Array.from(changedIds);
  dirtyDocIds.clear();
  deletedDocIds.clear();
  metaDirty = false;

  try {
    const { deleteResumeFromCloud, saveUserWorkspaceToCloud } = await import(
      "@/lib/firebase/firestore-sync"
    );

    await saveUserWorkspaceToCloud(
      currentUser,
      {
        documents: state.documents,
        activeDocumentId: state.activeDocumentId,
        openTabIds: state.openTabIds,
        fileOrder: state.fileOrder,
      },
      idsToUpload
    );

    if (pendingDeletes.length > 0) {
      await Promise.all(
        pendingDeletes.map((id) => deleteResumeFromCloud(currentUser.uid, id))
      );
    }

    for (const id of idsToUpload) {
      const syncedDoc = state.documents[id];
      if (syncedDoc) {
        lastSyncedUpdatedAt.set(id, syncedDoc.updatedAt);
      }
    }
    for (const id of pendingDeletes) {
      lastSyncedUpdatedAt.delete(id);
    }

    setCloudSyncStatus("synced");
  } catch (err) {
    console.error("[Craftfolio CloudSync] Manual sync failed:", err);
    for (const id of idsToUpload) dirtyDocIds.add(id);
    for (const id of pendingDeletes) deletedDocIds.add(id);
    metaDirty = true;

    const { mapFirestoreSyncError } = await import(
      "@/lib/firebase/firestore-sync"
    );
    setCloudSyncStatus("error", mapFirestoreSyncError(err));
  }
}

export function CloudSyncManager() {
  const hasHydrated = useResumeStore((s) => s.hasHydrated);
  const authUser = useResumeStore((s) => s.authUser);
  const manualSyncNonce = useResumeStore((s) => s.manualSyncNonce);
  const setAuthUser = useResumeStore((s) => s.setAuthUser);
  const setAuthLoading = useResumeStore((s) => s.setAuthLoading);
  const setCloudSyncStatus = useResumeStore((s) => s.setCloudSyncStatus);
  const resetGuestWorkspace = useResumeStore((s) => s.resetGuestWorkspace);

  // 1. Subscribe to Firebase Auth state; skip redundant cold fetches when already hydrated for this uid
  useEffect(() => {
    if (!hasHydrated || !isFirebaseConfigured()) return;
    const auth = getFirebaseAuth();
    if (!auth) return;

    let cancelled = false;
    if (!useResumeStore.getState().authUser) {
      setAuthLoading(true);
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (cancelled) return;

      if (!fbUser) {
        const wasCloudSession =
          hydratedUid !== null || isCloudSessionPersisted();
        clearModuleSyncTracking();
        setAuthUser(null);
        if (wasCloudSession) {
          useResumeStore.temporal.getState().clear();
          resetGuestWorkspace();
        }
        setAuthLoading(false);
        return;
      }

      const profile = toAuthUserProfile(fbUser);
      const existingAuth = useResumeStore.getState().authUser;

      // Already hydrated in this browser session (e.g. navigating /editor -> /settings -> /editor)
      if (
        existingAuth?.uid === profile.uid &&
        (hydratedUid === profile.uid || hydratingUid === profile.uid)
      ) {
        setAuthLoading(false);
        return;
      }

      clearModuleSyncTracking();
      setAuthUser(profile);
      setAuthLoading(false);
      void refreshAiQuotaFromServer();
      void enqueueSyncTask(() => hydrateAndMergeCloudWorkspace(profile));
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [hasHydrated, setAuthUser, setAuthLoading, resetGuestWorkspace]);

  // 2. Debounced Firestore auto-sync on local workspace changes + flush on route unmount / online recovery
  useEffect(() => {
    if (!authUser) return;

    const unsubscribe = useResumeStore.subscribe((state, prevState) => {
      if (isApplyingCloud) return;
      if (!state.authUser) return;

      let hasChanges = false;

      if (state.documents !== prevState.documents) {
        for (const id of Object.keys(state.documents)) {
          if (state.documents[id] !== prevState.documents[id]) {
            dirtyDocIds.add(id);
            deletedDocIds.delete(id);
            hasChanges = true;
          }
        }
        for (const id of Object.keys(prevState.documents)) {
          if (!state.documents[id]) {
            deletedDocIds.add(id);
            dirtyDocIds.delete(id);
            hasChanges = true;
          }
        }
      }

      if (
        state.activeDocumentId !== prevState.activeDocumentId ||
        state.openTabIds !== prevState.openTabIds ||
        state.fileOrder !== prevState.fileOrder
      ) {
        metaDirty = true;
        hasChanges = true;
      }

      if (!hasChanges) return;

      if (state.cloudSyncStatus !== "syncing") {
        setCloudSyncStatus("syncing");
      }
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncTimer = null;
        void enqueueSyncTask(flushPendingSync);
      }, CLOUD_SYNC_DEBOUNCE_MS);
    });

    const handleOnline = () => {
      if (useResumeStore.getState().cloudSyncStatus === "error") {
        void enqueueSyncTask(performManualSync);
      }
    };
    window.addEventListener("online", handleOnline);

    return () => {
      unsubscribe();
      window.removeEventListener("online", handleOnline);
      // If user navigates away mid-debounce (e.g. /editor -> /settings), flush immediately instead of dropping!
      if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
        void enqueueSyncTask(flushPendingSync);
      }
    };
  }, [authUser, setCloudSyncStatus]);

  // 3. Immediate sync when user explicitly clicks "Sinkronkan Sekarang" / "Sync gagal · Coba lagi"
  useEffect(() => {
    if (manualSyncNonce === 0) return;

    void import("@/lib/firebase/firestore-sync").then(
      ({ consumeManualSyncNonce }) => {
        if (!consumeManualSyncNonce(manualSyncNonce)) return;
        void enqueueSyncTask(performManualSync);
      }
    );
  }, [manualSyncNonce]);

  return null;
}
