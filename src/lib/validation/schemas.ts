import { z } from "zod";

export const bodyTypeSchema = z.enum([
  "hatchback",
  "sedan",
  "compact-suv",
  "suv",
  "mpv",
  "luxury",
]);

export const fuelTypeSchema = z.enum([
  "petrol",
  "diesel",
  "cng",
  "hybrid",
  "electric",
]);

export const safeHttpsUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Link must start with https://" }
  );

export const manualCarInputSchema = z.object({
  make: z.string().trim().min(1, "Make is required").max(60),
  model: z.string().trim().min(1, "Model is required").max(80),
  variant: z.string().trim().min(1, "Variant is required").max(80),
  modelYear: z.coerce.number().int().min(2000).max(2030),
  bodyType: bodyTypeSchema,
  fuel: fuelTypeSchema,
  price: z.coerce.number().positive("Price must be positive").max(50_00_00_000).optional(),
  priceType: z.enum(["ex-showroom", "on-road"]).default("ex-showroom"),
  priceCity: z.string().trim().max(60).default("India"),
  transmission: z.string().trim().max(60).optional(),
  powerPs: z.coerce.number().positive().max(2000).optional(),
  torqueNm: z.coerce.number().positive().max(2500).optional(),
  efficiency: z.coerce.number().positive().max(200).optional(),
  seats: z.coerce.number().int().min(2).max(10).optional(),
  bootLitres: z.coerce.number().positive().max(3000).optional(),
  airbags: z.coerce.number().int().min(0).max(16).optional(),
  sourcePageUrl: safeHttpsUrlSchema.optional(),
});

export type ManualCarInput = z.infer<typeof manualCarInputSchema>;

export const extractRequestSchema = z.object({
  text: z.string().trim().min(1, "Please describe what you need.").max(2000, "Keep your description under 2,000 characters."),
});

export const aiExtractedNeedsSchema = z.object({
  city: z.string().nullable().optional(),
  budgetMin: z.number().nullable().optional(),
  budgetMax: z.number().nullable().optional(),
  bodyTypes: z.array(bodyTypeSchema).optional(),
  preferredBrands: z.array(z.string()).optional(),
  excludedBrands: z.array(z.string()).optional(),
  fuels: z.array(fuelTypeSchema).optional(),
  transmission: z.enum(["any", "automatic", "manual"]).optional(),
  seats: z.number().int().min(2).max(10).nullable().optional(),
  cityHighwaySplit: z.number().min(0).max(100).optional(),
  annualKm: z.number().min(0).max(200000).nullable().optional(),
  safetyPriority: z.enum(["low", "medium", "high"]).nullable().optional(),
  performancePriority: z.enum(["low", "medium", "high"]).nullable().optional(),
  efficiencyPriority: z.enum(["low", "medium", "high"]).nullable().optional(),
  bootNeed: z.enum(["low", "medium", "high"]).nullable().optional(),
  maintenancePriority: z.enum(["low", "medium", "high"]).nullable().optional(),
  ownershipYears: z.number().int().min(1).max(20).nullable().optional(),
  homeCharging: z.boolean().nullable().optional(),
  questions: z
    .array(
      z.object({
        id: z.string(),
        question: z.string(),
        field: z.enum([
          "budgetMax",
          "homeCharging",
          "transmission",
          "seats",
          "annualKm",
          "cityHighwaySplit",
          "bodyTypes",
        ]),
        options: z.array(z.object({ label: z.string(), value: z.string() })).min(2).max(4),
      })
    )
    .max(3)
    .optional(),
});

export const explainResponseSchema = z.object({
  summary: z.string(),
  advantages: z.array(z.string()).max(4),
  tradeOffs: z.array(z.string()).max(4),
});

export const compareResponseSchema = z.object({
  summary: z.string(),
  keyDifferences: z.array(z.string()).max(6),
  recommendation: z.string(),
});

export const fuelExplainResponseSchema = z.object({
  explanation: z.string(),
  watchOut: z.string(),
});

export const assistantRequestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  needs: z.record(z.string(), z.unknown()).optional(),
  cars: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        facts: z.record(z.string(), z.unknown()),
        missingFields: z.array(z.string()),
      })
    )
    .max(5),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      })
    )
    .max(8),
});
