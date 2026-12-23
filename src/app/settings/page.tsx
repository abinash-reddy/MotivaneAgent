"use client";

import React, { useState } from "react";
import { CheckCircle2, Download, Trash2, Upload, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { repository } from "@/lib/storage/repository";
import { DEFAULT_SETTINGS, DEFAULT_WEIGHTS, WEIGHT_LABELS, type Weights } from "@/lib/types/needs";

export default function SettingsPage() {
  const { settings, updateSettings, aiConfigured, refreshAll } = useApp();
  const [city, setCity] = useState(settings.defaultCity);
  const [fuelPrices, setFuelPrices] = useState(settings.fuelPrices);
  const [weights, setWeights] = useState(settings.defaultWeights);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      defaultCity: city,
      fuelPrices,
      defaultWeights: weights,
    });
    setNotice("Settings saved locally in your browser.");
  };

  const handleExport = async () => {
    const payload = await repository.exportAll();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `motivane-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    setNotice("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await repository.importAll(parsed);
      await refreshAll();
      setNotice("Backup imported successfully.");
    } catch {
      setError("Could not import that file. Make sure it is a valid Motivane JSON export.");
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Delete all saved cars, notes, comparisons, history, custom cars, and settings?")) {
      return;
    }
    await repository.clearAll();
    await refreshAll();
    setCity(DEFAULT_SETTINGS.defaultCity);
    setFuelPrices(DEFAULT_SETTINGS.fuelPrices);
    setWeights(DEFAULT_WEIGHTS);
    setNotice("All local data has been deleted.");
  };

  return (
    <AppShell>
      <div className="space-y-8 max-w-3xl">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Settings
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Preferences and backups stay in your browser. No account or personal details required.
          </p>
        </div>

        {/* AI Status */}
        <section className="rounded-[10px] border border-line bg-surface p-5">
          <h2 className="font-display text-[19px] font-bold mb-2">Gemini AI status</h2>
          {aiConfigured === null ? (
            <p className="text-[14px] text-muted">Checking server configuration…</p>
          ) : aiConfigured ? (
            <p className="inline-flex items-center gap-2 text-[14px] font-medium text-go">
              <CheckCircle2 className="w-4 h-4" />
              Connected (key is stored securely on the server and never sent to your browser)
            </p>
          ) : (
            <p className="inline-flex items-center gap-2 text-[14px] font-medium text-caution">
              <AlertCircle className="w-4 h-4" />
              Not configured. Search, ranking and calculators still work.
            </p>
          )}
        </section>

        {notice && <p className="text-[14px] font-medium text-go">{notice}</p>}
        {error && <p className="text-[14px] font-medium text-stop">{error}</p>}

        <form onSubmit={handleSave} className="rounded-[10px] border border-line bg-surface p-5 space-y-5">
          <div>
            <label htmlFor="set-city" className="block text-[14px] font-medium mb-1">Default city</label>
            <input
              id="set-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full max-w-sm min-h-[44px] rounded-[6px] border border-field-line px-3"
            />
          </div>

          <div>
            <h2 className="font-display text-[17px] font-bold mb-2">Default fuel prices</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
              <label>Petrol (₹/L)<input type="number" value={fuelPrices.petrol} onChange={(e) => setFuelPrices({ ...fuelPrices, petrol: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[40px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
              <label>Diesel (₹/L)<input type="number" value={fuelPrices.diesel} onChange={(e) => setFuelPrices({ ...fuelPrices, diesel: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[40px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
              <label>CNG (₹/kg)<input type="number" value={fuelPrices.cng} onChange={(e) => setFuelPrices({ ...fuelPrices, cng: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[40px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
              <label>Electric (₹/kWh)<input type="number" value={fuelPrices.electric} onChange={(e) => setFuelPrices({ ...fuelPrices, electric: Number(e.target.value) || 0 })} className="mt-1 w-full min-h-[40px] rounded-[6px] border border-field-line px-2 tabular-nums" /></label>
            </div>
          </div>

          <div>
            <h2 className="font-display text-[17px] font-bold mb-2">Default ranking weights</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px]">
              {(Object.keys(DEFAULT_WEIGHTS) as Array<keyof Weights>).map((k) => (
                <label key={k}>
                  {WEIGHT_LABELS[k]} (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(weights[k])}
                    onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) || 0 })}
                    className="mt-1 w-full min-h-[40px] rounded-[6px] border border-field-line px-2 tabular-nums"
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[44px] rounded-[6px] bg-marker px-6 text-[15px] font-semibold text-ink hover:opacity-90"
          >
            Save settings
          </button>
        </form>

        <section className="rounded-[10px] border border-line bg-surface p-5 space-y-4">
          <h2 className="font-display text-[19px] font-bold">Your data</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-field-line px-4 text-[14px] font-medium hover:border-ink"
            >
              <Download className="w-4 h-4" />
              Export JSON backup
            </button>
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] border border-field-line px-4 text-[14px] font-medium hover:border-ink">
              <Upload className="w-4 h-4" />
              Import JSON backup
              <input type="file" accept=".json,application/json" onChange={handleImport} className="sr-only" />
            </label>
            <button
              type="button"
              onClick={() => void handleClearAll()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-stop/40 px-4 text-[14px] font-medium text-stop hover:bg-stop/5"
            >
              <Trash2 className="w-4 h-4" />
              Delete all data
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
