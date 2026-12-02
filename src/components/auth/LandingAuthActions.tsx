"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, LayoutDashboard, LogOut } from "lucide-react";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import type { AuthUserProfile } from "@/lib/firebase/auth";

const AuthModal = dynamic(
  () => import("@/components/auth/AuthModal").then((mod) => mod.AuthModal),
  { ssr: false }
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
      <div className="flex items-center gap-1.5 sm:gap-2">
        {authUser ? (
          <>
            <Link
              href="/dashboard"
              className="taste-nav-link inline-flex items-center gap-1.5 h-8 px-2.5 text-white/80 hover:text-white text-[13.5px] font-medium"
            >
              <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link
              href="/editor"
              className="taste-btn inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-white text-[#0F2D23] text-[13px] font-semibold hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-3.5 h-3.5 taste-arrow" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogOut()}
              title="Keluar (Sign Out)"
              aria-label="Keluar"
              className="inline-flex items-center gap-1 h-8 px-2 rounded-full text-white/75 hover:text-[#FCA5A5] hover:bg-white/10 text-[12.5px] font-medium transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setAuthModalMode("signin")}
              className="taste-nav-link inline-flex items-center h-8 px-2.5 text-white/80 hover:text-white text-[13.5px] font-medium"
            >
              Masuk
            </button>
            <Link
              href="/editor"
              className="taste-btn inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-white text-[#0F2D23] text-[13px] font-semibold hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-3.5 h-3.5 taste-arrow" aria-hidden="true" />
            </Link>
          </>
        )}

        <span
          className="h-4 w-px bg-white/15 mx-0.5"
          aria-hidden="true"
        />

        <div className="[&_button]:text-white/80 [&_button:hover]:text-white [&_button:hover]:bg-white/10">
          <ColorSchemeToggle />
        </div>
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
