"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, ClipboardCheck, GitCompareArrows, History } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { carDisplayName } from "@/lib/types/car";
import { DEALER_CHECKLIST } from "@/lib/types/needs";

export default function DashboardPage() {
  const { hydrated, allCars, savedCars, savedComparisons, history, checklists } = useApp();
  const carMap = new Map(allCars.map((c) => [c.id, c]));

  const isEmpty =
    hydrated &&
    savedCars.length === 0 &&
    savedComparisons.length === 0 &&
    history.length === 0 &&
    Object.keys(checklists).length === 0;

  const latestSearch = history[0];
  const activeChecklistEntries = Object.values(checklists);

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Workspace
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Continue your search, compare contenders, and track your dealer visit progress.
          </p>
        </div>

        {!hydrated ? (
          <div className="rounded-[10px] border border-line bg-surface p-8 text-muted">
            Loading your workspace…
          </div>
        ) : isEmpty ? (
          <div className="rounded-[10px] border border-line bg-surface p-10 text-center max-w-2xl">
            <h2 className="font-display text-[24px] font-extrabold text-ink">
              Start by describing your needs
            </h2>
            <p className="mt-2 text-[15px] text-muted">
              Your searches, saved cars, comparisons, and checklist progress will appear here automatically.
            </p>
            <Link
              href="/discover"
              className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-[6px] bg-marker px-6 text-[16px] font-semibold text-ink hover:opacity-90"
            >
              Describe your needs
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Last search */}
            <section className="rounded-[10px] border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-[18px] font-bold">
                <History className="w-5 h-5 text-route" />
                Last search
              </div>
              {latestSearch ? (
                <>
                  <p className="text-[15px] text-ink">{latestSearch.prompt}</p>
                  <p className="text-[13px] text-muted tabular-nums">
                    {latestSearch.resultCount} cars matched
                    {latestSearch.topScore !== null ? ` · Top score ${latestSearch.topScore}/100` : ""}
                  </p>
                  <Link href="/history" className="inline-flex items-center gap-1 text-[14px] font-medium text-route hover:underline">
                    View history <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              ) : (
                <p className="text-[14px] text-muted">No searches saved yet.</p>
              )}
            </section>

            {/* Saved cars */}
            <section className="rounded-[10px] border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-[18px] font-bold">
                <Bookmark className="w-5 h-5 text-go" />
                Saved cars ({savedCars.length})
              </div>
              {savedCars.length > 0 ? (
                <ul className="space-y-1.5 text-[14px]">
                  {savedCars.slice(0, 4).map((s) => {
                    const c = carMap.get(s.carId);
                    return c ? (
                      <li key={s.carId}>
                        <Link href={`/cars/${c.id}`} className="font-medium text-ink hover:text-route">
                          {carDisplayName(c)}
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">No cars saved yet.</p>
              )}
              <Link href="/saved" className="inline-flex items-center gap-1 text-[14px] font-medium text-route hover:underline">
                Manage saved cars <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </section>

            {/* Recent comparisons */}
            <section className="rounded-[10px] border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-[18px] font-bold">
                <GitCompareArrows className="w-5 h-5 text-ink" />
                Recent comparisons ({savedComparisons.length})
              </div>
              {savedComparisons.length > 0 ? (
                <ul className="space-y-1.5 text-[14px]">
                  {savedComparisons.slice(0, 4).map((comp) => (
                    <li key={comp.id}>
                      <Link href={`/compare?ids=${comp.carIds.join(",")}`} className="font-medium text-ink hover:text-route">
                        {comp.name} ({comp.carIds.length} cars)
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">No saved comparisons yet.</p>
              )}
              <Link href="/compare" className="inline-flex items-center gap-1 text-[14px] font-medium text-route hover:underline">
                Open compare <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </section>

            {/* Checklist progress */}
            <section className="rounded-[10px] border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-[18px] font-bold">
                <ClipboardCheck className="w-5 h-5 text-caution" />
                Checklist progress
              </div>
              {activeChecklistEntries.length > 0 ? (
                <ul className="space-y-1.5 text-[14px]">
                  {activeChecklistEntries.slice(0, 4).map((cl) => {
                    const c = carMap.get(cl.carId);
                    const done = DEALER_CHECKLIST.filter((i) => cl.items[i.id]?.checked).length;
                    return (
                      <li key={cl.carId} className="flex justify-between">
                        <Link href={`/checklist?carId=${cl.carId}`} className="text-ink hover:text-route">
                          {c ? carDisplayName(c) : cl.carId}
                        </Link>
                        <span className="tabular-nums text-muted">{done}/{DEALER_CHECKLIST.length}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">No checklists started yet.</p>
              )}
              <Link href="/checklist" className="inline-flex items-center gap-1 text-[14px] font-medium text-route hover:underline">
                Open checklist <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
