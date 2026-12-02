"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Download,
  Eraser,
  Eye,
  EyeOff,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";
import {
  COLOR_SCHEME_CHANGE_EVENT,
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_COLOR_SCHEME,
  isValidColorScheme,
  resolveInitialColorScheme,
  type ColorScheme,
} from "@/lib/color-scheme";
import type { AuthProviderKind } from "@/lib/firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import type { FoldyVisibilityMode } from "@/lib/foldy-coach";
import {
  resetFoldyPrefs,
  setFoldyVisibility,
  useFoldyPrefs,
} from "@/lib/foldy-prefs";
import {
  buildAllResumesBackupJson,
  buildBackupFilename,
  downloadJsonFile,
  parseBackupBundleJson,
} from "@/lib/settings-backup";
import {
  clearAllResumeStorages,
  syncFileOrder,
  useResumeStore,
} from "@/store/use-resume-store";

const AuthModal = dynamic(
  () => import("@/components/auth/AuthModal").then((mod) => mod.AuthModal),
  { ssr: false }
);

const CloudSyncManager = dynamic(
  () =>
    import("@/components/auth/CloudSyncManager").then(
      (mod) => mod.CloudSyncManager
    ),
  { ssr: false }
);

const DeleteAccountDialog = dynamic(
  () =>
    import("@/components/settings/DeleteAccountDialog").then(
      (mod) => mod.DeleteAccountDialog
    ),
  { ssr: false }
);

function readClientColorScheme(): ColorScheme {
  try {
    const saved = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (isValidColorScheme(saved)) return saved;
    const datasetScheme = document.documentElement.dataset.colorScheme;
    if (isValidColorScheme(datasetScheme)) return datasetScheme;
    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return resolveInitialColorScheme(saved, prefersDark);
  } catch {
    return DEFAULT_COLOR_SCHEME;
  }
}

function subscribeToColorScheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(COLOR_SCHEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(COLOR_SCHEME_CHANGE_EVENT, callback);
  };
}

const FOLDY_VISIBILITY_OPTIONS: Array<{
  value: FoldyVisibilityMode;
  label: string;
  description: string;
}> = [
  {
    value: "full",
    label: "Penuh",
    description: "Mood reaktif, sapaan, & toast milestone aktif",
  },
  {
    value: "quiet",
    label: "Tenang",
    description: "Indikator tenang tanpa pop-up perayaan otomatis",
  },
  {
    value: "hidden",
    label: "Sembunyikan",
    description: "Nonaktifkan tampilan maskot Foldy di antarmuka",
  },
];

export default function SettingsPage() {
  const hasHydrated = useResumeStore((s) => s.hasHydrated);
  const authUser = useResumeStore((s) => s.authUser);
  const authLoading = useResumeStore((s) => s.authLoading);
  const cloudSyncStatus = useResumeStore((s) => s.cloudSyncStatus);
  const cloudSyncError = useResumeStore((s) => s.cloudSyncError);
  const triggerManualSync = useResumeStore((s) => s.triggerManualSync);
  const documents = useResumeStore((s) => s.documents);
  const fileOrder = useResumeStore((s) => s.fileOrder);
  const importBackupDocuments = useResumeStore((s) => s.importBackupDocuments);
  const resetGuestWorkspace = useResumeStore((s) => s.resetGuestWorkspace);
  const authModalOpen = useResumeStore((s) => s.authModalOpen);
  const authModalMode = useResumeStore((s) => s.authModalMode);
  const authModalReason = useResumeStore((s) => s.authModalReason);
  const openAuthModal = useResumeStore((s) => s.openAuthModal);
  const closeAuthModal = useResumeStore((s) => s.closeAuthModal);

  const foldyPrefs = useFoldyPrefs();
  const colorScheme = useSyncExternalStore(
    subscribeToColorScheme,
    readClientColorScheme,
    () => DEFAULT_COLOR_SCHEME
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [providers, setProviders] = useState<AuthProviderKind[]>([]);
  const [backupNotice, setBackupNotice] = useState<{
    kind: "success" | "error";
    text: string;
    showEditorLink?: boolean;
  } | null>(null);
  const [foldyResetDone, setFoldyResetDone] = useState(false);
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState(false);

  const allDocs = useMemo(() => {
    const orderedIds = syncFileOrder(fileOrder, documents);
    return orderedIds.map((id) => documents[id]).filter(Boolean);
  }, [fileOrder, documents]);

  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    void import("@/lib/firebase/auth").then(
      ({ getCurrentUserAuthProviders }) => {
        if (!cancelled) {
          setProviders(getCurrentUserAuthProviders());
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const applyColorScheme = (next: ColorScheme) => {
    if (next === colorScheme) return;
    document.documentElement.dataset.colorScheme = next;
    try {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    window.dispatchEvent(new Event(COLOR_SCHEME_CHANGE_EVENT));
  };

  const handleExportAllJson = () => {
    if (allDocs.length === 0) return;
    const json = buildAllResumesBackupJson(allDocs);
    downloadJsonFile(json, buildBackupFilename());
    setBackupNotice({
      kind: "success",
      text: `Berhasil mengunduh cadangan ${allDocs.length} dokumen CV (.json).`,
    });
  };

  const handleImportBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const rawText = await file.text();
      const parsed = parseBackupBundleJson(rawText);
      if (!parsed.ok) {
        setBackupNotice({ kind: "error", text: parsed.error });
        return;
      }

      const importedCount = importBackupDocuments(parsed.documents);
      setBackupNotice({
        kind: "success",
        text: `Berhasil mengimpor ${importedCount} dokumen CV ke workspace Anda.`,
        showEditorLink: true,
      });
    } catch {
      setBackupNotice({
        kind: "error",
        text: "Gagal membaca file cadangan. Pastikan file .json tidak rusak.",
      });
    }
  };

  const handleClearGuestSession = () => {
    if (!confirmClearLocal) {
      setConfirmClearLocal(true);
      return;
    }
    clearAllResumeStorages();
    useResumeStore.temporal.getState().clear();
    resetGuestWorkspace();
    setConfirmClearLocal(false);
    setBackupNotice({
      kind: "success",
      text: "Data sesi lokal browser berhasil dibersihkan ke kondisi awal.",
    });
  };

  const handleResetFoldy = () => {
    resetFoldyPrefs();
    setFoldyResetDone(true);
  };

  const handleSignOut = async () => {
    const { logOut } = await import("@/lib/firebase/auth");
    await logOut();
  };

  const firebaseConfigured = isFirebaseConfigured();

  return (
    <div className="min-h-screen flex flex-col bg-ui-canvas text-ui-text">
      <CloudSyncManager />

      {/* Top Header */}
      <header className="sticky top-0 z-30 h-14 bg-ui-card border-b border-ui-border">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <BrandLogo className="h-7 w-auto shrink-0" />
              <span className="text-[14px] font-semibold tracking-[-0.01em]">
                Craftfolio
              </span>
            </Link>

            {authUser && (
              <button
                type="button"
                onClick={triggerManualSync}
                title={
                  cloudSyncError ||
                  "Klik untuk sinkronkan ulang ke Cloud Firestore"
                }
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] transition-colors ${
                  cloudSyncStatus === "error"
                    ? "bg-ui-error-bg border-ui-error-border text-ui-error-text hover:opacity-90"
                    : "bg-ui-panel border-ui-border hover:bg-ui-subtle text-ui-text-secondary"
                }`}
              >
                {cloudSyncStatus === "error" ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-ui-link" aria-hidden="true" />
                )}
                <span>
                  {cloudSyncStatus === "syncing"
                    ? "Menyinkronkan..."
                    : cloudSyncStatus === "error"
                      ? "Sync gagal · Coba lagi"
                      : "Tersinkron Cloud"}
                </span>
                <RefreshCw
                  className={`w-3 h-3 ${
                    cloudSyncStatus === "syncing" ? "animate-spin" : "opacity-60"
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {authUser && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle text-[12px] font-medium transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
            )}
            <Link
              href="/templates"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle text-[12px] font-medium transition-colors"
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              Galeri Template
            </Link>
            <Link
              href="/editor"
              className="inline-flex items-center gap-1.5 h-8 px-3 sm:px-3.5 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-[12px] font-medium text-white transition-colors"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <span className="h-4 w-px bg-ui-border mx-0.5" aria-hidden="true" />
            <ColorSchemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {!hasHydrated ? (
          <div className="space-y-5" aria-busy="true" aria-label="Memuat pengaturan">
            <div className="space-y-2">
              <div className="h-7 w-64 rounded bg-ui-subtle animate-pulse" />
              <div className="h-4 w-96 max-w-full rounded bg-ui-subtle animate-pulse" />
            </div>
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-40 rounded-xl bg-ui-card border border-ui-border p-5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {accountDeletedNotice && (
              <div
                role="status"
                className="rounded-xl bg-ui-success-bg border border-ui-success-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-ui-success-text"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="text-[12.5px]">
                    <p className="font-semibold">
                      Akun dan seluruh data Cloud Anda telah dihapus secara permanen.
                    </p>
                    <p className="text-[11.5px] opacity-90 mt-0.5">
                      Anda kini kembali berada dalam Mode Tamu (Guest Mode).
                    </p>
                  </div>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center h-8 px-3 rounded-md bg-ui-card border border-ui-border text-[12px] font-medium text-ui-text hover:bg-ui-subtle transition-colors shrink-0"
                >
                  Ke Beranda
                </Link>
              </div>
            )}

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ui-text">
                Pengaturan Akun & Privasi
              </h1>
              <p className="mt-1 text-[13px] text-ui-text-secondary">
                Kelola preferensi tampilan, cadangan seluruh dokumen CV, serta
                kontrol privasi data lokal maupun Cloud Firestore.
              </p>
            </div>

            {/* Section 1: Account & Cloud Sync */}
            <section
              aria-labelledby="settings-account-heading"
              className="rounded-xl bg-ui-card border border-ui-border overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-ui-divider flex items-center justify-between gap-3">
                <div>
                  <h2
                    id="settings-account-heading"
                    className="text-[14px] font-semibold text-ui-text"
                  >
                    Akun & Sinkronisasi Cloud
                  </h2>
                  <p className="text-[12px] text-ui-text-secondary">
                    Status sesi autentikasi dan penyimpanan lintas perangkat
                  </p>
                </div>
                <Cloud
                  className="w-4 h-4 text-ui-text-muted shrink-0"
                  aria-hidden="true"
                />
              </div>

              <div className="p-5">
                {authLoading ? (
                  <div className="h-14 rounded-lg bg-ui-subtle animate-pulse" />
                ) : authUser ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-ui-primary text-white text-[14px] font-semibold inline-flex items-center justify-center uppercase shrink-0">
                        {(authUser.displayName || authUser.email || "U").slice(
                          0,
                          1
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-ui-text truncate">
                          {authUser.displayName || "Pengguna Craftfolio"}
                        </p>
                        <p className="text-[12px] text-ui-text-secondary truncate">
                          {authUser.email}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {providers.includes("google") && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-ui-panel border border-ui-border text-[10.5px] font-medium text-ui-text-secondary">
                              Google OAuth
                            </span>
                          )}
                          {providers.includes("password") && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-ui-panel border border-ui-border text-[10.5px] font-medium text-ui-text-secondary">
                              Email & Kata Sandi
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ui-primary-soft text-[10.5px] font-medium text-ui-primary-soft-text">
                            <Cloud className="w-3 h-3" aria-hidden="true" />
                            {cloudSyncStatus === "syncing"
                              ? "Menyinkronkan..."
                              : cloudSyncStatus === "error"
                                ? "Sinkronisasi terkendala"
                                : "Tersinkron ke Firestore"}
                          </span>
                        </div>
                        {cloudSyncError && (
                          <p className="mt-1.5 text-[11.5px] text-ui-error">
                            {cloudSyncError}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={triggerManualSync}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-ui-panel border border-ui-border hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        Sinkronkan Sekarang
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-ui-border hover:bg-ui-error-bg hover:border-ui-error-border text-[12px] font-medium text-ui-text-secondary hover:text-ui-error transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        Keluar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-[13px] font-medium text-ui-text">
                        Anda sedang menggunakan Mode Tamu (Guest Mode)
                      </p>
                      <p className="text-[12px] text-ui-text-secondary">
                        Dokumen CV disimpan sementara di sesi tab browser ini. Masuk
                        untuk menyinkronkan koleksi CV ke Cloud Firestore dan
                        mengaktifkan asisten AI.
                      </p>
                      {!firebaseConfigured && (
                        <p className="text-[11px] text-ui-text-muted pt-0.5">
                          Catatan: Variabel lingkungan Firebase belum dikonfigurasi
                          pada instance ini.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal(undefined, "signin")
                        }
                        className="inline-flex items-center h-8 px-3 rounded-md border border-ui-border bg-ui-panel hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors"
                      >
                        Masuk
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal(undefined, "signup")
                        }
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-[12px] font-medium text-white transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Daftar Gratis
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Section 2: Appearance & Foldy Mascot */}
            <section
              aria-labelledby="settings-appearance-heading"
              className="rounded-xl bg-ui-card border border-ui-border overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-ui-divider">
                <h2
                  id="settings-appearance-heading"
                  className="text-[14px] font-semibold text-ui-text"
                >
                  Tampilan & Asisten Foldy
                </h2>
                <p className="text-[12px] text-ui-text-secondary">
                  Sesuaikan skema warna aplikasi dan perilaku pelatih maskot
                </p>
              </div>

              <div className="p-5 space-y-5 divide-y divide-ui-divider">
                {/* Theme Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-medium text-ui-text">
                      Skema Warna Antarmuka
                    </p>
                    <p className="text-[11.5px] text-ui-text-secondary">
                      Palet Warm Forest Sage. Permukaan kertas CV selalu dijaga
                      putih bersih (<code>#FFFFFF</code>) agar akurat saat dicetak.
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Pilih skema warna"
                    className="inline-flex items-center p-1 rounded-lg bg-ui-panel border border-ui-border shrink-0 self-start sm:self-auto"
                  >
                    <button
                      type="button"
                      onClick={() => applyColorScheme("light")}
                      aria-pressed={colorScheme === "light"}
                      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[12px] font-medium transition-colors ${
                        colorScheme === "light"
                          ? "bg-ui-card text-ui-text shadow-xs border border-ui-border"
                          : "text-ui-text-secondary hover:text-ui-text"
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      Terang
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColorScheme("dark")}
                      aria-pressed={colorScheme === "dark"}
                      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[12px] font-medium transition-colors ${
                        colorScheme === "dark"
                          ? "bg-ui-card text-ui-text shadow-xs border border-ui-border"
                          : "text-ui-text-secondary hover:text-ui-text"
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                      Gelap
                    </button>
                  </div>
                </div>

                {/* Foldy Visibility Row */}
                <div className="pt-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-medium text-ui-text">
                        Mode Asisten Maskot Foldy
                      </p>
                      <p className="text-[11.5px] text-ui-text-secondary">
                        Atur seberapa aktif Foldy memberi panduan kesiapan ATS di
                        Editor dan Dashboard
                      </p>
                    </div>
                    {foldyPrefs.visibility !== "hidden" && (
                      <div className="shrink-0">
                        <FoldyMascot
                          mood={
                            foldyPrefs.visibility === "quiet" ? "idle" : "happy"
                          }
                          size="sm"
                          engine="ambient"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {FOLDY_VISIBILITY_OPTIONS.map((opt) => {
                      const active = foldyPrefs.visibility === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setFoldyVisibility(opt.value);
                            setFoldyResetDone(false);
                          }}
                          aria-pressed={active}
                          className={`text-left p-3 rounded-lg border transition-colors ${
                            active
                              ? "bg-ui-primary-soft border-ui-primary text-ui-text"
                              : "bg-ui-panel border-ui-border hover:bg-ui-subtle text-ui-text"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-semibold">
                              {opt.label}
                            </span>
                            {opt.value === "hidden" ? (
                              <EyeOff
                                className="w-3.5 h-3.5 text-ui-text-muted"
                                aria-hidden="true"
                              />
                            ) : (
                              <Eye
                                className="w-3.5 h-3.5 text-ui-text-muted"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-ui-text-secondary leading-snug">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reset Foldy Progress Row */}
                <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-medium text-ui-text">
                      Reset Progres & Milestone Foldy
                    </p>
                    <p className="text-[11.5px] text-ui-text-secondary">
                      Kembalikan visibilitas ke Penuh dan ulangi pencapaian
                      onboarding dari awal.
                    </p>
                    {foldyResetDone && (
                      <p className="text-[11.5px] text-ui-success-text pt-0.5">
                        Preferensi dan milestone Foldy telah dikembalikan ke awal.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFoldy}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-ui-panel border border-ui-border hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors self-start sm:self-auto shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset Foldy
                  </button>
                </div>
              </div>
            </section>

            {/* Section 3: Data Backup & Privacy */}
            <section
              aria-labelledby="settings-backup-heading"
              className="rounded-xl bg-ui-card border border-ui-border overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-ui-divider flex items-center justify-between gap-3">
                <div>
                  <h2
                    id="settings-backup-heading"
                    className="text-[14px] font-semibold text-ui-text"
                  >
                    Cadangan Data & Privasi
                  </h2>
                  <p className="text-[12px] text-ui-text-secondary">
                    Ekspor massal seluruh dokumen CV ke format JSON portabel
                  </p>
                </div>
                <ShieldCheck
                  className="w-4 h-4 text-ui-text-muted shrink-0"
                  aria-hidden="true"
                />
              </div>

              <div className="p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-ui-panel border border-ui-border p-4">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-medium text-ui-text">
                      Koleksi CV di Workspace ({allDocs.length} dokumen)
                    </p>
                    <p className="text-[11.5px] text-ui-text-secondary">
                      Unduh seluruh CV dalam satu file bundel{" "}
                      <code>.json</code> atau pulihkan dari cadangan sebelumnya
                      tanpa menimpa dokumen yang ada.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={allDocs.length === 0}
                      onClick={handleExportAllJson}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-white text-[12px] font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export Semua CV (.json)
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-ui-card border border-ui-border hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Import Backup (.json)
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportBackupFile}
                      className="hidden"
                    />
                  </div>
                </div>

                {backupNotice && (
                  <div
                    role={backupNotice.kind === "error" ? "alert" : "status"}
                    className={`rounded-lg border px-3.5 py-2.5 text-[12px] flex flex-wrap items-center justify-between gap-2 ${
                      backupNotice.kind === "success"
                        ? "bg-ui-success-bg border-ui-success-border text-ui-success-text"
                        : "bg-ui-error-bg border-ui-error-border text-ui-error-text"
                    }`}
                  >
                    <span>{backupNotice.text}</span>
                    {backupNotice.showEditorLink && (
                      <Link
                        href="/editor"
                        className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                      >
                        Buka di Editor
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}

                {!authUser && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-ui-divider">
                    <div className="space-y-0.5 pt-3 sm:pt-0">
                      <p className="text-[13px] font-medium text-ui-text">
                        Bersihkan Data Sesi Browser
                      </p>
                      <p className="text-[11.5px] text-ui-text-secondary">
                        Menghapus seluruh draf CV pada sesi tab browser ini dan
                        mengembalikan 1 lembar kerja kosong.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmClearLocal && (
                        <button
                          type="button"
                          onClick={() => setConfirmClearLocal(false)}
                          className="h-8 px-2.5 rounded-md border border-ui-border bg-ui-card hover:bg-ui-subtle text-[12px] text-ui-text-secondary transition-colors"
                        >
                          Batal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleClearGuestSession}
                        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md border text-[12px] font-medium transition-colors ${
                          confirmClearLocal
                            ? "bg-ui-error border-ui-error text-white"
                            : "bg-ui-panel border-ui-border text-ui-error hover:bg-ui-error-bg hover:border-ui-error-border"
                        }`}
                      >
                        <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                        {confirmClearLocal
                          ? "Klik Lagi untuk Menghapus"
                          : "Bersihkan Data Lokal"}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-ui-divider space-y-2">
                  <p className="text-[12px] font-semibold text-ui-text">
                    Ringkasan Privasi Craftfolio
                  </p>
                  <ul className="space-y-1.5 text-[11.5px] text-ui-text-secondary list-disc pl-4">
                    <li>
                      <strong className="text-ui-text">Mode Tamu:</strong> Isi CV
                      diproses di browser Anda (<code>sessionStorage</code>);
                      pemeriksaan ATS Linter dan pencocokan keyword JD berjalan
                      100% lokal tanpa mengirim data ke server.
                    </li>
                    <li>
                      <strong className="text-ui-text">Cloud Firestore:</strong>{" "}
                      Hanya aktif saat Anda masuk akun, terisolasi per pemilik (
                      <code>request.auth.uid == userId</code>).
                    </li>
                    <li>
                      <strong className="text-ui-text">Asisten AI & PDF:</strong>{" "}
                      Potongan teks CV hanya dikirim ke server ketika Anda secara
                      eksplisit menekan tombol fitur AI Gemini atau kompilasi PDF
                      LaTeX.
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Section 4: Danger Zone (Signed-In Only) */}
            {authUser && (
              <section
                aria-labelledby="settings-danger-heading"
                className="rounded-xl bg-ui-card border border-ui-error-border overflow-hidden"
              >
                <div className="px-5 py-4 bg-ui-error-bg/50 border-b border-ui-error-border flex items-center justify-between gap-3">
                  <div>
                    <h2
                      id="settings-danger-heading"
                      className="text-[14px] font-semibold text-ui-error-text"
                    >
                      Zona Berbahaya
                    </h2>
                    <p className="text-[12px] text-ui-error-text/90">
                      Penghapusan akun dan seluruh dokumen Cloud secara permanen
                    </p>
                  </div>
                  <AlertTriangle
                    className="w-4 h-4 text-ui-error shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[13px] font-medium text-ui-text">
                      Hapus Akun & Data Cloud Permanen
                    </p>
                    <p className="text-[12px] text-ui-text-secondary">
                      Menghapus akun Firebase Authentication Anda beserta seluruh
                      dokumen CV, metadata workspace, dan riwayat versi di Cloud
                      Firestore tanpa bisa dipulihkan.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteDialogOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-ui-error hover:opacity-90 text-white text-[12px] font-medium transition-opacity self-start sm:self-auto shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Hapus Akun Permanen
                  </button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        reason={authModalReason ?? undefined}
        onClose={closeAuthModal}
      />

      {authUser && (
        <DeleteAccountDialog
          open={deleteDialogOpen}
          uid={authUser.uid}
          email={authUser.email}
          resumeCount={allDocs.length}
          onClose={() => setDeleteDialogOpen(false)}
          onDeleted={() => {
            setDeleteDialogOpen(false);
            setAccountDeletedNotice(true);
          }}
        />
      )}
    </div>
  );
}
