import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyResume, createSampleResume } from "@/lib/default-resume";
import { mapFirebaseAuthError } from "@/lib/firebase/auth";
import { chunkArray } from "@/lib/firebase/firestore-sync";
import {
  DEFAULT_FOLDY_PREFS,
  FOLDY_PREFS_CHANGE_EVENT,
  FOLDY_PREFS_STORAGE_KEY,
  markFoldyPdfExported,
  readFoldyPrefsSnapshot,
  resetFoldyPrefs,
  setFoldyVisibility,
} from "@/lib/foldy-prefs";
import {
  CRAFTFOLIO_BACKUP_FORMAT,
  CRAFTFOLIO_BACKUP_VERSION,
  buildAllResumesBackupJson,
  buildBackupFilename,
  parseBackupBundleJson,
} from "@/lib/settings-backup";
import { useResumeStore } from "@/store/use-resume-store";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe("settings-backup helpers", () => {
  it("serializes and parses a multi-CV backup bundle cleanly", () => {
    const doc1 = createSampleResume("2026-12-01T00:00:00.000Z");
    const doc2 = createEmptyResume("cv-second", "CV Data Analyst");

    const json = buildAllResumesBackupJson(
      [doc1, doc2],
      "2026-12-01T08:00:00.000Z"
    );
    const rawParsed = JSON.parse(json) as Record<string, unknown>;
    expect(rawParsed.format).toBe(CRAFTFOLIO_BACKUP_FORMAT);
    expect(rawParsed.schemaVersion).toBe(CRAFTFOLIO_BACKUP_VERSION);
    expect(rawParsed.exportedAt).toBe("2026-12-01T08:00:00.000Z");

    const parsed = parseBackupBundleJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.sourceType).toBe("bundle");
      expect(parsed.documents).toHaveLength(2);
      expect(parsed.documents[0].title).toBe(doc1.title);
      expect(parsed.documents[1].title).toBe("CV Data Analyst");
    }
  });

  it("supports backward-compatible import of a single ResumeDocument JSON", () => {
    const single = createSampleResume("2026-12-01T00:00:00.000Z");
    const parsed = parseBackupBundleJson(JSON.stringify(single, null, 2));

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.sourceType).toBe("single");
      expect(parsed.documents).toHaveLength(1);
      expect(parsed.documents[0].id).toBe(single.id);
    }
  });

  it("rejects an empty backup bundle with zero documents", () => {
    const emptyBundle = JSON.stringify({
      format: "craftfolio-backup",
      schemaVersion: 1,
      exportedAt: "2026-12-01T00:00:00.000Z",
      documents: [],
    });

    const parsed = parseBackupBundleJson(emptyBundle);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.error).toContain("tidak berisi dokumen CV");
    }
  });

  it("rejects malformed JSON and unrecognized payloads", () => {
    const broken = parseBackupBundleJson("{not-valid-json");
    expect(broken).toEqual({
      ok: false,
      error: "File bukan JSON yang valid.",
    });

    const wrongShape = parseBackupBundleJson(JSON.stringify({ hello: "world" }));
    expect(wrongShape.ok).toBe(false);
    if (!wrongShape.ok) {
      expect(wrongShape.error).toContain("Format file tidak dikenali");
    }
  });

  it("formats backup filename using local YYYY-MM-DD date", () => {
    const date = new Date(2026, 11, 1, 10, 30, 0);
    expect(buildBackupFilename(date)).toBe("craftfolio-backup-2026-12-01.json");
  });
});

describe("chunkArray & Firebase sensitive auth error mapping", () => {
  it("splits 1000 items into chunks of at most 450 operations", () => {
    const items = Array.from({ length: 1000 }, (_, idx) => idx);
    const chunks = chunkArray(items, 450);

    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toHaveLength(450);
    expect(chunks[1]).toHaveLength(450);
    expect(chunks[2]).toHaveLength(100);
  });

  it("returns an empty array when chunking zero items", () => {
    expect(chunkArray([], 450)).toEqual([]);
  });

  it("maps sensitive account deletion Firebase Auth error codes to Indonesian", () => {
    expect(
      mapFirebaseAuthError({ code: "auth/requires-recent-login" })
    ).toContain("verifikasi ulang");
    expect(mapFirebaseAuthError({ code: "auth/user-mismatch" })).toContain(
      "tidak cocok"
    );
  });
});

describe("resetFoldyPrefs & useResumeStore.importBackupDocuments", () => {
  let memoryLocalStorage: Storage;
  let memorySessionStorage: Storage;
  const dispatchedEvents: string[] = [];

  beforeAll(() => {
    memoryLocalStorage = createMemoryStorage();
    memorySessionStorage = createMemoryStorage();
    vi.stubGlobal("localStorage", memoryLocalStorage);
    vi.stubGlobal("sessionStorage", memorySessionStorage);
    vi.stubGlobal("window", {
      localStorage: memoryLocalStorage,
      sessionStorage: memorySessionStorage,
      dispatchEvent: (event: Event) => {
        dispatchedEvents.push(event.type);
        return true;
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  beforeEach(() => {
    memoryLocalStorage.clear();
    memorySessionStorage.clear();
    dispatchedEvents.length = 0;

    const initial = createEmptyResume("cv-existing", "CV Lama");
    useResumeStore.setState({
      documents: { [initial.id]: initial },
      activeDocumentId: initial.id,
      openTabIds: [initial.id],
      fileOrder: [initial.id],
      activeSection: "experience",
    });
    useResumeStore.temporal.getState().clear();
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("resets Foldy visibility and milestones back to DEFAULT_FOLDY_PREFS", () => {
    setFoldyVisibility("hidden");
    markFoldyPdfExported("cv-existing");
    expect(readFoldyPrefsSnapshot().visibility).toBe("hidden");
    expect(readFoldyPrefsSnapshot().hasExportedPdf).toBe(true);

    dispatchedEvents.length = 0;
    resetFoldyPrefs();

    expect(memoryLocalStorage.getItem(FOLDY_PREFS_STORAGE_KEY)).toBeNull();
    expect(readFoldyPrefsSnapshot()).toEqual(DEFAULT_FOLDY_PREFS);
    expect(dispatchedEvents).toContain(FOLDY_PREFS_CHANGE_EVENT);
  });

  it("imports multiple backup documents with fresh IDs without overwriting existing CVs", () => {
    const importedA = {
      ...createSampleResume("2026-11-01T00:00:00.000Z"),
      id: "cv-existing",
      title: "CV Hasil Backup 1",
      userId: "old-user-uid",
    };
    const importedB = {
      ...createEmptyResume("cv-backup-2", "CV Hasil Backup 2"),
      userId: "old-user-uid",
    };

    const count = useResumeStore
      .getState()
      .importBackupDocuments([importedA, importedB]);

    expect(count).toBe(2);
    const state = useResumeStore.getState();
    expect(Object.keys(state.documents)).toHaveLength(3);
    expect(state.documents["cv-existing"]?.title).toBe("CV Lama");

    const newIds = state.fileOrder.filter((id) => id !== "cv-existing");
    expect(newIds).toHaveLength(2);
    expect(state.documents[newIds[0]]?.title).toBe("CV Hasil Backup 1");
    expect(state.documents[newIds[0]]?.userId).toBeUndefined();
    expect(state.documents[newIds[1]]?.title).toBe("CV Hasil Backup 2");
    expect(state.documents[newIds[1]]?.userId).toBeUndefined();

    // Only the first imported document is opened as the active tab to avoid flooding tabs
    expect(state.activeDocumentId).toBe(newIds[0]);
    expect(state.openTabIds).toEqual(["cv-existing", newIds[0]]);
  });

  it("returns 0 and leaves state unchanged when importing an empty array", () => {
    const before = useResumeStore.getState().documents;
    const count = useResumeStore.getState().importBackupDocuments([]);
    expect(count).toBe(0);
    expect(useResumeStore.getState().documents).toBe(before);
  });
});
