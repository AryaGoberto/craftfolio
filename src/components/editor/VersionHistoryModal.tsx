"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Cloud,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ResumeDocument } from "@/lib/schemas/resume";
import {
  summarizeResumeDiff,
  type ResumeVersionEntry,
} from "@/lib/version-history";
import { useResumeStore } from "@/store/use-resume-store";

export interface VersionHistoryModalProps {
  open: boolean;
  onClose: () => void;
  doc: ResumeDocument;
  onOpenAuthModal: () => void;
}

let supportsDisplayTransitionCache: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransitionCache !== undefined) {
    return supportsDisplayTransitionCache;
  }
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransitionCache = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransitionCache;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

function isPointerOutsideDialog(
  e: React.PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  );
}

function formatVersionTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function VersionHistoryModal({
  open,
  onClose,
  doc,
  onOpenAuthModal,
}: VersionHistoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const authUser = useResumeStore((s) => s.authUser);
  const restoreActiveDocumentSnapshot = useResumeStore(
    (s) => s.restoreActiveDocumentSnapshot
  );

  const [prevOpen, setPrevOpen] = useState(open);
  const [label, setLabel] = useState("");
  const [versions, setVersions] = useState<ResumeVersionEntry[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setLabel("");
      setConfirmDeleteId(null);
      setNotice(null);
      setLoadedKey(null);
    }
  }

  const isBusy = saving || restoringId !== null || deletingId !== null;

  const requestClose = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog) {
      onClose();
      return;
    }
    if (!dialog.open) {
      dialog.removeAttribute("data-closing");
      onClose();
      return;
    }
    if (!supportsTopLayerExit()) {
      if (dialog.hasAttribute("data-closing")) return;
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    if (dialog.open) {
      dialog.close();
    }
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void requestClose();
    }
  }, [open, requestClose]);

  const activeFetchKey = open && authUser ? `${authUser.uid}:${doc.id}` : null;
  const loading = activeFetchKey !== null && loadedKey !== activeFetchKey;

  useEffect(() => {
    if (!activeFetchKey || !authUser) return;
    let cancelled = false;

    void import("@/lib/firebase/firestore-sync")
      .then(({ listResumeVersions }) =>
        listResumeVersions(authUser.uid, doc.id)
      )
      .then((list) => {
        if (cancelled) return;
        setVersions(list);
        setLoadedKey(activeFetchKey);
      })
      .catch(async (err) => {
        if (cancelled) return;
        const { mapFirestoreSyncError } = await import(
          "@/lib/firebase/firestore-sync"
        );
        if (cancelled) return;
        setNotice({
          kind: "error",
          text: mapFirestoreSyncError(err),
        });
        setLoadedKey(activeFetchKey);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFetchKey, authUser, doc.id]);

  const versionDiffs = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const entry of versions) {
      map.set(entry.id, summarizeResumeDiff(doc, entry.snapshot));
    }
    return map;
  }, [versions, doc]);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || isBusy) return;

    setSaving(true);
    setNotice(null);
    try {
      const { createResumeVersionSnapshot } = await import(
        "@/lib/firebase/firestore-sync"
      );
      const created = await createResumeVersionSnapshot(
        authUser.uid,
        doc,
        label
      );
      setVersions((prev) => [created, ...prev]);
      setLabel("");
      setNotice({
        kind: "success",
        text: created.label
          ? `Snapshot "${created.label}" berhasil disimpan ke Cloud.`
          : "Snapshot versi saat ini berhasil disimpan ke Cloud.",
      });
    } catch (err) {
      const { mapFirestoreSyncError } = await import(
        "@/lib/firebase/firestore-sync"
      );
      setNotice({
        kind: "error",
        text: mapFirestoreSyncError(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (entry: ResumeVersionEntry) => {
    if (!authUser || isBusy) return;

    setRestoringId(entry.id);
    setConfirmDeleteId(null);
    setNotice(null);
    try {
      const { createResumeVersionSnapshot } = await import(
        "@/lib/firebase/firestore-sync"
      );
      // Save automatic backup of current state before overwriting
      const backup = await createResumeVersionSnapshot(
        authUser.uid,
        doc,
        "Cadangan otomatis sebelum restore"
      );
      restoreActiveDocumentSnapshot(entry.snapshot);
      setVersions((prev) => [backup, ...prev]);
      setNotice({
        kind: "success",
        text: `Berhasil memulihkan "${
          entry.label || formatVersionTimestamp(entry.createdAt)
        }". Cadangan kondisi sebelumnya tersimpan otomatis (Undo Ctrl+Z tetap tersedia).`,
      });
    } catch (err) {
      const { mapFirestoreSyncError } = await import(
        "@/lib/firebase/firestore-sync"
      );
      setNotice({
        kind: "error",
        text: mapFirestoreSyncError(err),
      });
    } finally {
      setRestoringId(null);
    }
  };

  const handleDeleteVersion = async (entry: ResumeVersionEntry) => {
    if (!authUser || isBusy) return;
    if (confirmDeleteId !== entry.id) {
      setConfirmDeleteId(entry.id);
      return;
    }

    setDeletingId(entry.id);
    setNotice(null);
    try {
      const { deleteResumeVersion } = await import(
        "@/lib/firebase/firestore-sync"
      );
      await deleteResumeVersion(authUser.uid, doc.id, entry.id);
      setVersions((prev) => prev.filter((item) => item.id !== entry.id));
      setConfirmDeleteId(null);
    } catch (err) {
      const { mapFirestoreSyncError } = await import(
        "@/lib/firebase/firestore-sync"
      );
      setNotice({
        kind: "error",
        text: mapFirestoreSyncError(err),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.removeAttribute("data-closing");
      dialog.returnValue = "";
    }
    onClose();
  };

  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    if (isBusy) return;
    void requestClose();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isBusy) return;
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current =
      e.target === dialog && isPointerOutsideDialog(e, dialog);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isBusy) return;
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    const shouldDismiss =
      pressedOutsideRef.current &&
      e.target === dialog &&
      isPointerOutsideDialog(e, dialog);
    pressedOutsideRef.current = false;
    if (shouldDismiss) {
      void requestClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="version-history-modal-title"
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: isBusy ? "none" : "any" } as Record<string, string>)}
      className="craftfolio-dialog m-auto w-[calc(100%-2rem)] max-w-xl max-h-[85dvh] overflow-hidden p-0 bg-ui-card border border-ui-border rounded-xl shadow-2xl text-ui-text"
    >
      <div className="flex flex-col max-h-[85dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-ui-border flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-ui-primary-soft text-ui-primary-soft-text inline-flex items-center justify-center shrink-0">
              <History className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="version-history-modal-title"
                className="text-[14px] font-semibold text-ui-text"
              >
                Riwayat Versi CV
              </h2>
              <p className="text-[11.5px] text-ui-text-secondary truncate">
                {doc.title || "Dokumen CV Aktif"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void requestClose()}
            aria-label="Tutup modal riwayat versi"
            title="Tutup (Esc)"
            className="p-1.5 rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {!authUser ? (
            <div className="rounded-xl bg-ui-panel border border-ui-border p-6 text-center space-y-3">
              <span className="w-10 h-10 rounded-full bg-ui-primary-soft text-ui-primary-soft-text inline-flex items-center justify-center mx-auto">
                <Cloud className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1 max-w-sm mx-auto">
                <p className="text-[13.5px] font-semibold text-ui-text">
                  Simpan Checkpoint Versi ke Cloud
                </p>
                <p className="text-[12px] text-ui-text-secondary leading-relaxed">
                  Riwayat versi menyimpan salinan CV Anda secara aman di Cloud
                  Firestore agar mudah dibandingkan dan dipulihkan kapan saja.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void requestClose();
                  onOpenAuthModal();
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-white text-[12.5px] font-medium transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Masuk / Daftar Gratis
              </button>
            </div>
          ) : (
            <>
              {/* Save Snapshot Form */}
              <form
                onSubmit={handleSaveSnapshot}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  maxLength={200}
                  disabled={isBusy}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Catatan versi (opsional, mis. Sebelum lamar Backend)"
                  aria-label="Catatan label versi snapshot"
                  className="flex-1 h-9 px-3 rounded-md bg-ui-panel border border-ui-border text-[12.5px] text-ui-text placeholder:text-ui-text-placeholder focus:bg-ui-card focus:outline-none focus:ring-2 focus:ring-ui-focus disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-white text-[12px] font-medium transition-colors disabled:opacity-50 shrink-0"
                >
                  {saving ? (
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Simpan Versi</span>
                </button>
              </form>

              {notice && (
                <div
                  role={notice.kind === "error" ? "alert" : "status"}
                  className={`rounded-lg border px-3.5 py-2.5 text-[12px] flex items-start gap-2 ${
                    notice.kind === "success"
                      ? "bg-ui-success-bg border-ui-success-border text-ui-success-text"
                      : "bg-ui-error-bg border-ui-error-border text-ui-error-text"
                  }`}
                >
                  {notice.kind === "success" ? (
                    <CheckCircle2
                      className="w-4 h-4 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="w-4 h-4 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{notice.text}</span>
                </div>
              )}

              {/* Version List */}
              {loading ? (
                <div className="space-y-2.5" aria-busy="true">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-20 rounded-lg bg-ui-panel border border-ui-border animate-pulse"
                    />
                  ))}
                </div>
              ) : versions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-ui-border bg-ui-panel/60 p-6 text-center space-y-1">
                  <p className="text-[12.5px] font-medium text-ui-text">
                    Belum ada riwayat versi tersimpan
                  </p>
                  <p className="text-[11.5px] text-ui-text-secondary">
                    Klik <strong>Simpan Versi</strong> di atas sebelum mengubah
                    CV untuk lowongan baru agar mudah kembali kapan saja.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {versions.map((entry) => {
                    const diffs = versionDiffs.get(entry.id) ?? [];
                    const isRestoring = restoringId === entry.id;
                    const isDeleting = deletingId === entry.id;
                    const isConfirmingDelete = confirmDeleteId === entry.id;

                    return (
                      <li
                        key={entry.id}
                        className="rounded-lg bg-ui-panel border border-ui-border p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-ui-text truncate">
                              {entry.label || "Snapshot tanpa label"}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ui-text-muted">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {formatVersionTimestamp(entry.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRestoreVersion(entry)}
                              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-ui-card border border-ui-border hover:bg-ui-subtle text-[11.5px] font-medium text-ui-text transition-colors disabled:opacity-50"
                            >
                              {isRestoring ? (
                                <Loader2
                                  className="w-3 h-3 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <RotateCcw
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {isRestoring ? "Memulihkan..." : "Pulihkan"}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteVersion(entry)}
                              onBlur={() => {
                                if (confirmDeleteId === entry.id) {
                                  setConfirmDeleteId(null);
                                }
                              }}
                              title={
                                isConfirmingDelete
                                  ? "Klik lagi untuk menghapus permanen"
                                  : "Hapus snapshot ini"
                              }
                              className={`inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[11.5px] font-medium transition-colors disabled:opacity-50 ${
                                isConfirmingDelete
                                  ? "bg-ui-error border-ui-error text-white"
                                  : "bg-ui-card border-ui-border text-ui-text-secondary hover:text-ui-error hover:bg-ui-error-bg hover:border-ui-error-border"
                              }`}
                            >
                              {isDeleting ? (
                                <Loader2
                                  className="w-3 h-3 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              )}
                              {isConfirmingDelete && <span>Yakin?</span>}
                            </button>
                          </div>
                        </div>

                        {diffs.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {diffs.map((chip) => (
                              <span
                                key={chip}
                                className="inline-flex items-center px-2 py-0.5 rounded bg-ui-subtle text-[10.5px] text-ui-text-secondary"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
