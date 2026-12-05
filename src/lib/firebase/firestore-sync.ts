import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";
import { generateId } from "@/lib/default-resume";
import { getFirebaseDb } from "@/lib/firebase/firestore-client";
import type { AuthUserProfile } from "@/lib/firebase/auth";
import { ResumeDocumentSchema, type ResumeDocument } from "@/lib/schemas/resume";
import {
  buildResumeVersionPayload,
  type ResumeVersionEntry,
} from "@/lib/version-history";
import {
  syncFileOrder,
  syncOpenTabs,
  type PersistedResumeState,
} from "@/store/use-resume-store";

export interface UserWorkspaceMeta {
  uid: string;
  email: string | null;
  displayName: string | null;
  activeDocumentId: string;
  openTabIds: string[];
  fileOrder: string[];
  updatedAt: string;
}

export interface CloudWorkspaceSnapshot {
  meta: Partial<UserWorkspaceMeta> | null;
  documents: Record<string, ResumeDocument>;
}

export interface MergeDocumentsResult {
  mergedDocs: Record<string, ResumeDocument>;
  toUploadIds: string[];
}

export interface FirestoreRetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
}

const VALID_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VALID_ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.*Z?$/;
const FIRESTORE_DELETE_BATCH_SIZE = 450;

let lastHandledManualSyncNonce = 0;

/**
 * Ensures each `manualSyncNonce` increment in Zustand triggers at most one manual sync,
 * preventing component remounts across `/editor`, `/dashboard`, and `/settings` from
 * re-firing manual sync concurrently with initial hydration.
 */
export function consumeManualSyncNonce(nonce: number): boolean {
  if (nonce <= 0 || nonce === lastHandledManualSyncNonce) {
    return false;
  }
  lastHandledManualSyncNonce = nonce;
  return true;
}

export function resetManualSyncGateForTests(): void {
  lastHandledManualSyncNonce = 0;
}

/** Recursively strips keys with `undefined` values so Firestore never rejects optional fields. */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

function stripNullAndUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripNullAndUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined && v !== null) {
        cleaned[k] = stripNullAndUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

function ensureIsoDateString(candidate: unknown, fallbackIso: string): string {
  if (
    typeof candidate === "string" &&
    candidate.length <= 64 &&
    VALID_ISO_DATE_REGEX.test(candidate)
  ) {
    return candidate;
  }
  return fallbackIso;
}

const ALLOWED_TEMPLATE_IDS = new Set([
  "classic-latex",
  "modern-minimal",
  "compact",
  "executive",
] as const);
const ALLOWED_PAPER_SIZES = new Set(["A4", "LETTER"] as const);
const ALLOWED_DENSITIES = new Set(["compact", "normal", "relaxed"] as const);
const ALLOWED_FONTS = new Set([
  "inter",
  "roboto",
  "serif",
  "georgia",
] as const);

function clampOptionalString(
  value: unknown,
  maxLen: number
): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.slice(0, maxLen);
}

function clampEnum<T extends string>(
  value: unknown,
  allowed: Set<T>,
  fallback: T
): T {
  return typeof value === "string" && allowed.has(value as T)
    ? (value as T)
    : fallback;
}

/**
 * Normalizes `UserWorkspaceMeta` to strictly satisfy `isValidUserWorkspace` in `firestore.rules`
 * (exact 7 allowed keys, valid email or null, bounded lengths).
 */
export function sanitizeWorkspaceMetaForFirestore(
  user: AuthUserProfile,
  state: PersistedResumeState,
  updatedAt: string = new Date().toISOString()
): UserWorkspaceMeta {
  const trimmedEmail = typeof user.email === "string" ? user.email.trim() : "";
  const safeEmail =
    trimmedEmail.length > 0 &&
    trimmedEmail.length <= 254 &&
    VALID_EMAIL_REGEX.test(trimmedEmail)
      ? trimmedEmail
      : null;

  const trimmedName =
    typeof user.displayName === "string" ? user.displayName.trim() : "";
  const safeDisplayName =
    trimmedName.length > 0 ? trimmedName.slice(0, 120) : null;

  return {
    uid: user.uid,
    email: safeEmail,
    displayName: safeDisplayName,
    activeDocumentId: (state.activeDocumentId || "").slice(0, 128),
    openTabIds: syncOpenTabs(
      state.openTabIds,
      state.documents,
      state.activeDocumentId
    ).slice(0, 100),
    fileOrder: syncFileOrder(state.fileOrder, state.documents).slice(0, 200),
    updatedAt: ensureIsoDateString(updatedAt, new Date().toISOString()),
  };
}

function sanitizeSectionGroup<T>(
  group: { title: string; isVisible: boolean; items: T[] },
  maxItems: number
): { title: string; isVisible: boolean; items: T[] } {
  return {
    title: (group.title ?? "").slice(0, 150),
    isVisible: Boolean(group.isVisible),
    items: stripNullAndUndefined((group.items ?? []).slice(0, maxItems)),
  };
}

/**
 * Normalizes a `ResumeDocument` so every field, optional string, and list length strictly
 * conforms to `isValidResume` in `firestore.rules` (preventing `permission-denied` rejections).
 */
export function sanitizeResumeForFirestore(
  resume: ResumeDocument,
  uid: string
): ResumeDocument {
  const nowIso = new Date().toISOString();
  const safeSchemaVersion =
    Number.isInteger(resume.schemaVersion) &&
    resume.schemaVersion >= 1 &&
    resume.schemaVersion <= 100
      ? resume.schemaVersion
      : 1;

  const targetRole = clampOptionalString(resume.targetRole, 200);
  const headline = clampOptionalString(resume.basics.headline, 250);
  const phone = clampOptionalString(resume.basics.phone, 64);
  const location = clampOptionalString(resume.basics.location, 200);

  const sanitized: ResumeDocument = {
    id: resume.id.slice(0, 128),
    schemaVersion: safeSchemaVersion,
    userId: uid,
    title: (resume.title ?? "").slice(0, 200),
    ...(targetRole !== undefined ? { targetRole } : {}),
    language: resume.language === "id" ? "id" : "en",
    createdAt: ensureIsoDateString(resume.createdAt, nowIso),
    updatedAt: ensureIsoDateString(resume.updatedAt, nowIso),
    config: {
      templateId: clampEnum(
        resume.config.templateId,
        ALLOWED_TEMPLATE_IDS,
        "classic-latex"
      ),
      paperSize: clampEnum(resume.config.paperSize, ALLOWED_PAPER_SIZES, "A4"),
      density: clampEnum(resume.config.density, ALLOWED_DENSITIES, "normal"),
      fontFamily: clampEnum(resume.config.fontFamily, ALLOWED_FONTS, "serif"),
      targetPages: resume.config.targetPages === 2 ? 2 : 1,
      sectionOrder: (resume.config.sectionOrder ?? []).slice(0, 50),
    },
    basics: {
      fullName: (resume.basics.fullName ?? "").slice(0, 200),
      ...(headline !== undefined ? { headline } : {}),
      email: (resume.basics.email ?? "").slice(0, 254),
      ...(phone !== undefined ? { phone } : {}),
      ...(location !== undefined ? { location } : {}),
      links: stripNullAndUndefined((resume.basics.links ?? []).slice(0, 20)),
      summary: {
        text: (resume.basics.summary?.text ?? "").slice(0, 5000),
        isVisible: Boolean(resume.basics.summary?.isVisible),
      },
    },
    sections: {
      experience: sanitizeSectionGroup(resume.sections.experience, 50),
      education: sanitizeSectionGroup(resume.sections.education, 30),
      projects: sanitizeSectionGroup(resume.sections.projects, 50),
      skills: sanitizeSectionGroup(resume.sections.skills, 50),
      certifications: sanitizeSectionGroup(resume.sections.certifications, 50),
      awards: sanitizeSectionGroup(resume.sections.awards, 50),
      volunteering: sanitizeSectionGroup(resume.sections.volunteering, 50),
      languages: sanitizeSectionGroup(resume.sections.languages, 30),
      customSections: stripNullAndUndefined(
        (resume.sections.customSections ?? []).slice(0, 20).map((cs) => ({
          id: cs.id.slice(0, 128),
          title: (cs.title ?? "").slice(0, 150),
          isVisible: Boolean(cs.isVisible),
          items: (cs.items ?? []).slice(0, 50),
        }))
      ),
    },
  };

  return stripUndefined(sanitized);
}

function getFirestoreErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    return (error as { code: string }).code.replace(/^firestore\//, "");
  }
  return "";
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "";
}

export function isTransientFirestoreError(error: unknown): boolean {
  const code = getFirestoreErrorCode(error);
  if (
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    code === "aborted" ||
    code === "internal"
  ) {
    return true;
  }
  if (
    code === "permission-denied" ||
    code === "unauthenticated" ||
    code === "invalid-argument" ||
    code === "resource-exhausted"
  ) {
    return false;
  }
  const msg = getErrorMessage(error);
  return /client is offline|network|transport|failed to fetch|timed out/i.test(
    msg
  );
}

export async function withFirestoreRetry<T>(
  operation: () => Promise<T>,
  options?: FirestoreRetryOptions
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 2;
  const baseDelayMs = options?.baseDelayMs ?? 450;

  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      if (attempt >= maxRetries || !isTransientFirestoreError(err)) {
        throw err;
      }
      const waitMs = baseDelayMs * Math.pow(2, attempt);
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

export function mapFirestoreSyncError(error: unknown): string {
  const code = getFirestoreErrorCode(error);
  const message = getErrorMessage(error);

  switch (code) {
    case "permission-denied":
      return "Akses ditolak oleh Cloud Firestore (permission-denied). Pastikan aturan keamanan (firestore.rules) terbaru sudah terpasang di Firebase Console.";
    case "unauthenticated":
      return "Sesi autentikasi kedaluwarsa (unauthenticated). Silakan keluar lalu masuk kembali.";
    case "unavailable":
    case "deadline-exceeded":
      return `Koneksi ke Cloud Firestore sedang tidak stabil (${code}). Periksa koneksi internet Anda lalu klik Coba Lagi.`;
    case "resource-exhausted":
      return "Kuota harian Cloud Firestore sedang penuh (resource-exhausted). Perubahan tetap aman di browser, coba lagi nanti.";
    default:
      if (/client is offline|network|failed to fetch/i.test(message)) {
        return "Browser sedang offline atau koneksi ke Firestore terputus. Periksa koneksi internet lalu klik Coba Lagi.";
      }
      if (message) {
        return `Sinkronisasi Cloud terkendala (${code || "unknown"}): ${message}`;
      }
      return "Gagal menyinkronkan data dengan Cloud Firestore. Klik untuk mencoba lagi.";
  }
}

function hasAnyResumeContent(docItem: ResumeDocument): boolean {
  if (
    docItem.basics.fullName.trim() ||
    docItem.basics.email.trim() ||
    (docItem.basics.phone ?? "").trim() ||
    (docItem.basics.headline ?? "").trim() ||
    (docItem.basics.location ?? "").trim() ||
    docItem.basics.links.length > 0 ||
    docItem.basics.summary.text.trim()
  ) {
    return true;
  }

  return (
    docItem.sections.experience.items.length > 0 ||
    docItem.sections.education.items.length > 0 ||
    docItem.sections.projects.items.length > 0 ||
    docItem.sections.skills.items.length > 0 ||
    docItem.sections.certifications.items.length > 0 ||
    docItem.sections.awards.items.length > 0 ||
    docItem.sections.volunteering.items.length > 0 ||
    docItem.sections.languages.items.length > 0 ||
    docItem.sections.customSections.length > 0
  );
}

/**
 * Detects untouched default local draft/sample (`resume-default-1`) so signing in or signing up
 * never uploads a blank starter template to Cloud Firestore.
 */
export function isUntouchedDefaultSample(docItem: ResumeDocument): boolean {
  if (docItem.id !== "resume-default-1" || docItem.createdAt !== docItem.updatedAt) {
    return false;
  }

  const isLegacySample =
    docItem.basics.fullName === "Raka Pratama" &&
    docItem.basics.email === "raka.pratama@email.com";

  return isLegacySample || !hasAnyResumeContent(docItem);
}

export const isUntouchedDefaultDraft = isUntouchedDefaultSample;

function toTimestampMs(iso: string | undefined): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Pure two-way timestamp merge between local Guest Mode documents and Cloud Firestore documents.
 * - Never wipes local drafts that don't exist in Cloud yet (unless it's the untouched default sample).
 * - When the same ID exists in both, the newer `updatedAt` wins.
 */
export function mergeLocalAndCloudDocuments(
  localDocs: Record<string, ResumeDocument>,
  cloudDocs: Record<string, ResumeDocument>
): MergeDocumentsResult {
  const mergedDocs: Record<string, ResumeDocument> = {};
  const toUploadIds: string[] = [];

  const allIds = new Set([...Object.keys(localDocs), ...Object.keys(cloudDocs)]);

  for (const id of allIds) {
    const localDoc = localDocs[id];
    const cloudDoc = cloudDocs[id];

    if (localDoc && !cloudDoc) {
      if (isUntouchedDefaultSample(localDoc)) {
        continue;
      }
      mergedDocs[id] = localDoc;
      toUploadIds.push(id);
      continue;
    }

    if (!localDoc && cloudDoc) {
      mergedDocs[id] = cloudDoc;
      continue;
    }

    if (localDoc && cloudDoc) {
      const localMs = toTimestampMs(localDoc.updatedAt);
      const cloudMs = toTimestampMs(cloudDoc.updatedAt);
      if (localMs > cloudMs) {
        mergedDocs[id] = localDoc;
        toUploadIds.push(id);
      } else {
        mergedDocs[id] = cloudDoc;
      }
    }
  }

  return { mergedDocs, toUploadIds };
}

/** Combines local and cloud workspace metadata (fileOrder, openTabIds, activeDocumentId) cleanly. */
export function buildMergedWorkspaceState(
  localState: PersistedResumeState,
  cloudSnapshot: CloudWorkspaceSnapshot
): { workspace: PersistedResumeState; toUploadIds: string[] } {
  const { mergedDocs, toUploadIds } = mergeLocalAndCloudDocuments(
    localState.documents,
    cloudSnapshot.documents
  );

  const cloudMeta = cloudSnapshot.meta;
  const preferredOrder = [
    ...(cloudMeta?.fileOrder ?? []),
    ...localState.fileOrder,
  ];
  const fileOrder = syncFileOrder(preferredOrder, mergedDocs);

  const preferredActive =
    cloudMeta?.activeDocumentId && mergedDocs[cloudMeta.activeDocumentId]
      ? cloudMeta.activeDocumentId
      : mergedDocs[localState.activeDocumentId]
        ? localState.activeDocumentId
        : (fileOrder[0] ?? "");

  const preferredTabs =
    cloudMeta?.openTabIds && cloudMeta.openTabIds.length > 0
      ? [...cloudMeta.openTabIds, ...toUploadIds]
      : [...localState.openTabIds, ...Object.keys(cloudSnapshot.documents)];

  const openTabIds = syncOpenTabs(preferredTabs, mergedDocs, preferredActive);

  return {
    workspace: {
      documents: mergedDocs,
      activeDocumentId: preferredActive,
      openTabIds,
      fileOrder,
    },
    toUploadIds,
  };
}

export async function fetchUserCloudWorkspace(
  uid: string
): Promise<CloudWorkspaceSnapshot> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore belum dikonfigurasi.");
  }

  const userRef = doc(db, "users", uid);
  const resumesCol = collection(db, "users", uid, "resumes");

  const [userSnap, resumesSnap] = await withFirestoreRetry(() =>
    Promise.all([getDoc(userRef), getDocs(resumesCol)])
  );

  const documents: Record<string, ResumeDocument> = {};
  for (const snap of resumesSnap.docs) {
    const parsed = ResumeDocumentSchema.safeParse(snap.data());
    if (parsed.success) {
      documents[parsed.data.id] = parsed.data;
    }
  }

  const meta = userSnap.exists()
    ? (userSnap.data() as Partial<UserWorkspaceMeta>)
    : null;

  return { meta, documents };
}

export async function saveUserWorkspaceToCloud(
  user: AuthUserProfile,
  state: PersistedResumeState,
  docIdsToSave?: string[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  await withFirestoreRetry(async () => {
    const batch = writeBatch(db);
    const userRef = doc(db, "users", user.uid);

    const metaPayload = sanitizeWorkspaceMetaForFirestore(user, state);
    // Overwrite users/{uid} with exact allowed keys so stale fields never fail hasOnlyAllowedFields
    batch.set(userRef, metaPayload);

    const targetIds = docIdsToSave ?? Object.keys(state.documents);
    for (const id of targetIds) {
      const resume = state.documents[id];
      if (!resume) continue;
      const resumeRef = doc(db, "users", user.uid, "resumes", id);
      const normalizedResume = resume.id === id ? resume : { ...resume, id };
      batch.set(
        resumeRef,
        sanitizeResumeForFirestore(normalizedResume, user.uid)
      );
    }

    await batch.commit();
  });
}

export async function deleteResumeFromCloud(
  uid: string,
  docId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const resumeRef = doc(db, "users", uid, "resumes", docId);
  await withFirestoreRetry(() => deleteDoc(resumeRef));
}

export function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  if (chunkSize <= 0) return [items];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export async function deleteAllUserCloudData(
  uid: string
): Promise<{ deletedResumes: number; deletedVersions: number }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore belum dikonfigurasi.");
  }

  const resumesCol = collection(db, "users", uid, "resumes");
  const resumesSnap = await withFirestoreRetry(() => getDocs(resumesCol));

  const refsToDelete: DocumentReference[] = [];
  let deletedVersions = 0;

  for (const resumeDoc of resumesSnap.docs) {
    const versionsCol = collection(
      db,
      "users",
      uid,
      "resumes",
      resumeDoc.id,
      "versions"
    );
    const versionsSnap = await withFirestoreRetry(() => getDocs(versionsCol));
    for (const versionDoc of versionsSnap.docs) {
      refsToDelete.push(versionDoc.ref);
      deletedVersions += 1;
    }
    refsToDelete.push(resumeDoc.ref);
  }

  refsToDelete.push(doc(db, "users", uid));

  const chunks = chunkArray(refsToDelete, FIRESTORE_DELETE_BATCH_SIZE);
  for (const chunk of chunks) {
    await withFirestoreRetry(async () => {
      const batch = writeBatch(db);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    });
  }

  return {
    deletedResumes: resumesSnap.size,
    deletedVersions,
  };
}

function normalizeVersionCreatedAt(raw: unknown): string {
  if (typeof raw === "string" && raw.length > 0) {
    return raw;
  }
  if (
    typeof raw === "object" &&
    raw !== null &&
    "toDate" in raw &&
    typeof (raw as { toDate?: unknown }).toDate === "function"
  ) {
    return (raw as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function createResumeVersionSnapshot(
  uid: string,
  resume: ResumeDocument,
  label?: string
): Promise<ResumeVersionEntry> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore belum dikonfigurasi.");
  }

  const versionId = generateId("ver");
  const payload = buildResumeVersionPayload({
    versionId,
    uid,
    resume,
    label,
  });

  await withFirestoreRetry(async () => {
    const batch = writeBatch(db);
    const resumeRef = doc(db, "users", uid, "resumes", payload.resumeId);
    const versionRef = doc(
      db,
      "users",
      uid,
      "resumes",
      payload.resumeId,
      "versions",
      payload.id
    );

    // Ensure parent resume document exists in the same atomic batch to satisfy `existsAfter` rule
    batch.set(resumeRef, payload.snapshot);
    batch.set(versionRef, payload);
    await batch.commit();
  });

  return payload;
}

export async function listResumeVersions(
  uid: string,
  resumeId: string,
  maxVersions = 30
): Promise<ResumeVersionEntry[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore belum dikonfigurasi.");
  }

  const versionsCol = collection(db, "users", uid, "resumes", resumeId, "versions");
  const versionsQuery = query(
    versionsCol,
    orderBy("createdAt", "desc"),
    limit(maxVersions)
  );

  const snap = await withFirestoreRetry(() => getDocs(versionsQuery));
  const entries: ResumeVersionEntry[] = [];

  for (const docSnap of snap.docs) {
    const data = docSnap.data() as Record<string, unknown>;
    const parsedSnapshot = ResumeDocumentSchema.safeParse(data.snapshot);
    if (!parsedSnapshot.success) continue;

    entries.push({
      id: typeof data.id === "string" ? data.id : docSnap.id,
      resumeId: typeof data.resumeId === "string" ? data.resumeId : resumeId,
      userId: typeof data.userId === "string" ? data.userId : uid,
      createdAt: normalizeVersionCreatedAt(data.createdAt),
      ...(typeof data.label === "string" && data.label.trim().length > 0
        ? { label: data.label }
        : {}),
      snapshot: parsedSnapshot.data,
    });
  }

  return entries;
}

export async function deleteResumeVersion(
  uid: string,
  resumeId: string,
  versionId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore belum dikonfigurasi.");
  }

  const versionRef = doc(
    db,
    "users",
    uid,
    "resumes",
    resumeId,
    "versions",
    versionId
  );
  await withFirestoreRetry(() => deleteDoc(versionRef));
}
