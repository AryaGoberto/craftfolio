"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import type { FoldyMood } from "@/lib/foldy-coach";
import { setFoldyVisibility, useFoldyPrefs } from "@/lib/foldy-prefs";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";

interface ReactionItem {
  mood: FoldyMood;
  message: string;
}

const HERO_REACTIONS: ReactionItem[] = [
  {
    mood: "happy",
    message: "Format satu kolom lurus, teks PDF bisa diblok dan disalin.",
  },
  {
    mood: "crafty",
    message: "Sembunyikan pengalaman yang tidak relevan tanpa menghapus aslinya.",
  },
  {
    mood: "eureka",
    message: "Cek kecocokan kata kunci lowongan langsung di browser.",
  },
  {
    mood: "cursor",
    message: "Draf otomatis tersimpan di browser; simpan ke Cloud kalau mau.",
  },
];

export function LandingFoldyHero() {
  const prefs = useFoldyPrefs();
  const [reactionIdx, setReactionIdx] = useState(0);
  const [ctaHovered, setCtaHovered] = useState(false);

  const activeReaction = HERO_REACTIONS[reactionIdx];
  const displayMood: FoldyMood = ctaHovered ? "wink" : activeReaction.mood;

  const cycleReaction = () => {
    setReactionIdx((prev) => (prev + 1) % HERO_REACTIONS.length);
  };

  return (
    <div className="taste-enter-3 mt-7 sm:mt-8 flex flex-col items-center gap-4">
      {/* Primary CTA leads cleanly; Foldy tip sits beside it without out-massing the primary action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-[480px] sm:max-w-none sm:w-auto">
        <Link
          href="/editor"
          onMouseEnter={() => setCtaHovered(true)}
          onMouseLeave={() => setCtaHovered(false)}
          onFocus={() => setCtaHovered(true)}
          onBlur={() => setCtaHovered(false)}
          className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-white text-[#0E2B21] text-[15.5px] font-semibold whitespace-nowrap shrink-0 shadow-[0_12px_28px_-10px_rgba(6,15,11,0.45)] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span>Mulai Buat CV</span>
          <ArrowRight className="w-4 h-4 taste-arrow" aria-hidden="true" />
        </Link>

        {prefs.visibility === "hidden" ? (
          <button
            type="button"
            onClick={() => setFoldyVisibility("full")}
            className="inline-flex items-center justify-center gap-2.5 h-12 px-5 rounded-full bg-[var(--hero-pill,rgba(11,28,22,0.86))] border border-white/15 text-white/90 text-[13.5px] font-medium backdrop-blur-md hover:bg-[#0B1C16] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Eye className="w-4 h-4 text-[var(--hero-accent,#6EE7B7)]" aria-hidden="true" />
            <span>Tampilkan Foldy</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={cycleReaction}
            className="group inline-flex items-center justify-start gap-2.5 min-h-12 py-2 sm:py-0 sm:h-12 pl-2.5 pr-4 rounded-full bg-[var(--hero-pill,rgba(11,28,22,0.86))] border border-white/15 text-left backdrop-blur-md hover:bg-[#0B1C16] hover:border-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <FoldyMascot
                mood={displayMood}
                size="xs"
                engine="ambient"
                showShadow={false}
                ariaLabel=""
              />
            </span>
            <span
              aria-live="polite"
              className="text-[13px] text-[#E6F7EF] leading-snug"
            >
              {activeReaction.message}
            </span>
            <span className="text-[11.5px] font-mono text-white/70 shrink-0 tabular-nums">
              {reactionIdx + 1}/{HERO_REACTIONS.length}
            </span>
            <span className="sr-only">, lihat tips berikutnya</span>
          </button>
        )}
      </div>

      {/* Permanent, untruncated trust & capability reassurance */}
      <p className="text-[13px] text-white/80 leading-relaxed max-w-[60ch] text-pretty">
        Gratis dan bisa langsung dipakai tanpa akun. Mendukung impor PDF/DOCX, bahasa Indonesia &amp; Inggris, serta ekspor ke PDF, DOCX, .tex, dan JSON.
      </p>
    </div>
  );
}
