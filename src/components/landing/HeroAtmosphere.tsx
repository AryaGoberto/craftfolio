"use client";

import type { ReactNode } from "react";
import { useRef, useState } from "react";

interface HeroAtmosphereProps {
  children: ReactNode;
}

export function HeroAtmosphere({ children }: HeroAtmosphereProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null
  );

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointerPos({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointerPos(null)}
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-[#06140F] pt-28 sm:pt-36 pb-16 sm:pb-24"
      style={{
        backgroundImage: [
          "radial-gradient(88% 44% at 50% 62%, rgba(74, 227, 168, 0.72) 0%, rgba(36, 180, 126, 0.36) 44%, rgba(22, 91, 72, 0.08) 76%, transparent 100%)",
          "radial-gradient(65% 35% at 50% 66%, rgba(167, 243, 208, 0.52) 0%, transparent 72%)",
          "linear-gradient(180deg, #05110C 0%, #092219 22%, #114434 42%, #1A7154 58%, #34B884 72%, #8CE7C0 84%, rgba(140, 231, 192, 0) 97%)",
        ].join(", "),
      }}
    >
      {/* Living Atmospheric Orbs & Horizon Light Sweep */}
      <div
        aria-hidden="true"
        className="taste-orb-a pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[440px] rounded-full bg-[#34D399]/25 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="taste-orb-b pointer-events-none absolute top-[26%] left-1/2 -translate-x-1/2 w-[1120px] h-[400px] rounded-full bg-[#6EE7B7]/30 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="taste-horizon-sweep pointer-events-none absolute top-[46%] left-1/2 -translate-x-1/2 w-[1200px] h-[220px] rounded-full bg-[#A7F3D0]/30 blur-[90px]"
      />

      {/* Pointer-Tracked Horizon Spotlight */}
      {pointerPos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[540px] h-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 transition-opacity duration-300"
          style={{
            left: `${pointerPos.x}px`,
            top: `${pointerPos.y}px`,
            background:
              "radial-gradient(circle, rgba(167, 243, 208, 0.34) 0%, rgba(52, 211, 153, 0.14) 40%, transparent 72%)",
          }}
        />
      )}

      {/* Subtle SVG Film Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .35 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Seamless Bottom Transition into Theme Canvas (Light #F5F4EF or Dark #111311) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent via-ui-canvas/85 to-ui-canvas"
      />

      <div className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-10 lg:px-16">
        {children}
      </div>
    </section>
  );
}
