"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { calculateOwnershipCost, getFuelUnit } from "@/lib/finance/ownership";
import { formatINR } from "@/lib/format/currency";
import { carDisplayName, type FuelType } from "@/lib/types/car";

const CostBreakdownChart = dynamic(() => import("@/components/ownership/CostBreakdownChart"), {
  ssr: false,
  loading: () => <div className="h-64 rounded-[10px] border border-line bg-day/50 p-4 text-muted">Loading chart…</div>,
});

function OwnershipContent() {
  const searchParams = useSearchParams();
  const { allCars, settings } = useApp();
  const carIdParam = searchParams.get("carId") ?? "";

  const [selectedCarId, setSelectedCarId] = useState(carIdParam);
  const [fuel, setFuel] = useState<FuelType>("petrol");
  const [price, setPrice] = useState("1000000");
  const [downPayment, setDownPayment] = useState("0");
  const [interestRate, setInterestRate] = useState("9");
  const [loanMonths, setLoanMonths] = useState("60");
  const [monthlyKm, setMonthlyKm] = useState("1000");
  const [fuelPrice, setFuelPrice] = useState(String(settings.fuelPrices.petrol));
  const [efficiency, setEfficiency] = useState("20");
  const [yearlyInsurance, setYearlyInsurance] = useState("25000");
  const [yearlyMaintenance, setYearlyMaintenance] = useState("10000");
  const [ownershipYears, setOwnershipYears] = useState("5");
  const [resaleValue, setResaleValue] = useState("0");

  const handleCarSelect = (nextCarId: string) => {
    setSelectedCarId(nextCarId);
    const car = allCars.find((c) => c.id === nextCarId);
    if (!car) return;
    if (car.price.value !== null) setPrice(String(car.price.value));
    setFuel(car.fuel);
    setFuelPrice(String(settings.fuelPrices[car.fuel]));
    if (car.efficiency.value !== null) setEfficiency(String(car.efficiency.value));
  };

  useEffect(() => {
    if (!carIdParam) return;
    const id = window.setTimeout(() => handleCarSelect(carIdParam), 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carIdParam]);

  const result = useMemo(
    () =>
      calculateOwnershipCost({
        price: Number(price) || 0,
        downPayment: Number(downPayment) || 0,
        annualInterestRate: Number(interestRate) || 0,
        loanMonths: Number(loanMonths) || 0,
        monthlyKm: Number(monthlyKm) || 0,
        fuelPrice: Number(fuelPrice) || 0,
        efficiency: Number(efficiency) || 0,
        yearlyInsurance: Number(yearlyInsurance) || 0,
        yearlyMaintenance: Number(yearlyMaintenance) || 0,
        ownershipYears: Number(ownershipYears) || 5,
        resaleValue: Number(resaleValue) || 0,
      }),
    [
      price,
      downPayment,
      interestRate,
      loanMonths,
      monthlyKm,
      fuelPrice,
      efficiency,
      yearlyInsurance,
      yearlyMaintenance,
      ownershipYears,
      resaleValue,
    ]
  );

  const unitLabel = getFuelUnit(fuel);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
          Ownership cost calculator
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Every figure updates as you type. Change any example assumption to match your dealer quote.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Inputs */}
        <section className="lg:col-span-5 rounded-[10px] border border-line bg-surface p-5 space-y-4">
          <div>
            <label htmlFor="own-car" className="block text-[13px] font-medium mb-1">
              Pre-fill from catalogue (optional)
            </label>
            <select
              id="own-car"
              value={selectedCarId}
              onChange={(e) => handleCarSelect(e.target.value)}
              className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
            >
              <option value="">Custom figures</option>
              {allCars.map((c) => (
                <option key={c.id} value={c.id}>{carDisplayName(c)}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-price" className="block text-[13px] font-medium mb-1">Car price (₹)</label>
              <input id="own-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
            <div>
              <label htmlFor="own-down" className="block text-[13px] font-medium mb-1">Down payment (₹)</label>
              <input id="own-down" type="number" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-rate" className="block text-[13px] font-medium mb-1">
                Interest rate (% / yr)
                <span className="block text-[11px] font-normal text-caution">Example value, change to yours</span>
              </label>
              <input id="own-rate" type="number" step="0.1" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
            <div>
              <label htmlFor="own-months" className="block text-[13px] font-medium mb-1">
                Loan term (months)
                <span className="block text-[11px] font-normal text-muted">e.g. 60 = 5 years</span>
              </label>
              <input id="own-months" type="number" value={loanMonths} onChange={(e) => setLoanMonths(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-fuel-type" className="block text-[13px] font-medium mb-1">Fuel type</label>
              <select
                id="own-fuel-type"
                value={fuel}
                onChange={(e) => {
                  const f = e.target.value as FuelType;
                  setFuel(f);
                  setFuelPrice(String(settings.fuelPrices[f]));
                }}
                className="w-full min-h-[42px] rounded-[6px] border border-field-line bg-surface px-3"
              >
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
                <option value="cng">CNG</option>
                <option value="hybrid">Hybrid</option>
                <option value="electric">Electric</option>
              </select>
            </div>
            <div>
              <label htmlFor="own-fuel-price" className="block text-[13px] font-medium mb-1">
                Fuel price ({unitLabel})
                <span className="block text-[11px] font-normal text-caution">Example value, change to yours</span>
              </label>
              <input id="own-fuel-price" type="number" value={fuelPrice} onChange={(e) => setFuelPrice(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-km" className="block text-[13px] font-medium mb-1">Monthly km</label>
              <input id="own-km" type="number" value={monthlyKm} onChange={(e) => setMonthlyKm(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
            <div>
              <label htmlFor="own-eff" className="block text-[13px] font-medium mb-1">
                Efficiency ({fuel === "cng" ? "km/kg" : fuel === "electric" ? "km/kWh" : "km/l"})
              </label>
              <input id="own-eff" type="number" step="0.1" value={efficiency} onChange={(e) => setEfficiency(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-ins" className="block text-[13px] font-medium mb-1">
                Yearly insurance (₹)
                <span className="block text-[11px] font-normal text-caution">Example value, change to yours</span>
              </label>
              <input id="own-ins" type="number" value={yearlyInsurance} onChange={(e) => setYearlyInsurance(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
            <div>
              <label htmlFor="own-maint" className="block text-[13px] font-medium mb-1">
                Yearly maintenance (₹)
                <span className="block text-[11px] font-normal text-caution">Example value, change to yours</span>
              </label>
              <input id="own-maint" type="number" value={yearlyMaintenance} onChange={(e) => setYearlyMaintenance(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="own-years" className="block text-[13px] font-medium mb-1">Ownership years</label>
              <input id="own-years" type="number" min="1" max="15" value={ownershipYears} onChange={(e) => setOwnershipYears(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
            <div>
              <label htmlFor="own-resale" className="block text-[13px] font-medium mb-1">Resale value (₹, optional)</label>
              <input id="own-resale" type="number" value={resaleValue} onChange={(e) => setResaleValue(e.target.value)} className="w-full min-h-[42px] rounded-[6px] border border-field-line px-3 tabular-nums" />
            </div>
          </div>
        </section>

        {/* Results */}
        <section className="lg:col-span-7 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[10px] border border-line bg-surface p-4">
              <div className="text-[13px] text-muted">Monthly EMI</div>
              <div className="mt-1 font-display text-[28px] font-extrabold tabular-nums text-ink" data-testid="emi-output">
                {formatINR(result.emi)}
              </div>
            </div>
            <div className="rounded-[10px] border border-line bg-surface p-4">
              <div className="text-[13px] text-muted">Monthly fuel</div>
              <div className="mt-1 font-display text-[28px] font-extrabold tabular-nums text-ink" data-testid="fuel-output">
                {formatINR(result.monthlyFuel)}
              </div>
            </div>
            <div className="rounded-[10px] border border-line bg-surface p-4">
              <div className="text-[13px] text-muted">Total cost ({ownershipYears || 5} yrs)</div>
              <div className="mt-1 font-display text-[28px] font-extrabold tabular-nums text-go">
                {formatINR(result.totalCost)}
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="font-display text-[19px] font-bold mb-4">Cost breakdown</h2>
            <CostBreakdownChart data={result} />

            {/* Accessible text version of the chart */}
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 border-t border-line pt-4 text-[14px]">
              <div className="flex justify-between"><dt className="text-muted">Total loan repayment</dt><dd className="font-semibold tabular-nums">{formatINR(result.totalLoanRepayment)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Total interest</dt><dd className="font-semibold tabular-nums">{formatINR(result.totalInterest)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Yearly fuel</dt><dd className="font-semibold tabular-nums">{formatINR(result.yearlyFuel)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Average yearly cost</dt><dd className="font-semibold tabular-nums">{formatINR(result.averageYearlyCost)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Loan balance owed at end</dt><dd className="font-semibold tabular-nums">{formatINR(result.loanBalanceAtEnd)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Fuel cost per km</dt><dd className="font-semibold tabular-nums">{result.fuelCostPerKm !== null ? `₹${result.fuelCostPerKm}/km` : "Not available"}</dd></div>
            </dl>
          </div>

          <p className="rounded-[8px] border border-line bg-day p-3.5 text-[13px] text-muted">
            This is an estimate, not a loan offer or an insurance quote.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function OwnershipPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-muted">Loading calculator…</div>}>
        <OwnershipContent />
      </Suspense>
    </AppShell>
  );
}
