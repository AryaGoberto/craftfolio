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
 * Surface Mode: Persuade — Calm Editorial Warm Forest Sage
 * Typography: Funnel Display (headings), Inter (body/UI), Geist Mono (data/X-Ray), CMU Serif / Merriweather (CV specimens)
 * Palette: Warm Forest Sage (#06140F hero frame -> #FAF9F5 / #F5F4EF Light & #171A17 / #111311 Dark) + Paper Isolation Rule (#FFFFFF CV paper)
 */
export default function Home() {
  return (
    <div className="min-h-screen bg-ui-canvas text-ui-text font-[family-name:var(--font-landing)] overflow-x-clip">
      {/* Floating Frosted Glass Pill Header */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto max-w-[940px] mx-auto min-h-13 py-1.5 px-3 sm:px-4 rounded-2xl bg-[var(--hero-glass,rgba(7,26,19,0.84))] border border-white/15 backdrop-blur-xl shadow-[0_14px_32px_-12px_rgba(4,12,9,0.5)] flex items-center justify-between gap-2 sm:gap-3">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-[#092219] focus:text-[14px] focus:font-semibold"
          >
            Lewati ke konten utama
          </a>

          <Link
            href="/"
            className="flex items-center gap-2 py-1.5 text-white font-display font-medium text-[15.5px] sm:text-[16px] tracking-tight shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <BrandLogo className="h-5 w-auto [--foldy-body:#6EE7B7] [--foldy-flap:#34D399] shrink-0" />
            <span>Craftfolio</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-[13.5px] font-medium text-white/85 shrink-0"
          >
            <a
              href="#workspace"
              className="taste-nav-link py-2 hover:text-white whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Pratinjau
            </a>
            <a
              href="#alur"
              className="taste-nav-link py-2 hover:text-white whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Alur Kerja
            </a>
            <a
              href="#template"
              className="taste-nav-link py-2 hover:text-white whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Template
            </a>
            <a
              href="#perbandingan"
              className="taste-nav-link py-2 hover:text-white whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Perbandingan
            </a>
          </nav>

          <LandingAuthActions />
        </div>
      </header>

      <main id="main-content">
        {/* Screen 1: Calm Forest Sage Editorial Hero + Interactive A4 Specimen */}
        <HeroAtmosphere>
          <div className="max-w-3xl mx-auto text-center">
            <h1
              id="hero-heading"
              className="taste-enter-1 font-display font-medium text-[32px] sm:text-[48px] lg:text-[58px] leading-[1.07] tracking-[-0.032em] text-white text-balance max-w-[18ch] mx-auto"
            >
              Pembuat CV ATS sekelas LaTeX untuk pelamar kerja
            </h1>

            <p className="taste-enter-2 mt-4 sm:mt-5 text-[15.5px] sm:text-[18px] text-white/88 leading-[1.6] max-w-[56ch] mx-auto text-pretty">
              Isi Master Profile sekali saja, impor CV lama dari PDF/DOCX jika sudah ada, sesuaikan untuk lowongan Bahasa Indonesia maupun Inggris, lalu unduh PDF satu kolom tanpa menulis kode LaTeX.
            </p>

            <LandingFoldyHero />
          </div>

          <div className="mt-10 sm:mt-14">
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
