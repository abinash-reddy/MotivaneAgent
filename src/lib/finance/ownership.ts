import type { FuelType } from "@/lib/types/car";
import type { FuelPrices } from "@/lib/types/needs";

export interface OwnershipInputs {
  price: number;
  downPayment: number;
  annualInterestRate: number; // e.g. 9 for 9%
  loanMonths: number;
  monthlyKm: number;
  fuelPrice: number; // ₹/unit
  efficiency: number; // km/unit
  yearlyInsurance: number;
  yearlyMaintenance: number;
  ownershipYears: number;
  resaleValue?: number;
}

export interface OwnershipBreakdown {
  loanAmount: number;
  effectiveDownPayment: number;
  emi: number; // rounded integer INR
  totalLoanRepayment: number; // rounded integer INR
  totalInterest: number; // rounded integer INR
  monthlyFuel: number; // rounded integer INR
  yearlyFuel: number; // rounded integer INR
  emisPaidInPeriod: number;
  loanBalanceAtEnd: number;
  totalFuelInPeriod: number;
  totalInsuranceInPeriod: number;
  totalMaintenanceInPeriod: number;
  resaleValue: number;
  totalCost: number;
  averageYearlyCost: number;
  averageMonthlyCost: number;
  fuelCostPerKm: number | null;
}

function safeNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function calculateEmi(principal: number, annualRatePct: number, months: number): number {
  const loan = safeNonNegative(principal);
  const n = Math.floor(safeNonNegative(months));
  if (loan === 0 || n === 0) return 0;

  const r = safeNonNegative(annualRatePct) / 12 / 100;
  if (r === 0) return loan / n;

  const factor = Math.pow(1 + r, n);
  const denom = factor - 1;
  if (!Number.isFinite(factor) || denom === 0) return loan / n;
  return (loan * r * factor) / denom;
}

export function calculateLoanBalance(
  principal: number,
  annualRatePct: number,
  totalMonths: number,
  monthsPaid: number
): number {
  const loan = safeNonNegative(principal);
  const n = Math.floor(safeNonNegative(totalMonths));
  const p = Math.min(Math.floor(safeNonNegative(monthsPaid)), n);
  if (loan === 0 || n === 0 || p >= n) return 0;

  const r = safeNonNegative(annualRatePct) / 12 / 100;
  if (r === 0) return Math.max(0, loan * (1 - p / n));

  const factorN = Math.pow(1 + r, n);
  const factorP = Math.pow(1 + r, p);
  const balance = (loan * (factorN - factorP)) / (factorN - 1);
  return Number.isFinite(balance) && balance > 0 ? balance : 0;
}

export function calculateMonthlyFuel(monthlyKm: number, efficiency: number, fuelPrice: number): number {
  const km = safeNonNegative(monthlyKm);
  const eff = safeNonNegative(efficiency);
  const price = safeNonNegative(fuelPrice);
  if (km === 0 || eff === 0 || price === 0) return 0;
  return (km / eff) * price;
}

export function calculateOwnershipCost(inputs: OwnershipInputs): OwnershipBreakdown {
  const price = safeNonNegative(inputs.price);
  const rawDown = safeNonNegative(inputs.downPayment);
  const effectiveDownPayment = Math.min(rawDown, price);
  const loanAmount = Math.max(0, price - effectiveDownPayment);
  const rate = safeNonNegative(inputs.annualInterestRate);
  const loanMonths = Math.floor(safeNonNegative(inputs.loanMonths));
  const years = Math.max(0.5, safeNonNegative(inputs.ownershipYears));
  const periodMonths = Math.round(years * 12);

  const rawEmi = loanAmount > 0 && loanMonths > 0 ? calculateEmi(loanAmount, rate, loanMonths) : 0;
  const rawTotalLoanRepayment = loanAmount > 0 && loanMonths > 0 ? rawEmi * loanMonths : 0;
  const rawTotalInterest = Math.max(0, rawTotalLoanRepayment - loanAmount);

  const monthsPaidInPeriod = loanAmount > 0 && loanMonths > 0 ? Math.min(periodMonths, loanMonths) : 0;
  const emisPaidInPeriod = rawEmi * monthsPaidInPeriod;
  const loanBalanceAtEnd =
    loanAmount > 0 && loanMonths > 0
      ? calculateLoanBalance(loanAmount, rate, loanMonths, monthsPaidInPeriod)
      : 0;

  const rawMonthlyFuel = calculateMonthlyFuel(inputs.monthlyKm, inputs.efficiency, inputs.fuelPrice);
  const yearlyFuel = rawMonthlyFuel * 12;
  const totalFuelInPeriod = rawMonthlyFuel * periodMonths;

  const totalInsuranceInPeriod = safeNonNegative(inputs.yearlyInsurance) * years;
  const totalMaintenanceInPeriod = safeNonNegative(inputs.yearlyMaintenance) * years;
  const resaleValue = safeNonNegative(inputs.resaleValue ?? 0);

  const totalCost = Math.max(
    0,
    effectiveDownPayment +
      emisPaidInPeriod +
      totalFuelInPeriod +
      totalInsuranceInPeriod +
      totalMaintenanceInPeriod +
      loanBalanceAtEnd -
      resaleValue
  );

  const fuelCostPerKm =
    safeNonNegative(inputs.efficiency) > 0 && safeNonNegative(inputs.fuelPrice) > 0
      ? safeNonNegative(inputs.fuelPrice) / safeNonNegative(inputs.efficiency)
      : null;

  return {
    loanAmount: Math.round(loanAmount),
    effectiveDownPayment: Math.round(effectiveDownPayment),
    emi: Math.round(rawEmi),
    totalLoanRepayment: Math.round(rawTotalLoanRepayment),
    totalInterest: Math.round(rawTotalInterest),
    monthlyFuel: Math.round(rawMonthlyFuel),
    yearlyFuel: Math.round(yearlyFuel),
    emisPaidInPeriod: Math.round(emisPaidInPeriod),
    loanBalanceAtEnd: Math.round(loanBalanceAtEnd),
    totalFuelInPeriod: Math.round(totalFuelInPeriod),
    totalInsuranceInPeriod: Math.round(totalInsuranceInPeriod),
    totalMaintenanceInPeriod: Math.round(totalMaintenanceInPeriod),
    resaleValue: Math.round(resaleValue),
    totalCost: Math.round(totalCost),
    averageYearlyCost: Math.round(totalCost / years),
    averageMonthlyCost: Math.round(totalCost / periodMonths),
    fuelCostPerKm: fuelCostPerKm !== null ? Number(fuelCostPerKm.toFixed(2)) : null,
  };
}

export function getFuelUnit(fuel: FuelType): "₹/litre" | "₹/kg" | "₹/kWh" {
  if (fuel === "cng") return "₹/kg";
  if (fuel === "electric") return "₹/kWh";
  return "₹/litre";
}

export interface FuelGuideInputs {
  dailyKm: number;
  cityPct: number;
  homeCharging: boolean;
  longTrips: "rare" | "occasional" | "frequent";
  budgetLakh: number;
  fuelPrices: FuelPrices;
}

export interface FuelGuideOption {
  fuel: FuelType;
  label: string;
  costPerKm: number;
  monthlyFuelCost: number;
  assumedEfficiency: number;
  unit: string;
  fit: "strong" | "good" | "caution";
  reason: string;
}

export interface FuelGuideRecommendation {
  recommended: FuelType;
  headline: string;
  summary: string;
  options: FuelGuideOption[];
}

export function evaluateFuelGuide(input: FuelGuideInputs): FuelGuideRecommendation {
  const dailyKm = safeNonNegative(input.dailyKm);
  const monthlyKm = dailyKm * 30;
  const effAssumptions: Record<FuelType, { eff: number; unit: string }> = {
    petrol: { eff: 16, unit: "km/l" },
    diesel: { eff: 20, unit: "km/l" },
    cng: { eff: 25, unit: "km/kg" },
    hybrid: { eff: 24, unit: "km/l" },
    electric: { eff: 6.5, unit: "km/kWh" },
  };

  const options: FuelGuideOption[] = (["petrol", "diesel", "cng", "hybrid", "electric"] as FuelType[]).map(
    (fuel) => {
      const { eff, unit } = effAssumptions[fuel];
      const price = input.fuelPrices[fuel];
      const costPerKm = Number((price / eff).toFixed(2));
      const monthlyFuelCost = Math.round(costPerKm * monthlyKm);
      let fit: "strong" | "good" | "caution" = "good";
      let reason = "";

      if (fuel === "electric") {
        if (input.homeCharging && input.longTrips !== "frequent" && dailyKm >= 25) {
          fit = "strong";
          reason = "Lowest running cost per km and ideal for predictable daily driving with home charging.";
        } else if (!input.homeCharging) {
          fit = "caution";
          reason = "Without home charging, relying on public chargers reduces convenience and raises cost.";
        } else if (input.longTrips === "frequent") {
          fit = "caution";
          reason = "Frequent long trips need charger planning and stop time.";
        } else {
          fit = "good";
          reason = "Low running cost, though low daily km takes longer to recover higher upfront price.";
        }
      } else if (fuel === "hybrid") {
        if (input.budgetLakh >= 15 && input.cityPct >= 50) {
          fit = "strong";
          reason = "Self-charging strong efficiency in stop-go traffic with no plug-in range anxiety.";
        } else if (input.budgetLakh < 15) {
          fit = "caution";
          reason = "Most strong hybrids start above ₹15 lakh, which stretches tighter budgets.";
        } else {
          fit = "good";
          reason = "Great economy in traffic and zero charging stops on highways.";
        }
      } else if (fuel === "cng") {
        if (dailyKm >= 30 && input.longTrips !== "frequent" && input.budgetLakh <= 16) {
          fit = "strong";
          reason = "Very low fuel cost on budgets under ₹16 lakh when local CNG stations are accessible.";
        } else if (input.longTrips === "frequent") {
          fit = "caution";
          reason = "CNG tanks reduce boot space and require more frequent refuelling stops on highways.";
        } else {
          fit = "good";
          reason = "Saves fuel money in city commutes if CNG availability is convenient.";
        }
      } else if (fuel === "diesel") {
        if (dailyKm >= 50 || input.longTrips === "frequent") {
          fit = "strong";
          reason = "Strong highway torque and efficiency pay back for high monthly mileage.";
        } else {
          fit = "caution";
          reason = "Low annual km makes diesel harder to justify due to higher price and DPF upkeep in city traffic.";
        }
      } else {
        // petrol
        if (dailyKm < 30 && input.budgetLakh <= 14) {
          fit = "strong";
          reason = "Lowest purchase price, smoothest choice for lower monthly km, and wide variant choice.";
        } else {
          fit = "good";
          reason = "Flexible and low-maintenance, though fuel bills add up at higher daily distances.";
        }
      }

      return {
        fuel,
        label: fuel.toUpperCase() === "CNG" ? "CNG" : fuel[0].toUpperCase() + fuel.slice(1),
        costPerKm,
        monthlyFuelCost,
        assumedEfficiency: eff,
        unit,
        fit,
        reason,
      };
    }
  );

  // Rule-based recommendation
  let recommended: FuelType = "petrol";
  if (input.homeCharging && dailyKm >= 25 && input.longTrips !== "frequent" && input.budgetLakh >= 10) {
    recommended = "electric";
  } else if (input.budgetLakh >= 15 && input.cityPct >= 50 && dailyKm >= 25) {
    recommended = "hybrid";
  } else if (dailyKm >= 50 || (input.longTrips === "frequent" && input.budgetLakh >= 12)) {
    recommended = "diesel";
  } else if (dailyKm >= 30 && input.budgetLakh <= 15 && input.longTrips !== "frequent") {
    recommended = "cng";
  } else {
    recommended = "petrol";
  }

  const recOpt = options.find((o) => o.fuel === recommended)!;
  return {
    recommended,
    headline: `${recOpt.label} fits your driving pattern best`,
    summary: `Based on ${dailyKm} km/day (${monthlyKm.toLocaleString("en-IN")} km/month), ${input.cityPct}% city use, and ${input.homeCharging ? "home charging available" : "no home charging"}, ${recOpt.label} estimates about ₹${recOpt.costPerKm}/km (₹${recOpt.monthlyFuelCost.toLocaleString("en-IN")}/month).`,
    options,
  };
}
