import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyResume, createSampleResume } from "@/lib/default-resume";
import {
  buildResumeVersionPayload,
  summarizeResumeDiff,
} from "@/lib/version-history";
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

describe("buildResumeVersionPayload", () => {
  it("builds a firestore.rules-compliant payload and omits empty label", () => {
    const resume = createSampleResume("2026-12-01T00:00:00.000Z");
    const payload = buildResumeVersionPayload({
      versionId: "ver-001",
      uid: "user-abc",
      resume,
      label: "   ",
      createdAt: "2026-12-02T08:00:00.000Z",
    });

    expect(Object.keys(payload).sort()).toEqual([
      "createdAt",
      "id",
      "resumeId",
      "snapshot",
      "userId",
    ]);
    expect("label" in payload).toBe(false);
    expect(payload.id).toBe("ver-001");
    expect(payload.resumeId).toBe(resume.id);
    expect(payload.userId).toBe("user-abc");
    expect(payload.createdAt).toBe("2026-12-02T08:00:00.000Z");
    expect(payload.snapshot.userId).toBe("user-abc");
    expect(payload.snapshot.id).toBe(resume.id);
  });

  it("trims and clamps label to 200 chars and sanitizes snapshot fields", () => {
    const base = createSampleResume("2026-12-01T00:00:00.000Z");
    const dirtyResume = {
      ...base,
      title: "X".repeat(250),
      targetRole: null as unknown as string | undefined,
    };

    const payload = buildResumeVersionPayload({
      versionId: "ver-002",
      uid: "user-xyz",
      resume: dirtyResume,
      label: `  ${"L".repeat(230)}  `,
      createdAt: "2026-12-02T08:10:00.000Z",
    });

    expect(payload.label).toHaveLength(200);
    expect(payload.snapshot.title).toHaveLength(200);
    expect("targetRole" in payload.snapshot).toBe(false);
    expect(payload.snapshot.userId).toBe("user-xyz");
  });
});

describe("summarizeResumeDiff", () => {
  it("returns no-diff notice when documents have identical content", () => {
    const docA = createSampleResume("2026-12-01T00:00:00.000Z");
    const docB = structuredClone(docA);

    expect(summarizeResumeDiff(docA, docB)).toEqual([
      "Tidak ada perbedaan konten utama",
    ]);
  });

  it("detects template, summary, and section item count differences", () => {
    const current = createSampleResume("2026-12-01T00:00:00.000Z");
    const snapshot = structuredClone(current);
    snapshot.config.templateId = "modern-minimal";
    snapshot.basics.summary.text = "Ringkasan versi lama.";
    snapshot.sections.experience.items = snapshot.sections.experience.items.slice(
      0,
      1
    );
    snapshot.sections.projects.items = [
      ...snapshot.sections.projects.items,
      {
        ...snapshot.sections.projects.items[0],
        id: "proj-extra",
        name: "Proyek Ekstra",
      },
    ];

    const diff = summarizeResumeDiff(current, snapshot);
    expect(diff).toContain("Template: Classic Academic → Modern Minimalist");
    expect(diff).toContain("Ringkasan Profil diubah");
    expect(diff).toContain("Pengalaman Kerja: -1 item");
    expect(diff).toContain("Proyek: +1 item");
  });
});

describe("useResumeStore.restoreActiveDocumentSnapshot", () => {
  beforeAll(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
    vi.stubGlobal("sessionStorage", createMemoryStorage());
  });

  beforeEach(() => {
    const current = {
      ...createSampleResume("2026-11-01T00:00:00.000Z"),
      id: "cv-active-1",
      userId: "uid-owner-1",
      title: "CV Versi Sekarang",
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    useResumeStore.setState({
      documents: { [current.id]: current },
      activeDocumentId: current.id,
      openTabIds: [current.id],
      fileOrder: [current.id],
      activeSection: "experience",
    });
    useResumeStore.temporal.getState().clear();
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("restores snapshot content while preserving active id, userId, createdAt, and supports Undo", () => {
    const oldSnapshot = {
      ...createEmptyResume("different-id-from-snapshot", "CV Versi Lama"),
      userId: "other-uid",
      createdAt: "2026-01-01T00:00:00.000Z",
      basics: {
        ...createEmptyResume("different-id-from-snapshot", "CV Versi Lama")
          .basics,
        fullName: "Nama Versi Lama",
      },
    };

    useResumeStore.getState().restoreActiveDocumentSnapshot(oldSnapshot);

    const restored = useResumeStore.getState().documents["cv-active-1"];
    expect(restored.id).toBe("cv-active-1");
    expect(restored.userId).toBe("uid-owner-1");
    expect(restored.createdAt).toBe("2026-11-01T00:00:00.000Z");
    expect(restored.title).toBe("CV Versi Lama");
    expect(restored.basics.fullName).toBe("Nama Versi Lama");

    // Verify Undo restores previous version cleanly
    useResumeStore.temporal.getState().undo();
    const afterUndo = useResumeStore.getState().documents["cv-active-1"];
    expect(afterUndo.title).toBe("CV Versi Sekarang");
  });
});
