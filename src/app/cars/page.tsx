"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bookmark, GitCompareArrows, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BodyIllustration } from "@/components/brand/BodyIllustration";
import { FactBadge } from "@/components/cars/FactBadge";
import { AddCarDialog } from "@/components/cars/AddCarDialog";
import { useApp } from "@/components/providers/AppProvider";
import { getAllMakes } from "@/data/cars";
import { formatPriceCompact } from "@/lib/format/currency";
import { getBudgetAlternatives } from "@/lib/scoring/engine";
import {
  BODY_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  carDisplayName,
  isAutomatic,
  isManual,
  type BodyType,
  type FuelType,
} from "@/lib/types/car";

function CarsCatalogueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { allCars, isCarSaved, toggleSaveCar } = useApp();

  const [addOpen, setAddOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);

  const q = searchParams.get("q") ?? "";
  const bodyType = (searchParams.get("bodyType") ?? "") as BodyType | "";
  const fuel = (searchParams.get("fuel") ?? "") as FuelType | "";
  const brand = searchParams.get("brand") ?? "";
  const transmission = searchParams.get("transmission") ?? "";
  const maxPriceLakh = searchParams.get("maxPrice") ?? "";
  const minSeats = searchParams.get("seats") ?? "";
  const sort = searchParams.get("sort") ?? "price-asc";

  const makes = useMemo(() => getAllMakes(allCars), [allCars]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/cars?${next.toString()}`, { scroll: false });
  };

  const clearAllFilters = () => {
    router.replace("/cars", { scroll: false });
  };

  const filtered = useMemo(() => {
    const maxINR = maxPriceLakh ? Number(maxPriceLakh) * 100000 : null;
    const minS = minSeats ? Number(minSeats) : null;
    const query = q.trim().toLowerCase();

    const list = allCars.filter((car) => {
      if (query && !carDisplayName(car).toLowerCase().includes(query) && !car.fuel.includes(query)) {
        return false;
      }
      if (bodyType && car.bodyType !== bodyType) return false;
      if (fuel && car.fuel !== fuel) return false;
      if (brand && car.make !== brand) return false;
      if (transmission === "automatic" && !isAutomatic(car.transmission.value)) return false;
      if (transmission === "manual" && !isManual(car.transmission.value)) return false;
      if (maxINR !== null && car.price.value !== null && car.price.value > maxINR) return false;
      if (minS !== null && car.seats.value !== null && car.seats.value < minS) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sort === "price-desc") return (b.price.value ?? 0) - (a.price.value ?? 0);
      if (sort === "power-desc") return (b.powerPs.value ?? 0) - (a.powerPs.value ?? 0);
      if (sort === "name-asc") return carDisplayName(a).localeCompare(carDisplayName(b));
      return (a.price.value ?? Infinity) - (b.price.value ?? Infinity);
    });

    return list;
  }, [allCars, q, bodyType, fuel, brand, transmission, maxPriceLakh, minSeats, sort]);

  // Budget helper: if user picked maxPrice and there is a car over budget, show closest alternatives
  const budgetHelperExample = useMemo(() => {
    const maxINR = maxPriceLakh ? Number(maxPriceLakh) * 100000 : null;
    if (!maxINR) return null;
    const over = allCars.find((c) => c.price.value !== null && c.price.value > maxINR);
    if (!over) return null;
    const alts = getBudgetAlternatives(over, maxINR, allCars);
    if (alts.length === 0) return null;
    return { target: over, maxINR, alts };
  }, [allCars, maxPriceLakh]);

  const activeChips: Array<{ key: string; label: string }> = [];
  if (q) activeChips.push({ key: "q", label: `Search: ${q}` });
  if (bodyType) activeChips.push({ key: "bodyType", label: BODY_TYPE_LABELS[bodyType] });
  if (fuel) activeChips.push({ key: "fuel", label: FUEL_TYPE_LABELS[fuel] });
  if (brand) activeChips.push({ key: "brand", label: brand });
  if (transmission) activeChips.push({ key: "transmission", label: transmission });
  if (maxPriceLakh) activeChips.push({ key: "maxPrice", label: `≤ ₹${maxPriceLakh} lakh` });
  if (minSeats) activeChips.push({ key: "seats", label: `${minSeats}+ seats` });

  const toggleCompare = (id: string) => {
    setSelectedCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const renderFilterControls = () => (
    <div className="space-y-4">
      <div>
        <label htmlFor="filter-price" className="block text-[13px] font-medium mb-1">
          Max price (₹ lakh)
        </label>
        <input
          id="filter-price"
          type="number"
          min={5}
          max={100}
          placeholder="e.g. 15"
          value={maxPriceLakh}
          onChange={(e) => updateParam("maxPrice", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px] tabular-nums"
        />
      </div>

      <div>
        <label htmlFor="filter-body" className="block text-[13px] font-medium mb-1">
          Body type
        </label>
        <select
          id="filter-body"
          value={bodyType}
          onChange={(e) => updateParam("bodyType", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="">All body types</option>
          {(Object.keys(BODY_TYPE_LABELS) as BodyType[]).map((bt) => (
            <option key={bt} value={bt}>{BODY_TYPE_LABELS[bt]}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-fuel" className="block text-[13px] font-medium mb-1">
          Fuel
        </label>
        <select
          id="filter-fuel"
          value={fuel}
          onChange={(e) => updateParam("fuel", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="">All fuels</option>
          {(Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((f) => (
            <option key={f} value={f}>{FUEL_TYPE_LABELS[f]}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-brand" className="block text-[13px] font-medium mb-1">
          Brand
        </label>
        <select
          id="filter-brand"
          value={brand}
          onChange={(e) => updateParam("brand", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="">All brands</option>
          {makes.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-trans" className="block text-[13px] font-medium mb-1">
          Transmission
        </label>
        <select
          id="filter-trans"
          value={transmission}
          onChange={(e) => updateParam("transmission", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="">Any transmission</option>
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-seats" className="block text-[13px] font-medium mb-1">
          Seats
        </label>
        <select
          id="filter-seats"
          value={minSeats}
          onChange={(e) => updateParam("seats", e.target.value)}
          className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="">Any</option>
          <option value="5">5+ seats</option>
          <option value="7">7+ seats</option>
        </select>
      </div>

      {activeChips.length > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full min-h-[40px] rounded-[6px] border border-line text-[13px] font-medium text-muted hover:text-ink hover:border-ink"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Cars
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {filtered.length} variant{filtered.length === 1 ? "" : "s"} shown. Every fact carries a source label or shows “Not available”.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCompare.length >= 2 && (
            <Link
              href={`/compare?ids=${selectedCompare.join(",")}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-4 text-[14px] font-semibold text-ink hover:opacity-90"
            >
              <GitCompareArrows className="w-4 h-4" />
              Compare {selectedCompare.length} cars
            </Link>
          )}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-field-line bg-surface px-4 text-[14px] font-medium text-ink hover:border-ink"
          >
            <Plus className="w-4 h-4" />
            Add car
          </button>
        </div>
      </div>

      {/* Search + sort + mobile filter trigger */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => updateParam("q", e.target.value)}
            placeholder="Search by make, model, variant or fuel..."
            aria-label="Search cars"
            className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface pl-9 pr-3 text-[15px]"
          />
        </div>
        <select
          aria-label="Sort cars"
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
        >
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="power-desc">Power: high to low</option>
          <option value="name-asc">Name: A to Z</option>
        </select>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[6px] border border-field-line bg-surface px-4 text-[14px] font-medium"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters {activeChips.length > 0 ? `(${activeChips.length})` : ""}
        </button>
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateParam(chip.key, "")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] border border-line bg-surface px-2.5 text-[13px] font-medium text-ink hover:border-ink"
            >
              <span>{chip.label}</span>
              <X className="w-3.5 h-3.5 text-muted" />
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Desktop filter sidebar */}
        <aside className="hidden lg:block lg:col-span-3 rounded-[10px] border border-line bg-surface p-5">
          <h2 className="font-display text-[17px] font-bold mb-4">Filters</h2>
          {renderFilterControls()}
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-[10px] border border-line bg-surface p-10 text-center">
              <p className="font-display text-[20px] font-bold text-ink">No cars match those filters</p>
              <p className="mt-2 text-[15px] text-muted">
                Try raising your budget or clearing a filter to see more variants.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-[6px] bg-marker px-5 text-[15px] font-semibold text-ink"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-line rounded-[10px] border border-line bg-surface">
              {filtered.map((car) => {
                const saved = isCarSaved(car.id);
                const comparing = selectedCompare.includes(car.id);
                return (
                  <article
                    key={car.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 hover:bg-day/40 transition-colors"
                  >
                    <Link href={`/cars/${car.id}`} className="w-full sm:w-32 shrink-0">
                      <BodyIllustration bodyType={car.bodyType} className="w-28 mx-auto sm:mx-0" />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/cars/${car.id}`}
                          className="font-display text-[20px] font-bold text-ink hover:text-route"
                        >
                          {carDisplayName(car)}
                        </Link>
                        {car.isDemo && (
                          <span className="rounded-[6px] border border-caution/40 bg-caution/10 px-2 py-0.5 text-[11px] font-semibold text-caution">
                            Demo data
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
                        <span>{BODY_TYPE_LABELS[car.bodyType]}</span>
                        <span>·</span>
                        <span>{FUEL_TYPE_LABELS[car.fuel]}</span>
                        <span>·</span>
                        <span>{car.transmission.value ?? "Not available"}</span>
                        {car.crashRating.value && (
                          <>
                            <span>·</span>
                            <span className="text-go font-medium">
                              {car.crashRating.value.stars}★ {car.crashRating.value.body}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="font-display text-[19px] font-extrabold tabular-nums text-ink">
                          {formatPriceCompact(car.price.value)}
                        </span>
                        <span className="text-[12px] text-muted">{car.priceType}</span>
                        <FactBadge fact={car.price} />
                        {car.efficiency.value !== null && (
                          <span className="text-[13px] text-muted tabular-nums">
                            {car.efficiency.value} {car.efficiencyUnit}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSaveCar(car.id)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border px-3 text-[13px] font-medium ${
                          saved
                            ? "border-go bg-go/10 text-go"
                            : "border-line bg-surface text-ink hover:border-ink"
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} />
                        {saved ? "Saved" : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompare(car.id)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border px-3 text-[13px] font-medium ${
                          comparing
                            ? "border-route bg-route/10 text-route"
                            : "border-line bg-surface text-muted hover:text-ink hover:border-ink"
                        }`}
                      >
                        <GitCompareArrows className="w-3.5 h-3.5" />
                        {comparing ? "Added" : "Compare"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Budget helper when maxPrice is set */}
          {budgetHelperExample && (
            <div className="rounded-[10px] border border-line bg-surface p-5">
              <h2 className="font-display text-[18px] font-bold text-ink">
                Budget helper: alternatives under {formatPriceCompact(budgetHelperExample.maxINR)}
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                Comparing against {carDisplayName(budgetHelperExample.target)} ({formatPriceCompact(budgetHelperExample.target.price.value)}):
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {budgetHelperExample.alts.map((alt) => (
                  <Link
                    key={alt.car.id}
                    href={`/cars/${alt.car.id}`}
                    className="rounded-[8px] border border-line p-3 hover:border-ink"
                  >
                    <div className="font-semibold text-[14px] text-ink">{carDisplayName(alt.car)}</div>
                    <div className="mt-1 text-[13px] text-muted">{alt.diffs.join(", ")}</div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFiltersOpen && (
        <div role="dialog" aria-modal="true" aria-label="Car filters" className="fixed inset-0 z-50 bg-night/60 flex justify-end">
          <div className="w-full max-w-sm bg-surface h-full p-5 overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between border-b border-line pb-3 mb-4">
              <h2 className="font-display text-[20px] font-bold">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-line"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterControls()}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 min-h-[44px] w-full rounded-[6px] bg-marker font-semibold text-ink"
            >
              Show {filtered.length} cars
            </button>
          </div>
        </div>
      )}

      <AddCarDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}

export default function CarsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-muted">Loading cars…</div>}>
        <CarsCatalogueContent />
      </Suspense>
    </AppShell>
  );
}
