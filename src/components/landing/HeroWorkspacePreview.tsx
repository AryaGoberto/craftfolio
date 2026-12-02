"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  LayoutTemplate,
  Pause,
  Play,
  ScanSearch,
  Sliders,
  Target,
} from "lucide-react";

type ShowcaseTab = "master" | "xray" | "jd" | "templates";

const TABS: { id: ShowcaseTab; label: string; icon: typeof Sliders }[] = [
  { id: "master", label: "Master Profile", icon: Sliders },
  { id: "xray", label: "ATS X-Ray", icon: ScanSearch },
  { id: "jd", label: "JD Matcher", icon: Target },
  { id: "templates", label: "4 Template", icon: LayoutTemplate },
];

const ATS_CHECKS = [
  { name: "Alur baca satu kolom linear", status: "Lulus" },
  { name: "Teks PDF 100% selectable (bukan gambar)", status: "Lulus" },
  { name: "Judul bagian standar ATS (Experience, Skills)", status: "Lulus" },
  { name: "Tanpa tabel layout atau grafik batang", status: "Lulus" },
  { name: "Kepadatan pas 1 halaman A4", status: "Lulus" },
];

const MINI_TEMPLATES = [
  {
    name: "Classic Academic",
    tag: "LaTeX · CMU Serif",
    fontClass: "font-[family-name:var(--font-serif-academic)]",
    alignClass: "text-center",
  },
  {
    name: "Modern Minimalist",
    tag: "Inter · Startup",
    fontClass: "font-sans",
    alignClass: "text-left",
  },
  {
    name: "Compact",
    tag: "Inter · 1 Halaman",
    fontClass: "font-sans",
    alignClass: "text-left",
  },
  {
    name: "Executive Standard",
    tag: "Merriweather · Serif",
    fontClass: "font-[family-name:var(--font-merriweather)]",
    alignClass: "text-left",
  },
];

export function HeroWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("master");
  const [showLabItem, setShowLabItem] = useState(false);
  const [autoDemoPaused, setAutoDemoPaused] = useState(false);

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

  // Live gentle storytelling toggle inside Master Profile / JD Matcher
  useEffect(() => {
    if (autoDemoPaused) return;
    if (activeTab !== "master" && activeTab !== "jd") return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setShowLabItem((prev) => !prev);
    }, 3200);

    return () => window.clearInterval(timer);
  }, [activeTab, autoDemoPaused]);

  const handleManualToggle = () => {
    setAutoDemoPaused(true);
    setShowLabItem((v) => !v);
  };

  const handleTabClick = (tabId: ShowcaseTab) => {
    setActiveTab(tabId);
    measureActivePill(tabId);
  };

  return (
    <div id="workspace" className="w-full max-w-[1060px] mx-auto space-y-5">
      {/* tasteskill.dev-style Glass Switcher with REAL Gliding Pill Indicator */}
      <div className="taste-enter-4 flex justify-center">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Pratinjau fitur Craftfolio"
          className="relative inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl bg-[#071A13]/45 border border-white/25 backdrop-blur-xl shadow-[0_8px_28px_-8px_rgba(5,17,12,0.45)]"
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
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabClick(tab.id)}
                className={`relative z-10 inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-xl text-[13.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isActive
                    ? "bg-white sm:bg-transparent text-[#092219] shadow-sm sm:shadow-none"
                    : "text-white/85 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Elevated Showcase Window emerging from the horizon */}
      <div className="taste-enter-media w-full rounded-[22px] border border-ui-border-strong/85 bg-ui-card shadow-[0_32px_90px_-24px_rgba(5,17,12,0.5)] overflow-hidden text-left">
        {/* Top Window Chrome */}
        <div className="h-11 px-4 sm:px-5 bg-ui-panel border-b border-ui-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-ui-border-strong" aria-hidden="true" />
            <span className="ml-2 text-[12.5px] font-mono text-ui-text-secondary truncate">
              craftfolio / editor / CV_Frontend_2026
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ui-subtle border border-ui-border text-[12.5px] font-medium text-ui-text-secondary">
              <span>Classic Academic</span>
              <span className="text-ui-border-strong" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-ui-text">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="taste-pulse-ring absolute inline-flex h-full w-full rounded-full bg-ui-success" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-ui-success" />
                </span>
                ATS OK
              </span>
              <span className="text-ui-border-strong" aria-hidden="true">·</span>
              <span className="font-mono text-ui-text">
                JD {showLabItem ? "9/9" : "8/9"}
              </span>
            </div>

            {(activeTab === "master" || activeTab === "jd") && (
              <button
                type="button"
                onClick={() => setAutoDemoPaused((p) => !p)}
                aria-label={autoDemoPaused ? "Putar pratinjau otomatis" : "Jeda pratinjau otomatis"}
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-ui-border bg-ui-card text-ui-text-secondary hover:text-ui-text hover:border-ui-border-strong transition-colors"
              >
                {autoDemoPaused ? (
                  <Play className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Pause className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Tab Panels */}
        <div key={activeTab} className="taste-panel-in">
          {activeTab === "templates" ? (
            <div className="p-6 sm:p-8 bg-ui-panel grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:min-h-[455px] items-center">
              {MINI_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.name}
                  className="taste-card bg-ui-card border border-ui-border rounded-2xl p-4 space-y-3"
                >
                  <div
                    className={`taste-card-zoom bg-white border border-[#E4E4E7] rounded-xs p-4 space-y-2 ${tpl.fontClass}`}
                    aria-hidden="true"
                  >
                    <div className={tpl.alignClass}>
                      <p className="text-[12.5px] font-bold text-[#09090B]">
                        RAKA PRATAMA
                      </p>
                      <p className="text-[9.5px] text-[#52525B]">
                        Frontend Engineer · Jakarta
                      </p>
                    </div>
                    <div className="border-t border-[#09090B]/30 pt-2 space-y-1.5">
                      <div className="h-1.5 w-14 bg-[#09090B]/70 rounded-xs" />
                      <div className="h-1 w-full bg-[#D4D4D8] rounded-xs" />
                      <div className="h-1 w-5/6 bg-[#D4D4D8] rounded-xs" />
                    </div>
                    <div className="pt-1 space-y-1.5">
                      <div className="h-1.5 w-12 bg-[#09090B]/70 rounded-xs" />
                      <div className="h-1 w-11/12 bg-[#D4D4D8] rounded-xs" />
                    </div>
                  </div>
                  <div>
                    <p className="font-display text-[15px] font-medium text-ui-text">
                      {tpl.name}
                    </p>
                    <p className="text-[12px] font-mono text-ui-text-muted">
                      {tpl.tag}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[455px]">
              {/* Left Interactive Controls */}
              <div className="lg:col-span-5 bg-ui-panel border-b lg:border-b-0 lg:border-r border-ui-border p-5 sm:p-6 flex flex-col justify-between gap-5">
                {activeTab === "master" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Kontrol visibilitas per lamaran
                      </span>
                      <span className="text-[13px] font-mono text-ui-text-muted">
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
                              Frontend Engineer · Jan 2023 – Present
                            </p>
                          </div>
                          <span className="p-1.5 text-ui-text-secondary" aria-hidden="true">
                            <Eye className="w-4 h-4" />
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleManualToggle}
                          className={`w-full text-left flex items-start justify-between gap-3 p-2.5 -mx-2.5 rounded-lg border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                            showLabItem
                              ? "bg-ui-primary-soft/80 border-ui-primary/50"
                              : "bg-ui-subtle/60 border-transparent hover:border-ui-border-strong"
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
                              Asisten Lab Basis Data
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

                    <div className="bg-ui-card border border-ui-border rounded-xl px-4 py-3 flex items-center justify-between">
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
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Checklist 11 aturan deterministik
                      </span>
                      <span className="text-[13px] font-mono text-ui-success-text">
                        Tanpa skor palsu
                      </span>
                    </div>

                    <ul className="divide-y divide-ui-divider bg-ui-card border border-ui-border rounded-xl px-4">
                      {ATS_CHECKS.map((check) => (
                        <li
                          key={check.name}
                          className="py-3 flex items-center justify-between gap-3 text-[13.5px]"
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
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-ui-text-secondary">
                        Pemetaan kata kunci lowongan
                      </span>
                      <span className="text-[13px] font-mono text-ui-text">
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
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[13.5px] text-ui-text-secondary">
                          SQL Optimization — Asisten Lab
                        </span>
                        <button
                          type="button"
                          onClick={handleManualToggle}
                          className="px-3 py-1 rounded-full bg-ui-primary-soft text-ui-primary-soft-text text-[12.5px] font-medium hover:bg-ui-primary hover:text-white transition-colors shrink-0"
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

              {/* Right Panel: Authentic A4 Paper or Animated X-Ray Extraction */}
              <div className="lg:col-span-7 bg-ui-canvas p-5 sm:p-6 flex flex-col justify-between">
                {activeTab === "xray" ? (
                  <div className="relative bg-ui-card border border-ui-border rounded-xl p-5 font-mono text-[12.5px] leading-relaxed text-ui-text space-y-3 overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="taste-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-ui-primary/0 via-ui-primary/25 to-ui-primary/0 border-b-2 border-ui-primary/60"
                    />
                    <p className="text-ui-link">
                      # Urutan baca linear hasil ekstraksi pdfjs-dist
                    </p>
                    <p>
                      RAKA PRATAMA
                      <br />
                      Jakarta, Indonesia | raka.pratama@email.com | linkedin.com/in/rakapratama
                    </p>
                    <p>
                      EXPERIENCE
                      <br />
                      PT Teknologi Nusantara — Jan 2023 – Present
                      <br />
                      Frontend Engineer — Jakarta, Indonesia
                      <br />• Developed real-time analytics dashboards in Next.js and TypeScript, improving page render speed by 40%.
                      <br />• Architected a modular design system with Tailwind CSS adopted across 4 core product squads.
                    </p>
                    {showLabItem && (
                      <p className="text-ui-link">
                        Asisten Lab Basis Data — Aug 2021 – Dec 2022
                        <br />• Mentored 60+ undergraduate students on PostgreSQL indexing and SQL query optimization.
                      </p>
                    )}
                    <p>
                      TECHNICAL SKILLS
                      <br />
                      Languages &amp; Frameworks: TypeScript, React, Next.js, Tailwind CSS, Node.js, PostgreSQL
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-[#E4E4E7] shadow-xs rounded-xs p-5 sm:p-7 font-[family-name:var(--font-serif-academic)] text-[#09090B]">
                    <div className="text-center pb-3 border-b border-[#09090B]/20">
                      <p className="text-xl sm:text-2xl font-bold tracking-wide uppercase leading-none">
                        Raka Pratama
                      </p>
                      <p className="mt-1.5 text-[12px] text-[#27272A]">
                        Jakarta, Indonesia &nbsp;|&nbsp; raka.pratama@email.com &nbsp;|&nbsp; linkedin.com/in/rakapratama
                      </p>
                    </div>

                    <div className="mt-4 space-y-3.5 text-[12.5px] leading-snug">
                      <div>
                        <p className="text-[12px] font-bold uppercase tracking-wider border-b border-[#09090B] pb-0.5">
                          Experience
                        </p>
                        <div className="mt-2 flex items-baseline justify-between gap-2">
                          <span className="font-bold">PT Teknologi Nusantara</span>
                          <span className="text-[12px] italic text-[#27272A] shrink-0">
                            Jan 2023 – Present
                          </span>
                        </div>
                        <p className="italic text-[12px] text-[#27272A]">
                          Frontend Engineer — Jakarta, Indonesia
                        </p>
                        <ul className="mt-1 list-disc pl-4 space-y-1 text-[#18181B]">
                          <li>
                            Developed real-time analytics dashboards in Next.js and TypeScript, improving page render speed by 40%.
                          </li>
                          <li>
                            Architected a modular design system with Tailwind CSS adopted across 4 core product squads.
                          </li>
                        </ul>

                        {showLabItem && (
                          <div className="taste-panel-in mt-3 pt-2 border-t border-dashed border-[#D4D4D8]">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold">Asisten Lab Basis Data</span>
                              <span className="text-[12px] italic text-[#27272A] shrink-0">
                                Aug 2021 – Dec 2022
                              </span>
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-1 text-[#18181B]">
                              <li>
                                Mentored 60+ students on PostgreSQL indexing and SQL query optimization.
                              </li>
                            </ul>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[12px] font-bold uppercase tracking-wider border-b border-[#09090B] pb-0.5">
                          Technical Skills
                        </p>
                        <p className="mt-1.5 text-[#18181B]">
                          <strong className="font-bold">Languages &amp; Frameworks:</strong>{" "}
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
