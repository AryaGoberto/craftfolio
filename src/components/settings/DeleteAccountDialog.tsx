"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type { AuthProviderKind } from "@/lib/firebase/auth";
import { resetFoldyPrefs } from "@/lib/foldy-prefs";
import {
  clearAllResumeStorages,
  useResumeStore,
} from "@/store/use-resume-store";

export interface DeleteAccountDialogProps {
  open: boolean;
  uid: string;
  email: string | null;
  resumeCount: number;
  onClose: () => void;
  onDeleted: () => void;
}

type DeleteProgressStep =
  | "idle"
  | "reauthenticating"
  | "deleting-firestore"
  | "deleting-account";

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

export function DeleteAccountDialog({
  open,
  uid,
  email,
  resumeCount,
  onClose,
  onDeleted,
}: DeleteAccountDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const [prevOpen, setPrevOpen] = useState(open);
  const [providers, setProviders] = useState<AuthProviderKind[]>(["google"]);
  const [selectedMethod, setSelectedMethod] =
    useState<AuthProviderKind>("google");
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<DeleteProgressStep>("idle");
  const [error, setError] = useState<string | null>(null);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setConfirmText("");
      setPassword("");
      setShowPassword(false);
      setStep("idle");
      setError(null);
    }
  }

  const isDeleting = step !== "idle";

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

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void import("@/lib/firebase/auth").then(
      ({ getCurrentUserAuthProviders }) => {
        if (cancelled) return;
        const detected = getCurrentUserAuthProviders();
        const normalized: AuthProviderKind[] =
          detected.length > 0 ? detected : ["google"];
        setProviders(normalized);
        setSelectedMethod(
          normalized.includes("password") ? "password" : "google"
        );
      }
    );

    return () => {
      cancelled = true;
    };
  }, [open]);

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
    if (isDeleting) return;
    void requestClose();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isDeleting) return;
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current =
      e.target === dialog && isPointerOutsideDialog(e, dialog);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isDeleting) return;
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

  const isConfirmMatched = confirmText.trim().toUpperCase() === "HAPUS";
  const isPasswordValid =
    selectedMethod !== "password" || password.trim().length >= 1;
  const canSubmit = isConfirmMatched && isPasswordValid && !isDeleting;

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setStep("reauthenticating");

    try {
      const [authMod, syncMod] = await Promise.all([
        import("@/lib/firebase/auth"),
        import("@/lib/firebase/firestore-sync"),
      ]);

      // 1. Re-authenticate FIRST so we never wipe Firestore before proving recent login
      if (selectedMethod === "password") {
        await authMod.reauthenticateWithPassword(password);
      } else {
        await authMod.reauthenticateWithGoogle();
      }

      // 2. Delete all versions, resumes, and workspace metadata in Cloud Firestore
      setStep("deleting-firestore");
      await syncMod.deleteAllUserCloudData(uid);

      // 3. Delete Firebase Authentication account
      setStep("deleting-account");
      await authMod.deleteCurrentAuthAccount();

      // 4. Wipe local storages & reset local workspace cleanly
      clearAllResumeStorages();
      useResumeStore.temporal.getState().clear();
      useResumeStore.getState().resetGuestWorkspace();
      resetFoldyPrefs();

      onDeleted();
      await requestClose();
    } catch (err) {
      const { mapFirebaseAuthError } = await import("@/lib/firebase/auth");
      setError(mapFirebaseAuthError(err));
      setStep("idle");
    }
  };

  const progressLabel =
    step === "reauthenticating"
      ? "Memverifikasi identitas..."
      : step === "deleting-firestore"
        ? "Menghapus data Cloud Firestore..."
        : step === "deleting-account"
          ? "Menghapus akun..."
          : "Hapus Akun Permanen";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-account-modal-title"
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: isDeleting ? "none" : "any" } as Record<string, string>)}
      className="craftfolio-dialog m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto p-0 bg-ui-card border border-ui-border rounded-xl shadow-2xl text-ui-text"
    >
      <div className="w-full">
        {/* Header */}
        <div className="px-5 py-4 border-b border-ui-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-ui-error-bg border border-ui-error-border text-ui-error inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="delete-account-modal-title"
                className="text-[14px] font-semibold text-ui-text"
              >
                Hapus Akun & Data Cloud Permanen
              </h2>
              <p className="text-[11px] text-ui-text-secondary">
                Tindakan ini bersifat permanen dan tidak dapat dibatalkan
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void requestClose()}
            aria-label="Tutup dialog hapus akun"
            title="Tutup (Esc)"
            className="p-1.5 rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleConfirmDelete} className="p-5 space-y-4">
          <div className="rounded-lg bg-ui-error-bg border border-ui-error-border p-3.5 text-[12px] text-ui-error-text space-y-1.5">
            <p className="font-semibold">Data berikut akan dihapus selamanya:</p>
            <ul className="list-disc pl-4 space-y-1 text-[11.5px]">
              <li>
                Akun login{" "}
                <span className="font-medium">{email || "Craftfolio Anda"}</span>
              </li>
              <li>
                Seluruh{" "}
                <span className="font-medium">{resumeCount} dokumen CV</span>{" "}
                beserta riwayat versinya di Cloud Firestore
              </li>
              <li>Data cadangan sesi dan progres maskot di browser ini</li>
            </ul>
            <p className="pt-1 text-[11px] opacity-90">
              Tips: Unduh cadangan <strong>Export Semua CV (.json)</strong>{" "}
              terlebih dahulu jika Anda masih memerlukan salinan data.
            </p>
          </div>

          {providers.length > 1 && (
            <div className="space-y-1.5">
              <span className="block text-[11.5px] font-medium text-ui-text">
                Metode Verifikasi Identitas
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setSelectedMethod("password");
                    setError(null);
                  }}
                  aria-pressed={selectedMethod === "password"}
                  className={`h-8 px-3 rounded-md border text-[12px] font-medium transition-colors ${
                    selectedMethod === "password"
                      ? "bg-ui-primary-soft border-ui-primary text-ui-primary-soft-text"
                      : "bg-ui-panel border-ui-border text-ui-text-secondary hover:text-ui-text"
                  }`}
                >
                  Kata Sandi
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setSelectedMethod("google");
                    setError(null);
                  }}
                  aria-pressed={selectedMethod === "google"}
                  className={`h-8 px-3 rounded-md border text-[12px] font-medium transition-colors ${
                    selectedMethod === "google"
                      ? "bg-ui-primary-soft border-ui-primary text-ui-primary-soft-text"
                      : "bg-ui-panel border-ui-border text-ui-text-secondary hover:text-ui-text"
                  }`}
                >
                  Google Popup
                </button>
              </div>
            </div>
          )}

          {selectedMethod === "password" ? (
            <div className="space-y-1.5">
              <label
                htmlFor="delete-account-password"
                className="block text-[11.5px] font-medium text-ui-text"
              >
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  id="delete-account-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isDeleting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi akun Anda"
                  className="w-full h-9 pl-3 pr-9 rounded-md bg-ui-panel border border-ui-border text-[12.5px] text-ui-text placeholder:text-ui-text-placeholder focus:outline-none focus:ring-2 focus:ring-ui-focus disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ui-text-muted hover:text-ui-text"
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <p className="rounded-md bg-ui-panel border border-ui-border px-3 py-2 text-[11.5px] text-ui-text-secondary">
              Setelah menekan tombol hapus, jendela verifikasi akun{" "}
              <strong className="text-ui-text">Google</strong> akan terbuka untuk
              memastikan bahwa Anda adalah pemilik sah akun ini.
            </p>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="delete-account-confirm-text"
              className="block text-[11.5px] font-medium text-ui-text"
            >
              Ketik <code className="px-1 py-0.5 rounded bg-ui-subtle font-mono text-[11px]">HAPUS</code> untuk mengonfirmasi
            </label>
            <input
              id="delete-account-confirm-text"
              type="text"
              autoComplete="off"
              disabled={isDeleting}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="HAPUS"
              className="w-full h-9 px-3 rounded-md bg-ui-panel border border-ui-border text-[12.5px] text-ui-text placeholder:text-ui-text-placeholder focus:outline-none focus:ring-2 focus:ring-ui-focus disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md bg-ui-error-bg border border-ui-error-border px-3 py-2 text-[12px] text-ui-error-text"
            >
              {error}
            </div>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void requestClose()}
              className="h-9 px-3.5 rounded-md border border-ui-border bg-ui-card hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-ui-error hover:opacity-90 text-white text-[12px] font-medium transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isDeleting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{progressLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
