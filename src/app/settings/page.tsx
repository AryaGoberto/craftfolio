"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eraser,
  EyeOff,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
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

type SettingsSectionId =
  | "akun-cloud"
  | "tampilan-foldy"
  | "cadangan-privasi"
  | "zona-berbahaya";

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
    description: "Mood reaktif, sapaan, dan toast milestone aktif",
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

const PRIVACY_ITEMS: Array<{
  label: string;
  detail: string;
  code?: string;
}> = [
  {
    label: "Mode Tamu",
    detail:
      "Isi CV disimpan lokal di sesi browser; pemeriksaan ATS Linter dan pencocokan keyword JD berjalan 100% di perangkat Anda tanpa mengirim data ke server.",
    code: "sessionStorage",
  },
  {
    label: "Cloud Firestore",
    detail:
      "Hanya aktif saat Anda masuk akun dan terisolasi per pemilik dokumen secara ketat.",
    code: "request.auth.uid == userId",
  },
  {
    label: "Asisten AI & PDF",
    detail:
      "Potongan teks CV hanya dikirim ke server saat Anda menekan fitur AI Gemini atau mengompilasi PDF LaTeX secara eksplisit.",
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
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("akun-cloud");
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

  const sectionItems = useMemo(() => {
    const items: Array<{
      id: SettingsSectionId;
      label: string;
      danger?: boolean;
    }> = [
      { id: "akun-cloud", label: "Akun & Cloud" },
      { id: "tampilan-foldy", label: "Tampilan & Foldy" },
      { id: "cadangan-privasi", label: "Cadangan & Privasi" },
    ];
    if (authUser) {
      items.push({ id: "zona-berbahaya", label: "Zona Berbahaya", danger: true });
    }
    return items;
  }, [authUser]);

  useEffect(() => {
    if (!hasHydrated) return;

    const sectionIds: SettingsSectionId[] = authUser
      ? ["akun-cloud", "tampilan-foldy", "cadangan-privasi", "zona-berbahaya"]
      : ["akun-cloud", "tampilan-foldy", "cadangan-privasi"];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) {
          setActiveSection(visible.target.id as SettingsSectionId);
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [hasHydrated, authUser]);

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

  const accountStatusLabel = authUser
    ? cloudSyncStatus === "syncing"
      ? "Menyinkronkan"
      : cloudSyncStatus === "error"
        ? "Sync terkendala"
        : "Tersinkron Cloud"
    : "Mode Tamu";

  return (
    <div className="min-h-screen flex flex-col bg-ui-canvas text-ui-text">
      <CloudSyncManager />

      <DashboardNavbar
        authUser={authUser}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        onTriggerSync={triggerManualSync}
        activeHref="/settings"
      />

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {!hasHydrated ? (
          <div className="space-y-8" aria-busy="true" aria-label="Memuat pengaturan">
            <div className="space-y-2.5">
              <div className="h-3.5 w-44 rounded bg-ui-subtle animate-pulse" />
              <div className="h-9 w-72 max-w-full rounded bg-ui-subtle animate-pulse" />
              <div className="h-4 w-[520px] max-w-full rounded bg-ui-subtle animate-pulse" />
            </div>
            <div className="pt-7 border-t border-ui-divider lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-10">
              <div className="hidden lg:block space-y-2">
                <div className="h-9 rounded-lg bg-ui-subtle animate-pulse" />
                <div className="h-9 rounded-lg bg-ui-subtle animate-pulse" />
                <div className="h-9 rounded-lg bg-ui-subtle animate-pulse" />
              </div>
              <div className="max-w-3xl space-y-6">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 rounded-2xl bg-ui-card border border-ui-border animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {accountDeletedNotice && (
              <div
                role="status"
                className="mb-6 rounded-2xl bg-ui-success-bg border border-ui-success-border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-ui-success-text"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="text-[13px]">
                    <p className="font-semibold">
                      Akun dan seluruh data Cloud Anda telah dihapus secara permanen.
                    </p>
                    <p className="text-[12px] opacity-90 mt-0.5">
                      Anda kini kembali berada dalam Mode Tamu (Guest Mode).
                    </p>
                  </div>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-ui-card border border-ui-border text-[13px] font-medium text-ui-text hover:bg-ui-subtle transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                >
                  Ke Beranda
                </Link>
              </div>
            )}

            {/* Editorial Page Header */}
            <header className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-ui-text-secondary">
                <span className="truncate">
                  {authUser
                    ? authUser.displayName || authUser.email
                    : "Mode Tamu (Guest Mode)"}
                </span>
                <span className="text-ui-border-strong" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[12px] text-ui-text-muted tabular-nums">
                  {allDocs.length} dokumen di workspace
                </span>
              </div>
              <h1 className="mt-1 font-display font-medium text-[28px] sm:text-[34px] leading-[1.12] tracking-[-0.03em] text-ui-text text-balance">
                Pengaturan Akun &amp; Privasi
              </h1>
              <p className="mt-2 text-[14px] text-ui-text-secondary max-w-2xl leading-relaxed text-pretty">
                Kelola sesi akun, preferensi tampilan antarmuka, cadangan seluruh
                dokumen CV dalam format JSON portabel, serta kontrol privasi data
                lokal maupun Cloud Firestore.
              </p>
            </header>

            {/* Mobile Section Quick Jump (Underline Tabs) */}
            <nav
              aria-label="Navigasi bagian pengaturan"
              className="lg:hidden mt-6 border-b border-ui-border flex items-center gap-4 sm:gap-6 overflow-x-auto text-[13px]"
            >
              {sectionItems.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setActiveSection(item.id)}
                    aria-current={isActive ? "location" : undefined}
                    className={`pb-3 -mb-px border-b-2 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                      isActive
                        ? item.danger
                          ? "border-ui-error text-ui-error-text font-medium"
                          : "border-ui-primary text-ui-text font-medium"
                        : item.danger
                          ? "border-transparent text-ui-error-text/80 hover:text-ui-error-text"
                          : "border-transparent text-ui-text-secondary hover:text-ui-text"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Two-Column Editorial Split */}
            <div className="mt-7 lg:pt-7 lg:border-t lg:border-ui-divider lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-10 items-start">
              {/* Desktop Left Index Rail */}
              <aside className="hidden lg:block sticky top-22 space-y-6">
                <nav aria-label="Bagian pengaturan" className="space-y-1">
                  {sectionItems.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={() => setActiveSection(item.id)}
                        aria-current={isActive ? "location" : undefined}
                        className={`h-9 px-3 rounded-lg flex items-center justify-between text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                          isActive
                            ? item.danger
                              ? "bg-ui-error-bg border border-ui-error-border text-ui-error-text font-medium"
                              : "bg-ui-card border border-ui-border text-ui-text font-medium shadow-[0_1px_2px_rgba(24,25,23,0.04)]"
                            : item.danger
                              ? "border border-transparent text-ui-error-text/85 hover:bg-ui-error-bg/60 hover:text-ui-error-text"
                              : "border border-transparent text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle/70"
                        }`}
                      >
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>

                {/* Quiet Workspace Readout */}
                <dl className="pt-5 border-t border-ui-divider px-3 space-y-2.5 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ui-text-muted">Penyimpanan</dt>
                    <dd className="font-medium text-ui-text">
                      {authUser ? "Cloud Firestore" : "Sesi Browser"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ui-text-muted">Koleksi CV</dt>
                    <dd className="font-mono text-ui-text tabular-nums">
                      {allDocs.length} dokumen
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ui-text-muted">Tema Aktif</dt>
                    <dd className="font-medium text-ui-text">
                      {colorScheme === "dark" ? "Gelap" : "Terang"}
                    </dd>
                  </div>
                </dl>
              </aside>

              {/* Right Column: Settings Cards */}
              <div className="min-w-0 max-w-3xl space-y-6">
                {/* Section 1: Account & Cloud Sync */}
                <section
                  id="akun-cloud"
                  aria-labelledby="settings-account-heading"
                  className="scroll-mt-22 rounded-2xl bg-ui-card border border-ui-border overflow-hidden"
                >
                  <div className="px-5 sm:px-6 py-4 border-b border-ui-divider space-y-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <h2
                        id="settings-account-heading"
                        className="text-[15px] font-semibold tracking-[-0.01em] text-ui-text"
                      >
                        Akun &amp; Sinkronisasi Cloud
                      </h2>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[12px] font-medium shrink-0 ${
                          authUser && cloudSyncStatus === "error"
                            ? "bg-ui-error-bg border-ui-error-border text-ui-error-text"
                            : authUser
                              ? "bg-ui-primary-soft border-ui-border text-ui-primary-soft-text"
                              : "bg-ui-panel border-ui-border text-ui-text-secondary"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            !authUser
                              ? "bg-ui-text-muted"
                              : cloudSyncStatus === "error"
                                ? "bg-ui-error"
                                : cloudSyncStatus === "syncing"
                                  ? "bg-ui-warning"
                                  : "bg-ui-success"
                          }`}
                          aria-hidden="true"
                        />
                        <span>{accountStatusLabel}</span>
                      </span>
                    </div>
                    <p className="text-[13px] text-ui-text-secondary">
                      Status sesi autentikasi dan penyimpanan lintas perangkat
                    </p>
                  </div>

                  <div className="p-5 sm:p-6">
                    {authLoading ? (
                      <div className="h-16 rounded-xl bg-ui-subtle animate-pulse" />
                    ) : authUser ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span className="w-11 h-11 rounded-full bg-ui-primary text-white text-[15px] font-semibold inline-flex items-center justify-center uppercase shrink-0">
                            {(
                              authUser.displayName ||
                              authUser.email ||
                              "U"
                            ).slice(0, 1)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-medium text-ui-text truncate">
                              {authUser.displayName || "Pengguna Craftfolio"}
                            </p>
                            <p className="text-[13px] text-ui-text-secondary truncate mt-0.5">
                              {authUser.email}
                            </p>
                            {providers.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                {providers.includes("google") && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-ui-panel border border-ui-border text-[12px] font-medium text-ui-text-secondary">
                                    Google OAuth
                                  </span>
                                )}
                                {providers.includes("password") && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-ui-panel border border-ui-border text-[12px] font-medium text-ui-text-secondary">
                                    Email &amp; Kata Sandi
                                  </span>
                                )}
                              </div>
                            )}
                            {cloudSyncError && (
                              <p className="mt-2 text-[12.5px] text-ui-error-text">
                                {cloudSyncError}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={triggerManualSync}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-panel border border-ui-border hover:bg-ui-subtle text-[13px] font-medium text-ui-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                cloudSyncStatus === "syncing"
                                  ? "animate-spin"
                                  : ""
                              }`}
                              aria-hidden="true"
                            />
                            <span>Sinkronkan Sekarang</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSignOut()}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-ui-border bg-ui-card hover:bg-ui-error-bg hover:border-ui-error-border text-[13px] font-medium text-ui-text-secondary hover:text-ui-error-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Keluar</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                        <div className="space-y-1.5 max-w-xl">
                          <p className="text-[14px] font-medium text-ui-text">
                            Anda sedang menggunakan Mode Tamu (Guest Mode)
                          </p>
                          <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                            Dokumen CV disimpan sementara di sesi tab browser ini.
                            Masuk atau daftar akun gratis untuk menyinkronkan
                            koleksi CV ke Cloud Firestore dan mengaktifkan asisten
                            AI.
                          </p>
                          {!firebaseConfigured && (
                            <p className="text-[12px] text-ui-text-muted pt-0.5">
                              Catatan: Variabel lingkungan Firebase belum
                              dikonfigurasi pada instance ini.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openAuthModal(undefined, "signin")}
                            className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-ui-border bg-ui-panel hover:bg-ui-subtle text-[13px] font-medium text-ui-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            Masuk
                          </button>
                          <button
                            type="button"
                            onClick={() => openAuthModal(undefined, "signup")}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-[13px] font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            <UserPlus
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Daftar Gratis</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Section 2: Appearance & Foldy Mascot */}
                <section
                  id="tampilan-foldy"
                  aria-labelledby="settings-appearance-heading"
                  className="scroll-mt-22 rounded-2xl bg-ui-card border border-ui-border overflow-hidden"
                >
                  <div className="px-5 sm:px-6 py-4 border-b border-ui-divider">
                    <h2
                      id="settings-appearance-heading"
                      className="text-[15px] font-semibold tracking-[-0.01em] text-ui-text"
                    >
                      Tampilan &amp; Asisten Foldy
                    </h2>
                    <p className="mt-0.5 text-[13px] text-ui-text-secondary">
                      Sesuaikan skema warna antarmuka dan perilaku pelatih maskot
                    </p>
                  </div>

                  <div className="divide-y divide-ui-divider">
                    {/* Theme Row */}
                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 max-w-lg">
                        <p className="text-[14px] font-medium text-ui-text">
                          Skema Warna Antarmuka
                        </p>
                        <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                          Palet Warm Forest Sage. Permukaan kertas CV selalu
                          dijaga putih bersih (
                          <code className="font-mono text-[12px] text-ui-text">
                            #FFFFFF
                          </code>
                          ) agar akurat saat dicetak.
                        </p>
                      </div>

                      <div
                        role="group"
                        aria-label="Pilih skema warna"
                        className="inline-flex items-center p-1 rounded-xl bg-ui-panel border border-ui-border shrink-0 self-start sm:self-center"
                      >
                        <button
                          type="button"
                          onClick={() => applyColorScheme("light")}
                          aria-pressed={colorScheme === "light"}
                          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                            colorScheme === "light"
                              ? "bg-ui-card text-ui-text border border-ui-border shadow-[0_1px_2px_rgba(24,25,23,0.06)]"
                              : "border border-transparent text-ui-text-secondary hover:text-ui-text"
                          }`}
                        >
                          <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Terang</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyColorScheme("dark")}
                          aria-pressed={colorScheme === "dark"}
                          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                            colorScheme === "dark"
                              ? "bg-ui-card text-ui-text border border-ui-border shadow-[0_1px_2px_rgba(0,0,0,0.2)]"
                              : "border border-transparent text-ui-text-secondary hover:text-ui-text"
                          }`}
                        >
                          <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Gelap</span>
                        </button>
                      </div>
                    </div>

                    {/* Foldy Visibility Row */}
                    <div className="p-5 sm:p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p
                            id="foldy-mode-label"
                            className="text-[14px] font-medium text-ui-text"
                          >
                            Mode Asisten Maskot Foldy
                          </p>
                          <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                            Atur seberapa aktif Foldy memberi panduan kesiapan
                            ATS di Editor dan Dashboard.
                          </p>
                        </div>

                        <div
                          className="w-11 h-11 rounded-xl bg-ui-panel border border-ui-border flex items-center justify-center shrink-0"
                          aria-hidden="true"
                        >
                          {foldyPrefs.visibility === "hidden" ? (
                            <EyeOff className="w-4 h-4 text-ui-text-muted" />
                          ) : (
                            <FoldyMascot
                              mood={
                                foldyPrefs.visibility === "quiet"
                                  ? "idle"
                                  : "happy"
                              }
                              size="sm"
                              engine="ambient"
                            />
                          )}
                        </div>
                      </div>

                      <div
                        role="radiogroup"
                        aria-labelledby="foldy-mode-label"
                        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                      >
                        {FOLDY_VISIBILITY_OPTIONS.map((opt) => {
                          const active = foldyPrefs.visibility === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => {
                                setFoldyVisibility(opt.value);
                                setFoldyResetDone(false);
                              }}
                              className={`text-left p-3.5 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                                active
                                  ? "bg-ui-primary-soft border-ui-primary text-ui-text"
                                  : "bg-ui-panel border-ui-border hover:border-ui-border-strong hover:bg-ui-subtle/60 text-ui-text"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[13px] font-medium">
                                  {opt.label}
                                </span>
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                    active
                                      ? "bg-ui-primary border-ui-primary"
                                      : "bg-ui-card border-ui-border-strong"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {active && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[12px] text-ui-text-secondary leading-snug">
                                {opt.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Reset Foldy Progress Row */}
                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 max-w-lg">
                        <p className="text-[14px] font-medium text-ui-text">
                          Reset Progres &amp; Milestone Foldy
                        </p>
                        <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                          Kembalikan visibilitas ke Penuh dan ulangi pencapaian
                          onboarding dari awal.
                        </p>
                        {foldyResetDone && (
                          <p
                            role="status"
                            className="text-[12.5px] font-medium text-ui-success-text pt-0.5"
                          >
                            Preferensi dan milestone Foldy telah dikembalikan ke
                            awal.
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleResetFoldy}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-panel border border-ui-border hover:bg-ui-subtle text-[13px] font-medium text-ui-text transition-colors self-start sm:self-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reset Foldy</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Section 3: Data Backup & Privacy */}
                <section
                  id="cadangan-privasi"
                  aria-labelledby="settings-backup-heading"
                  className="scroll-mt-22 rounded-2xl bg-ui-card border border-ui-border overflow-hidden"
                >
                  <div className="px-5 sm:px-6 py-4 border-b border-ui-divider space-y-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <h2
                        id="settings-backup-heading"
                        className="text-[15px] font-semibold tracking-[-0.01em] text-ui-text"
                      >
                        Cadangan Data &amp; Privasi
                      </h2>

                      <span className="font-mono text-[12px] text-ui-text-muted tabular-nums shrink-0">
                        {allDocs.length} dokumen
                      </span>
                    </div>
                    <p className="text-[13px] text-ui-text-secondary">
                      Ekspor seluruh koleksi CV ke format JSON portabel dan
                      tinjau jaminan privasi
                    </p>
                  </div>

                  <div className="divide-y divide-ui-divider">
                    {/* Portable Backup Row */}
                    <div className="p-5 sm:p-6 space-y-4">
                      <div className="space-y-3.5">
                        <div className="space-y-1 max-w-xl">
                          <p className="text-[14px] font-medium text-ui-text">
                            Cadangan Portabel (JSON)
                          </p>
                          <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                            Unduh seluruh CV dalam satu file bundel{" "}
                            <code className="font-mono text-[12px] text-ui-text">
                              .json
                            </code>{" "}
                            atau pulihkan cadangan sebelumnya tanpa menimpa
                            dokumen yang ada.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={allDocs.length === 0}
                            onClick={handleExportAllJson}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-white text-[13px] font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            <Download
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Export Semua CV (.json)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-panel border border-ui-border hover:bg-ui-subtle text-[13px] font-medium text-ui-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Import Backup (.json)</span>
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
                          role={
                            backupNotice.kind === "error" ? "alert" : "status"
                          }
                          className={`rounded-xl border px-4 py-3 text-[12.5px] flex flex-wrap items-center justify-between gap-2 ${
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
                              <span>Buka di Editor</span>
                              <ArrowRight
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Clear Guest Session Row */}
                    {!authUser && (
                      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 max-w-md">
                          <p className="text-[14px] font-medium text-ui-text">
                            Bersihkan Data Sesi Browser
                          </p>
                          <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                            Menghapus seluruh draf CV pada sesi tab browser ini
                            dan mengembalikan satu lembar kerja kosong.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {confirmClearLocal && (
                            <button
                              type="button"
                              onClick={() => setConfirmClearLocal(false)}
                              className="h-9 px-3 rounded-lg border border-ui-border bg-ui-card hover:bg-ui-subtle text-[13px] font-medium text-ui-text-secondary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                            >
                              Batal
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleClearGuestSession}
                            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                              confirmClearLocal
                                ? "bg-ui-error border-ui-error text-white"
                                : "bg-ui-panel border-ui-border text-ui-error-text hover:bg-ui-error-bg hover:border-ui-error-border"
                            }`}
                          >
                            <Eraser
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              {confirmClearLocal
                                ? "Klik Lagi untuk Menghapus"
                                : "Bersihkan Data Lokal"}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Privacy Summary Row */}
                    <div className="p-5 sm:p-6 space-y-3.5">
                      <p className="text-[13.5px] font-semibold text-ui-text">
                        Ringkasan Privasi Craftfolio
                      </p>

                      <dl className="divide-y divide-ui-divider text-[13px]">
                        {PRIVACY_ITEMS.map((item) => (
                          <div
                            key={item.label}
                            className="py-2.5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[148px_1fr] gap-1 sm:gap-4 items-baseline"
                          >
                            <dt className="font-medium text-ui-text">
                              {item.label}
                            </dt>
                            <dd className="text-ui-text-secondary leading-relaxed">
                              {item.detail}
                              {item.code && (
                                <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-ui-panel border border-ui-divider font-mono text-[12px] text-ui-text align-baseline">
                                  {item.code}
                                </span>
                              )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </section>

                {/* Section 4: Danger Zone (Signed-In Only) */}
                {authUser && (
                  <section
                    id="zona-berbahaya"
                    aria-labelledby="settings-danger-heading"
                    className="scroll-mt-22 rounded-2xl bg-ui-card border border-ui-error-border overflow-hidden"
                  >
                    <div className="px-5 sm:px-6 py-4 bg-ui-error-bg/50 border-b border-ui-error-border">
                      <h2
                        id="settings-danger-heading"
                        className="text-[15px] font-semibold tracking-[-0.01em] text-ui-error-text"
                      >
                        Zona Berbahaya
                      </h2>
                      <p className="mt-0.5 text-[13px] text-ui-error-text/90">
                        Penghapusan akun dan seluruh dokumen Cloud secara
                        permanen
                      </p>
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 max-w-lg">
                        <p className="text-[14px] font-medium text-ui-text">
                          Hapus Akun &amp; Data Cloud Permanen
                        </p>
                        <p className="text-[13px] text-ui-text-secondary leading-relaxed">
                          Menghapus akun Firebase Authentication Anda beserta
                          seluruh dokumen CV, metadata workspace, dan riwayat
                          versi di Cloud Firestore tanpa bisa dipulihkan.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeleteDialogOpen(true)}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-ui-error hover:opacity-90 text-white text-[13px] font-medium transition-opacity self-start sm:self-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus Akun Permanen</span>
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </div>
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
