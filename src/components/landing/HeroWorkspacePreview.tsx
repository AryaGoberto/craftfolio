"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  LayoutTemplate,
  ScanSearch,
  Sliders,
  Target,
} from "lucide-react";

type ShowcaseTab = "master" | "xray" | "jd" | "templates";
type PreviewLang = "en" | "id";
type PreviewTemplateId = "classic" | "modern" | "compact" | "executive";

const TABS: { id: ShowcaseTab; label: string; icon: typeof Sliders }[] = [
  { id: "master", label: "Master Profile", icon: Sliders },
  { id: "xray", label: "ATS X-Ray", icon: ScanSearch },
  { id: "jd", label: "JD Matcher", icon: Target },
  { id: "templates", label: "4 Template", icon: LayoutTemplate },
];

const ATS_CHECKS = [
  { name: "Alur baca satu kolom linear", status: "Lulus" },
  { name: "Teks PDF 100% bisa disalin (bukan gambar)", status: "Lulus" },
  { name: "Judul bagian standar ATS (Experience, Skills)", status: "Lulus" },
  { name: "Tanpa tabel layout atau grafik batang", status: "Lulus" },
  { name: "Kepadatan pas 1 halaman A4", status: "Lulus" },
];

const MINI_TEMPLATES: {
  id: PreviewTemplateId;
  name: string;
  tag: string;
  fontClass: string;
  alignClass: string;
  headline: string;
  sectionOne: string;
  roleLine: string;
  extraLine?: string;
}[] = [
  {
    id: "classic",
    name: "Classic Academic",
    tag: "LaTeX · CMU Serif",
    fontClass: "font-[family-name:var(--font-serif-academic)]",
    alignClass: "text-center",
    headline: "Jakarta · raka@email.com",
    sectionOne: "EXPERIENCE",
    roleLine: "PT Teknologi Nusantara — Frontend",
  },
  {
    id: "modern",
    name: "Modern Minimalist",
    tag: "Inter · Startup",
    fontClass: "font-sans",
    alignClass: "text-left",
    headline: "Frontend Engineer · Jakarta",
    sectionOne: "Work Experience",
    roleLine: "PT Teknologi Nusantara · 2023–Now",
  },
  {
    id: "compact",
    name: "Compact",
    tag: "Inter · 1 Halaman",
    fontClass: "font-sans",
    alignClass: "text-left",
    headline: "Jakarta | raka@email.com | github.com/raka",
    sectionOne: "EXPERIENCE & PROJECTS",
    roleLine: "PT Teknologi Nusantara (2023–Now)",
    extraLine: "Skills: TypeScript, React, Next.js, SQL",
  },
  {
    id: "executive",
    name: "Executive Standard",
    tag: "Merriweather · Serif",
    fontClass: "font-[family-name:var(--font-merriweather)]",
    alignClass: "text-left",
    headline: "Senior Frontend Engineer",
    sectionOne: "Professional Summary",
    roleLine: "Memimpin arsitektur antarmuka 4 produk inti.",
  },
];

const SAMPLE_COPY: Record<
  PreviewLang,
  {
    expHeading: string;
    skillsHeading: string;
    skillsLabel: string;
    primaryRole: string;
    primaryDate: string;
    primaryBullets: [string, string];
    labTitle: string;
    labDate: string;
    labBullet: string;
  }
> = {
  en: {
    expHeading: "Experience",
    skillsHeading: "Technical Skills",
    skillsLabel: "Languages & Frameworks:",
    primaryRole: "Frontend Engineer — Jakarta, Indonesia",
    primaryDate: "Jan 2023 – Present",
    primaryBullets: [
      "Built real-time analytics dashboards in Next.js and TypeScript, improving page render speed by 40%.",
      "Architected a modular design system with Tailwind CSS adopted across 4 core product teams.",
    ],
    labTitle: "Database Lab Assistant",
    labDate: "Aug 2021 – Dec 2022",
    labBullet:
      "Mentored 60+ undergraduate students on PostgreSQL indexing and SQL query optimization.",
  },
  id: {
    expHeading: "Pengalaman Kerja",
    skillsHeading: "Keahlian Teknis",
    skillsLabel: "Bahasa & Framework:",
    primaryRole: "Frontend Engineer — Jakarta, Indonesia",
    primaryDate: "Jan 2023 – Sekarang",
    primaryBullets: [
      "Membangun dashboard analitik real-time dengan Next.js dan TypeScript, mempercepat render halaman sebesar 40%.",
      "Menyusun sistem komponen modular berbasis Tailwind CSS yang dipakai oleh 4 tim produk inti.",
    ],
    labTitle: "Asisten Lab Basis Data",
    labDate: "Agu 2021 – Des 2022",
    labBullet:
      "Membimbing 60+ mahasiswa dalam optimasi kueri SQL dan pengindeksan basis data PostgreSQL.",
  },
};

export function HeroWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("master");
  const [showLabItem, setShowLabItem] = useState(false);
  const [cvLang, setCvLang] = useState<PreviewLang>("id");
  const [activeTemplate, setActiveTemplate] =
    useState<PreviewTemplateId>("classic");

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<ShowcaseTab, HTMLButtonElement | null>>({
    master: null,
    xray: null,
    jd: null,
    templates: null,
  });
  const [pillRect, setPillRect] = useState<{ left: number; width: number } | null>(
    null
  );

  const measureActivePill = useCallback((tabId: ShowcaseTab) => {
    const container = tabListRef.current;
    const btn = tabRefs.current[tabId];
    if (!container || !btn) return;
    setPillRect({
      left: btn.offsetLeft,
      width: btn.offsetWidth,
    });
  }, []);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => measureActivePill(activeTab));
    const onResize = () => measureActivePill(activeTab);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [activeTab, measureActivePill]);

  const selectTab = (tabId: ShowcaseTab, shouldFocus = false) => {
    setActiveTab(tabId);
    measureActivePill(tabId);
    if (shouldFocus) {
      tabRefs.current[tabId]?.focus();
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TABS.findIndex((tab) => tab.id === activeTab);
    if (currentIndex < 0) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab(TABS[(currentIndex + 1) % TABS.length].id, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab(TABS[(currentIndex - 1 + TABS.length) % TABS.length].id, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(TABS[0].id, true);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(TABS[TABS.length - 1].id, true);
    }
  };

  const copy = SAMPLE_COPY[cvLang];
  const activeTemplateObj =
    MINI_TEMPLATES.find((t) => t.id === activeTemplate) ?? MINI_TEMPLATES[0];

  const xrayLines = [
    "RAKA PRATAMA — Jakarta, Indonesia | raka.pratama@email.com | linkedin.com/in/rakapratama",
    `${copy.expHeading.toUpperCase()} — PT Teknologi Nusantara (${copy.primaryDate})`,
    `• ${copy.primaryBullets[0]}`,
    ...(showLabItem
      ? [`${copy.labTitle} (${copy.labDate}) — ${copy.labBullet}`]
      : []),
    `${copy.skillsHeading.toUpperCase()} — TypeScript, React, Next.js, Tailwind CSS, Node.js, PostgreSQL`,
  ];

  return (
    <div
      id="workspace"
      className="scroll-mt-24 w-full max-w-[1060px] mx-auto space-y-5"
    >
      {/* Accessible Glass Switcher with High-Contrast Pill */}
      <div className="taste-enter-4 flex justify-center">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Pratinjau fitur Craftfolio"
          onKeyDown={handleTabKeyDown}
          className="relative grid grid-cols-2 sm:inline-flex sm:flex-nowrap items-center justify-center gap-1 p-1.5 rounded-2xl w-full max-w-[400px] sm:w-auto sm:max-w-none bg-[var(--hero-glass,rgba(7,26,19,0.84))] border border-white/20 backdrop-blur-xl shadow-[0_8px_24px_-8px_rgba(5,17,12,0.45)]"
        >
          {pillRect && (
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-1.5 bottom-1.5 left-0 rounded-xl bg-white shadow-sm pointer-events-none transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateX(${pillRect.left}px)`,
                width: `${pillRect.width}px`,
              }}
            />
          )}

          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`showcase-tab-${tab.id}`}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`showcase-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 min-h-10 px-3 sm:px-4 rounded-xl text-[13px] sm:text-[13.5px] font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isActive
                    ? "bg-white sm:bg-transparent text-[#092219] shadow-sm sm:shadow-none"
                    : "text-white/90 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Elevated Showcase Window */}
      <div className="taste-enter-media w-full rounded-2xl sm:rounded-[22px] border border-ui-border-strong/85 bg-ui-card shadow-[0_28px_72px_-24px_rgba(5,17,12,0.42)] overflow-hidden text-left">
        {/* Top Window Chrome */}
        <div className="min-h-12 py-1.5 px-3 sm:px-5 bg-ui-panel border-b border-ui-border flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong shrink-0" aria-hidden="true" />
            <span className="ml-1.5 sm:ml-2 text-[12px] sm:text-[12.5px] font-mono text-ui-text-secondary truncate">
              craftfolio / editor / CV_Frontend_2026
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Real ID | EN Language Toggle demonstrating bilingual support */}
            <div
              role="group"
              aria-label="Bahasa pratinjau CV"
              className="inline-flex items-center p-0.5 rounded-full bg-ui-subtle border border-ui-border text-[11.5px] font-mono"
            >
              <button
                type="button"
                aria-pressed={cvLang === "id"}
                onClick={() => setCvLang("id")}
                className={`min-h-7 px-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ui-focus ${
                  cvLang === "id"
                    ? "bg-ui-card text-ui-text shadow-xs"
                    : "text-ui-text-secondary hover:text-ui-text"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                aria-pressed={cvLang === "en"}
                onClick={() => setCvLang("en")}
                className={`min-h-7 px-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ui-focus ${
                  cvLang === "en"
                    ? "bg-ui-card text-ui-text shadow-xs"
                    : "text-ui-text-secondary hover:text-ui-text"
                }`}
              >
                EN
              </button>
            </div>

            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ui-subtle border border-ui-border text-[12.5px] font-medium text-ui-text-secondary">
              <span>{activeTemplateObj.name}</span>
              <span className="text-ui-border-strong" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-ui-text">
                <span className="inline-flex rounded-full h-2 w-2 bg-ui-success" aria-hidden="true" />
                ATS OK
              </span>
              <span className="text-ui-border-strong" aria-hidden="true">·</span>
              <span className="font-mono text-ui-text tabular-nums">
                JD {showLabItem ? "9/9" : "8/9"}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Tab Panel */}
        <div
          key={activeTab}
          id={`showcase-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`showcase-tab-${activeTab}`}
          tabIndex={0}
          className="taste-panel-in focus-visible:outline-none"
        >
          {activeTab === "templates" ? (
            <div className="p-4 sm:p-6 lg:p-8 bg-ui-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13.5px] text-ui-text-secondary">
                  Klik salah satu template untuk langsung menerapkannya pada pratinjau CV di tab Master Profile.
                </p>
                <span className="text-[12.5px] font-mono text-ui-text-muted">
                  Aktif: {activeTemplateObj.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
                {MINI_TEMPLATES.map((tpl) => {
                  const isSelected = activeTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setActiveTemplate(tpl.id);
                        selectTab("master");
                      }}
                      className={`taste-card text-left bg-ui-card border rounded-2xl p-4 space-y-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                        isSelected ? "border-ui-primary ring-1 ring-ui-primary/25" : "border-ui-border"
                      }`}
                    >
                      {/* Authentic Micro-Typeset Paper Specimen (Paper Isolation Rule) */}
                      <div
                        className={`taste-card-zoom bg-white border border-[#E4E4E7] rounded-xs p-3.5 text-[#09090B] ${tpl.fontClass} ${
                          tpl.id === "compact" ? "space-y-1.5" : "space-y-2"
                        }`}
                        aria-hidden="true"
                      >
                        <div className={tpl.alignClass}>
                          <p
                            className={`font-bold tracking-tight leading-tight ${
                              tpl.id === "executive" ? "text-[13px]" : "text-[12px]"
                            }`}
                          >
                            RAKA PRATAMA
                          </p>
                          <p
                            className={`text-[9.5px] leading-snug ${
                              tpl.id === "executive"
                                ? "font-semibold text-[#18181B]"
                                : "text-[#52525B]"
                            }`}
                          >
                            {tpl.headline}
                          </p>
                        </div>
                        <div className="border-t border-[#09090B]/30 pt-1.5 space-y-1">
                          <p className="text-[8.5px] font-bold uppercase tracking-wider text-[#09090B]">
                            {tpl.sectionOne}
                          </p>
                          <p className="text-[9px] text-[#27272A] leading-snug">
                            {tpl.roleLine}
                          </p>
                          {tpl.extraLine && (
                            <p className="text-[8.5px] text-[#52525B] leading-snug">
                              {tpl.extraLine}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-[15px] font-medium text-ui-text">
                            {tpl.name}
                          </p>
                          <p className="text-[12px] font-mono text-ui-text-muted">
                            {tpl.tag}
                          </p>
                        </div>
                        {isSelected && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-ui-primary-soft text-ui-primary-soft-text shrink-0">
                            Aktif
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[455px]">
              {/* Left Interactive Controls */}
              <div className="lg:col-span-5 bg-ui-panel border-b lg:border-b-0 lg:border-r border-ui-border p-4 sm:p-6 flex flex-col justify-between gap-5">
                {activeTab === "master" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Kontrol visibilitas per lamaran
                      </span>
                      <span className="text-[13px] font-mono text-ui-text-muted tabular-nums">
                        {showLabItem ? "2 item aktif" : "1 item aktif"}
                      </span>
                    </div>

                    <div className="bg-ui-card border border-ui-border rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <GripVertical className="w-4 h-4 text-ui-text-muted" aria-hidden="true" />
                          <span className="text-[14px] font-medium text-ui-text">
                            Pengalaman Kerja
                          </span>
                        </div>
                        <span className="text-[13px] text-ui-success-text font-medium">
                          Tampil
                        </span>
                      </div>

                      <div className="space-y-2.5 pl-3 border-l-2 border-ui-border">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-ui-text">
                              PT Teknologi Nusantara
                            </p>
                            <p className="text-[13px] text-ui-text-secondary">
                              Frontend Engineer · {copy.primaryDate}
                            </p>
                          </div>
                          <span className="p-1.5 text-ui-text-secondary" aria-hidden="true">
                            <Eye className="w-4 h-4" />
                          </span>
                        </div>

                        <button
                          type="button"
                          aria-pressed={showLabItem}
                          onClick={() => setShowLabItem((v) => !v)}
                          className={`w-full min-h-11 text-left flex items-start justify-between gap-3 p-2.5 rounded-lg border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                            showLabItem
                              ? "bg-ui-primary-soft/80 border-ui-primary/50"
                              : "bg-ui-subtle/60 border-ui-border hover:border-ui-border-strong"
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-[14px] font-medium transition-colors ${
                                showLabItem
                                  ? "text-ui-text"
                                  : "text-ui-text-secondary line-through"
                              }`}
                            >
                              {copy.labTitle}
                            </p>
                            <p className="text-[13px] text-ui-text-secondary">
                              {showLabItem
                                ? "Tampil di CV — klik untuk sembunyikan"
                                : "Tersembunyi — klik untuk tampilkan di CV"}
                            </p>
                          </div>
                          <span className="p-1 text-ui-link shrink-0" aria-hidden="true">
                            {showLabItem ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-ui-card border border-ui-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-ui-link" aria-hidden="true" />
                        <span className="text-[14px] font-medium text-ui-text">
                          Keahlian Teknis
                        </span>
                      </div>
                      <span className="text-[13px] text-ui-text-secondary">
                        6 teknologi aktif
                      </span>
                    </div>
                  </div>
                )}

                {activeTab === "xray" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Checklist 11 aturan struktur ATS
                      </span>
                      <span className="text-[13px] font-mono text-ui-success-text">
                        Tanpa skor palsu
                      </span>
                    </div>

                    <ul className="divide-y divide-ui-divider bg-ui-card border border-ui-border rounded-xl px-4">
                      {ATS_CHECKS.map((check) => (
                        <li
                          key={check.name}
                          className="py-2.5 sm:py-3 flex items-center justify-between gap-3 text-[13px] sm:text-[13.5px]"
                        >
                          <span className="text-ui-text">{check.name}</span>
                          <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ui-success-text shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {check.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeTab === "jd" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Pemetaan kata kunci lowongan
                      </span>
                      <span className="text-[13px] font-mono text-ui-text tabular-nums">
                        {showLabItem ? "9/9 cocok" : "8/9 cocok"}
                      </span>
                    </div>

                    <div className="bg-ui-card border border-ui-border rounded-xl p-4 space-y-3">
                      <p className="text-[13px] font-medium text-ui-text">
                        Kata kunci aktif di CV ini
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {["TypeScript", "React", "Next.js", "Tailwind CSS", "PostgreSQL", "WCAG"].map(
                          (kw) => (
                            <span
                              key={kw}
                              className="px-2.5 py-1 rounded-full bg-ui-success-bg text-ui-success-text text-[12.5px] font-medium"
                            >
                              {kw}
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    <div className="bg-ui-card border border-ui-border rounded-xl p-4 space-y-2.5">
                      <p className="text-[13px] font-medium text-ui-text">
                        Ditemukan di Master Profile (tersembunyi)
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                        <span className="text-[13.5px] text-ui-text-secondary">
                          SQL Optimization — {copy.labTitle}
                        </span>
                        <button
                          type="button"
                          aria-pressed={showLabItem}
                          aria-label={
                            showLabItem
                              ? `Sembunyikan ${copy.labTitle} dari CV`
                              : `Tampilkan ${copy.labTitle} di CV`
                          }
                          onClick={() => setShowLabItem((v) => !v)}
                          className="min-h-9 px-3.5 py-1.5 rounded-full bg-ui-primary-soft text-ui-primary-soft-text text-[12.5px] font-medium hover:bg-ui-primary hover:text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                        >
                          {showLabItem ? "Sembunyikan" : "Tampilkan"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-[12.5px] font-mono text-ui-text-muted pt-3 border-t border-ui-divider">
                  A4 · 210 × 297 mm · Diproses 100% di browser
                </p>
              </div>

              {/* Right Panel: Authentic A4 Paper or Utilitarian Linear X-Ray */}
              <div className="lg:col-span-7 bg-ui-canvas p-4 sm:p-6 flex flex-col justify-between">
                {activeTab === "xray" ? (
                  <div className="bg-ui-card border border-ui-border rounded-xl p-4 sm:p-5 font-mono text-[12px] sm:text-[12.5px] leading-relaxed text-ui-text space-y-3 break-words">
                    <p className="text-ui-link font-medium">
                      # Urutan baca linear dari file PDF asli (ATS X-Ray)
                    </p>
                    <ol className="space-y-2.5">
                      {xrayLines.map((line, idx) => (
                        <li
                          key={`${idx}-${line.slice(0, 16)}`}
                          className="flex items-start gap-3"
                        >
                          <span
                            className="text-[11px] text-ui-text-muted tabular-nums select-none pt-0.5 shrink-0"
                            aria-hidden="true"
                          >
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : (
                  <div
                    className={`bg-white border border-[#E4E4E7] shadow-xs rounded-xs text-[#09090B] ${
                      activeTemplateObj.fontClass
                    } ${activeTemplate === "compact" ? "p-4 sm:p-5" : "p-4 sm:p-7"}`}
                  >
                    <div
                      className={`${activeTemplateObj.alignClass} pb-3 border-b border-[#09090B]/20`}
                    >
                      <p className="text-xl sm:text-2xl font-bold tracking-wide uppercase leading-none">
                        Raka Pratama
                      </p>
                      {activeTemplate === "executive" && (
                        <p className="mt-1 text-[13px] font-semibold text-[#18181B]">
                          Senior Frontend Engineer
                        </p>
                      )}
                      <p className="mt-1.5 text-[12px] text-[#27272A] break-words">
                        Jakarta, Indonesia &nbsp;|&nbsp; raka.pratama@email.com &nbsp;|&nbsp; linkedin.com/in/rakapratama
                      </p>
                    </div>

                    <div
                      className={`mt-4 text-[12.5px] leading-snug ${
                        activeTemplate === "compact" ? "space-y-2.5" : "space-y-3.5"
                      }`}
                    >
                      <div>
                        <p className="text-[12px] font-bold uppercase tracking-wider border-b border-[#09090B] pb-0.5">
                          {copy.expHeading}
                        </p>
                        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <span className="font-bold">PT Teknologi Nusantara</span>
                          <span className="text-[12px] italic text-[#27272A] shrink-0">
                            {copy.primaryDate}
                          </span>
                        </div>
                        <p className="italic text-[12px] text-[#27272A]">
                          {copy.primaryRole}
                        </p>
                        <ul className="mt-1 list-disc pl-4 space-y-1 text-[#18181B]">
                          <li>{copy.primaryBullets[0]}</li>
                          <li>{copy.primaryBullets[1]}</li>
                        </ul>

                        {showLabItem && (
                          <div className="taste-panel-in mt-3 pt-2 border-t border-dashed border-[#D4D4D8]">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                              <span className="font-bold">{copy.labTitle}</span>
                              <span className="text-[12px] italic text-[#27272A] shrink-0">
                                {copy.labDate}
                              </span>
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-1 text-[#18181B]">
                              <li>{copy.labBullet}</li>
                            </ul>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[12px] font-bold uppercase tracking-wider border-b border-[#09090B] pb-0.5">
                          {copy.skillsHeading}
                        </p>
                        <p className="mt-1.5 text-[#18181B]">
                          <strong className="font-bold">{copy.skillsLabel}</strong>{" "}
                          TypeScript, React, Next.js, Tailwind CSS, Node.js, PostgreSQL
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
