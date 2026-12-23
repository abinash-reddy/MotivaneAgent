"use client";

import React from "react";
import Link from "next/link";
import { GitCompareArrows, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { KmStone } from "@/components/brand/KmStone";
import { useApp } from "@/components/providers/AppProvider";
import { formatPriceCompact } from "@/lib/format/currency";
import { carDisplayName } from "@/lib/types/car";

export default function SavedPage() {
  const {
    allCars,
    savedCars,
    savedComparisons,
    toggleSaveCar,
    updateSavedCarNote,
    deleteComparison,
  } = useApp();

  const carMap = new Map(allCars.map((c) => [c.id, c]));

  return (
    <AppShell>
      <div className="space-y-10">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Saved cars
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Your shortlist, notes, and named comparisons stored locally in this browser.
          </p>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[22px] font-bold">Cars ({savedCars.length})</h2>
            {savedCars.length >= 2 && (
              <Link
                href={`/compare?ids=${savedCars.slice(0, 5).map((s) => s.carId).join(",")}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-marker px-4 text-[14px] font-semibold text-ink"
              >
                <GitCompareArrows className="w-4 h-4" />
                Compare saved
              </Link>
            )}
          </div>

          {savedCars.length === 0 ? (
            <div className="rounded-[10px] border border-line bg-surface p-8 text-center">
              <p className="font-display text-[19px] font-bold">No saved cars yet</p>
              <p className="mt-1 text-muted">Browse the catalogue or run discovery to bookmark contenders.</p>
              <Link
                href="/cars"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-[6px] bg-marker px-5 font-semibold text-ink"
              >
                Browse cars
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-line rounded-[10px] border border-line bg-surface">
              {savedCars.map((entry, idx) => {
                const car = carMap.get(entry.carId);
                if (!car) return null;
                return (
                  <div key={entry.carId} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
                    <KmStone value={idx + 1} label="SAVED" cap="go" size="sm" />
                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <Link
                          href={`/cars/${car.id}`}
                          className="font-display text-[20px] font-bold text-ink hover:text-route"
                        >
                          {carDisplayName(car)}
                        </Link>
                        <span className="font-display text-[18px] font-bold tabular-nums">
                          {formatPriceCompact(car.price.value)}
                        </span>
                      </div>
                      <label htmlFor={`note-${entry.carId}`} className="block text-[12px] text-muted mt-2 mb-1">
                        Your note
                      </label>
                      <textarea
                        id={`note-${entry.carId}`}
                        rows={2}
                        value={entry.note}
                        onChange={(e) => void updateSavedCarNote(entry.carId, e.target.value)}
                        placeholder="Add test-drive thoughts, dealer quote, or questions..."
                        className="w-full rounded-[6px] border border-field-line px-3 py-2 text-[14px]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleSaveCar(entry.carId)}
                      aria-label={`Remove ${carDisplayName(car)}`}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-[6px] border border-line px-3 text-[13px] text-muted hover:text-stop hover:border-stop"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-[22px] font-bold">Saved comparisons ({savedComparisons.length})</h2>
          {savedComparisons.length === 0 ? (
            <p className="text-[15px] text-muted">
              No named comparisons yet. Save one from the <Link href="/compare" className="text-route underline">Compare</Link> page.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {savedComparisons.map((comp) => (
                <div key={comp.id} className="rounded-[10px] border border-line bg-surface p-4 flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/compare?ids=${comp.carIds.join(",")}`}
                      className="font-display text-[17px] font-bold text-ink hover:text-route"
                    >
                      {comp.name}
                    </Link>
                    <p className="mt-1 text-[13px] text-muted">
                      {comp.carIds.length} cars · Saved {new Date(comp.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteComparison(comp.id)}
                    aria-label={`Delete comparison ${comp.name}`}
                    className="p-2 text-muted hover:text-stop"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
