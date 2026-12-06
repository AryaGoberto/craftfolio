"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, LayoutDashboard, Loader2, LogOut } from "lucide-react";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";
import { LandingMobileNav } from "@/components/landing/LandingMobileNav";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import type { AuthUserProfile } from "@/lib/firebase/auth";

const AuthModal = dynamic(
  () => import("@/components/auth/AuthModal").then((mod) => mod.AuthModal),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-ui-card border border-ui-border text-[13.5px] font-medium text-ui-text shadow-xl">
          <Loader2 className="w-4 h-4 animate-spin text-ui-link" aria-hidden="true" />
          <span>Menyiapkan formulir masuk...</span>
        </div>
      </div>
    ),
  }
);

export function LandingAuthActions() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup" | null>(
    null
  );

  useEffect(() => {
    if (!isFirebaseConfigured()) return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void (async () => {
      try {
        const [{ onAuthStateChanged }, { getFirebaseAuth }, { toAuthUserProfile }] =
          await Promise.all([
            import("firebase/auth"),
            import("@/lib/firebase/config"),
            import("@/lib/firebase/auth"),
          ]);
        if (cancelled) return;
        const auth = getFirebaseAuth();
        if (!auth) return;

        unsubscribe = onAuthStateChanged(auth, (fbUser) => {
          if (!cancelled) {
            setAuthUser(fbUser ? toAuthUserProfile(fbUser) : null);
          }
        });
      } catch {
        // Ignore transient dynamic chunk load failures on landing navbar
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const handleLogOut = async () => {
    const { logOut } = await import("@/lib/firebase/auth");
    await logOut();
  };

  return (
    <>
      <div className="flex items-center gap-2 shrink-0">
        {authUser ? (
          <>
            <Link
              href="/dashboard"
              title="Dashboard"
              aria-label="Dashboard"
              className="taste-nav-link hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 text-white/85 hover:text-white text-[13.5px] font-medium whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <LayoutDashboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Dashboard</span>
            </Link>
            <Link
              href="/editor"
              className="taste-btn inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-full bg-white text-[#0E2B21] text-[13px] font-semibold whitespace-nowrap hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-3.5 h-3.5 taste-arrow shrink-0" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogOut()}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-white/80 hover:text-[#FCA5A5] hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setAuthModalMode("signin")}
              className="taste-nav-link hidden sm:inline-flex items-center h-9 px-2.5 text-white/85 hover:text-white text-[13.5px] font-medium whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Masuk
            </button>
            <Link
              href="/editor"
              className="taste-btn inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-full bg-white text-[#0E2B21] text-[13px] font-semibold whitespace-nowrap hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-3.5 h-3.5 taste-arrow shrink-0" aria-hidden="true" />
            </Link>
          </>
        )}

        <span
          className="hidden sm:block h-4 w-px bg-white/15"
          aria-hidden="true"
        />

        <div className="hidden sm:block [&_button]:text-white/85 [&_button:hover]:text-white [&_button:hover]:bg-white/10">
          <ColorSchemeToggle />
        </div>

        <LandingMobileNav
          isSignedIn={Boolean(authUser)}
          onSignIn={() => setAuthModalMode("signin")}
          onLogOut={() => void handleLogOut()}
        />
      </div>

      {authModalMode !== null && (
        <AuthModal
          open={authModalMode !== null}
          initialMode={authModalMode ?? "signin"}
          onClose={() => setAuthModalMode(null)}
          onAuthSuccess={() => router.push("/dashboard")}
        />
      )}
    </>
  );
}
