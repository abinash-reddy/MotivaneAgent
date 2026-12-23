"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bookmark, Calculator, CheckCircle2, GitCompareArrows, AlertTriangle, ClipboardCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BodyIllustration } from "@/components/brand/BodyIllustration";
import { FactBadge } from "@/components/cars/FactBadge";
import { useApp } from "@/components/providers/AppProvider";
import { formatPriceCompact, formatNumberIN } from "@/lib/format/currency";
import {
  BODY_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  carDisplayName,
  isFactStale,
  type Fact,
} from "@/lib/types/car";

function SpecRow<T>({
  label,
  factData,
  renderValue,
}: {
  label: string;
  factData: Fact<T>;
  renderValue: (val: T) => string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-b border-line last:border-b-0">
      <span className="text-[14px] text-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <span className="text-[15px] font-semibold text-ink tabular-nums">
          {factData.value !== null ? renderValue(factData.value) : "Not available"}
        </span>
        <FactBadge fact={factData} />
      </div>
    </div>
  );
}

export default function CarDetailPage() {
  const params = useParams<{ id: string }>();
  const { allCars, isCarSaved, toggleSaveCar } = useApp();

  const car = useMemo(() => allCars.find((c) => c.id === params.id), [allCars, params.id]);
  const similar = useMemo(() => {
    if (!car) return [];
    return allCars
      .filter((c) => c.id !== car.id && (c.bodyType === car.bodyType || c.fuel === car.fuel))
      .slice(0, 3);
  }, [allCars, car]);

  if (!car) {
    return (
      <AppShell>
        <div className="rounded-[10px] border border-line bg-surface p-10 text-center">
          <h1 className="font-display text-[26px] font-bold">Car not found</h1>
          <p className="mt-2 text-muted">It may have been removed or the link may be incorrect.</p>
          <Link
            href="/cars"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-[6px] bg-marker px-5 font-semibold text-ink"
          >
            Back to all cars
          </Link>
        </div>
      </AppShell>
    );
  }

  const saved = isCarSaved(car.id);
  const stale = isFactStale(car.price.checkedOn, 90);

  const pros: string[] = [];
  const cons: string[] = [];
  if (car.crashRating.value && car.crashRating.value.stars >= 4) {
    pros.push(`${car.crashRating.value.stars}-star ${car.crashRating.value.body} crash rating.`);
  }
  if (car.airbags.value !== null && car.airbags.value >= 6) {
    pros.push(`Equipped with ${car.airbags.value} airbags.`);
  }
  if (car.bootLitres.value !== null && car.bootLitres.value >= 430) {
    pros.push(`Generous ${car.bootLitres.value} L boot capacity.`);
  }
  if (car.efficiency.value !== null && car.efficiency.value >= 20 && car.efficiencyUnit === "km/l") {
    pros.push(`High claimed efficiency of ${car.efficiency.value} ${car.efficiencyUnit}.`);
  }
  if (car.bootLitres.value !== null && car.bootLitres.value < 280) {
    cons.push(`Compact ${car.bootLitres.value} L boot space.`);
  }
  if (car.crashRating.value === null) {
    cons.push("No Bharat NCAP or Global NCAP rating recorded yet.");
  }
  if (car.efficiency.value === null && car.claimedRangeKm.value === null) {
    cons.push("Claimed efficiency / range figure is not available in our source check.");
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <Link href="/cars" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-route hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to all cars
        </Link>

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 rounded-[10px] border border-line bg-surface p-6 flex items-center justify-center">
            <BodyIllustration bodyType={car.bodyType} className="w-full max-w-xs" />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[6px] border border-line bg-day px-2.5 py-0.5 text-[12px] font-medium text-muted">
                {BODY_TYPE_LABELS[car.bodyType]}
              </span>
              <span className="rounded-[6px] border border-line bg-day px-2.5 py-0.5 text-[12px] font-medium text-muted">
                {FUEL_TYPE_LABELS[car.fuel]}
              </span>
              <span className="rounded-[6px] border border-line bg-day px-2.5 py-0.5 text-[12px] font-medium text-muted">
                {car.modelYear}
              </span>
            </div>

            <h1 className="font-display text-[32px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
              {carDisplayName(car)}
            </h1>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-[30px] font-extrabold tabular-nums text-ink">
                {formatPriceCompact(car.price.value)}
              </span>
              <span className="text-[14px] text-muted">
                {car.priceType} · {car.priceCity}
              </span>
              <FactBadge fact={car.price} />
            </div>

            {stale && (
              <div className="flex items-center gap-2 rounded-[6px] border border-caution/40 bg-caution/10 px-3 py-2 text-[14px] text-caution">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Price and specs were checked more than 90 days ago. Confirm with a dealer.</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => toggleSaveCar(car.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-5 text-[15px] font-semibold border ${
                  saved
                    ? "bg-go text-white border-go"
                    : "bg-marker text-ink border-marker hover:opacity-90"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                {saved ? "Saved" : "Save car"}
              </button>
              <Link
                href={`/compare?ids=${car.id}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-field-line bg-surface px-4 text-[15px] font-medium text-ink hover:border-ink"
              >
                <GitCompareArrows className="w-4 h-4" />
                Compare
              </Link>
              <Link
                href={`/ownership?carId=${car.id}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-field-line bg-surface px-4 text-[15px] font-medium text-ink hover:border-ink"
              >
                <Calculator className="w-4 h-4" />
                Calculate cost
              </Link>
              <Link
                href={`/checklist?carId=${car.id}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-field-line bg-surface px-4 text-[15px] font-medium text-ink hover:border-ink"
              >
                <ClipboardCheck className="w-4 h-4" />
                Dealer checklist
              </Link>
            </div>
          </div>
        </div>

        {/* Question-grouped specs */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="font-display text-[20px] font-bold text-ink mb-3">Will it fit us?</h2>
            <SpecRow label="Seats" factData={car.seats} renderValue={(v) => `${v} seats`} />
            <SpecRow label="Boot space" factData={car.bootLitres} renderValue={(v) => `${formatNumberIN(v)} litres`} />
            <SpecRow label="Length" factData={car.lengthMm} renderValue={(v) => `${formatNumberIN(v)} mm`} />
            <SpecRow label="Width" factData={car.widthMm} renderValue={(v) => `${formatNumberIN(v)} mm`} />
            <SpecRow label="Wheelbase" factData={car.wheelbaseMm} renderValue={(v) => `${formatNumberIN(v)} mm`} />
            <SpecRow label="Ground clearance" factData={car.groundClearanceMm} renderValue={(v) => `${v} mm`} />
          </section>

          <section className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="font-display text-[20px] font-bold text-ink mb-3">Is it safe?</h2>
            <SpecRow
              label="Crash rating"
              factData={car.crashRating}
              renderValue={(v) => `${v.stars}★ ${v.body} (${v.yearTested})`}
            />
            <SpecRow label="Airbags" factData={car.airbags} renderValue={(v) => `${v} airbags`} />
            <SpecRow
              label="Safety features"
              factData={car.safetyFeatures}
              renderValue={(v) => v.join(", ")}
            />
            <SpecRow label="Warranty" factData={car.warranty} renderValue={(v) => v} />
          </section>

          <section className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="font-display text-[20px] font-bold text-ink mb-3">What will it cost to run?</h2>
            <SpecRow label="Transmission" factData={car.transmission} renderValue={(v) => v} />
            <SpecRow
              label="Efficiency"
              factData={car.efficiency}
              renderValue={(v) => `${v} ${car.efficiencyUnit}`}
            />
            <SpecRow
              label="Claimed range"
              factData={car.claimedRangeKm}
              renderValue={(v) => `${formatNumberIN(v)} km`}
            />
            <SpecRow label="Engine" factData={car.engineCc} renderValue={(v) => `${formatNumberIN(v)} cc`} />
            <SpecRow label="Battery" factData={car.batteryKwh} renderValue={(v) => `${v} kWh`} />
            <SpecRow label="Power" factData={car.powerPs} renderValue={(v) => `${v} PS`} />
            <SpecRow label="Torque" factData={car.torqueNm} renderValue={(v) => `${v} Nm`} />
          </section>
        </div>

        {/* Data-backed pros & cons */}
        {(pros.length > 0 || cons.length > 0) && (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-[10px] border border-line bg-surface p-5">
              <h2 className="font-display text-[18px] font-bold text-go mb-3">Strengths from the data</h2>
              {pros.length > 0 ? (
                <ul className="space-y-2 text-[15px]">
                  {pros.map((p, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-go shrink-0 mt-1" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">Not enough verified specs to highlight strengths yet.</p>
              )}
            </section>
            <section className="rounded-[10px] border border-line bg-surface p-5">
              <h2 className="font-display text-[18px] font-bold text-caution mb-3">Watch outs & gaps</h2>
              {cons.length > 0 ? (
                <ul className="space-y-2 text-[15px]">
                  {cons.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-caution shrink-0 mt-1" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">No major gaps flagged in the recorded specs.</p>
              )}
            </section>
          </div>
        )}

        {/* Similar cars */}
        {similar.length > 0 && (
          <section>
            <h2 className="font-display text-[22px] font-bold text-ink mb-4">Similar cars</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {similar.map((s) => (
                <Link
                  key={s.id}
                  href={`/cars/${s.id}`}
                  className="rounded-[10px] border border-line bg-surface p-4 hover:border-ink"
                >
                  <BodyIllustration bodyType={s.bodyType} className="w-28" />
                  <div className="mt-3 font-display text-[17px] font-bold text-ink">
                    {carDisplayName(s)}
                  </div>
                  <div className="mt-1 text-[14px] tabular-nums text-muted">
                    {formatPriceCompact(s.price.value)} · {FUEL_TYPE_LABELS[s.fuel]}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
