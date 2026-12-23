import type { BodyType, FuelType } from "./car";

export type FieldOrigin = "user" | "assumed";
export type RequirementPriority = "must" | "nice";

export interface FieldMeta<T> {
  value: T;
  origin: FieldOrigin;
  priority: RequirementPriority;
}

export type TransmissionPreference = "any" | "automatic" | "manual";
export type PriorityLevel = "low" | "medium" | "high";

export interface UserNeeds {
  country: string;
  city: string;
  budgetMin: number | null;
  budgetMax: number | null;
  bodyTypes: BodyType[];
  preferredBrands: string[];
  excludedBrands: string[];
  fuels: FuelType[];
  transmission: TransmissionPreference;
  seats: number | null;
  cityHighwaySplit: number; // % city (0-100)
  annualKm: number | null;
  safetyPriority: PriorityLevel | null;
  performancePriority: PriorityLevel | null;
  efficiencyPriority: PriorityLevel | null;
  bootNeed: PriorityLevel | null;
  maintenancePriority: PriorityLevel | null;
  ownershipYears: number | null;
  homeCharging: boolean | null;
  origins: Partial<Record<keyof Omit<UserNeeds, "origins" | "priorities">, FieldOrigin>>;
  priorities: Partial<Record<keyof Omit<UserNeeds, "origins" | "priorities">, RequirementPriority>>;
}

export function emptyNeeds(): UserNeeds {
  return {
    country: "India",
    city: "",
    budgetMin: null,
    budgetMax: null,
    bodyTypes: [],
    preferredBrands: [],
    excludedBrands: [],
    fuels: [],
    transmission: "any",
    seats: null,
    cityHighwaySplit: 70,
    annualKm: null,
    safetyPriority: null,
    performancePriority: null,
    efficiencyPriority: null,
    bootNeed: null,
    maintenancePriority: null,
    ownershipYears: 5,
    homeCharging: null,
    origins: { country: "assumed", cityHighwaySplit: "assumed", ownershipYears: "assumed" },
    priorities: {},
  };
}

export interface Weights {
  budget: number;
  lifestyle: number;
  safety: number;
  fuel: number;
  practicality: number;
  performance: number;
}

export const DEFAULT_WEIGHTS: Weights = {
  budget: 25,
  lifestyle: 25,
  safety: 20,
  fuel: 15,
  practicality: 10,
  performance: 5,
};

export const WEIGHT_LABELS: Record<keyof Weights, string> = {
  budget: "Budget fit",
  lifestyle: "Lifestyle fit",
  safety: "Safety",
  fuel: "Fuel & efficiency",
  practicality: "Practicality",
  performance: "Performance",
};

export type ShortlistRole =
  | "best-overall"
  | "best-budget"
  | "family"
  | "city"
  | "long-trips"
  | "efficiency"
  | "premium-alt";

export const ROLE_LABELS: Record<ShortlistRole, string> = {
  "best-overall": "Best overall match",
  "best-budget": "Best on budget",
  family: "Family pick",
  city: "City commuter",
  "long-trips": "Long-trip pick",
  efficiency: "Efficiency pick",
  "premium-alt": "Premium alternative",
};

export interface FactorScore {
  score: number | null; // 0-100 or null when missing
  weight: number; // normalised 0-100
  reason: string;
}

export interface ScoreResult {
  carId: string;
  score: number; // 0-100 rounded
  confidence: number; // 0-100 share of total weight with data
  belowConfidenceThreshold: boolean;
  factors: Record<keyof Weights, FactorScore>;
  met: string[];
  missed: string[];
  tradeOffs: string[];
  advantages: string[];
  disadvantages: string[];
  missingData: string[];
  roles: ShortlistRole[];
  oneLineReason: string;
}

export interface FilterDropReason {
  requirement: string;
  key: string;
  removedCount: number;
}

export interface FollowUpQuestion {
  id: string;
  question: string;
  field: "budgetMax" | "homeCharging" | "transmission" | "seats" | "annualKm" | "cityHighwaySplit" | "bodyTypes";
  options: Array<{ label: string; value: string }>;
}

export interface SavedCarEntry {
  carId: string;
  note: string;
  savedAt: string;
}

export interface SavedComparison {
  id: string;
  name: string;
  carIds: string[];
  createdAt: string;
}

export interface SearchHistoryEntry {
  id: string;
  prompt: string;
  needs: UserNeeds;
  weights: Weights;
  topCarId: string | null;
  topScore: number | null;
  resultCount: number;
  createdAt: string;
  usedAi: boolean;
}

export interface ChecklistItemDef {
  id: string;
  title: string;
  howTo: string;
}

export const DEALER_CHECKLIST: ChecklistItemDef[] = [
  {
    id: "confirm-variant",
    title: "Confirm exact variant and model year",
    howTo: "Match the VIN/manufacturing month and variant badge against the brochure before paying a booking amount.",
  },
  {
    id: "written-onroad-price",
    title: "Get a written on-road price breakup",
    howTo: "Ask for ex-showroom, GST/cess, RTO registration, road tax, TCS, FASTag, and insurance as separate lines.",
  },
  {
    id: "review-safety",
    title: "Review safety equipment in person",
    howTo: "Verify airbag count, ESC, ISOFIX mounts, hill-hold, rear camera/sensors, and three-point seatbelts on the exact trim.",
  },
  {
    id: "test-drive",
    title: "Take a realistic test drive",
    howTo: "Drive over speed breakers, slow traffic, and a short open stretch. Check visibility, seat comfort, AC cooling, and braking.",
  },
  {
    id: "service-cost",
    title: "Check scheduled service cost and intervals",
    howTo: "Ask for the official service schedule for years 1–5 and confirm what is covered under maintenance packs.",
  },
  {
    id: "compare-insurance",
    title: "Compare outside insurance quotes",
    howTo: "Get at least two zero-depreciation quotes independently; dealers will often match lower quotes.",
  },
  {
    id: "confirm-warranty",
    title: "Confirm standard and extended warranty",
    howTo: "Note years/km limits, battery warranty (if EV/hybrid), and exclusions for wear-and-tear parts.",
  },
  {
    id: "read-loan-terms",
    title: "Read loan terms and foreclosure fees",
    howTo: "Check fixed vs floating interest rate, processing fee, hypothecation charge, and prepayment penalty.",
  },
  {
    id: "question-dealer-charges",
    title: "Question optional handling and accessory charges",
    howTo: "Ask to remove unwanted accessories, coating packages, or handling fees you did not request.",
  },
  {
    id: "confirm-delivery",
    title: "Confirm delivery timeline and cancellation terms",
    howTo: "Get the expected delivery date and refund policy for booking cancellation in writing.",
  },
];

export interface ChecklistProgress {
  carId: string;
  items: Record<string, { checked: boolean; note: string }>;
  updatedAt: string;
}

export interface FuelPrices {
  petrol: number; // ₹/litre
  diesel: number; // ₹/litre
  cng: number; // ₹/kg
  hybrid: number; // ₹/litre
  electric: number; // ₹/kWh
}

export const DEFAULT_FUEL_PRICES: FuelPrices = {
  petrol: 105,
  diesel: 92,
  cng: 85,
  hybrid: 105,
  electric: 8,
};

export interface UserSettings {
  defaultCity: string;
  defaultWeights: Weights;
  fuelPrices: FuelPrices;
}

export const DEFAULT_SETTINGS: UserSettings = {
  defaultCity: "Hyderabad",
  defaultWeights: DEFAULT_WEIGHTS,
  fuelPrices: DEFAULT_FUEL_PRICES,
};
