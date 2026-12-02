import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingAuthActions } from "@/components/auth/LandingAuthActions";
import { HeroAtmosphere } from "@/components/landing/HeroAtmosphere";
import { LandingFoldyHero } from "@/components/landing/LandingFoldyHero";
import { HeroWorkspacePreview } from "@/components/landing/HeroWorkspacePreview";
import { WordHighlightMoment } from "@/components/landing/WordHighlightMoment";
import { TemplateStripSection } from "@/components/landing/TemplateStripSection";
import { ComparisonAndCtaSection } from "@/components/landing/ComparisonAndCtaSection";

/*
 * Plan (kind: software, inspired by tasteskill.dev luminous horizon + floating frosted glass pill nav)
 * Typography: Funnel Display (headings), Geist (landing UI), Geist Mono (badges/commands)
 * Palette: Warm Forest Sage (#06140F -> #165B48 -> #34B884 -> ui-canvas, Light & Dark Mode) + Paper Isolation Rule (#FFFFFF CV paper)
 */
export default function Home() {
  return (
    <div className="min-h-screen bg-ui-canvas text-ui-text font-[family-name:var(--font-landing)] overflow-x-clip">
      {/* Floating Frosted Glass Pill Header (inline Tailwind utilities guarantee crisp glass contrast) */}
      <header className="fixed top-3.5 sm:top-5 inset-x-0 z-40 px-4 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto max-w-[920px] mx-auto h-12 sm:h-13 px-3 sm:px-4 rounded-2xl bg-[#071A13]/80 border border-white/15 backdrop-blur-xl shadow-[0_14px_36px_-10px_rgba(4,12,9,0.55),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-between gap-3">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-[#092219] focus:text-[14px] focus:font-semibold"
          >
            Lewati ke konten utama
          </a>

          <Link
            href="/"
            className="flex items-center gap-2 text-white font-display font-medium text-[16px] tracking-tight shrink-0"
          >
            <BrandLogo className="h-5 w-auto text-[#6EE7B7] shrink-0" />
            <span>Craftfolio</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-white/80"
          >
            <a href="#workspace" className="taste-nav-link hover:text-white">
              Editor
            </a>
            <a href="#alur" className="taste-nav-link hover:text-white">
              Alur
            </a>
            <a href="#template" className="taste-nav-link hover:text-white">
              Template
            </a>
            <a href="#perbandingan" className="taste-nav-link hover:text-white">
              Perbandingan
            </a>
          </nav>

          <LandingAuthActions />
        </div>
      </header>

      <main id="main-content">
        {/* Screen 1: Luminous Warm Forest Sage Horizon Hero + Interactive Showcase */}
        <HeroAtmosphere>
          <div className="max-w-4xl mx-auto text-center">
            <h1
              id="hero-heading"
              className="taste-enter-1 font-display font-medium text-[36px] sm:text-[54px] lg:text-[66px] leading-[1.03] tracking-[-0.035em] text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.22)]"
            >
              Pembuat CV ATS sekelas LaTeX
              <span className="block">untuk pelamar kerja</span>
            </h1>

            <p className="taste-enter-2 mt-5 text-[16px] sm:text-[18.5px] text-white/88 leading-[1.6] max-w-[52ch] mx-auto">
              Isi formulir terstruktur di Master Profile sekali saja, sesuaikan poin per lowongan, lalu unduh PDF satu kolom tanpa menulis kode LaTeX.
            </p>

            <LandingFoldyHero />
          </div>

          <div className="mt-12 sm:mt-14">
            <HeroWorkspacePreview />
          </div>
        </HeroAtmosphere>

        {/* Screen 2: Dealt Scroll Moment (word-highlight) + 3-Step Mechanism */}
        <WordHighlightMoment />

        {/* Screen 3: 4 Curated ATS Templates */}
        <TemplateStripSection />

        {/* Screen 4 & 5: Honest Comparison Table + Combined Close & Footer */}
        <ComparisonAndCtaSection />
      </main>
    </div>
  );
}
