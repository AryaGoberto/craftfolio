"use client";

import { useEffect, useRef, useState } from "react";

interface StatementWord {
  text: string;
  accent?: boolean;
}

const STATEMENT_WORDS: StatementWord[] = [
  { text: "CV" },
  { text: "yang" },
  { text: "baik" },
  { text: "tidak" },
  { text: "butuh" },
  { text: "kotak" },
  { text: "teks" },
  { text: "rumit" },
  { text: "atau" },
  { text: "skor" },
  { text: "ATS" },
  { text: "palsu." },
  { text: "Struktur" },
  { text: "satu", accent: true },
  { text: "kolom,", accent: true },
  { text: "tipografi" },
  { text: "rapat," },
  { text: "dan" },
  { text: "urutan" },
  { text: "baca", accent: true },
  { text: "linear", accent: true },
  { text: "memastikan" },
  { text: "rekruter" },
  { text: "dan" },
  { text: "mesin" },
  { text: "membaca" },
  { text: "hal" },
  { text: "yang" },
  { text: "sama." },
];

const MECHANISM_STEPS = [
  {
    number: "01",
    title: "Isi Master Profile sekali",
    description:
      "Simpan pendidikan, pengalaman, proyek, dan keahlian di satu formulir terstruktur tanpa menggeser margin manual.",
  },
  {
    number: "02",
    title: "Sesuaikan per lowongan",
    description:
      "Nyalakan atau sembunyikan pengalaman dan bullet tertentu untuk tiap posisi tanpa menghapus data asli Anda.",
  },
  {
    number: "03",
    title: "Periksa teks PDF asli",
    description:
      "Lihat hasil ekstraksi biner PDF di ATS X-Ray sebelum mengunduh dokumen A4 dengan teks 100% selectable.",
  },
];

export function WordHighlightMoment() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [litCount, setLitCount] = useState(STATEMENT_WORDS.length);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Progress 0 when section top enters lower 82% of viewport, 1 when top reaches 26%
      const start = vh * 0.82;
      const end = vh * 0.24;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      const count = Math.round(clamped * STATEMENT_WORDS.length);
      setLitCount(count);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateProgress();
      });
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="alur"
      data-moment="word-highlight"
      aria-labelledby="prinsip-heading"
      className="bg-ui-panel min-h-[100svh] flex items-center py-24 sm:py-32"
    >
      <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 space-y-16 sm:space-y-20">
        <div className="max-w-4xl">
          <h2 id="prinsip-heading" className="sr-only">
            Prinsip struktur CV satu kolom dan alur kerja Craftfolio
          </h2>
          <p className="font-display font-normal text-[28px] sm:text-[40px] lg:text-[48px] leading-[1.18] tracking-[-0.03em]">
            {STATEMENT_WORDS.map((word, index) => {
              const isLit = index < litCount;
              const colorClass = isLit
                ? word.accent
                  ? "text-ui-link opacity-100"
                  : "text-ui-text opacity-100"
                : "text-ui-text opacity-25";
              return (
                <span
                  key={`${word.text}-${index}`}
                  className={`transition-[opacity,color] duration-300 ${colorClass}`}
                >
                  {word.text}
                  {index < STATEMENT_WORDS.length - 1 ? " " : ""}
                </span>
              );
            })}
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {MECHANISM_STEPS.map((step) => (
            <li
              key={step.number}
              className="pt-6 border-t border-ui-border space-y-2.5"
            >
              <span className="text-[13px] font-mono font-medium text-ui-link">
                {step.number}
              </span>
              <h3 className="font-display font-medium text-[20px] leading-snug tracking-[-0.015em] text-ui-text">
                {step.title}
              </h3>
              <p className="text-[16px] text-ui-text-secondary leading-[1.6] max-w-[38ch]">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
