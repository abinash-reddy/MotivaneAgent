"use client";

import React, { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bookmark, Check, Plus, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { formatPriceCompact, formatNumberIN } from "@/lib/format/currency";
import { BODY_TYPE_LABELS, FUEL_TYPE_LABELS, carDisplayName, type Car } from "@/lib/types/car";

const CompareCharts = dynamic(() => import("@/components/compare/CompareCharts"), {
  ssr: false,
  loading: () => <div className="h-56 rounded-[10px] border border-line bg-surface p-4 text-muted">Loading charts…</div>,
});

function CompareContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { allCars, settings, saveComparison } = useApp();

  const [diffOnly, setDiffOnly] = useState(false);
  const [compName, setCompName] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [aiSummary, setAiSummary] = useState<{ summary: string; keyDifferences: string[]; recommendation: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [mobilePair, setMobilePair] = useState<[number, number]>([0, 1]);

  const idsParam = searchParams.get("ids") ?? "";
  const selectedIds = useMemo(
    () =>
      idsParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s && allCars.some((c) => c.id === s))
        .slice(0, 5),
    [idsParam, allCars]
  );

  const selectedCars = useMemo(
    () => selectedIds.map((id) => allCars.find((c) => c.id === id)!).filter(Boolean),
    [selectedIds, allCars]
  );

  const setIdsInUrl = (nextIds: string[]) => {
    const unique = Array.from(new Set(nextIds)).slice(0, 5);
    const params = new URLSearchParams(searchParams.toString());
    if (unique.length > 0) params.set("ids", unique.join(","));
    else params.delete("ids");
    router.replace(`/compare?${params.toString()}`, { scroll: false });
  };

  const addCarToCompare = (id: string) => {
    if (!id || selectedIds.includes(id) || selectedIds.length >= 5) return;
    setIdsInUrl([...selectedIds, id]);
  };

  const removeCar = (id: string) => {
    setIdsInUrl(selectedIds.filter((x) => x !== id));
  };

  const calcCostPerKm = (c: Car): number | null => {
    if (c.efficiency.value === null || c.efficiency.value <= 0) return null;
    return Number((settings.fuelPrices[c.fuel] / c.efficiency.value).toFixed(2));
  };

  const rows: Array<{
    key: string;
    label: string;
    better?: "min" | "max";
    getNumeric?: (c: Car) => number | null;
    render: (c: Car) => string;
  }> = [
    {
      key: "price",
      label: "Price (ex-showroom)",
      better: "min",
      getNumeric: (c) => c.price.value,
      render: (c) => formatPriceCompact(c.price.value),
    },
    { key: "body", label: "Body type", render: (c) => BODY_TYPE_LABELS[c.bodyType] },
    { key: "fuel", label: "Fuel", render: (c) => FUEL_TYPE_LABELS[c.fuel] },
    { key: "trans", label: "Transmission", render: (c) => c.transmission.value ?? "Not available" },
    {
      key: "costPerKm",
      label: "Fuel cost per km (comparable)",
      better: "min",
      getNumeric: calcCostPerKm,
      render: (c) => {
        const v = calcCostPerKm(c);
        return v !== null ? `₹${v}/km` : "Not available";
      },
    },
    {
      key: "efficiency",
      label: "Efficiency (native unit)",
      render: (c) => (c.efficiency.value !== null ? `${c.efficiency.value} ${c.efficiencyUnit}` : "Not available"),
    },
    {
      key: "power",
      label: "Power",
      better: "max",
      getNumeric: (c) => c.powerPs.value,
      render: (c) => (c.powerPs.value !== null ? `${c.powerPs.value} PS` : "Not available"),
    },
    {
      key: "torque",
      label: "Torque",
      better: "max",
      getNumeric: (c) => c.torqueNm.value,
      render: (c) => (c.torqueNm.value !== null ? `${c.torqueNm.value} Nm` : "Not available"),
    },
    {
      key: "seats",
      label: "Seats",
      render: (c) => (c.seats.value !== null ? `${c.seats.value}` : "Not available"),
    },
    {
      key: "boot",
      label: "Boot space",
      better: "max",
      getNumeric: (c) => c.bootLitres.value,
      render: (c) => (c.bootLitres.value !== null ? `${formatNumberIN(c.bootLitres.value)} L` : "Not available"),
    },
    {
      key: "airbags",
      label: "Airbags",
      better: "max",
      getNumeric: (c) => c.airbags.value,
      render: (c) => (c.airbags.value !== null ? `${c.airbags.value}` : "Not available"),
    },
    {
      key: "crash",
      label: "Crash rating",
      better: "max",
      getNumeric: (c) => c.crashRating.value?.stars ?? null,
      render: (c) =>
        c.crashRating.value
          ? `${c.crashRating.value.stars}★ ${c.crashRating.value.body} (${c.crashRating.value.yearTested})`
          : "Not available",
    },
  ];

  const visibleRows = diffOnly
    ? rows.filter((r) => new Set(selectedCars.map(r.render)).size > 1)
    : rows;

  const handleSaveComparison = async () => {
    if (selectedCars.length < 2) return;
    const name = compName.trim() || selectedCars.map((c) => c.model).join(" vs ");
    await saveComparison({
      id: `comp-${Date.now().toString(36)}`,
      name,
      carIds: selectedCars.map((c) => c.id),
      createdAt: new Date().toISOString(),
    });
    setCompName("");
    setSavedNotice(`Saved comparison “${name}”.`);
  };

  const handleAiCompare = async () => {
    if (selectedCars.length < 2) return;
    setAiLoading(true);
    setAiError("");
    try {
      const payload = {
        cars: selectedCars.map((c) => ({
          name: carDisplayName(c),
          facts: {
            priceINR: c.price.value,
            fuel: c.fuel,
            transmission: c.transmission.value,
            powerPs: c.powerPs.value,
            bootLitres: c.bootLitres.value,
            airbags: c.airbags.value,
            costPerKm: calcCostPerKm(c),
            crashRating: c.crashRating.value ? `${c.crashRating.value.stars}★ ${c.crashRating.value.body}` : null,
          },
          missingFields: [
            c.efficiency.value === null ? "efficiency" : null,
            c.crashRating.value === null ? "crashRating" : null,
            c.bootLitres.value === null ? "bootLitres" : null,
          ].filter(Boolean) as string[],
        })),
      };
      const res = await fetch("/api/ai/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.usedAi) setAiSummary(data);
      else setAiError(data.notice ?? "AI summary unavailable.");
    } catch {
      setAiError("Could not reach AI summary right now.");
    } finally {
      setAiLoading(false);
    }
  };

  const availableToAdd = allCars.filter((c) => !selectedIds.includes(c.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Compare cars
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Select 2 to 5 cars. Fuel types use comparable ₹/km rather than comparing km/l directly against km/kWh.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 text-[14px] font-medium cursor-pointer select-none min-h-[44px]">
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => setDiffOnly(e.target.checked)}
            className="h-4 w-4 accent-[#12202B]"
          />
          Show differences only
        </label>
      </div>

      {/* Add car selector */}
      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-surface p-4">
        <select
          aria-label="Add a car to compare"
          value=""
          onChange={(e) => addCarToCompare(e.target.value)}
          disabled={selectedCars.length >= 5}
          className="min-h-[44px] flex-1 min-w-[220px] rounded-[6px] border border-field-line bg-surface px-3 text-[15px]"
        >
          <option value="">
            {selectedCars.length >= 5 ? "Maximum 5 cars selected" : "+ Add a car to compare…"}
          </option>
          {availableToAdd.map((c) => (
            <option key={c.id} value={c.id}>
              {carDisplayName(c)} ({formatPriceCompact(c.price.value)})
            </option>
          ))}
        </select>

        {selectedCars.length >= 2 && (
          <>
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="Name this comparison"
              className="min-h-[44px] rounded-[6px] border border-field-line px-3 text-[14px]"
            />
            <button
              type="button"
              onClick={handleSaveComparison}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-field-line bg-surface px-4 text-[14px] font-medium hover:border-ink"
            >
              <Bookmark className="w-4 h-4" />
              Save list
            </button>
            <button
              type="button"
              onClick={handleAiCompare}
              disabled={aiLoading}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] bg-marker px-4 text-[14px] font-semibold text-ink hover:opacity-90"
            >
              <Sparkles className="w-4 h-4" />
              {aiLoading ? "Summarizing…" : "AI summary"}
            </button>
          </>
        )}
      </div>

      {savedNotice && <p className="text-[14px] text-go font-medium">{savedNotice}</p>}
      {aiError && <p className="text-[14px] text-caution">{aiError}</p>}

      {aiSummary && (
        <section className="rounded-[10px] border border-line bg-surface p-5 space-y-2">
          <h2 className="font-display text-[18px] font-bold">Comparison summary (AI)</h2>
          <p className="text-[15px] text-ink">{aiSummary.summary}</p>
          {aiSummary.keyDifferences.length > 0 && (
            <ul className="list-disc pl-5 text-[14px] text-muted space-y-1">
              {aiSummary.keyDifferences.map((d, i) => <li key={i}>{d}</li>)}
            </ul>
          )}
          <p className="text-[14px] font-medium text-ink">{aiSummary.recommendation}</p>
        </section>
      )}

      {selectedCars.length === 0 ? (
        <div className="rounded-[10px] border border-line bg-surface p-10 text-center space-y-4">
          <p className="font-display text-[22px] font-bold">Pick at least 2 cars to compare</p>
          <p className="text-muted">Use the dropdown above, or jump straight in with a popular trio.</p>
          <button
            type="button"
            onClick={() =>
              setIdsInUrl([
                "tata-nexon-fearless-s-dca",
                "maruti-brezza-zxi-at",
                "mahindra-xuv-3xo-ax5-petrol-at",
              ])
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-5 font-semibold text-ink"
          >
            <Plus className="w-4 h-4" />
            Compare 3 compact SUVs
          </button>
        </div>
      ) : (
        <>
          {/* Mobile 2-car picker */}
          {selectedCars.length > 2 && (
            <div className="md:hidden grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
              <select
                aria-label="First car on mobile"
                value={mobilePair[0]}
                onChange={(e) => setMobilePair([Number(e.target.value), mobilePair[1]])}
                className="w-full min-w-0 min-h-[42px] rounded-[6px] border border-field-line bg-surface px-2 text-[13px]"
              >
                {selectedCars.map((c, idx) => (
                  <option key={c.id} value={idx}>{c.model} {c.variant}</option>
                ))}
              </select>
              <span className="text-muted text-[12px] shrink-0">vs</span>
              <select
                aria-label="Second car on mobile"
                value={mobilePair[1]}
                onChange={(e) => setMobilePair([mobilePair[0], Number(e.target.value)])}
                className="w-full min-w-0 min-h-[42px] rounded-[6px] border border-field-line bg-surface px-2 text-[13px]"
              >
                {selectedCars.map((c, idx) => (
                  <option key={c.id} value={idx}>{c.model} {c.variant}</option>
                ))}
              </select>
            </div>
          )}

          {/* Comparison Table */}
          <div className="overflow-x-auto rounded-[10px] border border-line bg-surface">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-day border-b border-line z-10">
                <tr>
                  <th className="sticky left-0 bg-day px-4 py-3 text-[13px] font-semibold text-muted min-w-[160px]">
                    Specification
                  </th>
                  {selectedCars.map((c) => (
                    <th key={c.id} className="px-4 py-3 min-w-[180px] align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/cars/${c.id}`} className="font-display text-[16px] font-bold text-ink hover:text-route">
                          {carDisplayName(c)}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeCar(c.id)}
                          aria-label={`Remove ${carDisplayName(c)}`}
                          className="p-1 text-muted hover:text-stop"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[14px]">
                {visibleRows.map((row) => {
                  const nums = row.getNumeric
                    ? selectedCars.map(row.getNumeric).filter((n): n is number => n !== null)
                    : [];
                  const bestVal =
                    nums.length >= 2 && row.better
                      ? row.better === "min"
                        ? Math.min(...nums)
                        : Math.max(...nums)
                      : null;

                  return (
                    <tr key={row.key}>
                      <th scope="row" className="sticky left-0 bg-surface px-4 py-3 font-medium text-muted border-r border-line">
                        {row.label}
                      </th>
                      {selectedCars.map((c) => {
                        const rawNum = row.getNumeric ? row.getNumeric(c) : null;
                        const isBest = bestVal !== null && rawNum === bestVal && nums.filter((n) => n === bestVal).length < selectedCars.length;
                        return (
                          <td key={c.id} className="px-4 py-3 tabular-nums">
                            <span className={isBest ? "inline-flex items-center gap-1 font-semibold text-go" : "text-ink"}>
                              {isBest && <Check className="w-3.5 h-3.5 shrink-0" />}
                              {row.render(c)}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedCars.length >= 2 && (
            <CompareCharts cars={selectedCars} fuelPrices={settings.fuelPrices} />
          )}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-muted">Loading comparison…</div>}>
        <CompareContent />
      </Suspense>
    </AppShell>
  );
}
