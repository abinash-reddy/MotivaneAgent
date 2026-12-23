import type { BodyType, FuelType } from "@/lib/types/car";
import { emptyNeeds, type FollowUpQuestion, type UserNeeds } from "@/lib/types/needs";

const INDIAN_CITIES = [
  "Hyderabad",
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi",
  "New Delhi",
  "NCR",
  "Noida",
  "Gurugram",
  "Gurgaon",
  "Chennai",
  "Pune",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Surat",
  "Kochi",
  "Chandigarh",
  "Indore",
  "Lucknow",
  "Nagpur",
  "Coimbatore",
];

const KNOWN_BRANDS = [
  "Maruti Suzuki",
  "Maruti",
  "Hyundai",
  "Tata",
  "Mahindra",
  "Kia",
  "Toyota",
  "Honda",
  "Volkswagen",
  "Skoda",
  "BMW",
  "Mercedes-Benz",
  "Mercedes",
  "Audi",
  "MG",
];

function parseAmountToINR(numStr: string, unit: string): number | null {
  const num = Number(numStr.replace(/,/g, ""));
  if (!Number.isFinite(num) || num <= 0) return null;
  const u = unit.toLowerCase().trim();
  if (u.startsWith("cr") || u.includes("crore")) return Math.round(num * 1_00_00_000);
  if (u === "l" || u.startsWith("lakh") || u.startsWith("lac")) return Math.round(num * 1_00_000);
  if (u === "k") return Math.round(num * 1_000);
  if (num >= 1_00_000) return Math.round(num);
  return Math.round(num * 1_00_000);
}

/**
 * Extracts Indian budget expressions from natural text.
 * Supports: "under ₹15 lakh", "15L", "₹15,00,000", "1.2 cr", "around 12 lakh", "between 10 and 14 lakh"
 */
export function parseBudget(text: string): { min: number | null; max: number | null } {
  const cleaned = text.replace(/₹|rs\.?|inr/gi, " ").replace(/\s+/g, " ").trim();

  // "between 10 and 14 lakh" or "10-14 lakh"
  const betweenMatch = cleaned.match(
    /(?:between\s+)?(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|l|cr|crore|crores)?\s*(?:and|to|-|–)\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|l|cr|crore|crores)/i
  );
  if (betweenMatch) {
    const unit2 = betweenMatch[4];
    const unit1 = betweenMatch[2] || unit2;
    const min = parseAmountToINR(betweenMatch[1], unit1);
    const max = parseAmountToINR(betweenMatch[3], unit2);
    if (min !== null && max !== null) {
      return { min: Math.min(min, max), max: Math.max(min, max) };
    }
  }

  // Raw INR with Indian commas e.g. 15,00,000 or 1,20,00,000 or plain >= 100000
  const rawInrMatch = cleaned.match(/\b(\d{1,2}(?:,\d{2})*,\d{3}|\d{6,9})\b/);
  if (rawInrMatch) {
    const val = Number(rawInrMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val >= 100000) {
      if (/\baround\b|\bapprox\b|~/i.test(cleaned)) {
        return { min: Math.round(val * 0.9), max: Math.round(val * 1.1) };
      }
      return { min: null, max: Math.round(val) };
    }
  }

  // "around 15 lakh" / "under 15 lakh" / "15L" / "1.2 cr"
  const unitMatch = cleaned.match(
    /\b(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|l|cr|crore|crores)\b/i
  );
  if (unitMatch) {
    const val = parseAmountToINR(unitMatch[1], unitMatch[2]);
    if (val !== null) {
      if (/\baround\b|\bapprox\b|\babout\b|~/i.test(cleaned)) {
        return { min: Math.round(val * 0.9), max: Math.round(val * 1.1) };
      }
      return { min: null, max: val };
    }
  }

  return { min: null, max: null };
}

export function generateRuleBasedQuestions(needs: UserNeeds): FollowUpQuestion[] {
  const qs: FollowUpQuestion[] = [];
  if (needs.budgetMax === null) {
    qs.push({
      id: "q-budget",
      question: "What is your maximum comfortable budget (ex-showroom)?",
      field: "budgetMax",
      options: [
        { label: "Under ₹10 lakh", value: "1000000" },
        { label: "Under ₹15 lakh", value: "1500000" },
        { label: "Under ₹22 lakh", value: "2200000" },
        { label: "Over ₹30 lakh", value: "5000000" },
      ],
    });
  }
  if (needs.transmission === "any") {
    qs.push({
      id: "q-transmission",
      question: "Do you prefer an automatic for traffic, or is manual fine?",
      field: "transmission",
      options: [
        { label: "Automatic", value: "automatic" },
        { label: "Manual", value: "manual" },
        { label: "No preference", value: "any" },
      ],
    });
  }
  if (needs.homeCharging === null && (needs.fuels.length === 0 || needs.fuels.includes("electric"))) {
    qs.push({
      id: "q-charging",
      question: "Do you have access to home charging overnight?",
      field: "homeCharging",
      options: [
        { label: "Yes, home charging", value: "true" },
        { label: "No home charging", value: "false" },
      ],
    });
  }
  if (needs.seats === null && qs.length < 3) {
    qs.push({
      id: "q-seats",
      question: "How many seats do you usually need?",
      field: "seats",
      options: [
        { label: "5 seats", value: "5" },
        { label: "6–7 seats", value: "7" },
      ],
    });
  }
  return qs.slice(0, 3);
}

/**
 * Rule-based parser that works completely offline without Gemini.
 */
export function parsePromptRuleBased(text: string): { needs: UserNeeds; questions: FollowUpQuestion[] } {
  const needs = emptyNeeds();
  const lower = text.toLowerCase();

  // Budget
  const { min, max } = parseBudget(text);
  if (min !== null) {
    needs.budgetMin = min;
    needs.origins.budgetMin = "user";
  }
  if (max !== null) {
    needs.budgetMax = max;
    needs.origins.budgetMax = "user";
    needs.priorities.budgetMax = "must";
  }

  // City
  for (const city of INDIAN_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      needs.city = city === "Bangalore" ? "Bengaluru" : city === "Gurgaon" ? "Gurugram" : city;
      needs.origins.city = "user";
      break;
    }
  }

  // Fuels
  const fuels: FuelType[] = [];
  if (/\bpetrol\b/.test(lower)) fuels.push("petrol");
  if (/\bdiesel\b/.test(lower)) fuels.push("diesel");
  if (/\bcng\b/.test(lower)) fuels.push("cng");
  if (/\bhybrid\b/.test(lower)) fuels.push("hybrid");
  if (/\belectric\b|\bev\b/.test(lower)) fuels.push("electric");
  if (fuels.length > 0) {
    needs.fuels = fuels;
    needs.origins.fuels = "user";
    needs.priorities.fuels = "nice";
  }

  // Transmission
  if (/\bautomatic\b|\bauto\b|\bcvt\b|\bamt\b|\bdct\b|\bdsg\b/.test(lower)) {
    needs.transmission = "automatic";
    needs.origins.transmission = "user";
    needs.priorities.transmission = "must";
  } else if (/\bmanual\b/.test(lower)) {
    needs.transmission = "manual";
    needs.origins.transmission = "user";
    needs.priorities.transmission = "must";
  }

  // Body types
  const bodyTypes: BodyType[] = [];
  if (/\bhatchback\b|\bhatch\b/.test(lower)) bodyTypes.push("hatchback");
  if (/\bsedan\b/.test(lower)) bodyTypes.push("sedan");
  if (/\bcompact suv\b|\bc-suv\b/.test(lower)) bodyTypes.push("compact-suv");
  if (/\bsuv\b/.test(lower) && !bodyTypes.includes("compact-suv")) bodyTypes.push("suv");
  if (/\bmpv\b|\bmuv\b|\b7[\s-]?seater\b|\bfamily van\b/.test(lower)) bodyTypes.push("mpv");
  if (/\bluxury\b|\bpremium\b/.test(lower)) bodyTypes.push("luxury");
  if (bodyTypes.length > 0) {
    needs.bodyTypes = bodyTypes;
    needs.origins.bodyTypes = "user";
    needs.priorities.bodyTypes = "nice";
  }

  // Seats
  const seatsMatch = lower.match(/\b([4-8])\s*[-]?\s*seat(?:er|s)?\b/);
  if (seatsMatch) {
    needs.seats = Number(seatsMatch[1]);
    needs.origins.seats = "user";
    needs.priorities.seats = "must";
  } else if (/\bfamily\b/.test(lower)) {
    needs.seats = 5;
    needs.origins.seats = "assumed";
    needs.priorities.seats = "nice";
  }

  // Brands
  const preferred: string[] = [];
  const excluded: string[] = [];
  for (const brand of KNOWN_BRANDS) {
    const bLow = brand.toLowerCase();
    const normalised = brand === "Maruti" ? "Maruti Suzuki" : brand === "Mercedes" ? "Mercedes-Benz" : brand;
    if (new RegExp(`\\b(?:no|not|avoid|except|exclude)\\s+${bLow}\\b`, "i").test(text)) {
      if (!excluded.includes(normalised)) excluded.push(normalised);
    } else if (new RegExp(`\\b${bLow}\\b`, "i").test(text)) {
      if (!preferred.includes(normalised)) preferred.push(normalised);
    }
  }
  if (preferred.length > 0) {
    needs.preferredBrands = preferred;
    needs.origins.preferredBrands = "user";
  }
  if (excluded.length > 0) {
    needs.excludedBrands = excluded;
    needs.origins.excludedBrands = "user";
  }

  // Priorities & driving
  if (/\bsafety\b|\bsafe\b|\bncap\b|\bairbag/.test(lower)) {
    needs.safetyPriority = "high";
    needs.origins.safetyPriority = "user";
  }
  if (/\bmileage\b|\befficien|\beconomy\b|\bfuel saving/.test(lower)) {
    needs.efficiencyPriority = "high";
    needs.origins.efficiencyPriority = "user";
  }
  if (/\bperformance\b|\bfast\b|\bpower\b|\bspirited\b|\bquick\b/.test(lower)) {
    needs.performancePriority = "high";
    needs.origins.performancePriority = "user";
  }
  if (/\bboot\b|\bluggage\b|\btrunk\b/.test(lower)) {
    needs.bootNeed = "high";
    needs.origins.bootNeed = "user";
  }
  if (/\blow maintenance\b|\breliable\b|\breliability\b/.test(lower)) {
    needs.maintenancePriority = "high";
    needs.origins.maintenancePriority = "user";
  }

  if (/\btraffic\b|\bdaily\b|\bcommute\b|\bcity\b/.test(lower) && /\blong trip|\bhighway|\broad trip/.test(lower)) {
    needs.cityHighwaySplit = 65;
    needs.origins.cityHighwaySplit = "user";
  } else if (/\bhighway\b|\blong trip|\broad trip/.test(lower)) {
    needs.cityHighwaySplit = 30;
    needs.origins.cityHighwaySplit = "user";
  } else if (/\btraffic\b|\bcity\b/.test(lower)) {
    needs.cityHighwaySplit = 80;
    needs.origins.cityHighwaySplit = "user";
  }

  if (/\bhome charg/i.test(lower)) {
    needs.homeCharging = !/\bno home charg|\bwithout home charg/i.test(lower);
    needs.origins.homeCharging = "user";
  }

  return {
    needs,
    questions: generateRuleBasedQuestions(needs),
  };
}
