"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ChevronDown, HelpCircle, Info, UserCheck, AlertTriangle } from "lucide-react";
import { HeroRoadScene } from "@/components/brand/HeroRoadScene";
import { KmStone } from "@/components/brand/KmStone";
import { BodyIllustration } from "@/components/brand/BodyIllustration";
import { CATALOGUE_CARS } from "@/data/cars";
import { rankCars, normaliseWeights } from "@/lib/scoring/engine";
import { parsePromptRuleBased } from "@/lib/scoring/parser";
import { calculateOwnershipCost } from "@/lib/finance/ownership";
import { formatINR, formatPriceCompact } from "@/lib/format/currency";
import { BODY_TYPE_LABELS, carDisplayName, type BodyType, type FuelType } from "@/lib/types/car";
import { DEFAULT_FUEL_PRICES, DEFAULT_WEIGHTS } from "@/lib/types/needs";

const EXAMPLE_PROMPTS = [
  "I need a family car in India under ₹15 lakh. I travel daily in Hyderabad traffic, sometimes take long trips, and want automatic, good mileage and strong safety.",
  "Looking for a compact automatic SUV around ₹13 lakh with a 5-star crash rating and low running cost.",
  "Need a comfortable highway sedan under ₹20 lakh with a large boot and strong performance.",
];

const DEMO_CARS = [
  CATALOGUE_CARS.find((c) => c.id === "maruti-brezza-zxi-at")!,
  CATALOGUE_CARS.find((c) => c.id === "tata-nexon-fearless-s-dca")!,
  CATALOGUE_CARS.find((c) => c.id === "mahindra-xuv-3xo-ax5-petrol-at")!,
].filter(Boolean);

const SAMPLE_NEEDS = parsePromptRuleBased(EXAMPLE_PROMPTS[0]).needs;

const BODY_TYPES: BodyType[] = ["hatchback", "sedan", "compact-suv", "suv", "mpv", "luxury"];

const FUEL_TABLE = [
  {
    fuel: "Petrol",
    suits: "Daily city commutes under 30 km/day and budgets under ₹14 lakh",
    watchOut: "Fuel cost rises quickly on heavy highway running",
    needs: "Regular petrol stations (widely available)",
  },
  {
    fuel: "Diesel",
    suits: "High monthly distance (50+ km/day) and frequent highway trips",
    watchOut: "Higher purchase price and DPF upkeep in stop-go traffic",
    needs: "Highway usage to keep emissions system clear",
  },
  {
    fuel: "CNG",
    suits: "Budget-focused city driving with low running cost per km",
    watchOut: "Smaller boot space and fewer automatic options",
    needs: "Reliable CNG stations near home or work",
  },
  {
    fuel: "Hybrid",
    suits: "Heavy city traffic plus occasional long trips with no plug-in wait",
    watchOut: "Higher upfront price (mostly above ₹15 lakh)",
    needs: "No special charger; self-charges while driving",
  },
  {
    fuel: "Electric",
    suits: "Predictable daily driving with the lowest energy cost per km",
    watchOut: "Highway trips need route planning for fast chargers",
    needs: "Overnight home charging spot recommended",
  },
];

const DATA_LABELS = [
  {
    name: "Manufacturer",
    icon: CheckCircle2,
    tone: "text-go",
    desc: "Read directly from the carmaker's India website, brochure, or official Bharat NCAP / Global NCAP test sheet.",
  },
  {
    name: "Public source",
    icon: Info,
    tone: "text-route",
    desc: "Reported by an automotive publication or dealer listing, with the source URL and date checked.",
  },
  {
    name: "Added by you",
    icon: UserCheck,
    tone: "text-ink",
    desc: "Details you entered manually, imported from CSV, or saved from a quote link in your browser.",
  },
  {
    name: "Estimate",
    icon: AlertTriangle,
    tone: "text-caution",
    desc: "Calculated values such as EMIs, fuel cost, or the midpoint of a reported price range. Always confirm before buying.",
  },
  {
    name: "Not available",
    icon: HelpCircle,
    tone: "text-muted",
    desc: "We could not verify this fact yet, so we leave it blank instead of guessing. Missing data never counts as zero.",
  },
];

const FAQS = [
  {
    q: "Are these prices final?",
    a: "No. Prices shown in Motivane are ex-showroom reference figures. Always confirm the written on-road price (including RTO, insurance, and taxes) with an authorised dealer in your city.",
  },
  {
    q: "Does Motivane work without a Gemini API key?",
    a: "Yes. Search, filtering, ranking, comparisons, EMI and fuel calculators, saved cars, history, and the dealer checklist all work without AI. Gemini only adds natural-language extraction and plain-English explanations.",
  },
  {
    q: "Why do some cars show “Not available” for mileage or crash rating?",
    a: "Motivane never invents specifications. If a value was not verified from a source page we checked, we leave it blank and exclude that factor from the score while showing your data confidence percentage.",
  },
  {
    q: "Are my searches or saved cars sent to a server?",
    a: "Your saved cars, notes, comparisons, history, and checklist stay in your browser using IndexedDB. Only text you explicitly send to AI features is sent to Google Gemini via the server.",
  },
  {
    q: "How does Motivane rank cars?",
    a: "Every score comes from pure TypeScript math across six factors: budget fit, lifestyle fit, safety, fuel and efficiency, practicality, and performance. You can adjust the weights and watch the ranking update live.",
  },
  {
    q: "Is Motivane affiliated with any car manufacturer?",
    a: "No. Motivane is independent and does not receive commissions or sponsored placements from any manufacturer or dealer.",
  },
];

export function HeroPromptSection() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Describe how you drive and your budget, or click an example below.");
      return;
    }
    try {
      sessionStorage.setItem("motivane:pendingPrompt", trimmed);
    } catch {
      // sessionStorage blocked fallback
    }
    router.push("/discover");
  };

  return (
    <section className="relative bg-night text-night-text overflow-hidden min-h-[calc(100vh-4rem)] flex flex-col justify-center">
      {/* Subtle dusk highway SVG scene at bottom/back */}
      <div className="absolute inset-0 opacity-90">
        <HeroRoadScene />
      </div>
      {/* Readability scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(13,25,34,0.88) 0%, rgba(13,25,34,0.68) 55%, rgba(13,25,34,0.92) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-16 md:py-24">
        <div className="max-w-3xl">
          <h1
            className="font-display font-extrabold tracking-[-0.02em] leading-[1.03] text-night-text"
            style={{ fontSize: "clamp(2.75rem, 7vw, 5.5rem)" }}
          >
            Find the car that fits your life.
          </h1>
          <p className="mt-5 max-w-[58ch] text-[18px] leading-[1.6] text-night-muted">
            Tell us how you drive and what you can spend. Motivane shortlists cars and shows you exactly why.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 rounded-[10px] bg-surface p-3 sm:p-4 text-ink shadow-lg">
            <label htmlFor="hero-prompt" className="sr-only">
              Describe your car needs and budget
            </label>
            <textarea
              id="hero-prompt"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError("");
              }}
              rows={3}
              maxLength={2000}
              placeholder="Example: Family car under ₹15 lakh for Hyderabad traffic, automatic, good mileage, strong safety..."
              className="w-full resize-none rounded-[6px] border border-field-line bg-surface px-3.5 py-3 text-[16px] text-ink placeholder:text-muted focus:border-route focus:outline-none"
            />
            {error && <p className="mt-2 text-[14px] text-stop font-medium">{error}</p>}

            <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[6px] bg-marker px-6 text-[16px] font-semibold text-ink transition-opacity hover:opacity-90"
                >
                  Find my car
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  href="/cars"
                  className="text-[15px] font-medium text-route hover:underline underline-offset-4"
                >
                  Browse all cars
                </Link>
              </div>
              <span className="text-[12px] text-muted">Works offline without AI</span>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPrompt(ex);
                  setError("");
                }}
                className="rounded-[6px] border border-white/20 bg-white/5 px-3 py-2 text-left text-[13px] text-night-muted transition-colors hover:border-marker hover:text-night-text min-h-[40px]"
              >
                {idx === 0
                  ? "Family car in Hyderabad under ₹15L"
                  : idx === 1
                    ? "Safe compact SUV around ₹13L"
                    : "Highway sedan under ₹20L"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function InteractiveWeightDemo() {
  const [budgetW, setBudgetW] = useState(25);
  const [safetyW, setSafetyW] = useState(20);
  const [effW, setEffW] = useState(15);

  const weights = useMemo(
    () =>
      normaliseWeights({
        ...DEFAULT_WEIGHTS,
        budget: budgetW,
        safety: safetyW,
        fuel: effW,
      }),
    [budgetW, safetyW, effW]
  );

  const ranked = useMemo(() => rankCars(DEMO_CARS, SAMPLE_NEEDS, weights, DEMO_CARS), [weights]);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5">
          <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Why this car?
          </h2>
          <p className="mt-4 max-w-[46ch] text-[16px] text-muted">
            Move a slider and watch the real scoring function re-rank three sourced compact SUVs live.
          </p>

          <div className="mt-8 space-y-5 rounded-[10px] border border-line bg-surface p-5">
            <div>
              <div className="flex justify-between text-[14px] font-medium mb-1">
                <label htmlFor="demo-budget">Budget priority</label>
                <span className="tabular-nums text-muted">{Math.round(weights.budget)}%</span>
              </div>
              <input
                id="demo-budget"
                type="range"
                min={0}
                max={70}
                value={budgetW}
                onChange={(e) => setBudgetW(Number(e.target.value))}
                className="w-full accent-[#12202B] h-11 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[14px] font-medium mb-1">
                <label htmlFor="demo-safety">Safety priority</label>
                <span className="tabular-nums text-muted">{Math.round(weights.safety)}%</span>
              </div>
              <input
                id="demo-safety"
                type="range"
                min={0}
                max={70}
                value={safetyW}
                onChange={(e) => setSafetyW(Number(e.target.value))}
                className="w-full accent-[#12202B] h-11 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[14px] font-medium mb-1">
                <label htmlFor="demo-eff">Fuel & efficiency priority</label>
                <span className="tabular-nums text-muted">{Math.round(weights.fuel)}%</span>
              </div>
              <input
                id="demo-eff"
                type="range"
                min={0}
                max={70}
                value={effW}
                onChange={(e) => setEffW(Number(e.target.value))}
                className="w-full accent-[#12202B] h-11 cursor-pointer"
              />
            </div>
            <p className="text-[12px] text-muted">
              These weights are Motivane&apos;s starting point, not an industry rating.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3" aria-live="polite">
          {ranked.map((res, idx) => {
            const car = DEMO_CARS.find((c) => c.id === res.carId)!;
            return (
              <Link
                key={car.id}
                href={`/cars/${car.id}`}
                className="flex items-center gap-4 rounded-[10px] border border-line bg-surface p-4 sm:p-5 transition-transform duration-200 hover:border-ink/40"
              >
                <KmStone
                  value={res.score}
                  label="MATCH"
                  cap={idx === 0 ? "marker" : res.belowConfidenceThreshold ? "muted" : "go"}
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-display text-[18px] sm:text-[20px] font-bold text-ink">
                      {carDisplayName(car)}
                    </span>
                    <span className="text-[14px] tabular-nums text-muted">
                      {formatPriceCompact(car.price.value)}
                    </span>
                  </div>
                  <p className="mt-1 text-[14px] text-muted truncate">{res.oneLineReason}</p>
                </div>
                <span className="hidden sm:inline text-[13px] font-medium text-muted tabular-nums">
                  {res.confidence}% data
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const MINI_EFF_MAP: Record<FuelType, number> = {
  petrol: 16,
  diesel: 20,
  cng: 25,
  hybrid: 24,
  electric: 6.5,
};

export function MiniCostCalculator() {
  const [priceLakh, setPriceLakh] = useState(14);
  const [monthlyKm, setMonthlyKm] = useState(1000);
  const [fuel, setFuel] = useState<FuelType>("petrol");

  const result = useMemo(
    () =>
      calculateOwnershipCost({
        price: priceLakh * 100000,
        downPayment: priceLakh * 100000 * 0.2,
        annualInterestRate: 9,
        loanMonths: 60,
        monthlyKm,
        fuelPrice: DEFAULT_FUEL_PRICES[fuel],
        efficiency: MINI_EFF_MAP[fuel],
        yearlyInsurance: Math.round(priceLakh * 100000 * 0.025),
        yearlyMaintenance: fuel === "electric" ? 5000 : 10000,
        ownershipYears: 5,
      }),
    [priceLakh, monthlyKm, fuel]
  );

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5">
          <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Real monthly cost
          </h2>
          <p className="mt-4 max-w-[44ch] text-[16px] text-muted">
            Sticker price hides loan interest, fuel, and upkeep. Adjust the inputs to see the real monthly picture.
          </p>
          <Link
            href="/ownership"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-field-line bg-surface px-5 text-[15px] font-semibold text-ink hover:border-ink"
          >
            Open full calculator
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-7 rounded-[10px] border border-line bg-surface p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="mini-price" className="block text-[14px] font-medium text-ink mb-1.5">
                Car price (₹ lakh)
              </label>
              <input
                id="mini-price"
                type="number"
                min={3}
                max={150}
                step={0.5}
                value={priceLakh}
                onChange={(e) => setPriceLakh(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[16px] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="mini-km" className="block text-[14px] font-medium text-ink mb-1.5">
                Monthly km
              </label>
              <input
                id="mini-km"
                type="number"
                min={0}
                max={10000}
                step={100}
                value={monthlyKm}
                onChange={(e) => setMonthlyKm(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[16px] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="mini-fuel" className="block text-[14px] font-medium text-ink mb-1.5">
                Fuel
              </label>
              <select
                id="mini-fuel"
                value={fuel}
                onChange={(e) => setFuel(e.target.value as FuelType)}
                className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[16px]"
              >
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
                <option value="cng">CNG</option>
                <option value="hybrid">Hybrid</option>
                <option value="electric">Electric</option>
              </select>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3 border-t border-line pt-5">
            <div>
              <div className="text-[13px] text-muted">Estimated EMI (9%, 5 yr)</div>
              <div className="mt-0.5 font-display text-[26px] font-extrabold tabular-nums text-ink">
                {formatINR(result.emi)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-muted">Monthly fuel</div>
              <div className="mt-0.5 font-display text-[26px] font-extrabold tabular-nums text-ink">
                {formatINR(result.monthlyFuel)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-muted">Total monthly (avg 5 yr)</div>
              <div className="mt-0.5 font-display text-[26px] font-extrabold tabular-nums text-go">
                {formatINR(result.averageMonthlyCost)}
              </div>
            </div>
          </div>
          <p className="mt-4 text-[12px] text-muted">
            Example assumptions: 20% down payment, 9% interest, 60 months. This is an estimate, not a loan offer or an insurance quote.
          </p>
        </div>
      </div>
    </section>
  );
}

export function StaticLandingSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* 2. How it works */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28">
        <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
          How it works
        </h2>
        <p className="mt-3 max-w-[54ch] text-[16px] text-muted">
          One plain sentence becomes structured requirements, transparent scoring, and a shortlist you can defend.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3 items-stretch">
          <div className="rounded-[10px] border border-line bg-surface p-5 flex flex-col">
            <KmStone value="1" label="DESCRIBE" cap="ink" size="sm" />
            <h3 className="mt-4 font-display text-[20px] font-bold text-ink">Your words</h3>
            <p className="mt-2 text-[15px] text-muted">
              “Family car in Hyderabad under ₹15 lakh, daily traffic, automatic, good mileage and strong safety.”
            </p>
          </div>

          <div className="rounded-[10px] border border-line bg-surface p-5 flex flex-col">
            <KmStone value="2" label="CHECK" cap="route" size="sm" />
            <h3 className="mt-4 font-display text-[20px] font-bold text-ink">Editable needs</h3>
            <ul className="mt-2 space-y-1.5 text-[15px] text-ink">
              <li>Budget max: <span className="font-semibold tabular-nums">₹15 lakh</span> (Must have)</li>
              <li>Transmission: <span className="font-semibold">Automatic</span> (Must have)</li>
              <li>City: <span className="font-semibold">Hyderabad</span> (You said)</li>
              <li>Safety: <span className="font-semibold">High priority</span> (You said)</li>
            </ul>
          </div>

          <div className="rounded-[10px] border border-line bg-surface p-5 flex flex-col">
            <KmStone value="3" label="SHORTLIST" cap="marker" size="sm" />
            <h3 className="mt-4 font-display text-[20px] font-bold text-ink">Ranked by code</h3>
            <p className="mt-2 text-[15px] text-muted">
              Every car is scored across six transparent factors. Unknown specs stay blank and lower confidence instead of counting as zero.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Interactive Weight Demo */}
      <InteractiveWeightDemo />

      {/* 4. Browse by body type */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
              Browse by body type
            </h2>
            <p className="mt-2 text-[16px] text-muted">
              Side-profile illustrations on one road line. Pick a shape to filter the catalogue.
            </p>
          </div>
          <Link href="/cars" className="text-[15px] font-medium text-route hover:underline underline-offset-4">
            View all cars
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {BODY_TYPES.map((bt) => (
            <Link
              key={bt}
              href={`/cars?bodyType=${bt}`}
              className="group rounded-[10px] border border-line bg-surface p-4 flex flex-col items-center justify-end transition-colors hover:border-ink"
            >
              <BodyIllustration bodyType={bt} showLabel={false} className="w-full" />
              <span className="mt-3 font-display text-[15px] font-bold text-ink group-hover:text-route">
                {BODY_TYPE_LABELS[bt]}
              </span>
              <span className="text-[11px] text-muted">Illustration</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Real cost */}
      <MiniCostCalculator />

      {/* 6. Fuel guide */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
              Fuel guide
            </h2>
            <p className="mt-2 text-[16px] text-muted">
              Compare how each powertrain fits Indian roads before choosing a variant.
            </p>
          </div>
          <Link href="/fuel" className="text-[15px] font-medium text-route hover:underline underline-offset-4">
            Try the fuel cost tool
          </Link>
        </div>

        <div className="mt-8 overflow-x-auto rounded-[10px] border border-line bg-surface">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-line bg-day/60 text-[14px] font-semibold text-ink">
                <th className="px-4 py-3.5">Fuel</th>
                <th className="px-4 py-3.5">Suits</th>
                <th className="px-4 py-3.5">Watch out for</th>
                <th className="px-4 py-3.5">Needs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[15px]">
              {FUEL_TABLE.map((row) => (
                <tr key={row.fuel}>
                  <td className="px-4 py-3.5 font-semibold text-ink">{row.fuel}</td>
                  <td className="px-4 py-3.5 text-ink">{row.suits}</td>
                  <td className="px-4 py-3.5 text-muted">{row.watchOut}</td>
                  <td className="px-4 py-3.5 text-muted">{row.needs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7. Where the data comes from */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
        <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
          Where the data comes from
        </h2>
        <p className="mt-3 max-w-[54ch] text-[16px] text-muted">
          Every car fact carries a clickable label showing its source and the date checked.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {DATA_LABELS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.name} className="rounded-[10px] border border-line bg-surface p-4">
                <div className="flex items-center gap-2 font-semibold text-[15px] text-ink">
                  <Icon className={`w-4 h-4 ${item.tone}`} aria-hidden="true" />
                  <span>{item.name}</span>
                </div>
                <p className="mt-2 text-[14px] text-muted leading-[1.55]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 md:py-28 border-t border-line">
        <h2 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
          Honest questions
        </h2>
        <div className="mt-8 divide-y divide-line border-t border-b border-line">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full min-h-[56px] items-center justify-between gap-4 py-4 text-left font-display text-[18px] font-bold text-ink"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 pr-8 text-[15px] text-muted max-w-[66ch]">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="bg-night text-night-text">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 text-center">
          <h2 className="font-display text-[32px] sm:text-[48px] font-extrabold leading-[1.08]">
            Ready to build your shortlist?
          </h2>
          <p className="mx-auto mt-4 max-w-[48ch] text-[17px] text-night-muted">
            Your life. Your budget. Your car. Start with one sentence and adjust every detail as you go.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/discover"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-marker px-7 text-[16px] font-semibold text-ink hover:opacity-90"
            >
              Find my car
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/cars"
              className="inline-flex min-h-[48px] items-center justify-center rounded-[6px] border border-white/25 px-6 text-[16px] font-medium text-night-text hover:border-marker"
            >
              Browse cars
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
