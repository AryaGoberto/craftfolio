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
    title: "Periksa urutan teks PDF asli",
    description:
      "Periksa urutan teks asli dari file PDF Anda di ATS X-Ray sebelum mengunduh dokumen A4 yang 100% bisa diblok dan disalin.",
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
      className="bg-ui-panel scroll-mt-24 py-16 sm:py-24 lg:py-28"
    >
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-16 space-y-12 sm:space-y-16">
        <div className="max-w-4xl">
          <h2 id="prinsip-heading" className="sr-only">
            Prinsip struktur CV satu kolom dan alur kerja Craftfolio
          </h2>
          <p className="font-display font-normal text-[26px] sm:text-[38px] lg:text-[46px] leading-[1.2] sm:leading-[1.18] tracking-[-0.03em] text-pretty">
            {STATEMENT_WORDS.map((word, index) => {
              const isLit = index < litCount;
              const colorClass = isLit
                ? word.accent
                  ? "text-ui-link"
                  : "text-ui-text"
                : "text-ui-text-muted";
              return (
                <span
                  key={`${word.text}-${index}`}
                  className={`transition-colors duration-300 ${colorClass}`}
                >
                  {word.text}
                  {index < STATEMENT_WORDS.length - 1 ? " " : ""}
                </span>
              );
            })}
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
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
