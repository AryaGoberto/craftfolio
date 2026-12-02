"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, Sparkles } from "lucide-react";
import type { FoldyMood } from "@/lib/foldy-coach";
import { setFoldyVisibility, useFoldyPrefs } from "@/lib/foldy-prefs";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";

interface ReactionItem {
  mood: FoldyMood;
  message: string;
}

const HERO_REACTIONS: ReactionItem[] = [
  {
    mood: "cursor",
    message: "1 kolom linear · teks PDF 100% selectable · gratis tanpa login",
  },
  {
    mood: "crafty",
    message: "Sembunyikan item per lowongan tanpa hapus Master Profile",
  },
  {
    mood: "eureka",
    message: "Cocokkan kata kunci Job Description langsung di browser",
  },
  {
    mood: "happy",
    message: "Auto-save lokal & sinkronisasi Cloud Firestore opsional",
  },
];

export function LandingFoldyHero() {
  const prefs = useFoldyPrefs();
  const [reactionIdx, setReactionIdx] = useState(0);
  const [ctaHovered, setCtaHovered] = useState(false);

  const activeReaction = HERO_REACTIONS[reactionIdx];
  const displayMood: FoldyMood = ctaHovered ? "wink" : activeReaction.mood;
  const displayMessage = ctaHovered
    ? "Langsung masuk editor — tanpa wajib buat akun"
    : activeReaction.message;

  const cycleReaction = () => {
    setReactionIdx((prev) => (prev + 1) % HERO_REACTIONS.length);
  };

  return (
    <div className="taste-enter-3 mt-8 flex flex-col items-center gap-4">
      {/* Dual Action Row (tasteskill.dev style: dark frosted status/mascot pill + crisp bright primary CTA) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
        {prefs.visibility === "hidden" ? (
          <button
            type="button"
            onClick={() => setFoldyVisibility("full")}
            className="inline-flex items-center justify-center gap-2.5 h-12 px-5 rounded-xl bg-[#0B1C16]/80 border border-white/15 text-white/90 text-[13.5px] font-mono backdrop-blur-md hover:bg-[#0B1C16]/95 transition-colors"
          >
            <Eye className="w-4 h-4 text-[#7ED9B7]" aria-hidden="true" />
            <span>Tampilkan Foldy · ATS Coach</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={cycleReaction}
            className="group inline-flex items-center justify-center sm:justify-start gap-3 h-12 pl-2 pr-4 rounded-xl bg-[#0B1C16]/80 border border-white/15 text-left backdrop-blur-md hover:bg-[#0B1C16]/95 hover:border-white/25 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Klik Foldy untuk melihat ringkasan fitur"
          >
            <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <FoldyMascot
                mood={displayMood}
                size="xs"
                engine={prefs.visibility === "quiet" ? "ambient" : "interactive"}
                showShadow={false}
                ariaLabel="Maskot Foldy"
              />
            </span>
            <span className="text-[13px] font-mono text-[#D6F5E8] truncate max-w-[300px] sm:max-w-[340px]">
              {displayMessage}
            </span>
            <Sparkles
              className="w-3.5 h-3.5 text-[#7ED9B7] opacity-75 group-hover:opacity-100 shrink-0"
              aria-hidden="true"
            />
          </button>
        )}

        <Link
          href="/editor"
          onMouseEnter={() => setCtaHovered(true)}
          onMouseLeave={() => setCtaHovered(false)}
          onFocus={() => setCtaHovered(true)}
          onBlur={() => setCtaHovered(false)}
          className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white text-[#0E2B21] text-[15px] font-semibold shadow-[0_12px_28px_-10px_rgba(6,15,11,0.45)] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span>Buka Editor</span>
          <ArrowRight className="w-4 h-4 taste-arrow" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
