"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { carDisplayName } from "@/lib/types/car";
import { DEALER_CHECKLIST } from "@/lib/types/needs";

function ChecklistContent() {
  const searchParams = useSearchParams();
  const { allCars, checklists, updateChecklist } = useApp();
  const initialCarId = searchParams.get("carId") ?? allCars[0]?.id ?? "";
  const [carId, setCarId] = useState(initialCarId);

  const progress = useMemo(
    () =>
      checklists[carId] ?? {
        carId,
        items: {},
        updatedAt: "",
      },
    [checklists, carId]
  );

  const completedCount = useMemo(
    () => DEALER_CHECKLIST.filter((i) => progress.items[i.id]?.checked).length,
    [progress]
  );

  const toggleItem = async (itemId: string) => {
    const current = progress.items[itemId] ?? { checked: false, note: "" };
    await updateChecklist({
      carId,
      items: {
        ...progress.items,
        [itemId]: { ...current, checked: !current.checked },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateNote = async (itemId: string, note: string) => {
    const current = progress.items[itemId] ?? { checked: false, note: "" };
    await updateChecklist({
      carId,
      items: {
        ...progress.items,
        [itemId]: { ...current, note },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const selectedCar = allCars.find((c) => c.id === carId);

  return (
    <div className="space-y-6 print-container">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Dealer visit checklist
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {completedCount} of {DEALER_CHECKLIST.length} complete
            {selectedCar ? ` for ${carDisplayName(selectedCar)}` : ""}. Saves automatically per car.
          </p>
        </div>

        <div className="flex items-center gap-3 no-print">
          <select
            aria-label="Choose car for checklist"
            value={carId}
            onChange={(e) => setCarId(e.target.value)}
            className="min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[14px]"
          >
            {allCars.map((c) => (
              <option key={c.id} value={c.id}>{carDisplayName(c)}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-4 text-[14px] font-semibold text-ink"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="divide-y divide-line rounded-[10px] border border-line bg-surface">
        {DEALER_CHECKLIST.map((item, idx) => {
          const state = progress.items[item.id] ?? { checked: false, note: "" };
          return (
            <div key={item.id} className="p-4 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.checked}
                  onChange={() => void toggleItem(item.id)}
                  className="mt-1 h-5 w-5 accent-[#1C6B4B] shrink-0"
                />
                <span className="flex-1">
                  <span className={`block font-display text-[17px] font-bold ${state.checked ? "line-through text-muted" : "text-ink"}`}>
                    {idx + 1}. {item.title}
                  </span>
                  <span className="block text-[14px] text-muted mt-0.5">{item.howTo}</span>
                </span>
              </label>
              <input
                type="text"
                value={state.note}
                onChange={(e) => void updateNote(item.id, e.target.value)}
                placeholder="Note (quote amount, dealer response, follow-up...)"
                aria-label={`Note for ${item.title}`}
                className="ml-8 w-[calc(100%-2rem)] min-h-[38px] rounded-[6px] border border-line px-3 text-[13px] print:border-0 print:px-0"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ChecklistPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-muted">Loading checklist…</div>}>
        <ChecklistContent />
      </Suspense>
    </AppShell>
  );
}
