"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Cloud,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  FileJson,
  FileText,
  FileUp,
  History,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  LogOut,
  MoreHorizontal,
  Redo2,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Target,
  Undo2,
  Upload,
} from "lucide-react";
import { useStore } from "zustand";
import { useResumeStore } from "@/store/use-resume-store";
import { BrandLogo } from "@/components/BrandLogo";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";
import { FoldyCoachPopover } from "@/components/mascot/FoldyCoachPopover";
import type { AtsLintReport } from "@/lib/ats-linter";
import type { FoldyMaturityStage, FoldyMood } from "@/lib/foldy-coach";
import { setFoldyVisibility, useFoldyPrefs } from "@/lib/foldy-prefs";
import type {
  DensityPreset,
  FontFamilyPreset,
  SectionKey,
  TemplateId,
} from "@/lib/schemas/resume";
import type { IssueFocusInput } from "@/store/types";

const PdfExportButton = dynamic(
  () =>
    import("@/components/pdf/PdfExportButton").then(
      (mod) => mod.PdfExportButton
    ),
  {
    ssr: false,
    loading: () => (
      <span className="inline-flex items-center h-8 px-3 rounded-md bg-ui-primary text-white text-[12px] font-medium opacity-70">
        Download PDF
      </span>
    ),
  }
);

const TEMPLATE_LABELS: Record<TemplateId, string> = {
  "classic-latex": "Classic Academic",
  "modern-minimal": "Modern Minimalist",
  compact: "Compact",
  executive: "Executive Standard",
};

const FONT_LABELS: Record<FontFamilyPreset, string> = {
  inter: "Inter",
  roboto: "Roboto",
  serif: "Computer Modern (LaTeX)",
  georgia: "Merriweather",
};

const DENSITY_LABELS: Record<DensityPreset, string> = {
  compact: "Compact",
  normal: "Normal",
  relaxed: "Relaxed",
};

type OpenMenu = "layout" | "foldy" | "more" | "user" | null;

interface EditorTopBarProps {
  lintReport: AtsLintReport;
  foldyMood: FoldyMood;
  foldyMaturity: FoldyMaturityStage;
  onJumpToSection: (section: SectionKey | "basics") => void;
  onJumpToIssue?: (issue: IssueFocusInput) => void;
  onOpenAtsModal: () => void;
  onOpenJdModal: () => void;
  onOpenAuthModal: () => void;
  onOpenImportCvModal?: () => void;
  onOpenVersionHistoryModal?: () => void;
}

export function EditorTopBar({
  lintReport,
  foldyMood,
  foldyMaturity,
  onJumpToSection,
  onJumpToIssue,
  onOpenAtsModal,
  onOpenJdModal,
  onOpenAuthModal,
  onOpenImportCvModal,
  onOpenVersionHistoryModal,
}: EditorTopBarProps) {
  const foldyPrefs = useFoldyPrefs();
  const doc = useResumeStore((s) => s.documents[s.activeDocumentId]);
  const saveStatus = useResumeStore((s) => s.saveStatus);
  const authUser = useResumeStore((s) => s.authUser);
  const openAuthModal = useResumeStore((s) => s.openAuthModal);
  const cloudSyncStatus = useResumeStore((s) => s.cloudSyncStatus);
  const cloudSyncError = useResumeStore((s) => s.cloudSyncError);
  const triggerManualSync = useResumeStore((s) => s.triggerManualSync);
  const loadSampleResume = useResumeStore((s) => s.loadSampleResume);
  const clearActiveResume = useResumeStore((s) => s.clearActiveResume);
  const updateConfig = useResumeStore((s) => s.updateConfig);
  const setLanguage = useResumeStore((s) => s.setLanguage);
  const exportResumeJson = useResumeStore((s) => s.exportResumeJson);
  const importResumeJson = useResumeStore((s) => s.importResumeJson);

  const canUndo = useStore(useResumeStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useResumeStore.temporal, (s) => s.futureStates.length > 0);
  const undo = useStore(useResumeStore.temporal, (s) => s.undo);
  const redo = useStore(useResumeStore.temporal, (s) => s.redo);

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  if (!doc) return null;

  const toggleMenu = (target: Exclude<OpenMenu, null>) => {
    setOpenMenu((prev) => (prev === target ? null : target));
  };

  const handleExportJson = () => {
    const json = exportResumeJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]+/g, "_") || "cv"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const handleExportDocx = async () => {
    if (isExportingDocx) return;
    setOpenMenu(null);
    setIsExportingDocx(true);
    try {
      const { downloadResumeDocx } = await import("@/lib/docx-generator");
      await downloadResumeDocx(doc);
    } catch (err) {
      console.error("Failed to generate Word (.docx):", err);
      alert("Gagal membuat file Word (.docx). Silakan coba lagi.");
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importResumeJson(text);
    if (!res.ok) {
      alert(res.error || "Gagal mengimpor file JSON.");
    }
    e.target.value = "";
    setOpenMenu(null);
  };

  const atsDotColor =
    lintReport.summary.fix > 0
      ? "bg-ui-error"
      : lintReport.summary.review > 0
        ? "bg-ui-warning"
        : "bg-ui-success";

  const atsBadgeLabel =
    lintReport.summary.fix > 0
      ? `${lintReport.summary.fix} Fix`
      : lintReport.summary.review > 0
        ? `${lintReport.summary.review} Review`
        : "ATS OK";

  return (
    <header
      ref={headerRef}
      className="h-12 px-2.5 sm:px-4 bg-ui-card border-b border-ui-border flex xl:grid xl:grid-cols-[1fr_auto_1fr] items-center justify-between gap-1.5 sm:gap-2 shrink-0 relative z-[45]"
    >
      {/* Left: Brand + Quiet Save Indicator */}
      <div className="flex items-center gap-2 min-w-0">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <BrandLogo className="h-6 w-auto shrink-0" />
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-ui-text hidden md:inline">
            Craftfolio
          </span>
        </Link>

        {authUser ? (
          <button
            type="button"
            onClick={triggerManualSync}
            className={`hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-ui-subtle text-[11px] transition-colors shrink-0 ${
              cloudSyncStatus === "error"
                ? "text-ui-error font-medium"
                : "text-ui-text-muted hover:text-ui-text"
            }`}
            title={
              cloudSyncError ||
              "Tersinkron otomatis ke Cloud Firestore · Klik untuk sinkronkan ulang"
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                cloudSyncStatus === "error"
                  ? "bg-ui-error"
                  : cloudSyncStatus === "syncing"
                    ? "bg-ui-warning"
                    : "bg-ui-success"
              }`}
            />
            <span>
              {cloudSyncStatus === "error"
                ? "Sync gagal · Coba lagi"
                : cloudSyncStatus === "syncing"
                  ? "Menyinkronkan..."
                  : "Cloud"}
            </span>
          </button>
        ) : (
          <span
            className="hidden xl:inline-flex items-center gap-1.5 pl-1 text-[11px] text-ui-text-muted shrink-0"
            title="Mode Guest: data hanya sementara di tab ini dan akan terhapus saat tab ditutup"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-ui-warning" />
            {saveStatus === "saving" ? "Memproses..." : "Sesi Sementara"}
          </span>
        )}
      </div>

      {/* Center: Single Unified Tool Strip (Tampilan | ATS | JD Match) */}
      <div className="inline-flex items-center bg-ui-subtle p-0.5 rounded-lg border border-ui-border shrink-0">
        {/* Tampilan / Layout Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu("layout")}
            title="Atur Template, Font, Spasi, dan Bahasa CV"
            className={`inline-flex items-center gap-1 sm:gap-1.5 h-7 px-2 sm:px-2.5 rounded-md text-[12px] font-medium transition-colors ${
              openMenu === "layout"
                ? "bg-ui-card text-ui-text shadow-2xs"
                : "text-ui-text-secondary hover:text-ui-text hover:bg-ui-card/60"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tampilan</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {openMenu === "layout" && (
            <div className="fixed inset-x-3 top-13 sm:inset-x-auto sm:top-auto sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-64 bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] p-3 space-y-3 z-50">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-medium text-ui-text-secondary">
                    Template ATS
                  </label>
                  <Link
                    href="/templates"
                    onClick={() => setOpenMenu(null)}
                    className="text-[11px] font-medium text-ui-link hover:underline"
                  >
                    Lihat galeri →
                  </Link>
                </div>
                <select
                  value={doc.config.templateId}
                  onChange={(e) =>
                    updateConfig({ templateId: e.target.value as TemplateId })
                  }
                  aria-label="Pilih Template ATS"
                  className="w-full h-8 px-2 text-[12px] border border-ui-border rounded-md bg-ui-card focus:outline-none focus:ring-1 focus:ring-ui-focus"
                >
                  {Object.entries(TEMPLATE_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-ui-text-secondary mb-1">
                  Kerapatan Spasi
                </label>
                <div className="grid grid-cols-3 gap-1 bg-ui-subtle p-0.5 rounded-md">
                  {(["compact", "normal", "relaxed"] as DensityPreset[]).map(
                    (d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateConfig({ density: d })}
                        className={`py-1 text-[11px] font-medium rounded transition-colors ${
                          doc.config.density === d
                            ? "bg-ui-card text-ui-text shadow-2xs"
                            : "text-ui-text-secondary hover:text-ui-text"
                        }`}
                      >
                        {DENSITY_LABELS[d]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-ui-text-secondary mb-1">
                  Font Dokumen
                </label>
                <select
                  value={doc.config.fontFamily}
                  onChange={(e) =>
                    updateConfig({
                      fontFamily: e.target.value as FontFamilyPreset,
                    })
                  }
                  className="w-full h-8 px-2 text-[12px] border border-ui-border rounded-md bg-ui-card focus:outline-none focus:ring-1 focus:ring-ui-focus"
                >
                  {Object.entries(FONT_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-ui-text-secondary mb-1">
                    Target Halaman
                  </label>
                  <select
                    value={doc.config.targetPages}
                    onChange={(e) =>
                      updateConfig({
                        targetPages: Number(e.target.value) as 1 | 2,
                      })
                    }
                    className="w-full h-8 px-2 text-[12px] border border-ui-border rounded-md bg-ui-card focus:outline-none focus:ring-1 focus:ring-ui-focus"
                  >
                    <option value={1}>1 Halaman</option>
                    <option value={2}>2 Halaman</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ui-text-secondary mb-1">
                    Bahasa CV
                  </label>
                  <select
                    value={doc.language}
                    onChange={(e) =>
                      setLanguage(e.target.value as "id" | "en")
                    }
                    className="w-full h-8 px-2 text-[12px] border border-ui-border rounded-md bg-ui-card focus:outline-none focus:ring-1 focus:ring-ui-focus"
                  >
                    <option value="id">Indonesia</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpenMenu(null)}
                className="w-full h-7 rounded-md bg-ui-primary text-white text-[11.5px] font-medium inline-flex items-center justify-center gap-1 hover:bg-ui-primary-hover"
              >
                <Check className="w-3 h-3" /> Selesai
              </button>
            </div>
          )}
        </div>

        <span className="h-3.5 w-px bg-ui-border mx-0.5" />

        {/* ATS Checker */}
        <button
          type="button"
          onClick={onOpenAtsModal}
          title="Periksa Keterbacaan ATS"
          className="inline-flex items-center gap-1.5 h-7 px-2 sm:px-2.5 rounded-md text-[12px] font-medium text-ui-text-secondary hover:text-ui-text hover:bg-ui-card/60 transition-colors"
        >
          <span className={`w-2 h-2 rounded-full ${atsDotColor}`} />
          <span className="hidden md:inline">{atsBadgeLabel}</span>
          <span className="md:hidden">ATS</span>
        </button>

        <span className="h-3.5 w-px bg-ui-border mx-0.5" />

        {/* JD Matcher */}
        <button
          type="button"
          onClick={onOpenJdModal}
          title="Cocokkan CV dengan Job Description"
          className="inline-flex items-center gap-1.5 h-7 px-2 sm:px-2.5 rounded-md text-[12px] font-medium text-ui-text-secondary hover:text-ui-text hover:bg-ui-card/60 transition-colors"
        >
          <Target className="w-3.5 h-3.5" />
          <span className="hidden md:inline">JD Match</span>
        </button>

        {/* Living Foldy Coach Avatar (Zero Floating Widget — Anchored in Unified Strip) */}
        {foldyPrefs.visibility !== "hidden" && (
          <>
            <span className="h-3.5 w-px bg-ui-border mx-0.5" />
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("foldy")}
                title="Buka Foldy ATS Coach (1 prioritas perbaikan berikutnya)"
                aria-label="Buka Foldy ATS Coach"
                aria-expanded={openMenu === "foldy"}
                className={`inline-flex items-center justify-center gap-1 h-7 px-1.5 sm:px-2 rounded-md text-[12px] font-medium transition-colors ${
                  openMenu === "foldy"
                    ? "bg-ui-card text-ui-text shadow-2xs"
                    : "text-ui-text-secondary hover:text-ui-text hover:bg-ui-card/60"
                }`}
              >
                <FoldyMascot
                  mood={foldyMood}
                  size="xs"
                  engine="ambient"
                  ariaLabel="Foldy ATS Coach"
                />
                <span className="hidden lg:inline text-[11.5px]">Coach</span>
              </button>

              {openMenu === "foldy" && (
                <FoldyCoachPopover
                  doc={doc}
                  report={lintReport}
                  mood={foldyMood}
                  maturity={foldyMaturity}
                  visibility={foldyPrefs.visibility}
                  onJumpToSection={onJumpToSection}
                  onJumpToIssue={onJumpToIssue}
                  onOpenAtsModal={onOpenAtsModal}
                  onOpenJdModal={onOpenJdModal}
                  onClose={() => setOpenMenu(null)}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Right: Overflow Menu + Auth + Primary Download CTA */}
      <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0">
        <span className="hidden sm:inline-flex">
          <ColorSchemeToggle size="sm" />
        </span>
        {/* Overflow Menu (Undo/Redo, Galeri, Backup JSON, Sample, Reset) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu("more")}
            title="Opsi lainnya"
            aria-label="Opsi dokumen lainnya"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors ${
              openMenu === "more"
                ? "bg-ui-subtle text-ui-text"
                : "text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle"
            }`}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {openMenu === "more" && (
            <div
              role="menu"
              aria-label="Opsi dokumen lainnya"
              className="fixed right-2 top-12 mt-1.5 sm:absolute sm:top-auto sm:right-0 w-[268px] max-w-[calc(100vw-1rem)] max-h-[calc(100vh-4.5rem)] overflow-y-auto bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] p-2 z-50 text-[12px]"
            >
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canUndo}
                  onClick={() => {
                    undo();
                    setOpenMenu(null);
                  }}
                  title="Undo (Ctrl+Z)"
                  className="px-2 py-1.5 rounded-lg bg-ui-panel/70 hover:bg-ui-subtle disabled:opacity-40 disabled:hover:bg-ui-panel/70 flex items-center justify-between text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Undo2 className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    Undo
                  </span>
                  <span className="text-[10.5px] text-ui-text-muted">Ctrl+Z</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canRedo}
                  onClick={() => {
                    redo();
                    setOpenMenu(null);
                  }}
                  title="Redo (Ctrl+Y)"
                  className="px-2 py-1.5 rounded-lg bg-ui-panel/70 hover:bg-ui-subtle disabled:opacity-40 disabled:hover:bg-ui-panel/70 flex items-center justify-between text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Redo2 className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    Redo
                  </span>
                  <span className="text-[10.5px] text-ui-text-muted">Ctrl+Y</span>
                </button>
              </div>

              <div className="my-1.5 border-t border-ui-divider" />

              <div>
                <div className="px-2 pb-1 text-[11px] font-medium text-ui-text-muted">
                  Halaman
                </div>
                <div className="space-y-0.5">
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    Dashboard CV Saya
                  </Link>
                  <Link
                    href="/templates"
                    role="menuitem"
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    Galeri Template ATS
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Settings className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    Pengaturan & Privasi
                  </Link>
                </div>
              </div>

              <div className="my-1.5 border-t border-ui-divider" />

              <div>
                <div className="px-2 pb-1 text-[11px] font-medium text-ui-text-muted">
                  Ekspor & berkas
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isExportingDocx}
                    onClick={() => void handleExportDocx()}
                    title="Export Word (.docx)"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle disabled:opacity-50 flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    {isExportingDocx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-ui-text-secondary shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    )}
                    <span className="truncate">
                      {isExportingDocx ? (
                        "Menyiapkan..."
                      ) : (
                        <>
                          Word{" "}
                          <span className="text-[10.5px] text-ui-text-muted">
                            .docx
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      void import("@/lib/pdf-download").then(
                        ({ downloadResumeTex }) => downloadResumeTex(doc)
                      );
                    }}
                    title="Export LaTeX (.tex)"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span className="truncate">
                      LaTeX{" "}
                      <span className="text-[10.5px] text-ui-text-muted">
                        .tex
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportJson}
                    title="Export Backup (.json)"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <FileJson className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span className="truncate">
                      Backup{" "}
                      <span className="text-[10.5px] text-ui-text-muted">
                        .json
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => fileInputRef.current?.click()}
                    title="Import File (.json)"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Upload className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span className="truncate">
                      Import{" "}
                      <span className="text-[10.5px] text-ui-text-muted">
                        .json
                      </span>
                    </span>
                  </button>
                </div>

                {(onOpenVersionHistoryModal || onOpenImportCvModal) && (
                  <div className="mt-1 space-y-0.5">
                    {onOpenImportCvModal && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenImportCvModal();
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                      >
                        <FileUp className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                        Import File CV (PDF / Word)
                      </button>
                    )}
                    {onOpenVersionHistoryModal && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenVersionHistoryModal();
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                      >
                        <History className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                        Riwayat Versi
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="my-1.5 border-t border-ui-divider" />

              <div className="space-y-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setFoldyVisibility(
                      foldyPrefs.visibility === "hidden" ? "full" : "hidden"
                    );
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center justify-between gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                >
                  <span className="inline-flex items-center gap-2">
                    {foldyPrefs.visibility === "hidden" ? (
                      <Eye className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    )}
                    Maskot Foldy
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-ui-subtle text-[10.5px] text-ui-text-secondary">
                    {foldyPrefs.visibility === "hidden" ? "Tersembunyi" : "Aktif"}
                  </span>
                </button>

                <div className="sm:hidden flex items-center justify-between px-2 py-1 rounded-lg">
                  <span className="text-[12px] text-ui-text">Tema Tampilan</span>
                  <ColorSchemeToggle size="sm" />
                </div>

                <div className="pt-1 border-t border-ui-divider grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      loadSampleResume();
                      setOpenMenu(null);
                    }}
                    title="Isi dengan Data Contoh"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span className="truncate">Data Contoh</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      clearActiveResume();
                      setOpenMenu(null);
                    }}
                    title="Kosongkan Form Aktif"
                    aria-label="Kosongkan Form Aktif"
                    className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-error-bg flex items-center gap-1.5 text-ui-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Eraser className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Kosongkan</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {/* Auth / Cloud Profile */}
        {authUser ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("user")}
              title={authUser.email || authUser.displayName || "Akun Cloud"}
              aria-label="Menu Akun Cloud"
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                openMenu === "user"
                  ? "ring-2 ring-ui-focus/35"
                  : "hover:ring-2 hover:ring-ui-border"
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-ui-primary text-white text-[11px] font-semibold inline-flex items-center justify-center uppercase">
                {(authUser.displayName || authUser.email || "U").slice(0, 1)}
              </span>
            </button>

            {openMenu === "user" && (
              <div className="absolute right-0 mt-1.5 w-60 bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] p-2 z-50 text-[12.5px]">
                <div className="px-2 py-1.5 border-b border-ui-divider">
                  <p className="font-medium text-ui-text truncate">
                    {authUser.displayName || "Pengguna Craftfolio"}
                  </p>
                  <p className="text-[11px] text-ui-text-secondary truncate">
                    {authUser.email}
                  </p>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-[10.5px] text-ui-text-secondary">
                    <Cloud className="w-3 h-3 text-ui-link" />
                    <span>
                      {cloudSyncStatus === "syncing"
                        ? "Menyinkronkan ke Firestore..."
                        : cloudSyncStatus === "error"
                          ? "Sinkronisasi gagal"
                          : "Tersinkron ke Cloud Firestore"}
                    </span>
                  </div>
                  {cloudSyncError && (
                    <p className="mt-1 text-[10.5px] text-ui-error leading-snug">
                      {cloudSyncError}
                    </p>
                  )}
                </div>

                <div className="pt-1.5 space-y-0.5">
                  <Link
                    href="/dashboard"
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-ui-subtle flex items-center gap-2 text-ui-text"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-ui-text-secondary" />
                    Dashboard CV Saya
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-ui-subtle flex items-center gap-2 text-ui-text"
                  >
                    <Settings className="w-3.5 h-3.5 text-ui-text-secondary" />
                    Pengaturan & Privasi
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      triggerManualSync();
                      setOpenMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-ui-subtle flex items-center gap-2 text-ui-text"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-ui-text-secondary" />
                    Sinkronkan Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      void import("@/lib/firebase/auth").then(({ logOut }) =>
                        logOut()
                      );
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-ui-error-bg flex items-center gap-2 text-ui-error"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar (Sign Out)
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenAuthModal}
              title="Masuk untuk simpan ke Cloud"
              className="inline-flex items-center h-8 px-2 sm:px-2.5 rounded-md text-[12px] font-medium text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle transition-colors"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => openAuthModal(undefined, "signup")}
              title="Buat akun gratis untuk simpan ke Cloud & fitur AI"
              className="hidden lg:inline-flex items-center h-8 px-2.5 rounded-md bg-ui-card border border-ui-border text-[12px] font-medium text-ui-text hover:bg-ui-subtle transition-colors"
            >
              Daftar
            </button>
          </div>
        )}

        {/* Primary CTA */}
        <PdfExportButton doc={doc} />
      </div>
    </header>
  );
}
