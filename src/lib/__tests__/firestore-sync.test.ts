import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmptyResume, createSampleResume } from "@/lib/default-resume";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { mapFirebaseAuthError } from "@/lib/firebase/auth";
import {
  buildMergedWorkspaceState,
  consumeManualSyncNonce,
  isUntouchedDefaultSample,
  mapFirestoreSyncError,
  mergeLocalAndCloudDocuments,
  resetManualSyncGateForTests,
  sanitizeResumeForFirestore,
  sanitizeWorkspaceMetaForFirestore,
  stripUndefined,
  withFirestoreRetry,
} from "@/lib/firebase/firestore-sync";

describe("Firebase Config & Auth Error Mapping", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns false from isFirebaseConfigured when required env vars are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "");
    expect(isFirebaseConfigured()).toBe(false);
  });

  it("returns true from isFirebaseConfigured when API key and project ID are present", () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_API_KEY", "test-api-key");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "formacv-f6e3c");
    expect(isFirebaseConfigured()).toBe(true);
  });

  it("maps Firebase Auth error codes to user-friendly Indonesian messages", () => {
    expect(mapFirebaseAuthError({ code: "auth/invalid-credential" })).toContain(
      "Email atau kata sandi"
    );
    expect(mapFirebaseAuthError({ code: "auth/email-already-in-use" })).toContain(
      "sudah terdaftar"
    );
    expect(mapFirebaseAuthError({ code: "auth/weak-password" })).toContain(
      "minimal 6 karakter"
    );
    expect(mapFirebaseAuthError({ code: "auth/popup-closed-by-user" })).toContain(
      "ditutup"
    );
    expect(mapFirebaseAuthError({ code: "auth/operation-not-allowed" })).toContain(
      "Sign-in method"
    );
    expect(mapFirebaseAuthError(new Error("Custom error"))).toBe("Custom error");
  });
});

describe("Firestore Two-Way Timestamp Merge & Helpers", () => {
  it("strips nested undefined fields before writing to Firestore", () => {
    const input = {
      id: "cv-1",
      targetRole: undefined,
      nested: {
        a: "ok",
        b: undefined,
        list: [{ x: 1, y: undefined }],
      },
    };
    expect(stripUndefined(input)).toEqual({
      id: "cv-1",
      nested: {
        a: "ok",
        list: [{ x: 1 }],
      },
    });
  });

  it("keeps and uploads local Guest drafts when Cloud is empty", () => {
    const draft = createEmptyResume("cv-local-1", "CV Guest Draft");
    const result = mergeLocalAndCloudDocuments({ [draft.id]: draft }, {});

    expect(Object.keys(result.mergedDocs)).toEqual(["cv-local-1"]);
    expect(result.toUploadIds).toEqual(["cv-local-1"]);
  });

  it("skips uploading untouched default sample if Cloud already has user CVs", () => {
    const untouchedSample = createSampleResume("2026-01-01T00:00:00.000Z");
    const cloudDoc = createEmptyResume("cv-cloud-1", "CV Asli User");

    expect(isUntouchedDefaultSample(untouchedSample)).toBe(true);

    const result = mergeLocalAndCloudDocuments(
      { [untouchedSample.id]: untouchedSample },
      { [cloudDoc.id]: cloudDoc }
    );

    expect(Object.keys(result.mergedDocs)).toEqual(["cv-cloud-1"]);
    expect(result.toUploadIds).toEqual([]);
  });

  it("ignores untouched empty default template on new user sign-up so Dashboard stays empty", () => {
    const emptyDefault = createEmptyResume("resume-default-1", "CV Saya");
    expect(isUntouchedDefaultSample(emptyDefault)).toBe(true);

    const merged = mergeLocalAndCloudDocuments(
      { [emptyDefault.id]: emptyDefault },
      {}
    );
    expect(merged.mergedDocs).toEqual({});
    expect(merged.toUploadIds).toEqual([]);

    const { workspace, toUploadIds } = buildMergedWorkspaceState(
      {
        documents: { [emptyDefault.id]: emptyDefault },
        activeDocumentId: emptyDefault.id,
        openTabIds: [emptyDefault.id],
        fileOrder: [emptyDefault.id],
      },
      { meta: null, documents: {} }
    );

    expect(toUploadIds).toEqual([]);
    expect(workspace.documents).toEqual({});
    expect(workspace.activeDocumentId).toBe("");
    expect(workspace.openTabIds).toEqual([]);
    expect(workspace.fileOrder).toEqual([]);
  });

  it("keeps and uploads resume-default-1 if Guest already typed CV content before Sign Up", () => {
    const editedDefault = createEmptyResume("resume-default-1", "CV Saya");
    editedDefault.updatedAt = new Date(Date.now() + 5000).toISOString();
    editedDefault.basics.fullName = "Arya Goberto";

    expect(isUntouchedDefaultSample(editedDefault)).toBe(false);

    const result = mergeLocalAndCloudDocuments(
      { [editedDefault.id]: editedDefault },
      {}
    );
    expect(Object.keys(result.mergedDocs)).toEqual(["resume-default-1"]);
    expect(result.toUploadIds).toEqual(["resume-default-1"]);
  });

  it("uploads default sample if the user edited it in Guest Mode", () => {
    const editedSample = {
      ...createSampleResume("2026-01-01T00:00:00.000Z"),
      updatedAt: "2026-01-02T10:00:00.000Z",
    };
    const cloudDoc = createEmptyResume("cv-cloud-1", "CV Cloud");

    expect(isUntouchedDefaultSample(editedSample)).toBe(false);

    const result = mergeLocalAndCloudDocuments(
      { [editedSample.id]: editedSample },
      { [cloudDoc.id]: cloudDoc }
    );

    expect(Object.keys(result.mergedDocs).sort()).toEqual([
      "cv-cloud-1",
      "resume-default-1",
    ]);
    expect(result.toUploadIds).toEqual(["resume-default-1"]);
  });

  it("resolves same-ID conflicts by keeping the newer updatedAt timestamp", () => {
    const olderLocal = {
      ...createEmptyResume("cv-shared", "Versi Lama Lokal"),
      updatedAt: "2026-02-01T08:00:00.000Z",
    };
    const newerCloud = {
      ...createEmptyResume("cv-shared", "Versi Baru Cloud"),
      updatedAt: "2026-02-05T12:00:00.000Z",
    };

    const resCloudWins = mergeLocalAndCloudDocuments(
      { "cv-shared": olderLocal },
      { "cv-shared": newerCloud }
    );
    expect(resCloudWins.mergedDocs["cv-shared"].title).toBe("Versi Baru Cloud");
    expect(resCloudWins.toUploadIds).toEqual([]);

    const newerLocal = {
      ...createEmptyResume("cv-shared", "Versi Baru Lokal"),
      updatedAt: "2026-02-10T15:00:00.000Z",
    };
    const resLocalWins = mergeLocalAndCloudDocuments(
      { "cv-shared": newerLocal },
      { "cv-shared": newerCloud }
    );
    expect(resLocalWins.mergedDocs["cv-shared"].title).toBe("Versi Baru Lokal");
    expect(resLocalWins.toUploadIds).toEqual(["cv-shared"]);
  });

  it("merges workspace metadata (fileOrder, openTabIds, activeDocumentId) cleanly", () => {
    const localDoc = createEmptyResume("cv-local", "Local Tailored");
    const cloudDoc = createEmptyResume("cv-cloud", "Cloud Master");

    const { workspace, toUploadIds } = buildMergedWorkspaceState(
      {
        documents: { "cv-local": localDoc },
        activeDocumentId: "cv-local",
        openTabIds: ["cv-local"],
        fileOrder: ["cv-local"],
      },
      {
        meta: {
          activeDocumentId: "cv-cloud",
          openTabIds: ["cv-cloud"],
          fileOrder: ["cv-cloud"],
        },
        documents: { "cv-cloud": cloudDoc },
      }
    );

    expect(toUploadIds).toEqual(["cv-local"]);
    expect(workspace.activeDocumentId).toBe("cv-cloud");
    expect(workspace.fileOrder).toEqual(["cv-cloud", "cv-local"]);
    expect(workspace.openTabIds).toEqual(["cv-cloud", "cv-local"]);
  });
});

describe("Firestore Rules Compliance Sanitizers, Retry & Manual Nonce Gate", () => {
  afterEach(() => {
    resetManualSyncGateForTests();
  });

  it("sanitizes UserWorkspaceMeta to strictly satisfy isValidUserWorkspace rules", () => {
    const doc = createEmptyResume("cv-1", "CV Utama");
    const meta = sanitizeWorkspaceMetaForFirestore(
      {
        uid: "uid-123",
        email: "",
        displayName: "A".repeat(160),
        photoURL: "https://example.com/pic.png",
      },
      {
        documents: { "cv-1": doc },
        activeDocumentId: "cv-1",
        openTabIds: ["cv-1"],
        fileOrder: ["cv-1"],
      }
    );

    expect(Object.keys(meta).sort()).toEqual([
      "activeDocumentId",
      "displayName",
      "email",
      "fileOrder",
      "openTabIds",
      "uid",
      "updatedAt",
    ]);
    expect(meta.email).toBeNull();
    expect(meta.displayName).toHaveLength(120);
  });

  it("sanitizes ResumeDocument to strip null optional strings and clamp to firestore.rules limits", () => {
    const raw = {
      ...createSampleResume("2026-12-01T00:00:00.000Z"),
      title: "T".repeat(260),
      targetRole: null as unknown as string | undefined,
      basics: {
        ...createSampleResume("2026-12-01T00:00:00.000Z").basics,
        fullName: "N".repeat(250),
        headline: null as unknown as string | undefined,
        phone: "0".repeat(90),
        location: null as unknown as string | undefined,
        summary: {
          text: "S".repeat(6500),
          isVisible: true,
        },
      },
    };

    const clean = sanitizeResumeForFirestore(raw, "uid-owner");

    expect(clean.userId).toBe("uid-owner");
    expect(clean.title).toHaveLength(200);
    expect("targetRole" in clean).toBe(false);
    expect("headline" in clean.basics).toBe(false);
    expect("location" in clean.basics).toBe(false);
    expect(clean.basics.fullName).toHaveLength(200);
    expect(clean.basics.phone).toHaveLength(64);
    expect(clean.basics.summary.text).toHaveLength(5000);
  });

  it("clamps legacy or unknown config enum values to firestore.rules allowed values", () => {
    const raw = createSampleResume("2026-12-01T00:00:00.000Z");
    const legacy = {
      ...raw,
      config: {
        ...raw.config,
        templateId: "legacy-two-column" as unknown as typeof raw.config.templateId,
        paperSize: "F4" as unknown as typeof raw.config.paperSize,
        density: "ultra" as unknown as typeof raw.config.density,
        fontFamily: "merriweather" as unknown as typeof raw.config.fontFamily,
        targetPages: 3 as unknown as typeof raw.config.targetPages,
      },
    };

    const clean = sanitizeResumeForFirestore(legacy, "uid-owner");

    expect(clean.config.templateId).toBe("classic-latex");
    expect(clean.config.paperSize).toBe("A4");
    expect(clean.config.density).toBe("normal");
    expect(clean.config.fontFamily).toBe("serif");
    expect(clean.config.targetPages).toBe(1);
  });

  it("retries transient Firestore transport errors and succeeds on subsequent attempt", async () => {
    let attempts = 0;
    const result = await withFirestoreRetry(
      async () => {
        attempts += 1;
        if (attempts < 2) {
          throw {
            code: "unavailable",
            message: "Failed to get document because the client is offline.",
          };
        }
        return "ok";
      },
      { maxRetries: 2, baseDelayMs: 5 }
    );

    expect(result).toBe("ok");
    expect(attempts).toBe(2);
  });

  it("does not retry permanent permission-denied errors", async () => {
    let attempts = 0;
    await expect(
      withFirestoreRetry(
        async () => {
          attempts += 1;
          throw {
            code: "permission-denied",
            message: "Missing or insufficient permissions.",
          };
        },
        { maxRetries: 2, baseDelayMs: 5 }
      )
    ).rejects.toMatchObject({ code: "permission-denied" });

    expect(attempts).toBe(1);
  });

  it("maps Firestore error codes to actionable Indonesian messages", () => {
    expect(
      mapFirestoreSyncError({ code: "permission-denied" })
    ).toContain("firestore.rules");
    expect(
      mapFirestoreSyncError({
        code: "unavailable",
        message: "Failed to get document because the client is offline.",
      })
    ).toContain("koneksi");
    expect(mapFirestoreSyncError({ code: "unauthenticated" })).toContain(
      "masuk kembali"
    );
  });

  it("consumes manualSyncNonce at most once across component remounts", () => {
    expect(consumeManualSyncNonce(0)).toBe(false);
    expect(consumeManualSyncNonce(1)).toBe(true);
    // Simulating remount on /settings or /editor with the same nonce = 1
    expect(consumeManualSyncNonce(1)).toBe(false);
    expect(consumeManualSyncNonce(2)).toBe(true);
  });
});
