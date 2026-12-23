import { isAutomatic, isManual, type Car, type FuelType } from "@/lib/types/car";
import {
  DEFAULT_WEIGHTS,
  type FactorScore,
  type FilterDropReason,
  type ScoreResult,
  type ShortlistRole,
  type UserNeeds,
  type Weights,
} from "@/lib/types/needs";
import { formatPriceCompact } from "@/lib/format/currency";

export function normaliseWeights(raw: Weights): Weights {
  const keys: Array<keyof Weights> = [
    "budget",
    "lifestyle",
    "safety",
    "fuel",
    "practicality",
    "performance",
  ];
  const sum = keys.reduce((acc, k) => acc + Math.max(0, raw[k]), 0);
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  const normalised = {} as Weights;
  let running = 0;
  keys.forEach((k, idx) => {
    if (idx === keys.length - 1) {
      normalised[k] = Number(Math.max(0, 100 - running).toFixed(2));
    } else {
      const val = Number(((Math.max(0, raw[k]) / sum) * 100).toFixed(2));
      normalised[k] = val;
      running += val;
    }
  });
  return normalised;
}

export function adjustWeights(current: Weights, changedKey: keyof Weights, newValue: number): Weights {
  const clamped = Math.max(0, Math.min(100, newValue));
  const otherKeys = (Object.keys(current) as Array<keyof Weights>).filter((k) => k !== changedKey);
  const remaining = 100 - clamped;
  const otherSum = otherKeys.reduce((acc, k) => acc + Math.max(0, current[k]), 0);

  const next = { ...current, [changedKey]: clamped };
  if (otherSum <= 0) {
    const share = remaining / otherKeys.length;
    otherKeys.forEach((k) => {
      next[k] = share;
    });
  } else {
    otherKeys.forEach((k) => {
      next[k] = (Math.max(0, current[k]) / otherSum) * remaining;
    });
  }
  return normaliseWeights(next);
}

/**
 * Pure weighted score calculator handling missing (null) factors.
 * Missing data is NOT zero: exclude it and re-divide by remaining weights.
 */
export function computeWeightedScore(
  factorValues: Record<keyof Weights, number | null>,
  weights: Weights = DEFAULT_WEIGHTS
): { score: number; confidence: number; belowConfidenceThreshold: boolean } {
  const w = normaliseWeights(weights);
  const keys = Object.keys(w) as Array<keyof Weights>;

  let totalWeight = 0;
  let availableWeight = 0;
  let weightedSum = 0;

  for (const k of keys) {
    const wk = w[k];
    totalWeight += wk;
    const val = factorValues[k];
    if (val !== null && Number.isFinite(val)) {
      availableWeight += wk;
      weightedSum += val * wk;
    }
  }

  const confidence = totalWeight > 0 ? Math.round((availableWeight / totalWeight) * 100) : 0;
  const score = availableWeight > 0 ? Math.round(weightedSum / availableWeight) : 0;
  return {
    score,
    confidence,
    belowConfidenceThreshold: confidence < 60,
  };
}

function clamp100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function meetsMustHave(car: Car, needs: UserNeeds, checkKey: string): boolean {
  switch (checkKey) {
    case "budgetMax":
      if (needs.budgetMax === null || needs.priorities.budgetMax !== "must") return true;
      if (car.price.value === null) return true; // never silently eliminate missing price
      return car.price.value <= needs.budgetMax;
    case "transmission":
      if (needs.transmission === "any" || needs.priorities.transmission !== "must") return true;
      if (!car.transmission.value) return true;
      return needs.transmission === "automatic"
        ? isAutomatic(car.transmission.value)
        : isManual(car.transmission.value);
    case "seats":
      if (needs.seats === null || needs.priorities.seats !== "must") return true;
      if (car.seats.value === null) return true;
      return car.seats.value >= needs.seats;
    case "fuels":
      if (needs.fuels.length === 0 || needs.priorities.fuels !== "must") return true;
      return needs.fuels.includes(car.fuel);
    case "bodyTypes":
      if (needs.bodyTypes.length === 0 || needs.priorities.bodyTypes !== "must") return true;
      return needs.bodyTypes.includes(car.bodyType);
    case "excludedBrands":
      if (needs.excludedBrands.length === 0) return true;
      return !needs.excludedBrands.some((b) => b.toLowerCase() === car.make.toLowerCase());
    default:
      return true;
  }
}

export function filterCarsByNeeds(
  cars: Car[],
  needs: UserNeeds
): { filtered: Car[]; dropReasons: FilterDropReason[] } {
  const checks: Array<{ key: string; label: string }> = [
    { key: "budgetMax", label: `Budget ≤ ${needs.budgetMax ? formatPriceCompact(needs.budgetMax) : ""}` },
    { key: "transmission", label: `Transmission: ${needs.transmission}` },
    { key: "seats", label: `At least ${needs.seats} seats` },
    { key: "fuels", label: `Fuel: ${needs.fuels.join(", ")}` },
    { key: "bodyTypes", label: `Body type: ${needs.bodyTypes.join(", ")}` },
    { key: "excludedBrands", label: `Excluded brands: ${needs.excludedBrands.join(", ")}` },
  ];

  const dropReasons: FilterDropReason[] = [];
  for (const c of checks) {
    const removed = cars.filter((car) => !meetsMustHave(car, needs, c.key)).length;
    if (removed > 0) {
      dropReasons.push({ key: c.key, requirement: c.label, removedCount: removed });
    }
  }
  dropReasons.sort((a, b) => b.removedCount - a.removedCount);

  const filtered = cars.filter((car) => checks.every((c) => meetsMustHave(car, needs, c.key)));
  return { filtered, dropReasons };
}

function getPeerAverages(cars: Car[]) {
  const effByFuel: Partial<Record<FuelType, number[]>> = {};
  const powerByBody: Record<string, number[]> = {};

  for (const car of cars) {
    if (car.efficiency.value !== null) {
      if (!effByFuel[car.fuel]) effByFuel[car.fuel] = [];
      effByFuel[car.fuel]!.push(car.efficiency.value);
    }
    if (car.powerPs.value !== null) {
      if (!powerByBody[car.bodyType]) powerByBody[car.bodyType] = [];
      powerByBody[car.bodyType].push(car.powerPs.value);
    }
  }

  return { effByFuel, powerByBody };
}

export function scoreCar(
  car: Car,
  needs: UserNeeds,
  weights: Weights,
  catalogue: Car[]
): ScoreResult {
  const w = normaliseWeights(weights);
  const { effByFuel, powerByBody } = getPeerAverages(catalogue);

  const met: string[] = [];
  const missed: string[] = [];
  const advantages: string[] = [];
  const disadvantages: string[] = [];
  const tradeOffs: string[] = [];
  const missingData: string[] = [];

  // 1. Budget fit (100 within budget, falling to 0 at 20% over)
  let budgetScore: number | null = null;
  let budgetReason = "Price not available.";
  if (car.price.value !== null) {
    const price = car.price.value;
    if (needs.budgetMax !== null) {
      if (price <= needs.budgetMax) {
        budgetScore = 100;
        const diff = needs.budgetMax - price;
        budgetReason = diff > 0 ? `${formatPriceCompact(diff)} under your budget.` : "Right at your budget.";
        met.push(`Within ${formatPriceCompact(needs.budgetMax)} budget`);
        if (needs.budgetMin !== null && price < needs.budgetMin) {
          budgetScore = 88;
          tradeOffs.push("Below your stated minimum budget");
        }
      } else {
        const overRatio = (price - needs.budgetMax) / needs.budgetMax;
        budgetScore = overRatio >= 0.2 ? 0 : clamp100((1 - overRatio / 0.2) * 100);
        const overAmt = price - needs.budgetMax;
        budgetReason = `${formatPriceCompact(overAmt)} over your budget.`;
        missed.push(`${formatPriceCompact(overAmt)} over budget`);
        disadvantages.push(`Priced ${formatPriceCompact(overAmt)} above budget`);
      }
    } else {
      budgetScore = 75;
      budgetReason = `Priced at ${formatPriceCompact(price)} (no max budget set).`;
    }
  } else {
    missingData.push("Price");
  }

  // 2. Lifestyle fit (seats, body type, size, transmission vs city/highway)
  let lifestyleScore: number | null = null;
  const lifestyleChecks: number[] = [];
  const lifestyleNotes: string[] = [];

  if (car.transmission.value !== null) {
    if (needs.transmission === "automatic") {
      if (isAutomatic(car.transmission.value)) {
        lifestyleChecks.push(100);
        met.push("Automatic transmission");
        lifestyleNotes.push("automatic suits traffic");
      } else {
        lifestyleChecks.push(30);
        missed.push("Manual only (you asked for automatic)");
      }
    } else if (needs.transmission === "manual") {
      if (isManual(car.transmission.value)) {
        lifestyleChecks.push(100);
        met.push("Manual transmission");
      } else {
        lifestyleChecks.push(40);
        missed.push("Automatic only");
      }
    } else {
      lifestyleChecks.push(needs.cityHighwaySplit >= 65 && isAutomatic(car.transmission.value) ? 95 : 80);
    }
  } else {
    missingData.push("Transmission");
  }

  if (needs.bodyTypes.length > 0) {
    if (needs.bodyTypes.includes(car.bodyType)) {
      lifestyleChecks.push(100);
      met.push(`Matches ${car.bodyType.replace("-", " ")} preference`);
    } else {
      lifestyleChecks.push(55);
      tradeOffs.push(`Different body type (${car.bodyType.replace("-", " ")})`);
    }
  }

  if (car.lengthMm.value !== null) {
    if (needs.cityHighwaySplit >= 65) {
      // City-heavy prefers compact footprint
      lifestyleChecks.push(car.lengthMm.value <= 4100 ? 95 : car.lengthMm.value <= 4500 ? 80 : 62);
      if (car.lengthMm.value <= 4100) advantages.push("Compact length for city parking");
      if (car.lengthMm.value > 4600) tradeOffs.push("Long body for tight city lanes");
    } else {
      // Highway-heavy appreciates wheelbase/length stability
      lifestyleChecks.push(car.lengthMm.value >= 4300 ? 95 : 78);
    }
  }

  if (needs.preferredBrands.length > 0) {
    if (needs.preferredBrands.some((b) => b.toLowerCase() === car.make.toLowerCase())) {
      lifestyleChecks.push(100);
      met.push(`Preferred brand (${car.make})`);
    }
  }

  if (lifestyleChecks.length > 0) {
    lifestyleScore = clamp100(lifestyleChecks.reduce((a, b) => a + b, 0) / lifestyleChecks.length);
  }

  // 3. Safety (crash rating if sourced, airbags, key safety features)
  let safetyScore: number | null = null;
  let safetyReason = "Safety data not available.";
  const safetyParts: number[] = [];

  if (car.crashRating.value !== null) {
    const stars = car.crashRating.value.stars;
    safetyParts.push(clamp100((stars / 5) * 100));
    if (stars >= 4) {
      met.push(`${stars}-star ${car.crashRating.value.body} rating`);
      advantages.push(`${stars}-star crash rating (${car.crashRating.value.body})`);
    } else {
      missed.push(`${stars}-star ${car.crashRating.value.body} rating`);
    }
  } else {
    missingData.push("Crash rating");
  }

  if (car.airbags.value !== null) {
    const abScore = car.airbags.value >= 6 ? 100 : car.airbags.value >= 4 ? 75 : 50;
    safetyParts.push(abScore);
    if (car.airbags.value >= 6) advantages.push(`${car.airbags.value} airbags`);
  } else {
    missingData.push("Airbags");
  }

  if (car.safetyFeatures.value !== null && car.safetyFeatures.value.length > 0) {
    const fLow = car.safetyFeatures.value.map((s) => s.toLowerCase());
    let fScore = 50;
    if (fLow.some((s) => s.includes("esc") || s.includes("esp") || s.includes("stability"))) fScore += 20;
    if (fLow.some((s) => s.includes("isofix"))) fScore += 10;
    if (fLow.some((s) => s.includes("adas") || s.includes("aeb") || s.includes("lane"))) fScore += 15;
    if (fLow.some((s) => s.includes("hill"))) fScore += 5;
    safetyParts.push(clamp100(fScore));
  }

  if (safetyParts.length > 0) {
    // Only give a safety score if at least crash rating or airbags is sourced
    safetyScore = clamp100(safetyParts.reduce((a, b) => a + b, 0) / safetyParts.length);
    safetyReason =
      car.crashRating.value !== null
        ? `${car.crashRating.value.stars}-star ${car.crashRating.value.body} rating${car.airbags.value !== null ? `, ${car.airbags.value} airbags` : ""}.`
        : `${car.airbags.value ?? "Unknown"} airbags; crash rating not available.`;
  }

  // 4. Fuel & efficiency (fuel match + efficiency compared to same fuel type)
  let fuelScore: number | null = null;
  let fuelReason = "Efficiency data not available.";
  const fuelParts: number[] = [];

  if (needs.fuels.length > 0) {
    if (needs.fuels.includes(car.fuel)) {
      fuelParts.push(100);
      met.push(`${car.fuel.toUpperCase() === "CNG" ? "CNG" : car.fuel} fuel match`);
    } else {
      fuelParts.push(35);
      missed.push(`Runs on ${car.fuel}, not ${needs.fuels.join("/")}`);
    }
  }

  if (car.efficiency.value !== null) {
    const peers = effByFuel[car.fuel] ?? [car.efficiency.value];
    const minE = Math.min(...peers);
    const maxE = Math.max(...peers);
    const rel = maxE === minE ? 80 : 50 + ((car.efficiency.value - minE) / (maxE - minE)) * 50;
    fuelParts.push(clamp100(rel));
    fuelReason = `${car.efficiency.value} ${car.efficiencyUnit} (${car.fuel}).`;
    if (rel >= 85) advantages.push(`Strong ${car.fuel} efficiency (${car.efficiency.value} ${car.efficiencyUnit})`);
  } else {
    missingData.push("Efficiency");
  }

  if (car.fuel === "electric" && needs.homeCharging === false) {
    fuelParts.push(35);
    tradeOffs.push("EV without home charging access");
  }

  if (fuelParts.length > 0) {
    fuelScore = clamp100(fuelParts.reduce((a, b) => a + b, 0) / fuelParts.length);
  }

  // 5. Practicality (boot + seats vs need)
  let practicalityScore: number | null = null;
  let practicalityReason = "Boot and seating data not available.";
  const pracParts: number[] = [];

  if (car.seats.value !== null) {
    const needed = needs.seats ?? 5;
    if (car.seats.value >= needed) {
      pracParts.push(100);
      if (needs.seats !== null) met.push(`${car.seats.value} seats`);
    } else {
      pracParts.push(40);
      missed.push(`Only ${car.seats.value} seats (need ${needed})`);
    }
  } else {
    missingData.push("Seats");
  }

  if (car.bootLitres.value !== null) {
    const boot = car.bootLitres.value;
    const bScore = boot >= 450 ? 100 : boot >= 350 ? 85 : boot >= 280 ? 70 : 50;
    pracParts.push(bScore);
    if (boot >= 450) advantages.push(`Large ${boot} L boot`);
    if (boot < 280) disadvantages.push(`Smaller ${boot} L boot`);
  } else {
    missingData.push("Boot space");
  }

  if (pracParts.length > 0) {
    practicalityScore = clamp100(pracParts.reduce((a, b) => a + b, 0) / pracParts.length);
    practicalityReason = `${car.seats.value ?? "?"} seats, ${car.bootLitres.value !== null ? `${car.bootLitres.value} L boot` : "boot not available"}.`;
  }

  // 6. Performance (power/torque within same body type)
  let performanceScore: number | null = null;
  let performanceReason = "Power data not available.";
  if (car.powerPs.value !== null) {
    const peers = powerByBody[car.bodyType] ?? [car.powerPs.value];
    const minP = Math.min(...peers);
    const maxP = Math.max(...peers);
    performanceScore = maxP === minP ? 75 : clamp100(45 + ((car.powerPs.value - minP) / (maxP - minP)) * 55);
    performanceReason = `${car.powerPs.value} PS${car.torqueNm.value !== null ? ` / ${car.torqueNm.value} Nm` : ""}.`;
  } else {
    missingData.push("Power");
  }

  const rawFactors: Record<keyof Weights, number | null> = {
    budget: budgetScore,
    lifestyle: lifestyleScore,
    safety: safetyScore,
    fuel: fuelScore,
    practicality: practicalityScore,
    performance: performanceScore,
  };

  const { score, confidence, belowConfidenceThreshold } = computeWeightedScore(rawFactors, w);

  const factors: Record<keyof Weights, FactorScore> = {
    budget: { score: budgetScore, weight: w.budget, reason: budgetReason },
    lifestyle: {
      score: lifestyleScore,
      weight: w.lifestyle,
      reason: lifestyleNotes.length > 0 ? lifestyleNotes.join(", ") + "." : "Matched against driving style and body preference.",
    },
    safety: { score: safetyScore, weight: w.safety, reason: safetyReason },
    fuel: { score: fuelScore, weight: w.fuel, reason: fuelReason },
    practicality: { score: practicalityScore, weight: w.practicality, reason: practicalityReason },
    performance: { score: performanceScore, weight: w.performance, reason: performanceReason },
  };

  const oneLineReason =
    met.length > 0
      ? `Matches on ${met.slice(0, 2).join(" and ").toLowerCase()}${missed.length > 0 ? `, though ${missed[0].toLowerCase()}` : ""}.`
      : belowConfidenceThreshold
        ? "Not enough verified data to rank confidently."
        : "Solid balance across the available specifications.";

  return {
    carId: car.id,
    score,
    confidence,
    belowConfidenceThreshold,
    factors,
    met,
    missed,
    tradeOffs,
    advantages,
    disadvantages,
    missingData,
    roles: [],
    oneLineReason,
  };
}

export function rankCars(
  cars: Car[],
  needs: UserNeeds,
  weights: Weights = DEFAULT_WEIGHTS,
  catalogue: Car[] = cars
): ScoreResult[] {
  if (cars.length === 0) return [];
  const results = cars.map((car) => scoreCar(car, needs, weights, catalogue));

  // Confident matches first, then below-60% confidence
  results.sort((a, b) => {
    if (a.belowConfidenceThreshold !== b.belowConfidenceThreshold) {
      return a.belowConfidenceThreshold ? 1 : -1;
    }
    return b.score - a.score;
  });

  // Assign shortlist roles from clear rules in code
  const carMap = new Map(cars.map((c) => [c.id, c]));
  const addRole = (id: string | undefined, role: ShortlistRole) => {
    if (!id) return;
    const r = results.find((x) => x.carId === id);
    if (r && !r.roles.includes(role)) r.roles.push(role);
  };

  const confident = results.filter((r) => !r.belowConfidenceThreshold);
  if (confident.length > 0) {
    addRole(confident[0].carId, "best-overall");
  }

  // Best on budget: highest score among cars within budget (lowest price tiebreak)
  const withinBudget = confident.filter((r) => {
    const p = carMap.get(r.carId)?.price.value;
    if (p === null || p === undefined) return false;
    return needs.budgetMax === null ? true : p <= needs.budgetMax;
  });
  if (withinBudget.length > 0) {
    const bestBudget = [...withinBudget].sort((a, b) => {
      const pa = carMap.get(a.carId)?.price.value ?? Infinity;
      const pb = carMap.get(b.carId)?.price.value ?? Infinity;
      if (Math.abs(b.score - a.score) > 10) return b.score - a.score;
      return pa - pb;
    })[0];
    addRole(bestBudget.carId, "best-budget");
  }

  // Family: >= 5 seats, safety score >= 70, practicality >= 75
  const family = confident.find((r) => {
    const c = carMap.get(r.carId);
    return (c?.seats.value ?? 0) >= 5 && (r.factors.safety.score ?? 0) >= 70 && (r.factors.practicality.score ?? 0) >= 75;
  });
  addRole(family?.carId, "family");

  // City: length <= 4200mm and automatic or compact
  const city = confident.find((r) => {
    const c = carMap.get(r.carId);
    if (!c) return false;
    return (c.lengthMm.value ?? 9999) <= 4200 && isAutomatic(c.transmission.value);
  });
  addRole(city?.carId, "city");

  // Long trips: boot >= 400 and not short-range EV
  const longTrip = confident.find((r) => {
    const c = carMap.get(r.carId);
    if (!c) return false;
    return (c.bootLitres.value ?? 0) >= 400 && (c.fuel !== "electric" || (c.claimedRangeKm.value ?? 0) >= 400);
  });
  addRole(longTrip?.carId, "long-trips");

  // Efficiency: highest fuel factor score with sourced efficiency
  const effPick = [...confident]
    .filter((r) => r.factors.fuel.score !== null && carMap.get(r.carId)?.efficiency.value !== null)
    .sort((a, b) => (b.factors.fuel.score ?? 0) - (a.factors.fuel.score ?? 0))[0];
  addRole(effPick?.carId, "efficiency");

  // Premium alternative: above budget up to 25% over or luxury body type
  if (needs.budgetMax !== null) {
    const premium = catalogue
      .filter((c) => c.price.value !== null && c.price.value > needs.budgetMax! && c.price.value <= needs.budgetMax! * 1.25)
      .sort((a, b) => (a.price.value ?? 0) - (b.price.value ?? 0))[0];
    if (premium && results.some((r) => r.carId === premium.id)) {
      addRole(premium.id, "premium-alt");
    }
  }

  return results;
}

export interface BudgetAlternativeDiff {
  car: Car;
  priceDiff: number; // negative = cheaper
  diffs: string[];
}

export function getBudgetAlternatives(target: Car, budgetMax: number, catalogue: Car[]): BudgetAlternativeDiff[] {
  if (target.price.value === null || target.price.value <= budgetMax) return [];
  return catalogue
    .filter((c) => c.id !== target.id && c.price.value !== null && c.price.value <= budgetMax)
    .sort((a, b) => Math.abs((a.price.value ?? 0) - budgetMax) - Math.abs((b.price.value ?? 0) - budgetMax))
    .slice(0, 3)
    .map((alt) => {
      const priceDiff = (alt.price.value ?? 0) - (target.price.value ?? 0);
      const diffs: string[] = [`${formatPriceCompact(Math.abs(priceDiff))} less`];
      if (alt.bootLitres.value !== null && target.bootLitres.value !== null) {
        const bDiff = alt.bootLitres.value - target.bootLitres.value;
        if (bDiff !== 0) diffs.push(`${Math.abs(bDiff)} L ${bDiff > 0 ? "more" : "less"} boot`);
      }
      if (alt.powerPs.value !== null && target.powerPs.value !== null) {
        const pDiff = alt.powerPs.value - target.powerPs.value;
        if (Math.abs(pDiff) >= 5) diffs.push(`${Math.abs(pDiff)} PS ${pDiff > 0 ? "more" : "less"} power`);
      }
      if (alt.fuel !== target.fuel) {
        diffs.push(`${alt.fuel} instead of ${target.fuel}`);
      }
      if (alt.bodyType !== target.bodyType) {
        diffs.push(`${alt.bodyType.replace("-", " ")} body`);
      }
      return { car: alt, priceDiff, diffs };
    });
}
