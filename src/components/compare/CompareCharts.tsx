"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Car } from "@/lib/types/car";
import type { FuelPrices } from "@/lib/types/needs";

interface CompareChartsProps {
  cars: Car[];
  fuelPrices: FuelPrices;
}

export default function CompareCharts({ cars, fuelPrices }: CompareChartsProps) {
  const data = cars.map((c) => {
    const costPerKm =
      c.efficiency.value && c.efficiency.value > 0
        ? Number((fuelPrices[c.fuel] / c.efficiency.value).toFixed(2))
        : null;
    return {
      name: `${c.make.split(" ")[0]} ${c.model}`,
      priceLakh: c.price.value ? Number((c.price.value / 100000).toFixed(2)) : 0,
      powerPs: c.powerPs.value ?? 0,
      bootLitres: c.bootLitres.value ?? 0,
      costPerKm: costPerKm ?? 0,
    };
  });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-[10px] border border-line bg-surface p-4">
        <h3 className="font-display text-[16px] font-bold mb-3">Ex-showroom price (₹ lakh)</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D5DDDF" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#52616B" }} />
              <YAxis tick={{ fontSize: 12, fill: "#52616B" }} />
              <Tooltip />
              <Bar dataKey="priceLakh" name="₹ lakh" fill="#12202B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[10px] border border-line bg-surface p-4">
        <h3 className="font-display text-[16px] font-bold mb-3">Estimated fuel cost (₹ / km)</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D5DDDF" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#52616B" }} />
              <YAxis tick={{ fontSize: 12, fill: "#52616B" }} />
              <Tooltip />
              <Bar dataKey="costPerKm" name="₹/km" fill="#2B5F9E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[10px] border border-line bg-surface p-4">
        <h3 className="font-display text-[16px] font-bold mb-3">Power (PS)</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D5DDDF" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#52616B" }} />
              <YAxis tick={{ fontSize: 12, fill: "#52616B" }} />
              <Tooltip />
              <Bar dataKey="powerPs" name="PS" fill="#1C6B4B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[10px] border border-line bg-surface p-4">
        <h3 className="font-display text-[16px] font-bold mb-3">Boot space (litres)</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D5DDDF" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#52616B" }} />
              <YAxis tick={{ fontSize: 12, fill: "#52616B" }} />
              <Tooltip />
              <Bar dataKey="bootLitres" name="Litres" fill="#F6B81A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
