"use client";

import React, { useState } from "react";
import { X, Upload, Download, Plus, Link2, CheckCircle2, AlertCircle } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { parseCsv, toCsv } from "@/lib/format/currency";
import { fact, unavailableFact, type BodyType, type Car, type FuelType } from "@/lib/types/car";
import { manualCarInputSchema } from "@/lib/validation/schemas";

interface AddCarDialogProps {
  open: boolean;
  onClose: () => void;
}

const CSV_HEADERS = [
  "make",
  "model",
  "variant",
  "modelYear",
  "bodyType",
  "fuel",
  "price",
  "transmission",
  "powerPs",
  "torqueNm",
  "efficiency",
  "seats",
  "bootLitres",
  "airbags",
  "sourcePageUrl",
];

function buildUserCar(data: {
  make: string;
  model: string;
  variant: string;
  modelYear: number;
  bodyType: BodyType;
  fuel: FuelType;
  price?: number;
  priceType?: "ex-showroom" | "on-road";
  priceCity?: string;
  transmission?: string;
  powerPs?: number;
  torqueNm?: number;
  efficiency?: number;
  seats?: number;
  bootLitres?: number;
  airbags?: number;
  sourcePageUrl?: string;
}): Car {
  const checkedOn = new Date().toISOString().slice(0, 10);
  const meta = {
    sourceName: "Added by you",
    sourceUrl: data.sourcePageUrl || undefined,
    checkedOn,
  };
  const slug = `${data.make}-${data.model}-${data.variant}-${Date.now().toString(36)}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    id: `user-${slug}`,
    make: data.make,
    model: data.model,
    variant: data.variant,
    modelYear: data.modelYear,
    bodyType: data.bodyType,
    price: data.price ? fact(data.price, "user", meta) : unavailableFact(),
    priceType: data.priceType ?? "ex-showroom",
    priceCity: data.priceCity || "India",
    fuel: data.fuel,
    transmission: data.transmission ? fact(data.transmission, "user", meta) : unavailableFact(),
    engineCc: unavailableFact(),
    batteryKwh: unavailableFact(),
    powerPs: data.powerPs ? fact(data.powerPs, "user", meta) : unavailableFact(),
    torqueNm: data.torqueNm ? fact(data.torqueNm, "user", meta) : unavailableFact(),
    efficiency: data.efficiency ? fact(data.efficiency, "user", meta) : unavailableFact(),
    efficiencyUnit: data.fuel === "cng" ? "km/kg" : data.fuel === "electric" ? "km/kWh" : "km/l",
    claimedRangeKm: unavailableFact(),
    seats: data.seats ? fact(data.seats, "user", meta) : unavailableFact(),
    bootLitres: data.bootLitres ? fact(data.bootLitres, "user", meta) : unavailableFact(),
    lengthMm: unavailableFact(),
    widthMm: unavailableFact(),
    heightMm: unavailableFact(),
    wheelbaseMm: unavailableFact(),
    groundClearanceMm: unavailableFact(),
    airbags: data.airbags !== undefined ? fact(data.airbags, "user", meta) : unavailableFact(),
    safetyFeatures: unavailableFact(),
    crashRating: unavailableFact(),
    warranty: unavailableFact(),
    sourcePageUrl: data.sourcePageUrl || undefined,
    isDemo: false,
    addedByUser: true,
  };
}

export function AddCarDialog({ open, onClose }: AddCarDialogProps) {
  const { addCustomCar } = useApp();
  const [tab, setTab] = useState<"manual" | "csv" | "link">("manual");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Manual form state
  const [form, setForm] = useState({
    make: "",
    model: "",
    variant: "",
    modelYear: "2025",
    bodyType: "compact-suv" as BodyType,
    fuel: "petrol" as FuelType,
    price: "",
    transmission: "",
    efficiency: "",
    seats: "5",
    bootLitres: "",
    airbags: "",
    sourcePageUrl: "",
  });

  // CSV state
  const [csvPreview, setCsvPreview] = useState<
    Array<{ rowNum: number; valid: boolean; errors: string[]; car?: Car; summary: string }>
  >([]);

  if (!open) return null;

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const parsed = manualCarInputSchema.safeParse({
      make: form.make,
      model: form.model,
      variant: form.variant,
      modelYear: form.modelYear,
      bodyType: form.bodyType,
      fuel: form.fuel,
      price: form.price || undefined,
      transmission: form.transmission || undefined,
      efficiency: form.efficiency || undefined,
      seats: form.seats || undefined,
      bootLitres: form.bootLitres || undefined,
      airbags: form.airbags || undefined,
      sourcePageUrl: form.sourcePageUrl || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form fields.");
      return;
    }
    const car = buildUserCar(parsed.data);
    await addCustomCar(car);
    setSuccess(`Added ${car.make} ${car.model} ${car.variant} to your catalogue.`);
    setForm({
      make: "",
      model: "",
      variant: "",
      modelYear: "2025",
      bodyType: "compact-suv",
      fuel: "petrol",
      price: "",
      transmission: "",
      efficiency: "",
      seats: "5",
      bootLitres: "",
      airbags: "",
      sourcePageUrl: "",
    });
  };

  const handleDownloadTemplate = () => {
    const csv = toCsv(CSV_HEADERS, [
      [
        "Honda",
        "Elevate",
        "VX CVT",
        2025,
        "suv",
        "petrol",
        1520000,
        "CVT automatic",
        121,
        145,
        16.92,
        5,
        458,
        6,
        "https://www.hondacarindia.com",
      ],
    ]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "motivane-cars-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    setSuccess("");
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length < 2) {
      setError("CSV needs a header row and at least one data row.");
      return;
    }
    const headers = rows[0].map((h) => h.trim());
    const preview = rows.slice(1).map((cols, idx) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? "";
      });
      const parsed = manualCarInputSchema.safeParse({
        make: obj.make,
        model: obj.model,
        variant: obj.variant,
        modelYear: obj.modelYear || 2025,
        bodyType: obj.bodyType,
        fuel: obj.fuel,
        price: obj.price || undefined,
        transmission: obj.transmission || undefined,
        powerPs: obj.powerPs || undefined,
        torqueNm: obj.torqueNm || undefined,
        efficiency: obj.efficiency || undefined,
        seats: obj.seats || undefined,
        bootLitres: obj.bootLitres || undefined,
        airbags: obj.airbags || undefined,
        sourcePageUrl: obj.sourcePageUrl || undefined,
      });
      const summary = `${obj.make || "?"} ${obj.model || "?"} ${obj.variant || ""}`.trim();
      if (!parsed.success) {
        return {
          rowNum: idx + 2,
          valid: false,
          errors: parsed.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`),
          summary,
        };
      }
      return {
        rowNum: idx + 2,
        valid: true,
        errors: [],
        car: buildUserCar(parsed.data),
        summary,
      };
    });
    setCsvPreview(preview);
  };

  const handleImportValid = async () => {
    const valid = csvPreview.filter((r) => r.valid && r.car);
    for (const r of valid) {
      await addCustomCar(r.car!);
    }
    setSuccess(`Imported ${valid.length} valid row(s). Skipped ${csvPreview.length - valid.length} invalid row(s).`);
    setCsvPreview([]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a car"
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/70 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-[10px] border border-line bg-surface p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="font-display text-[22px] font-bold text-ink">Add your own car</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-line hover:bg-day"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-[13px] text-muted">
          Everything you add stays in your browser and is labelled <strong>Added by you</strong>.
        </p>

        <div className="mt-4 flex gap-2 border-b border-line pb-3">
          {[
            { id: "manual" as const, label: "Manual form", icon: Plus },
            { id: "csv" as const, label: "CSV import", icon: Upload },
            { id: "link" as const, label: "Save link", icon: Link2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError("");
                  setSuccess("");
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 text-[14px] font-medium border ${
                  tab === t.id
                    ? "bg-marker text-ink border-marker font-semibold"
                    : "bg-surface text-muted border-line hover:text-ink"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-stop/30 bg-stop/5 px-3 py-2 text-[14px] text-stop">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-go/30 bg-go/5 px-3 py-2 text-[14px] text-go">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {(tab === "manual" || tab === "link") && (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
            {tab === "link" && (
              <div>
                <label className="block text-[14px] font-medium mb-1">Manufacturer or quote URL (https only)</label>
                <input
                  type="url"
                  placeholder="https://www.example.com/car-spec"
                  value={form.sourcePageUrl}
                  onChange={(e) => setForm({ ...form, sourcePageUrl: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
                />
                <p className="mt-1 text-[12px] text-muted">
                  Motivane never scrapes car portals. We save your link and you enter the details below.
                </p>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[13px] font-medium mb-1">Make *</label>
                <input
                  required
                  value={form.make}
                  onChange={(e) => setForm({ ...form, make: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
                  placeholder="Skoda"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Model *</label>
                <input
                  required
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
                  placeholder="Kushaq"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Variant *</label>
                <input
                  required
                  value={form.variant}
                  onChange={(e) => setForm({ ...form, variant: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
                  placeholder="Prestige AT"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[13px] font-medium mb-1">Body type</label>
                <select
                  value={form.bodyType}
                  onChange={(e) => setForm({ ...form, bodyType: e.target.value as BodyType })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[15px]"
                >
                  <option value="hatchback">Hatchback</option>
                  <option value="sedan">Sedan</option>
                  <option value="compact-suv">Compact SUV</option>
                  <option value="suv">SUV</option>
                  <option value="mpv">MPV</option>
                  <option value="luxury">Luxury</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Fuel</label>
                <select
                  value={form.fuel}
                  onChange={(e) => setForm({ ...form, fuel: e.target.value as FuelType })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line bg-surface px-3 text-[15px]"
                >
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="cng">CNG</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="electric">Electric</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Price (₹ INR)</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px] tabular-nums"
                  placeholder="1500000"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[13px] font-medium mb-1">Transmission</label>
                <input
                  value={form.transmission}
                  onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
                  placeholder="6-speed AT"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Efficiency</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.efficiency}
                  onChange={(e) => setForm({ ...form, efficiency: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px] tabular-nums"
                  placeholder="18.2"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Seats</label>
                <input
                  type="number"
                  value={form.seats}
                  onChange={(e) => setForm({ ...form, seats: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Airbags</label>
                <input
                  type="number"
                  value={form.airbags}
                  onChange={(e) => setForm({ ...form, airbags: e.target.value })}
                  className="w-full min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px] tabular-nums"
                  placeholder="6"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-[6px] border border-field-line px-4 text-[15px] font-medium text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-[6px] bg-marker px-5 text-[15px] font-semibold text-ink hover:opacity-90"
              >
                Save car
              </button>
            </div>
          </form>
        )}

        {tab === "csv" && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-field-line px-4 text-[14px] font-medium text-ink hover:border-ink"
              >
                <Download className="w-4 h-4" />
                Download template CSV
              </button>
              <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] bg-day border border-field-line px-4 text-[14px] font-medium text-ink hover:border-ink">
                <Upload className="w-4 h-4" />
                Choose CSV file
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="sr-only" />
              </label>
            </div>

            {csvPreview.length > 0 && (
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-[8px] border border-line">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-day border-b border-line">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Car</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {csvPreview.map((r) => (
                        <tr key={r.rowNum}>
                          <td className="px-3 py-2 tabular-nums">{r.rowNum}</td>
                          <td className="px-3 py-2">{r.summary}</td>
                          <td className="px-3 py-2">
                            {r.valid ? (
                              <span className="text-go font-medium">Valid</span>
                            ) : (
                              <span className="text-stop">{r.errors.join("; ")}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCsvPreview([])}
                    className="min-h-[42px] rounded-[6px] border border-field-line px-4 text-[14px]"
                  >
                    Clear preview
                  </button>
                  <button
                    type="button"
                    onClick={handleImportValid}
                    disabled={!csvPreview.some((r) => r.valid)}
                    className="min-h-[42px] rounded-[6px] bg-marker px-5 text-[14px] font-semibold text-ink disabled:opacity-40"
                  >
                    Import {csvPreview.filter((r) => r.valid).length} valid row(s)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
