"use client";

import React, { useMemo, useState } from "react";
import { Sparkles, CheckCircle2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { evaluateFuelGuide } from "@/lib/finance/ownership";
import { formatINR } from "@/lib/format/currency";
import type { FuelPrices } from "@/lib/types/needs";

export default function FuelGuidePage() {
  const { settings } = useApp();
  const [dailyKm, setDailyKm] = useState(35);
  const [cityPct, setCityPct] = useState(70);
  const [homeCharging, setHomeCharging] = useState(false);
  const [longTrips, setLongTrips] = useState<"rare" | "occasional" | "frequent">("occasional");
  const [budgetLakh, setBudgetLakh] = useState(15);
  const [fuelPrices, setFuelPrices] = useState<FuelPrices>(settings.fuelPrices);
  const [aiExplain, setAiExplain] = useState<{ explanation: string; watchOut: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState("");

  const rec = useMemo(
    () =>
      evaluateFuelGuide({
        dailyKm,
        cityPct,
        homeCharging,
        longTrips,
        budgetLakh,
        fuelPrices,
      }),
    [dailyKm, cityPct, homeCharging, longTrips, budgetLakh, fuelPrices]
  );

  const askAiExplanation = async () => {
    setAiLoading(true);
    setAiNotice("");
    try {
      const r = await fetch("/api/ai/fuel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usage: { dailyKm, cityPct, homeCharging, longTrips, budgetLakh },
          recommendation: rec,
        }),
      });
      const data = await r.json();
      if (data.usedAi) setAiExplain(data);
      else setAiNotice(data.notice ?? "AI explanation unavailable.");
    } catch {
      setAiNotice("Could not reach AI explanation right now.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Fuel guide
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Cost per km and the recommendation are calculated from written rules using editable fuel prices.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <section className="lg:col-span-5 rounded-[10px] border border-line bg-surface p-5 space-y-4">
            <div>
              <label htmlFor="fg-daily" className="block text-[14px] font-medium mb-1">Daily driving (km)</label>
              <input id="fg-daily" type="number" min={0} max={400} value={dailyKm} onChange={(e) => setDailyKm(Number(e.target.value) || 0)} className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>

            <div>
              <label htmlFor="fg-split" className="block text-[14px] font-medium mb-1">
                City vs highway split: {cityPct}% city / {100 - cityPct}% highway
              </label>
              <input id="fg-split" type="range" min={0} max={100} value={cityPct} onChange={(e) => setCityPct(Number(e.target.value))} className="w-full accent-[#12202B] h-10" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fg-trips" className="block text-[14px] font-medium mb-1">Long trips</label>
                <select id="fg-trips" value={longTrips} onChange={(e) => setLongTrips(e.target.value as typeof longTrips)} className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3">
                  <option value="rare">Rare</option>
                  <option value="occasional">Occasional</option>
                  <option value="frequent">Frequent</option>
                </select>
              </div>
              <div>
                <label htmlFor="fg-budget" className="block text-[14px] font-medium mb-1">Budget (₹ lakh)</label>
                <input id="fg-budget" type="number" min={5} max={150} value={budgetLakh} onChange={(e) => setBudgetLakh(Number(e.target.value) || 0)} className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 tabular-nums" />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-[14px] font-medium min-h-[40px] cursor-pointer">
              <input type="checkbox" checked={homeCharging} onChange={(e) => setHomeCharging(e.target.checked)} className="h-4 w-4 accent-[#12202B]" />
              I have overnight home charging access
            </label>

            <div className="border-t border-line pt-4">
              <h2 className="font-display text-[15px] font-bold mb-2">Editable fuel prices</h2>
              <div className="grid grid-cols-2 gap-2.5 text-[13px]">
                <label>Petrol (₹/L)<input type="number" value={fuelPrices.petrol} onChange={(e) => setFuelPrices({ ...fuelPrices, petrol: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[38px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
                <label>Diesel (₹/L)<input type="number" value={fuelPrices.diesel} onChange={(e) => setFuelPrices({ ...fuelPrices, diesel: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[38px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
                <label>CNG (₹/kg)<input type="number" value={fuelPrices.cng} onChange={(e) => setFuelPrices({ ...fuelPrices, cng: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[38px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
                <label>Electric (₹/kWh)<input type="number" value={fuelPrices.electric} onChange={(e) => setFuelPrices({ ...fuelPrices, electric: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[38px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 space-y-5">
            <div className="rounded-[10px] border-2 border-ink bg-surface p-5">
              <span className="inline-block rounded-[6px] bg-marker px-2.5 py-0.5 text-[12px] font-bold text-ink mb-2">
                Rule-based recommendation
              </span>
              <h2 className="font-display text-[24px] font-extrabold text-ink">{rec.headline}</h2>
              <p className="mt-2 text-[15px] text-muted">{rec.summary}</p>
              <button
                type="button"
                onClick={askAiExplanation}
                disabled={aiLoading}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-route/40 bg-route/5 px-4 text-[14px] font-medium text-route"
              >
                <Sparkles className="w-4 h-4" />
                {aiLoading ? "Explaining…" : "Explain this choice with AI"}
              </button>
              {aiNotice && <p className="mt-2 text-[13px] text-caution">{aiNotice}</p>}
              {aiExplain && (
                <div className="mt-3 rounded-[8px] border border-line bg-day p-3.5 text-[14px] space-y-1">
                  <p>{aiExplain.explanation}</p>
                  <p className="text-caution font-medium">{aiExplain.watchOut}</p>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-[10px] border border-line bg-surface">
              <table className="w-full text-left text-[14px] border-collapse">
                <thead className="bg-day border-b border-line">
                  <tr>
                    <th className="px-4 py-3">Fuel</th>
                    <th className="px-4 py-3">Est. cost/km</th>
                    <th className="px-4 py-3">Monthly fuel</th>
                    <th className="px-4 py-3">Fit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rec.options.map((o) => (
                    <tr key={o.fuel}>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {o.label}
                        <span className="block text-[12px] font-normal text-muted">
                          Assumed {o.assumedEfficiency} {o.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">₹{o.costPerKm}/km</td>
                      <td className="px-4 py-3 tabular-nums">{formatINR(o.monthlyFuelCost)}</td>
                      <td className="px-4 py-3">
                        {o.fit === "strong" ? (
                          <span className="inline-flex items-center gap-1 text-go font-medium">
                            <CheckCircle2 className="w-4 h-4" /> Strong
                          </span>
                        ) : o.fit === "caution" ? (
                          <span className="inline-flex items-center gap-1 text-caution font-medium">
                            <AlertTriangle className="w-4 h-4" /> Caution
                          </span>
                        ) : (
                          <span className="text-muted">Balanced</span>
                        )}
                        <span className="block text-[12px] text-muted mt-0.5">{o.reason}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
