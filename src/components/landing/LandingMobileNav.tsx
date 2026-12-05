"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, LogIn, LogOut, Menu, X } from "lucide-react";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";

const NAV_ITEMS = [
  { href: "#workspace", label: "Pratinjau" },
  { href: "#alur", label: "Alur Kerja" },
  { href: "#template", label: "Template" },
  { href: "#perbandingan", label: "Perbandingan" },
];

interface LandingMobileNavProps {
  isSignedIn?: boolean;
  onSignIn?: () => void;
  onLogOut?: () => void;
}

export function LandingMobileNav({
  isSignedIn = false,
  onSignIn,
  onLogOut,
}: LandingMobileNavProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative md:hidden shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="landing-mobile-nav-menu"
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="inline-flex items-center justify-center w-10 h-10 rounded-full text-white/90 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {open ? (
          <X className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Menu className="w-4 h-4" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          id="landing-mobile-nav-menu"
          role="region"
          aria-label="Menu navigasi mobile"
          className="fixed inset-x-3 top-18 z-50 rounded-2xl bg-[var(--hero-glass,#071A13)] border border-white/15 backdrop-blur-xl shadow-2xl p-3 text-white space-y-2"
        >
          <nav aria-label="Tautan bagian halaman" className="grid grid-cols-2 gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="min-h-11 px-3 flex items-center rounded-xl text-[14px] font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="sm:hidden pt-2 border-t border-white/10 space-y-1">
            {isSignedIn ? (
              <div className="grid grid-cols-2 gap-1">
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="min-h-11 px-3 inline-flex items-center gap-2 rounded-xl text-[14px] font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
                {onLogOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onLogOut();
                    }}
                    className="min-h-11 px-3 inline-flex items-center gap-2 rounded-xl text-[14px] font-medium text-[#FCA5A5] hover:bg-white/10 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                )}
              </div>
            ) : (
              onSignIn && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSignIn();
                  }}
                  className="w-full min-h-11 px-3 inline-flex items-center gap-2 rounded-xl text-[14px] font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors text-left"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Masuk / Sinkronisasi Cloud</span>
                </button>
              )
            )}

            <div className="min-h-11 flex items-center justify-between px-3">
              <span className="text-[13.5px] text-white/80">Tema Tampilan</span>
              <div className="[&_button]:text-white/90 [&_button:hover]:text-white [&_button:hover]:bg-white/10">
                <ColorSchemeToggle />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
