"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  GitCompareArrows,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { KmStone } from "@/components/brand/KmStone";
import { BodyIllustration } from "@/components/brand/BodyIllustration";
import { useApp } from "@/components/providers/AppProvider";
import { formatPriceCompact } from "@/lib/format/currency";
import { adjustWeights, filterCarsByNeeds, rankCars } from "@/lib/scoring/engine";
import { parsePromptRuleBased } from "@/lib/scoring/parser";
import {
  BODY_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  carDisplayName,
  type BodyType,
  type Car,
  type FuelType,
} from "@/lib/types/car";
import {
  DEFAULT_WEIGHTS,
  ROLE_LABELS,
  WEIGHT_LABELS,
  emptyNeeds,
  type FollowUpQuestion,
  type RequirementPriority,
  type UserNeeds,
  type Weights,
} from "@/lib/types/needs";

type Step = 1 | 2 | 3 | 4;

interface AiExplanation {
  summary: string;
  advantages: string[];
  tradeOffs: string[];
}

function extractNonNullFacts(car: Car): { facts: Record<string, unknown>; missingFields: string[] } {
  const facts: Record<string, unknown> = {
    bodyType: BODY_TYPE_LABELS[car.bodyType],
    fuel: FUEL_TYPE_LABELS[car.fuel],
  };
  const missingFields: string[] = [];
  const check = (label: string, val: unknown) => {
    if (val === null || val === undefined) missingFields.push(label);
    else facts[label] = val;
  };
  check("priceINR", car.price.value);
  check("transmission", car.transmission.value);
  check("powerPs", car.powerPs.value);
  check("torqueNm", car.torqueNm.value);
  check("efficiency", car.efficiency.value !== null ? `${car.efficiency.value} ${car.efficiencyUnit}` : null);
  check("claimedRangeKm", car.claimedRangeKm.value);
  check("seats", car.seats.value);
  check("bootLitres", car.bootLitres.value);
  check("airbags", car.airbags.value);
  check("crashRating", car.crashRating.value ? `${car.crashRating.value.stars}★ ${car.crashRating.value.body}` : null);
  return { facts, missingFields };
}

export default function DiscoverPage() {
  const { allCars, isCarSaved, toggleSaveCar, addHistory } = useApp();
  const [step, setStep] = useState<Step>(1);
  const [prompt, setPrompt] = useState("");
  const [needs, setNeeds] = useState<UserNeeds>(emptyNeeds());
  const [questions, setQuestions] = useState<FollowUpQuestion[]>([]);
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [loadingExtract, setLoadingExtract] = useState(false);
  const [notice, setNotice] = useState("");
  const [usedAi, setUsedAi] = useState(false);
  const [expandedCarId, setExpandedCarId] = useState<string | null>(null);
  const [explanations, setExplanations] = useState<Record<string, AiExplanation>>({});
  const [explainLoadingId, setExplainLoadingId] = useState<string | null>(null);

  const runExtraction = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoadingExtract(true);
    setNotice("");

    try {
      const res = await fetch("/api/ai/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();
      if (data.needs) {
        setNeeds(data.needs);
        setQuestions(data.questions ?? []);
        setUsedAi(Boolean(data.usedAi));
        if (!data.usedAi) {
          setNotice(data.notice ?? "Basic mode: please check these details.");
        }
        setStep(2);
      } else {
        throw new Error("fallback");
      }
    } catch {
      const fb = parsePromptRuleBased(trimmed);
      setNeeds(fb.needs);
      setQuestions(fb.questions);
      setUsedAi(false);
      setNotice("Basic mode: please check these details.");
      setStep(2);
    } finally {
      setLoadingExtract(false);
    }
  }, []);

  // Load pending prompt from landing page (sessionStorage) or restored history
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const pending = sessionStorage.getItem("motivane:pendingPrompt");
        if (pending) {
          sessionStorage.removeItem("motivane:pendingPrompt");
          setPrompt(pending);
          void runExtraction(pending);
          return;
        }
        const restored = sessionStorage.getItem("motivane:restoreSearch");
        if (restored) {
          sessionStorage.removeItem("motivane:restoreSearch");
          const parsed = JSON.parse(restored);
          if (parsed.prompt) setPrompt(parsed.prompt);
          if (parsed.needs) setNeeds(parsed.needs);
          if (parsed.weights) setWeights(parsed.weights);
          setStep(4);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runExtraction]);

  const { filtered, dropReasons } = useMemo(
    () => filterCarsByNeeds(allCars, needs),
    [allCars, needs]
  );

  const ranked = useMemo(
    () => rankCars(filtered, needs, weights, allCars),
    [filtered, needs, weights, allCars]
  );

  const carMap = useMemo(() => new Map(allCars.map((c) => [c.id, c])), [allCars]);

  const saveSearchToHistory = async (nextStep: Step) => {
    setStep(nextStep);
    if (nextStep === 4) {
      const top = ranked[0];
      await addHistory({
        id: `hist-${Date.now().toString(36)}`,
        prompt: prompt.trim() || "Custom filters",
        needs,
        weights,
        topCarId: top?.carId ?? null,
        topScore: top?.score ?? null,
        resultCount: ranked.length,
        createdAt: new Date().toISOString(),
        usedAi,
      });
    }
  };

  const handleRelaxRequirement = (key: string) => {
    setNeeds((prev) => ({
      ...prev,
      priorities: {
        ...prev.priorities,
        [key]: "nice" as RequirementPriority,
      },
      excludedBrands: key === "excludedBrands" ? [] : prev.excludedBrands,
    }));
  };

  const requestExplanation = async (carId: string) => {
    if (explanations[carId] || explainLoadingId === carId) return;
    const car = carMap.get(carId);
    const resObj = ranked.find((r) => r.carId === carId);
    if (!car || !resObj) return;

    setExplainLoadingId(carId);
    try {
      const { facts, missingFields } = extractNonNullFacts(car);
      const r = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          needs,
          carName: carDisplayName(car),
          score: resObj.score,
          confidence: resObj.confidence,
          facts,
          missingFields,
        }),
      });
      const data = await r.json();
      if (data.usedAi && data.summary) {
        setExplanations((prev) => ({
          ...prev,
          [carId]: {
            summary: data.summary,
            advantages: data.advantages ?? [],
            tradeOffs: data.tradeOffs ?? [],
          },
        }));
      } else if (data.notice) {
        setNotice(data.notice);
      }
    } catch {
      setNotice("Could not load AI explanation. The code-based score and reasons are still shown.");
    } finally {
      setExplainLoadingId(null);
    }
  };

  const stepsMeta: Array<{ num: Step; label: string }> = [
    { num: 1, label: "DESCRIBE" },
    { num: 2, label: "CHECK" },
    { num: 3, label: "ANSWER" },
    { num: 4, label: "SHORTLIST" },
  ];

  const topMatch = ranked[0];
  const topCar = topMatch ? carMap.get(topMatch.carId) : null;

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Discover your shortlist
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Scores are calculated in code. Gemini only extracts your words and writes plain explanations.
          </p>
        </div>

        {/* KmStone Step Progress */}
        <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-3 pb-2" role="navigation" aria-label="Discovery steps">
          {stepsMeta.map((s, idx) => (
            <React.Fragment key={s.num}>
              <button
                type="button"
                onClick={() => setStep(s.num)}
                className="flex items-center shrink-0 group focus-visible:outline-2 rounded-[8px] p-0.5 sm:p-1"
              >
                <KmStone
                  value={s.num}
                  label={s.label}
                  cap={step === s.num ? "marker" : step > s.num ? "go" : "muted"}
                  size="sm"
                />
              </button>
              {idx < stepsMeta.length - 1 && (
                <div className="h-[2px] flex-1 max-w-6 sm:w-12 bg-line shrink-0" aria-hidden="true" />
              )}
            </React.Fragment>
          ))}
        </div>

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-[8px] border border-caution/35 bg-caution/5 px-4 py-3 text-[14px] text-caution">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {notice}
            </span>
            <button type="button" onClick={() => setNotice("")} className="text-[12px] underline shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {/* STEP 1: Describe */}
        {step === 1 && (
          <section className="rounded-[10px] border border-line bg-surface p-5 sm:p-6 max-w-3xl">
            <h2 className="font-display text-[22px] font-bold text-ink">Describe how you drive</h2>
            <p className="mt-1 text-[14px] text-muted">
              Include your budget (e.g. under ₹15 lakh, 15L, between 10 and 14 lakh), city, fuel, transmission, and priorities.
            </p>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="I need a family car in India under ₹15 lakh. I travel daily in Hyderabad traffic, sometimes take long trips, and want automatic, good mileage and strong safety."
              className="mt-4 w-full rounded-[6px] border border-field-line p-3.5 text-[16px] text-ink"
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loadingExtract || !prompt.trim()}
                onClick={() => runExtraction(prompt)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-[6px] bg-marker px-6 text-[16px] font-semibold text-ink disabled:opacity-50"
              >
                {loadingExtract ? "Extracting needs…" : "Extract my needs"}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[46px] items-center rounded-[6px] border border-field-line px-4 text-[15px] font-medium text-ink"
              >
                Fill form manually
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Check / Edit Needs */}
        {step === 2 && (
          <section className="space-y-6">
            <div className="rounded-[10px] border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold text-ink">Check your needs</h2>
                  <p className="text-[14px] text-muted">
                    {usedAi ? "Extracted with Gemini." : "Basic mode: please check these details."} Mark each requirement as Must have (filters cars) or Nice to have (affects score).
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {/* Budget */}
                <div className="space-y-3">
                  <h3 className="font-display text-[17px] font-bold text-ink">Budget</h3>
                  <div>
                    <div className="flex justify-between text-[13px] mb-1">
                      <label htmlFor="need-budget-max">Max budget (₹ INR)</label>
                      <span className="text-muted">{needs.origins.budgetMax === "user" ? "You said" : "Blank"}</span>
                    </div>
                    <input
                      id="need-budget-max"
                      type="number"
                      step={50000}
                      value={needs.budgetMax ?? ""}
                      onChange={(e) =>
                        setNeeds({
                          ...needs,
                          budgetMax: e.target.value ? Number(e.target.value) : null,
                          origins: { ...needs.origins, budgetMax: "user" },
                        })
                      }
                      placeholder="1500000"
                      className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 tabular-nums"
                    />
                    <div className="mt-1.5 flex gap-2">
                      {(["must", "nice"] as RequirementPriority[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setNeeds({ ...needs, priorities: { ...needs.priorities, budgetMax: p } })}
                          className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium border ${
                            (needs.priorities.budgetMax ?? "nice") === p
                              ? "border-ink bg-ink text-white"
                              : "border-line text-muted"
                          }`}
                        >
                          {p === "must" ? "Must have" : "Nice to have"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Car */}
                <div className="space-y-3">
                  <h3 className="font-display text-[17px] font-bold text-ink">Car</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="need-trans" className="block text-[13px] mb-1">Transmission</label>
                      <select
                        id="need-trans"
                        value={needs.transmission}
                        onChange={(e) =>
                          setNeeds({
                            ...needs,
                            transmission: e.target.value as UserNeeds["transmission"],
                            origins: { ...needs.origins, transmission: "user" },
                          })
                        }
                        className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3"
                      >
                        <option value="any">Any</option>
                        <option value="automatic">Automatic</option>
                        <option value="manual">Manual</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="need-seats" className="block text-[13px] mb-1">Seats</label>
                      <input
                        id="need-seats"
                        type="number"
                        min={2}
                        max={9}
                        value={needs.seats ?? ""}
                        onChange={(e) =>
                          setNeeds({
                            ...needs,
                            seats: e.target.value ? Number(e.target.value) : null,
                            origins: { ...needs.origins, seats: "user" },
                          })
                        }
                        placeholder="5"
                        className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[13px] mb-1">Body types</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(BODY_TYPE_LABELS) as BodyType[]).map((bt) => {
                        const active = needs.bodyTypes.includes(bt);
                        return (
                          <button
                            key={bt}
                            type="button"
                            onClick={() =>
                              setNeeds({
                                ...needs,
                                bodyTypes: active
                                  ? needs.bodyTypes.filter((x) => x !== bt)
                                  : [...needs.bodyTypes, bt],
                              })
                            }
                            className={`rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium ${
                              active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink"
                            }`}
                          >
                            {BODY_TYPE_LABELS[bt]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[13px] mb-1">Fuel types</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((f) => {
                        const active = needs.fuels.includes(f);
                        return (
                          <button
                            key={f}
                            type="button"
                            onClick={() =>
                              setNeeds({
                                ...needs,
                                fuels: active ? needs.fuels.filter((x) => x !== f) : [...needs.fuels, f],
                              })
                            }
                            className={`rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium ${
                              active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink"
                            }`}
                          >
                            {FUEL_TYPE_LABELS[f]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Driving */}
                <div className="space-y-3">
                  <h3 className="font-display text-[17px] font-bold text-ink">Driving</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="need-city" className="block text-[13px] mb-1">City</label>
                      <input
                        id="need-city"
                        value={needs.city}
                        onChange={(e) => setNeeds({ ...needs, city: e.target.value })}
                        placeholder="Hyderabad"
                        className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3"
                      />
                    </div>
                    <div>
                      <label htmlFor="need-split" className="block text-[13px] mb-1">
                        City driving: {needs.cityHighwaySplit}%
                      </label>
                      <input
                        id="need-split"
                        type="range"
                        min={0}
                        max={100}
                        value={needs.cityHighwaySplit}
                        onChange={(e) => setNeeds({ ...needs, cityHighwaySplit: Number(e.target.value) })}
                        className="w-full accent-[#12202B] h-11"
                      />
                    </div>
                  </div>
                </div>

                {/* Priorities */}
                <div className="space-y-3">
                  <h3 className="font-display text-[17px] font-bold text-ink">Priorities</h3>
                  <div className="flex flex-wrap gap-3">
                    <label className="inline-flex items-center gap-2 text-[14px]">
                      <input
                        type="checkbox"
                        checked={needs.homeCharging === true}
                        onChange={(e) => setNeeds({ ...needs, homeCharging: e.target.checked })}
                        className="h-4 w-4"
                      />
                      Home charging available
                    </label>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[44px] rounded-[6px] border border-field-line px-4 text-[15px] font-medium"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => (questions.length > 0 ? setStep(3) : void saveSearchToHistory(4))}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-6 text-[15px] font-semibold text-ink"
                >
                  {questions.length > 0 ? "Continue to questions" : "See shortlist"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: Answer up to 3 follow-up questions */}
        {step === 3 && (
          <section className="rounded-[10px] border border-line bg-surface p-5 sm:p-6 max-w-3xl space-y-6">
            <div>
              <h2 className="font-display text-[22px] font-bold text-ink">Quick questions</h2>
              <p className="text-[14px] text-muted">
                Answer only what matters. These can change which cars rank highest.
              </p>
            </div>

            {questions.length === 0 ? (
              <p className="text-[15px] text-muted">We already have enough detail to rank your shortlist.</p>
            ) : (
              questions.slice(0, 3).map((q) => (
                <div key={q.id} className="space-y-2 border-b border-line pb-5 last:border-b-0">
                  <div className="font-semibold text-[16px] text-ink">{q.question}</div>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setNeeds((prev) => {
                            const next = { ...prev };
                            if (q.field === "budgetMax") {
                              next.budgetMax = Number(opt.value);
                              next.priorities = { ...next.priorities, budgetMax: "must" };
                            } else if (q.field === "transmission") {
                              next.transmission = opt.value as UserNeeds["transmission"];
                              next.priorities = { ...next.priorities, transmission: opt.value === "any" ? "nice" : "must" };
                            } else if (q.field === "homeCharging") {
                              next.homeCharging = opt.value === "true";
                            } else if (q.field === "seats") {
                              next.seats = Number(opt.value);
                              next.priorities = { ...next.priorities, seats: "must" };
                            }
                            return next;
                          });
                        }}
                        className="min-h-[42px] rounded-[6px] border border-field-line bg-surface px-4 text-[14px] font-medium text-ink hover:border-ink hover:bg-day"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}

            <div className="flex justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[44px] rounded-[6px] border border-field-line px-4 text-[15px] font-medium"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void saveSearchToHistory(4)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-6 text-[15px] font-semibold text-ink"
              >
                See shortlist
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: Shortlist & live weights */}
        {step === 4 && (
          <section className="space-y-6">
            {/* Fewer than 3 cars diagnostic */}
            {filtered.length < 3 && dropReasons.length > 0 && (
              <div className="rounded-[10px] border border-caution/40 bg-caution/5 p-5">
                <h2 className="font-display text-[18px] font-bold text-caution">
                  Only {filtered.length} car{filtered.length === 1 ? "" : "s"} match your must-haves
                </h2>
                <p className="mt-1 text-[14px] text-ink">
                  <strong>{dropReasons[0].requirement}</strong> removes {dropReasons[0].removedCount} car(s). Nothing is relaxed automatically.
                </p>
                <button
                  type="button"
                  onClick={() => handleRelaxRequirement(dropReasons[0].key)}
                  className="mt-3 inline-flex min-h-[40px] items-center rounded-[6px] border border-caution bg-surface px-4 text-[14px] font-semibold text-ink"
                >
                  Relax “{dropReasons[0].requirement}” to nice-to-have
                </button>
              </div>
            )}

            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Weight sliders sidebar */}
              <aside className="lg:col-span-4 rounded-[10px] border border-line bg-surface p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[18px] font-bold">Ranking weights</h2>
                  <button
                    type="button"
                    onClick={() => setWeights(DEFAULT_WEIGHTS)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-route hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to default
                  </button>
                </div>

                {(Object.keys(DEFAULT_WEIGHTS) as Array<keyof Weights>).map((k) => (
                  <div key={k}>
                    <div className="flex justify-between text-[13px] font-medium">
                      <label htmlFor={`w-${k}`}>{WEIGHT_LABELS[k]}</label>
                      <span className="tabular-nums text-muted">{Math.round(weights[k])}%</span>
                    </div>
                    <input
                      id={`w-${k}`}
                      type="range"
                      min={0}
                      max={80}
                      value={Math.round(weights[k])}
                      onChange={(e) => setWeights((prev) => adjustWeights(prev, k, Number(e.target.value)))}
                      className="w-full accent-[#12202B] h-10 cursor-pointer"
                    />
                  </div>
                ))}

                <p className="text-[12px] text-muted border-t border-line pt-3">
                  These weights are Motivane&apos;s starting point, not an industry rating.
                </p>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full min-h-[40px] rounded-[6px] border border-field-line text-[14px] font-medium text-ink hover:border-ink"
                >
                  Edit needs
                </button>
              </aside>

              {/* Ranked Results */}
              <div className="lg:col-span-8 space-y-4" aria-live="polite">
                {ranked.length === 0 ? (
                  <div className="rounded-[10px] border border-line bg-surface p-10 text-center">
                    <p className="font-display text-[20px] font-bold">No cars matched</p>
                    <p className="mt-2 text-muted">Edit your needs or relax a must-have filter to see matches.</p>
                  </div>
                ) : (
                  <>
                    {/* Top match featured */}
                    {topMatch && topCar && (
                      <article className="rounded-[10px] border-2 border-ink bg-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className="rounded-[6px] bg-marker px-2.5 py-0.5 text-[12px] font-bold text-ink">
                            Best match for what you told us
                          </span>
                          {topMatch.roles.map((r) => (
                            <span
                              key={r}
                              className="rounded-[6px] border border-line bg-day px-2 py-0.5 text-[12px] font-medium text-ink"
                            >
                              {ROLE_LABELS[r]}
                            </span>
                          ))}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-5 items-start">
                          <KmStone
                            value={topMatch.score}
                            label="MATCH"
                            cap={topMatch.belowConfidenceThreshold ? "muted" : "marker"}
                            size="lg"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <Link
                                href={`/cars/${topCar.id}`}
                                className="font-display text-[24px] sm:text-[28px] font-extrabold text-ink hover:text-route"
                              >
                                {carDisplayName(topCar)}
                              </Link>
                              <span className="font-display text-[22px] font-extrabold tabular-nums">
                                {formatPriceCompact(topCar.price.value)}
                              </span>
                            </div>

                            <p className="mt-1.5 text-[15px] text-ink">{topMatch.oneLineReason}</p>
                            <p className="mt-1 text-[13px] text-muted tabular-nums">
                              Data confidence: {topMatch.confidence}%
                              {topMatch.belowConfidenceThreshold ? " — Not enough data to rank confidently" : ""}
                            </p>

                            <div className="mt-4 grid gap-2 sm:grid-cols-2 text-[14px]">
                              {topMatch.met.slice(0, 3).map((m, i) => (
                                <div key={i} className="flex items-start gap-1.5 text-go">
                                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                  <span>{m}</span>
                                </div>
                              ))}
                              {topMatch.missed.slice(0, 2).map((m, i) => (
                                <div key={i} className="flex items-start gap-1.5 text-stop">
                                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                  <span>{m}</span>
                                </div>
                              ))}
                            </div>

                            {explanations[topCar.id] && (
                              <div className="mt-4 rounded-[8px] border border-line bg-day p-3.5 text-[14px]">
                                <div className="font-semibold text-ink mb-1">AI explanation</div>
                                <p className="text-ink">{explanations[topCar.id].summary}</p>
                              </div>
                            )}

                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => toggleSaveCar(topCar.id)}
                                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border px-3.5 text-[14px] font-medium ${
                                  isCarSaved(topCar.id) ? "bg-go text-white border-go" : "border-field-line bg-surface text-ink"
                                }`}
                              >
                                <Bookmark className="w-4 h-4" />
                                {isCarSaved(topCar.id) ? "Saved" : "Save"}
                              </button>
                              <Link
                                href={`/compare?ids=${ranked.slice(0, 3).map((r) => r.carId).join(",")}`}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border border-field-line bg-surface px-3.5 text-[14px] font-medium text-ink"
                              >
                                <GitCompareArrows className="w-4 h-4" />
                                Compare top {Math.min(3, ranked.length)}
                              </Link>
                              <button
                                type="button"
                                onClick={() => void requestExplanation(topCar.id)}
                                disabled={explainLoadingId === topCar.id}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border border-route/40 bg-route/5 px-3.5 text-[14px] font-medium text-route"
                              >
                                <Sparkles className="w-4 h-4" />
                                {explainLoadingId === topCar.id ? "Explaining…" : "Explain with AI"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    )}

                    {/* Comparable compact rows */}
                    <div className="divide-y divide-line rounded-[10px] border border-line bg-surface">
                      {ranked.slice(1).map((res) => {
                        const car = carMap.get(res.carId);
                        if (!car) return null;
                        const expanded = expandedCarId === car.id;
                        return (
                          <div key={car.id} className="p-4 transition-transform duration-200">
                            <div className="flex items-center gap-3 sm:gap-4">
                              <KmStone
                                value={res.score}
                                label="MATCH"
                                cap={res.belowConfidenceThreshold ? "muted" : "go"}
                                size="sm"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link href={`/cars/${car.id}`} className="font-display text-[18px] font-bold text-ink hover:text-route">
                                    {carDisplayName(car)}
                                  </Link>
                                  {res.roles.map((r) => (
                                    <span key={r} className="rounded-[6px] bg-day border border-line px-2 py-0.5 text-[11px] font-medium text-ink">
                                      {ROLE_LABELS[r]}
                                    </span>
                                  ))}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
                                  <span className="tabular-nums font-semibold text-ink">{formatPriceCompact(car.price.value)}</span>
                                  <span>{FUEL_TYPE_LABELS[car.fuel]}</span>
                                  <span className="tabular-nums">{res.confidence}% data</span>
                                  {res.belowConfidenceThreshold && (
                                    <span className="text-caution font-medium">Not enough data to rank confidently</span>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setExpandedCarId(expanded ? null : car.id)}
                                aria-expanded={expanded}
                                className="inline-flex min-h-[40px] items-center gap-1 rounded-[6px] border border-line px-3 text-[13px] font-medium text-ink"
                              >
                                Details
                                <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                              </button>
                            </div>

                            {expanded && (
                              <div className="mt-4 border-t border-line pt-4 grid gap-4 sm:grid-cols-2 text-[14px]">
                                <div className="space-y-2">
                                  <div className="font-semibold text-ink">Why it matches</div>
                                  <p className="text-muted">{res.oneLineReason}</p>
                                  {res.met.length > 0 && (
                                    <ul className="space-y-1 text-go">
                                      {res.met.map((m, i) => <li key={i}>• {m}</li>)}
                                    </ul>
                                  )}
                                  {res.missed.length > 0 && (
                                    <ul className="space-y-1 text-stop">
                                      {res.missed.map((m, i) => <li key={i}>• {m}</li>)}
                                    </ul>
                                  )}
                                </div>
                                <div className="space-y-2">
                                  <div className="font-semibold text-ink">Missing data & trade-offs</div>
                                  {res.tradeOffs.length > 0 && (
                                    <ul className="space-y-1 text-caution">
                                      {res.tradeOffs.map((t, i) => <li key={i}>• {t}</li>)}
                                    </ul>
                                  )}
                                  <p className="text-muted">
                                    Missing: {res.missingData.length > 0 ? res.missingData.join(", ") : "None"}
                                  </p>
                                  <div className="flex items-center gap-3 pt-1">
                                    <BodyIllustration bodyType={car.bodyType} className="w-24" />
                                    <button
                                      type="button"
                                      onClick={() => toggleSaveCar(car.id)}
                                      className="min-h-[38px] rounded-[6px] border border-field-line px-3 text-[13px] font-medium"
                                    >
                                      {isCarSaved(car.id) ? "Saved" : "Save"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
