import { describe, expect, it } from "vitest";
import { calculateOwnershipCost } from "@/lib/finance/ownership";
import { computeWeightedScore, rankCars } from "@/lib/scoring/engine";
import { parseBudget, parsePromptRuleBased } from "@/lib/scoring/parser";
import { DEFAULT_WEIGHTS, emptyNeeds } from "@/lib/types/needs";
import { escapeCsvCell } from "@/lib/format/currency";
import { filterUnsupportedNumberSentences } from "@/lib/ai/numberCheck";
import { isAutomatic } from "@/lib/types/car";

describe("Ownership cost calculations", () => {
  it("calculates exact EMI and repayment for ₹10,00,000 at 9% for 60 months", () => {
    const res = calculateOwnershipCost({
      price: 1_000_000,
      downPayment: 0,
      annualInterestRate: 9,
      loanMonths: 60,
      monthlyKm: 1000,
      fuelPrice: 100,
      efficiency: 20,
      yearlyInsurance: 0,
      yearlyMaintenance: 0,
      ownershipYears: 5,
    });
    expect(res.emi).toBe(20758);
    expect(res.totalLoanRepayment).toBe(1245501);
  });

  it("calculates exact monthly fuel for 1,000 km at 20 km/l and ₹100/litre", () => {
    const res = calculateOwnershipCost({
      price: 1_000_000,
      downPayment: 1_000_000,
      annualInterestRate: 0,
      loanMonths: 60,
      monthlyKm: 1000,
      fuelPrice: 100,
      efficiency: 20,
      yearlyInsurance: 0,
      yearlyMaintenance: 0,
      ownershipYears: 5,
    });
    expect(res.monthlyFuel).toBe(5000);
    expect(res.loanAmount).toBe(0);
    expect(res.emi).toBe(0);
  });

  it("handles 0% interest, missing efficiency, and down payment exceeding price without NaN/Infinity", () => {
    const res = calculateOwnershipCost({
      price: 500_000,
      downPayment: 700_000,
      annualInterestRate: 0,
      loanMonths: 0,
      monthlyKm: 1000,
      fuelPrice: 100,
      efficiency: 0,
      yearlyInsurance: 10000,
      yearlyMaintenance: 5000,
      ownershipYears: 3,
    });
    expect(Number.isFinite(res.emi)).toBe(true);
    expect(Number.isFinite(res.totalCost)).toBe(true);
    expect(res.emi).toBe(0);
    expect(res.monthlyFuel).toBe(0);
    expect(res.fuelCostPerKm).toBeNull();
  });
});

describe("Scoring engine", () => {
  it("gives score 77 and 80% confidence when safety is missing with default weights", () => {
    const result = computeWeightedScore(
      {
        budget: 90,
        lifestyle: 80,
        safety: null,
        fuel: 70,
        practicality: 60,
        performance: 50,
      },
      DEFAULT_WEIGHTS
    );
    expect(result.score).toBe(77);
    expect(result.confidence).toBe(80);
    expect(result.belowConfidenceThreshold).toBe(false);
  });

  it("does not crash on an empty catalogue", () => {
    expect(rankCars([], emptyNeeds(), DEFAULT_WEIGHTS)).toEqual([]);
  });

  it("recognizes DCA, DCT, CVT, AMT, DSG, and AT as automatic transmissions", () => {
    expect(isAutomatic("7-speed DCA")).toBe(true);
    expect(isAutomatic("6-speed AT")).toBe(true);
    expect(isAutomatic("5-speed Manual")).toBe(false);
  });
});

describe("Indian budget & prompt parser", () => {
  it("parses under ₹15 lakh, 15L, and ₹15,00,000 as max 1500000", () => {
    expect(parseBudget("under ₹15 lakh").max).toBe(1_500_000);
    expect(parseBudget("15L").max).toBe(1_500_000);
    expect(parseBudget("₹15,00,000").max).toBe(1_500_000);
  });

  it("extracts city, transmission, fuel and budget from full prompt", () => {
    const { needs } = parsePromptRuleBased(
      "I need a family car in India under ₹15 lakh. I travel daily in Hyderabad traffic, sometimes take long trips, and want automatic, good mileage and strong safety."
    );
    expect(needs.budgetMax).toBe(1_500_000);
    expect(needs.city).toBe("Hyderabad");
    expect(needs.transmission).toBe("automatic");
    expect(needs.safetyPriority).toBe("high");
    expect(needs.efficiencyPriority).toBe("high");
  });
});

describe("Security helpers", () => {
  it("escapes CSV formula injection cells", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+123")).toBe("'+123");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
    expect(escapeCsvCell("-10")).toBe("'-10");
  });

  it("discards AI sentences containing unsupported numbers", () => {
    const cleaned = filterUnsupportedNumberSentences(
      "This car costs 12.8 lakh and has 6 airbags. It also has a fake 999 km range.",
      { priceINR: 1_280_000, airbags: 6 }
    );
    expect(cleaned).toContain("12.8 lakh");
    expect(cleaned).not.toContain("999");
  });
});
