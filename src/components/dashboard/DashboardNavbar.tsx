"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  X,
} from "lucide-react";
import type { AuthUserProfile } from "@/lib/firebase/auth";
import type { CloudSyncStatus } from "@/store/types";
import { BrandLogo } from "@/components/BrandLogo";
import { ColorSchemeToggle } from "@/components/ColorSchemeToggle";

interface DashboardNavbarProps {
  authUser: AuthUserProfile | null;
  cloudSyncStatus: CloudSyncStatus;
  cloudSyncError: string | null;
  onTriggerSync: () => void;
  activeHref?: "/dashboard" | "/templates" | "/settings";
}

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/templates", label: "Galeri Template" },
  { href: "/settings", label: "Pengaturan" },
] as const;

export function DashboardNavbar({
  authUser,
  cloudSyncStatus,
  cloudSyncError,
  onTriggerSync,
  activeHref = "/dashboard",
}: DashboardNavbarProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userMenuOpen && !mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(target)
      ) {
        setUserMenuOpen(false);
      }
      if (
        mobileMenuOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuOpen, mobileMenuOpen]);

  const handleLogOut = () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    void import("@/lib/firebase/auth").then(({ logOut }) => logOut());
  };

  const syncLabel =
    cloudSyncStatus === "syncing"
      ? "Menyinkronkan..."
      : cloudSyncStatus === "error"
        ? "Sync gagal · Coba lagi"
        : "Tersinkron";

  const userInitial = (
    authUser?.displayName ||
    authUser?.email ||
    "U"
  )
    .slice(0, 1)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-14 bg-ui-card/92 backdrop-blur-md border-b border-ui-border">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand + Quiet Text Navigation */}
        <div className="flex items-center gap-5 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 py-1 text-ui-text font-display font-medium text-[16px] tracking-tight shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
          >
            <BrandLogo className="h-6 w-auto shrink-0" />
            <span>Craftfolio</span>
          </Link>

          <span
            className="hidden md:block h-4 w-px bg-ui-border shrink-0"
            aria-hidden="true"
          />

          <nav
            aria-label="Navigasi workspace"
            className="hidden md:flex items-center gap-5 text-[13px]"
          >
            {NAV_LINKS.map((item) => {
              const isActive = item.href === activeHref;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`taste-nav-link py-1.5 whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                    isActive
                      ? "text-ui-text font-medium"
                      : "text-ui-text-secondary hover:text-ui-text"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Quiet Sync Status, Single Primary CTA, Account Menu, & Theme */}
        <div className="flex items-center gap-2 shrink-0">
          {authUser && (
            <button
              type="button"
              onClick={onTriggerSync}
              title={
                cloudSyncError ||
                "Klik untuk sinkronkan ulang ke Cloud Firestore"
              }
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                cloudSyncStatus === "error"
                  ? "bg-ui-error-bg border border-ui-error-border text-ui-error-text hover:opacity-90"
                  : "text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle"
              }`}
            >
              {cloudSyncStatus === "error" ? (
                <AlertCircle
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    cloudSyncStatus === "syncing"
                      ? "bg-ui-warning"
                      : "bg-ui-success"
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>{syncLabel}</span>
              <RefreshCw
                className={`w-3 h-3 text-ui-text-muted ${
                  cloudSyncStatus === "syncing" ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          )}

          <Link
            href="/editor"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-[12.5px] font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
          >
            <span>Buka Editor</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          {/* Desktop Account Dropdown */}
          {authUser && (
            <div ref={userMenuRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label="Menu akun pengguna"
                title={authUser.email || authUser.displayName || "Akun"}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus ${
                  userMenuOpen
                    ? "ring-2 ring-ui-focus/35"
                    : "hover:ring-2 hover:ring-ui-border-strong"
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-ui-primary-soft border border-ui-border text-ui-primary-soft-text text-[12px] font-semibold inline-flex items-center justify-center">
                  {userInitial}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 bg-ui-card border border-ui-border rounded-xl shadow-[0_12px_28px_-8px_rgba(24,25,23,0.14)] p-1.5 z-50 text-[12.5px]"
                >
                  <div className="px-2.5 py-2 border-b border-ui-divider">
                    <p className="font-medium text-ui-text truncate">
                      {authUser.displayName || "Pengguna Craftfolio"}
                    </p>
                    {authUser.email && (
                      <p className="text-[11px] text-ui-text-secondary truncate mt-0.5">
                        {authUser.email}
                      </p>
                    )}
                  </div>

                  <div className="pt-1 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onTriggerSync();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors"
                    >
                      <RefreshCw
                        className="w-3.5 h-3.5 text-ui-text-secondary"
                        aria-hidden="true"
                      />
                      <span>Sinkronkan Sekarang</span>
                    </button>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors"
                    >
                      <Settings
                        className="w-3.5 h-3.5 text-ui-text-secondary"
                        aria-hidden="true"
                      />
                      <span>Pengaturan &amp; Privasi</span>
                    </Link>

                    <div className="my-1 border-t border-ui-divider" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogOut}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-ui-error-bg flex items-center gap-2 text-ui-error transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Keluar (Sign Out)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Desktop Theme Toggle */}
          <div className="hidden md:flex items-center gap-1.5">
            <span className="h-4 w-px bg-ui-border" aria-hidden="true" />
            <ColorSchemeToggle size="md" />
          </div>

          {/* Mobile Hamburger Menu */}
          <div ref={mobileMenuRef} className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="dashboard-mobile-nav"
              aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-ui-border bg-ui-panel hover:bg-ui-subtle text-ui-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {mobileMenuOpen && (
              <div
                id="dashboard-mobile-nav"
                role="region"
                aria-label="Menu navigasi mobile"
                className="fixed inset-x-4 top-16 z-50 bg-ui-card border border-ui-border rounded-xl shadow-[0_14px_32px_-8px_rgba(24,25,23,0.16)] p-2 space-y-1 text-[13px]"
              >
                {authUser && (
                  <div className="px-3 py-2 border-b border-ui-divider mb-1">
                    <p className="font-medium text-ui-text truncate">
                      {authUser.displayName || "Pengguna Craftfolio"}
                    </p>
                    {authUser.email && (
                      <p className="text-[11.5px] text-ui-text-secondary truncate">
                        {authUser.email}
                      </p>
                    )}
                  </div>
                )}

                <nav aria-label="Tautan halaman" className="space-y-0.5">
                  {NAV_LINKS.map((item) => {
                    const isActive = item.href === activeHref;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`min-h-10 px-3 flex items-center justify-between rounded-lg transition-colors ${
                          isActive
                            ? "bg-ui-primary-soft text-ui-primary-soft-text font-medium"
                            : "text-ui-text hover:bg-ui-subtle"
                        }`}
                      >
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                {authUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onTriggerSync();
                    }}
                    className="w-full min-h-10 px-3 flex items-center justify-between rounded-lg text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          cloudSyncStatus === "error"
                            ? "bg-ui-error"
                            : cloudSyncStatus === "syncing"
                              ? "bg-ui-warning"
                              : "bg-ui-success"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{syncLabel}</span>
                    </span>
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        cloudSyncStatus === "syncing" ? "animate-spin" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}

                <div className="min-h-10 px-3 flex items-center justify-between border-t border-ui-divider pt-1.5 mt-1">
                  <span className="text-[12.5px] text-ui-text-secondary">
                    Tema Tampilan
                  </span>
                  <ColorSchemeToggle size="sm" />
                </div>

                {authUser && (
                  <button
                    type="button"
                    onClick={handleLogOut}
                    className="w-full min-h-10 px-3 flex items-center gap-2 rounded-lg text-ui-error hover:bg-ui-error-bg transition-colors text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Keluar (Sign Out)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
