"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { cn } from "@/lib/utils";

const SUB_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/discover", label: "Discover" },
  { href: "/cars", label: "Cars" },
  { href: "/compare", label: "Compare" },
  { href: "/ownership", label: "Cost" },
  { href: "/fuel", label: "Fuel" },
  { href: "/saved", label: "Saved" },
  { href: "/history", label: "History" },
  { href: "/assistant", label: "Assistant" },
  { href: "/checklist", label: "Checklist" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen flex flex-col bg-day text-ink">
      <SiteHeader theme="day" />
      <div className="border-b border-line bg-surface no-print">
        <nav
          aria-label="Workspace navigation"
          className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 sm:px-6 py-1.5"
        >
          {SUB_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 rounded-[6px] px-3 py-1.5 text-[14px] font-medium transition-colors min-h-[36px] inline-flex items-center",
                  active
                    ? "bg-marker text-ink font-semibold"
                    : "text-muted hover:bg-day hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
