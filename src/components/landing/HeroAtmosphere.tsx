import type { ReactNode } from "react";

interface HeroAtmosphereProps {
  children: ReactNode;
}

export function HeroAtmosphere({ children }: HeroAtmosphereProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-[var(--hero-surface,#06140F)] pt-26 sm:pt-32 lg:pt-36 pb-16 sm:pb-24"
      style={{
        backgroundImage:
          "linear-gradient(180deg, #06140F 0%, #0A241B 28%, #113D2F 56%, #18513F 78%, rgba(24, 81, 63, 0) 97%)",
      }}
    >
      {/* Subtle Architectural Paper Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.09] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .35 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Seamless Bottom Transition into #alur (bg-ui-panel) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-b from-transparent via-ui-panel/85 to-ui-panel"
      />

      <div className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-16">
        {children}
      </div>
    </section>
  );
}
