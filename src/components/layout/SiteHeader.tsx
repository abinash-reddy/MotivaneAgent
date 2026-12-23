"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { MotivaneLogo } from "@/components/brand/MotivaneLogo";
import { cn } from "@/lib/utils";

const PRIMARY_LINKS = [
  { href: "/discover", label: "Discover" },
  { href: "/cars", label: "Cars" },
  { href: "/compare", label: "Compare" },
  { href: "/ownership", label: "Ownership cost" },
];

const WORKSPACE_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/fuel", label: "Fuel guide" },
  { href: "/saved", label: "Saved cars" },
  { href: "/history", label: "History" },
  { href: "/assistant", label: "Assistant" },
  { href: "/checklist", label: "Checklist" },
  { href: "/settings", label: "Settings" },
];

interface SiteHeaderProps {
  theme?: "night" | "day";
}

export function SiteHeader({ theme = "day" }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const isNight = theme === "night";

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-colors",
        isNight
          ? "bg-night/95 text-night-text border-white/10 backdrop-blur-sm"
          : "bg-day/95 text-ink border-line backdrop-blur-sm"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="min-h-[44px] inline-flex items-center focus-visible:outline-2 rounded-[6px]">
          <MotivaneLogo variant={isNight ? "night" : "day"} />
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {PRIMARY_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-[15px] font-medium transition-colors py-2",
                  isNight
                    ? active
                      ? "text-night-text underline decoration-marker decoration-2 underline-offset-8"
                      : "text-night-muted hover:text-night-text"
                    : active
                      ? "text-ink underline decoration-marker decoration-2 underline-offset-8"
                      : "text-muted hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/dashboard"
            className="inline-flex min-h-[40px] items-center justify-center rounded-[6px] bg-marker px-4 text-[14px] font-semibold text-ink transition-opacity hover:opacity-90"
          >
            Open workspace
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          className={cn(
            "md:hidden inline-flex h-11 w-11 items-center justify-center rounded-[6px] border",
            isNight
              ? "border-white/20 text-night-text hover:bg-white/10"
              : "border-line text-ink hover:bg-surface"
          )}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>
    </header>

      {/* Mobile full-screen focus-trapped menu (rendered outside backdrop-blur header) */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-50 flex flex-col bg-night text-night-text p-6 overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-8">
            <Link href="/" onClick={() => setMenuOpen(false)}>
              <MotivaneLogo variant="night" />
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-white/20 text-night-text hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {PRIMARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center border-b border-white/10 text-[20px] font-display font-bold text-night-text hover:text-marker"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-6">
            <div className="text-[13px] font-medium text-night-muted mb-3">Workspace</div>
            <div className="grid grid-cols-2 gap-2">
              {WORKSPACE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-[6px] border border-white/15 px-3 text-[15px] text-night-text hover:border-marker"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-8">
            <Link
              href="/dashboard"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[6px] bg-marker text-[16px] font-semibold text-ink"
            >
              Open workspace
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
