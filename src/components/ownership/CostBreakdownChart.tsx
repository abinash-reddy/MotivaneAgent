"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { OwnershipBreakdown } from "@/lib/finance/ownership";

export default function CostBreakdownChart({ data }: { data: OwnershipBreakdown }) {
  const chartData = [
    { name: "Down payment", value: data.effectiveDownPayment, color: "#12202B" },
    { name: "EMIs paid", value: data.emisPaidInPeriod, color: "#2B5F9E" },
    { name: "Loan balance", value: data.loanBalanceAtEnd, color: "#7C8B94" },
    { name: "Fuel", value: data.totalFuelInPeriod, color: "#F6B81A" },
    { name: "Insurance", value: data.totalInsuranceInPeriod, color: "#1C6B4B" },
    { name: "Maintenance", value: data.totalMaintenanceInPeriod, color: "#8A5A00" },
  ].filter((d) => d.value > 0);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
          <XAxis type="number" tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
          <Tooltip formatter={(val: number) => `₹${Math.round(val).toLocaleString("en-IN")}`} />
          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
