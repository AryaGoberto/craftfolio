"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";
import { CvDocumentCard } from "@/components/dashboard/CvDocumentCard";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import {
  DashboardAuthPrompt,
  DashboardEmptyFilterState,
  DashboardEmptyState,
  DashboardSkeletonGrid,
} from "@/components/dashboard/DashboardStates";
import {
  filterAndSortDashboardDocs,
  getCvCompletionStatus,
  type DashboardSortBy,
  type DashboardStatusFilter,
} from "@/lib/dashboard-utils";
import {
  buildDashboardGreeting,
  MATURITY_LABELS,
  resolveMaturityStage,
} from "@/lib/foldy-coach";
import { setFoldyVisibility, useFoldyPrefs } from "@/lib/foldy-prefs";
import { translateAndDuplicateDocument } from "@/lib/ai/translate-client";
import type { AppLanguage } from "@/lib/i18n";
import { syncFileOrder, useResumeStore } from "@/store/use-resume-store";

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

const CvImportModal = dynamic(
  () =>
    import("@/components/editor/CvImportModal").then(
      (mod) => mod.CvImportModal
    ),
  { ssr: false }
);

export default function DashboardPage() {
  const router = useRouter();
  const hasHydrated = useResumeStore((s) => s.hasHydrated);
  const authUser = useResumeStore((s) => s.authUser);
  const authLoading = useResumeStore((s) => s.authLoading);
  const cloudSyncStatus = useResumeStore((s) => s.cloudSyncStatus);
  const cloudSyncError = useResumeStore((s) => s.cloudSyncError);
  const triggerManualSync = useResumeStore((s) => s.triggerManualSync);
  const documents = useResumeStore((s) => s.documents);
  const fileOrder = useResumeStore((s) => s.fileOrder);
  const openTab = useResumeStore((s) => s.openTab);
  const createDocument = useResumeStore((s) => s.createDocument);
  const duplicateDocument = useResumeStore((s) => s.duplicateDocument);
  const renameDocument = useResumeStore((s) => s.renameDocument);
  const deleteDocument = useResumeStore((s) => s.deleteDocument);
  const exportResumeJson = useResumeStore((s) => s.exportResumeJson);
  const authModalOpen = useResumeStore((s) => s.authModalOpen);
  const authModalMode = useResumeStore((s) => s.authModalMode);
  const authModalReason = useResumeStore((s) => s.authModalReason);
  const openAuthModal = useResumeStore((s) => s.openAuthModal);
  const closeAuthModal = useResumeStore((s) => s.closeAuthModal);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<DashboardStatusFilter>("all");
  const [sortBy, setSortBy] = useState<DashboardSortBy>("updatedAt");
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [translatingDocId, setTranslatingDocId] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const foldyPrefs = useFoldyPrefs();

  const allDocs = useMemo(() => {
    const orderedIds = syncFileOrder(fileOrder, documents);
    return orderedIds.map((id) => documents[id]).filter(Boolean);
  }, [fileOrder, documents]);

  const foldyMaturity = useMemo(
    () => resolveMaturityStage(foldyPrefs, allDocs),
    [foldyPrefs, allDocs]
  );

  const foldyGreeting = useMemo(
    () =>
      buildDashboardGreeting(
        allDocs,
        foldyMaturity,
        cloudSyncStatus === "syncing"
      ),
    [allDocs, foldyMaturity, cloudSyncStatus]
  );

  const counts = useMemo(() => {
    let ready = 0;
    let draft = 0;
    for (const d of allDocs) {
      if (getCvCompletionStatus(d) === "ready") ready += 1;
      else draft += 1;
    }
    return { total: allDocs.length, ready, draft };
  }, [allDocs]);

  const visibleDocs = useMemo(
    () =>
      filterAndSortDashboardDocs(allDocs, {
        query,
        statusFilter,
        sortBy,
      }),
    [allDocs, query, statusFilter, sortBy]
  );

  const handleOpenInEditor = (id: string) => {
    openTab(id);
    router.push("/editor");
  };

  const handleTranslateCardDoc = async (
    targetDoc: (typeof allDocs)[number],
    targetLang: AppLanguage
  ) => {
    if (translatingDocId) return;
    setTranslateError(null);
    setTranslatingDocId(targetDoc.id);
    const res = await translateAndDuplicateDocument(targetDoc, targetLang);
    setTranslatingDocId(null);
    if (!res.ok) {
      if (res.needsAuth) {
        openAuthModal(res.error);
      } else {
        setTranslateError(res.error);
      }
    }
  };

  const handleCreateNewCv = () => {
    createDocument(`CV Baru ${allDocs.length + 1}`);
    router.push("/editor");
  };

  const handleExportJson = (id: string, title: string) => {
    const json = exportResumeJson(id);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9_-]+/g, "_") || "cv"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-ui-canvas text-ui-text font-[family-name:var(--font-landing)] overflow-x-clip">
      {/* Always mount CloudSyncManager so Firebase session & Firestore stay synced */}
      <CloudSyncManager />

      <DashboardNavbar
        authUser={authUser}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        onTriggerSync={triggerManualSync}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {!hasHydrated || authLoading ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-3.5 w-32 bg-ui-subtle rounded animate-pulse" />
              <div className="h-8 w-56 bg-ui-subtle rounded animate-pulse" />
            </div>
            <DashboardSkeletonGrid />
          </div>
        ) : !authUser ? (
          <DashboardAuthPrompt
            onOpenAuth={(mode) => openAuthModal(undefined, mode)}
          />
        ) : (
          <div className="space-y-6">
            {cloudSyncStatus === "error" && (
              <div
                role="alert"
                className="rounded-xl bg-ui-error-bg border border-ui-error-border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-ui-error-text"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertCircle
                    className="w-4 h-4 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="text-[12.5px] min-w-0">
                    <p className="font-semibold">
                      Sinkronisasi Cloud Firestore gagal
                    </p>
                    <p className="mt-0.5 opacity-95 break-words">
                      {cloudSyncError ||
                        "Terjadi kendala saat menyinkronkan data dengan Cloud Firestore."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={triggerManualSync}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-ui-card border border-ui-error-border text-[12px] font-medium text-ui-error-text hover:bg-ui-subtle transition-colors shrink-0 self-start sm:self-center"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Coba Sinkronkan Lagi
                </button>
              </div>
            )}

            {/* Dashboard Editorial Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-ui-text-secondary">
                  <span className="truncate">
                    {authUser.displayName || authUser.email}
                  </span>
                  {allDocs.length > 0 && (
                    <>
                      <span className="text-ui-border-strong" aria-hidden="true">·</span>
                      <span className="font-mono text-[11.5px] text-ui-text-muted tabular-nums">
                        {counts.total} CV ({counts.ready} siap, {counts.draft} draf)
                      </span>
                    </>
                  )}
                </div>
                <h1 className="mt-1 font-display font-medium text-[28px] sm:text-[34px] leading-[1.12] tracking-[-0.03em] text-ui-text">
                  Dokumen CV Saya
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-card border border-ui-border hover:border-ui-border-strong hover:bg-ui-subtle text-[13px] font-medium text-ui-text transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-ui-text-secondary" aria-hidden="true" />
                  <span>Import File</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateNewCv}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-white text-[13px] font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Buat CV Baru</span>
                </button>
              </div>
            </div>

            {allDocs.length === 0 ? (
              <DashboardEmptyState
                onCreateNew={handleCreateNewCv}
                onOpenImport={() => setImportModalOpen(true)}
              />
            ) : (
              <>
                {/* Contextual Foldy Progress Strip */}
                {foldyPrefs.visibility === "hidden" ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setFoldyVisibility("full")}
                      className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-ui-border bg-ui-card text-[11.5px] font-medium text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Tampilkan Foldy
                    </button>
                  </div>
                ) : (
                  <div className="bg-ui-panel border border-ui-border rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-ui-card border border-ui-divider flex items-center justify-center shrink-0">
                        <FoldyMascot
                          mood={foldyGreeting.mood}
                          size="sm"
                          engine="ambient"
                          interactiveClick
                          ariaLabel="Ringkasan progres CV dari Foldy"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13.5px] font-medium text-ui-text">
                            {foldyGreeting.headline}
                          </p>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ui-link">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            {MATURITY_LABELS[foldyMaturity]}
                          </span>
                        </div>
                        <p className="text-[12.5px] text-ui-text-secondary mt-0.5 leading-snug">
                          {foldyGreeting.subtext}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFoldyVisibility("hidden")}
                      title="Sembunyikan maskot Foldy"
                      className="self-end sm:self-center inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11.5px] text-ui-text-muted hover:text-ui-text hover:bg-ui-subtle transition-colors shrink-0"
                    >
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sembunyikan</span>
                    </button>
                  </div>
                )}

                {/* Editorial Underline Filter Tabs + Compact Search & Sort */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:border-b md:border-ui-border md:pb-3">
                  <div
                    role="group"
                    aria-label="Filter status dokumen CV"
                    className="flex items-center gap-5 border-b border-ui-border md:border-b-0"
                  >
                    {(
                      [
                        { id: "all", label: "Semua", count: counts.total },
                        { id: "ready", label: "Siap", count: counts.ready },
                        { id: "draft", label: "Draf", count: counts.draft },
                      ] as const
                    ).map((tab) => {
                      const active = statusFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStatusFilter(tab.id)}
                          className={`relative inline-flex items-center gap-1.5 pb-2.5 -mb-px md:pb-3 md:-mb-[13px] text-[13px] font-medium border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                            active
                              ? "border-ui-primary text-ui-text"
                              : "border-transparent text-ui-text-secondary hover:text-ui-text"
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`font-mono text-[11.5px] tabular-nums ${
                              active ? "text-ui-link" : "text-ui-text-muted"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 flex-1 md:max-w-[420px]">
                    <div className="relative flex-1">
                      <Search
                        className="w-3.5 h-3.5 text-ui-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari judul CV atau posisi..."
                        aria-label="Cari dokumen CV"
                        className="w-full h-9 pl-8.5 pr-8 text-[12.5px] text-ui-text placeholder:text-ui-text-placeholder bg-ui-card border border-ui-border hover:border-ui-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-ui-focus/20 focus:border-ui-primary transition-colors"
                      />
                      {query.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setQuery("")}
                          aria-label="Hapus pencarian"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-md text-ui-text-muted hover:text-ui-text hover:bg-ui-subtle transition-colors"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="relative shrink-0">
                      <ArrowUpDown
                        className="w-3.5 h-3.5 text-ui-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(e.target.value as DashboardSortBy)
                        }
                        aria-label="Urutkan dokumen CV"
                        className="appearance-none h-9 pl-8 pr-7.5 text-[12.5px] font-medium text-ui-text bg-ui-card border border-ui-border hover:border-ui-border-strong rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-ui-focus/20 focus:border-ui-primary transition-colors"
                      >
                        <option value="updatedAt">Terbaru Diubah</option>
                        <option value="title">Nama (A–Z)</option>
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-ui-text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>

                {/* CV Cards Grid */}
                {translateError && (
                  <div
                    role="alert"
                    className="px-4 py-3 rounded-xl bg-ui-error-bg border border-ui-error-border text-[12.5px] text-ui-error-text flex items-center justify-between gap-2"
                  >
                    <span>{translateError}</span>
                    <button
                      type="button"
                      onClick={() => setTranslateError(null)}
                      className="text-[11.5px] font-medium underline shrink-0"
                    >
                      Tutup
                    </button>
                  </div>
                )}

                {visibleDocs.length === 0 ? (
                  <DashboardEmptyFilterState
                    onReset={() => {
                      setQuery("");
                      setStatusFilter("all");
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleDocs.map((item) => (
                      <CvDocumentCard
                        key={item.id}
                        doc={item}
                        canDelete={Boolean(authUser) || allDocs.length > 1}
                        isTranslating={translatingDocId === item.id}
                        onOpenEditor={() => handleOpenInEditor(item.id)}
                        onRename={(newTitle) => renameDocument(item.id, newTitle)}
                        onDuplicate={() => duplicateDocument(item.id)}
                        onTranslate={(lang) =>
                          void handleTranslateCardDoc(item, lang)
                        }
                        onExportJson={() => handleExportJson(item.id, item.title)}
                        onDelete={() => deleteDocument(item.id)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {authModalOpen && (
        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
          reason={authModalReason ?? undefined}
        />
      )}

      {importModalOpen && (
        <CvImportModal
          open={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          onImported={() => router.push("/editor")}
        />
      )}
    </div>
  );
}
