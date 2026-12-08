"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Eye } from "lucide-react";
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
    message: "Sembunyikan pengalaman tanpa menghapusnya..",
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

const HERO_MASCOT_VARS = {
  "--foldy-body": "#34D399",
  "--foldy-flap": "#10B981",
  "--foldy-shadow": "rgba(4, 15, 11, 0.55)",
} as CSSProperties;

const TIP_ROTATE_INTERVAL_MS = 4500;

export function LandingFoldyHero() {
  const prefs = useFoldyPrefs();
  const [reactionIdx, setReactionIdx] = useState(0);
  const [hasRotated, setHasRotated] = useState(false);
  const [manualAdvance, setManualAdvance] = useState(false);
  const [ctaHovered, setCtaHovered] = useState(false);
  const [tipPaused, setTipPaused] = useState(false);

  const activeReaction = HERO_REACTIONS[reactionIdx];
  const displayMood: FoldyMood = ctaHovered ? "wink" : activeReaction.mood;

  useEffect(() => {
    if (prefs.visibility === "hidden" || tipPaused) return;
    const timer = window.setTimeout(() => {
      setManualAdvance(false);
      setHasRotated(true);
      setReactionIdx((prev) => (prev + 1) % HERO_REACTIONS.length);
    }, TIP_ROTATE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [prefs.visibility, tipPaused, reactionIdx]);

  const cycleReaction = () => {
    setManualAdvance(true);
    setHasRotated(true);
    setReactionIdx((prev) => (prev + 1) % HERO_REACTIONS.length);
  };

  return (
    <div className="taste-enter-3 mt-7 sm:mt-8 flex flex-col items-center gap-3.5">
      {/* Single-Row CTA + Companion Foldy Note */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-[480px] sm:max-w-none sm:w-auto">
        <Link
          href="/editor"
          onMouseEnter={() => setCtaHovered(true)}
          onMouseLeave={() => setCtaHovered(false)}
          onFocus={() => setCtaHovered(true)}
          onBlur={() => setCtaHovered(false)}
          className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 w-full max-w-[300px] sm:w-auto sm:max-w-none rounded-full bg-white text-[#0E2B21] text-[15.5px] font-semibold whitespace-nowrap shrink-0 shadow-[0_14px_32px_-12px_rgba(4,14,10,0.55)] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span>Mulai Buat CV</span>
          <ArrowRight className="w-4 h-4 taste-arrow" aria-hidden="true" />
        </Link>

        <span
          aria-hidden="true"
          className="hidden sm:block h-7 w-px bg-white/15 shrink-0"
        />

        {prefs.visibility === "hidden" ? (
          <button
            type="button"
            onClick={() => setFoldyVisibility("full")}
            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-xl bg-white/[0.06] border border-white/14 text-white/85 text-[12.5px] font-medium hover:bg-white/[0.1] hover:border-white/24 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shrink-0"
          >
            <Eye className="w-3.5 h-3.5 text-[#6EE7B7]" aria-hidden="true" />
            <span>Tampilkan Foldy</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2.5 max-w-full sm:max-w-[540px]">
            <div
              className="shrink-0"
              style={HERO_MASCOT_VARS}
              aria-hidden="true"
            >
              <FoldyMascot
                mood={displayMood}
                size="sm"
                engine="ambient"
                showShadow={false}
                ariaLabel=""
              />
            </div>

            <button
              type="button"
              onClick={cycleReaction}
              onMouseEnter={() => setTipPaused(true)}
              onMouseLeave={() => setTipPaused(false)}
              onFocus={() => setTipPaused(true)}
              onBlur={() => setTipPaused(false)}
              className="group inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 hover:border-[#6EE7B7]/35 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span
                key={reactionIdx}
                aria-live={manualAdvance ? "polite" : "off"}
                className={`text-[12.5px] text-[#ECFDF5]/95 leading-snug ${
                  hasRotated ? "taste-tip-swap" : ""
                }`}
              >
                {activeReaction.message}
              </span>

              <span className="inline-flex items-center gap-1 shrink-0">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  {HERO_REACTIONS.map((item, idx) => (
                    <span
                      key={item.mood}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        idx === reactionIdx
                          ? "w-3 bg-[#6EE7B7]"
                          : "w-1.5 bg-white/25"
                      }`}
                    />
                  ))}
                </span>
                <ChevronRight
                  className="w-3.5 h-3.5 text-[#6EE7B7]/85 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>
              <span className="sr-only">
                Tips {reactionIdx + 1} dari {HERO_REACTIONS.length}, klik untuk melihat tips berikutnya
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Permanent, untruncated trust & capability reassurance */}
      <p className="text-[13px] text-white/78 leading-relaxed max-w-[60ch] text-pretty">
        Gratis dan bisa langsung dipakai tanpa akun. Mendukung impor PDF/DOCX, bahasa Indonesia &amp; Inggris, serta ekspor ke PDF, DOCX, .tex, dan JSON.
      </p>
    </div>
  );
}
