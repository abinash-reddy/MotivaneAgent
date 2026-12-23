export type DataStatus =
  | "official"
  | "public"
  | "user"
  | "estimated"
  | "unavailable";

export const DATA_STATUS_LABEL: Record<DataStatus, string> = {
  official: "Manufacturer",
  public: "Public source",
  user: "Added by you",
  estimated: "Estimate",
  unavailable: "Not available",
};

export interface Fact<T> {
  value: T | null;
  status: DataStatus;
  sourceName?: string;
  sourceUrl?: string;
  checkedOn?: string; // ISO date YYYY-MM-DD
}

export function unavailableFact<T>(): Fact<T> {
  return { value: null, status: "unavailable" };
}

export function fact<T>(
  value: T,
  status: Exclude<DataStatus, "unavailable">,
  meta?: { sourceName?: string; sourceUrl?: string; checkedOn?: string }
): Fact<T> {
  return {
    value,
    status,
    sourceName: meta?.sourceName,
    sourceUrl: meta?.sourceUrl,
    checkedOn: meta?.checkedOn,
  };
}

export type BodyType =
  | "hatchback"
  | "sedan"
  | "compact-suv"
  | "suv"
  | "mpv"
  | "luxury";

export const BODY_TYPE_LABELS: Record<BodyType, string> = {
  hatchback: "Hatchback",
  sedan: "Sedan",
  "compact-suv": "Compact SUV",
  suv: "SUV",
  mpv: "MPV",
  luxury: "Luxury",
};

export type FuelType = "petrol" | "diesel" | "cng" | "hybrid" | "electric";

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  petrol: "Petrol",
  diesel: "Diesel",
  cng: "CNG",
  hybrid: "Hybrid",
  electric: "Electric",
};

export type EfficiencyUnit = "km/l" | "km/kg" | "km/kWh";

export type TransmissionType = "Manual" | "AMT" | "CVT" | "DCT" | "AT" | "Single-speed";

export interface CrashRating {
  body: "Bharat NCAP" | "Global NCAP";
  stars: number; // 0 to 5
  yearTested: number;
  adultScore?: string;
  childStars?: number;
}

export interface Car {
  id: string;
  make: string;
  model: string;
  variant: string;
  modelYear: number;
  bodyType: BodyType;
  price: Fact<number>; // INR
  priceType: "ex-showroom" | "on-road";
  priceCity: string;
  fuel: FuelType;
  transmission: Fact<string>;
  engineCc: Fact<number>;
  batteryKwh: Fact<number>;
  powerPs: Fact<number>;
  torqueNm: Fact<number>;
  efficiency: Fact<number>;
  efficiencyUnit: EfficiencyUnit;
  claimedRangeKm: Fact<number>;
  seats: Fact<number>;
  bootLitres: Fact<number>;
  lengthMm: Fact<number>;
  widthMm: Fact<number>;
  heightMm: Fact<number>;
  wheelbaseMm: Fact<number>;
  groundClearanceMm: Fact<number>;
  airbags: Fact<number>;
  safetyFeatures: Fact<string[]>;
  crashRating: Fact<CrashRating>;
  warranty: Fact<string>;
  image?: string;
  sourcePageUrl?: string;
  isDemo: boolean;
  addedByUser?: boolean;
}

export function carDisplayName(car: Pick<Car, "make" | "model" | "variant">): string {
  return `${car.make} ${car.model} ${car.variant}`.trim();
}

export function isAutomatic(transmission: string | null): boolean {
  if (!transmission) return false;
  const lower = transmission.toLowerCase();
  return (
    lower.includes("amt") ||
    lower.includes("cvt") ||
    lower.includes("dca") ||
    lower.includes("dct") ||
    lower.includes("dsg") ||
    lower.includes("at") ||
    lower.includes("auto") ||
    lower.includes("ivt") ||
    lower.includes("e-cvt") ||
    lower.includes("single-speed")
  );
}

export function isManual(transmission: string | null): boolean {
  if (!transmission) return false;
  return transmission.toLowerCase().includes("manual") || transmission.toLowerCase().includes("mt");
}

export function isFactStale(checkedOn?: string, days = 90): boolean {
  if (!checkedOn) return false;
  const ts = Date.parse(checkedOn);
  if (Number.isNaN(ts)) return false;
  const diffDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  return diffDays > days;
}
