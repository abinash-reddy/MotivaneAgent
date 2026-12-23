import React from "react";
import Link from "next/link";
import { MotivaneLogo } from "@/components/brand/MotivaneLogo";

export function SiteFooter() {
  return (
    <footer className="bg-night text-night-text border-t border-white/10 mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <MotivaneLogo variant="night" />
            <p className="mt-3 max-w-md text-[15px] text-night-muted">
              Your life. Your budget. Your car. Independent car comparison and cost tools for buyers in India.
            </p>
            <p className="mt-4 max-w-md text-[13px] text-night-muted/85">
              Motivane is independent and not affiliated with any manufacturer. Searches and saved cars stay in your browser. Text sent to AI features goes to Google, and Google may use free-tier content to improve its products.
            </p>
          </div>

          <div>
            <h3 className="font-display text-[15px] font-bold text-night-text mb-3">Decide</h3>
            <ul className="space-y-2 text-[14px] text-night-muted">
              <li><Link href="/discover" className="hover:text-night-text">Discover</Link></li>
              <li><Link href="/cars" className="hover:text-night-text">Browse cars</Link></li>
              <li><Link href="/compare" className="hover:text-night-text">Compare</Link></li>
              <li><Link href="/ownership" className="hover:text-night-text">Ownership cost</Link></li>
              <li><Link href="/fuel" className="hover:text-night-text">Fuel guide</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[15px] font-bold text-night-text mb-3">Workspace</h3>
            <ul className="space-y-2 text-[14px] text-night-muted">
              <li><Link href="/dashboard" className="hover:text-night-text">Dashboard</Link></li>
              <li><Link href="/saved" className="hover:text-night-text">Saved cars</Link></li>
              <li><Link href="/history" className="hover:text-night-text">Search history</Link></li>
              <li><Link href="/assistant" className="hover:text-night-text">Buying assistant</Link></li>
              <li><Link href="/checklist" className="hover:text-night-text">Dealer checklist</Link></li>
              <li><Link href="/settings" className="hover:text-night-text">Settings & data</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-night-muted">
          <span>Visuals: original SVG highway scene and body-type illustrations (see IMAGE_CREDITS.md).</span>
          <span>Prices shown are reference figures. Confirm on-road quotes with a dealer.</span>
        </div>
      </div>
    </footer>
  );
}
