import { z } from "zod";

export const MedicineFormSchema = z.enum([
  "tablet",
  "capsule",
  "syrup",
  "suspension",
  "injection",
  "drops",
  "cream",
  "ointment",
  "gel",
  "inhaler",
  "powder",
  "other",
]);

export const ReleaseTypeSchema = z.enum([
  "immediate",
  "sr",
  "er",
  "xr",
  "mr",
  "dr",
]);

export const LegibilitySchema = z.enum(["good", "fair", "poor"]);

export const ExtractedItemSchema = z.object({
  tempId: z.string().min(1).max(32).optional(),
  rawText: z.string().max(240).default(""),
  name: z.string().max(120).trim(),
  strength: z.string().max(40).trim().default(""),
  form: MedicineFormSchema.catch("tablet"),
  frequency: z.string().max(40).trim().default(""),
  duration: z.string().max(40).trim().default(""),
  confidence: z
    .number()
    .finite()
    .transform((n) => Math.max(0, Math.min(1, n))),
});

export const GeminiExtractionSchema = z.object({
  legibility: LegibilitySchema.catch("fair"),
  languageNotes: z.string().max(300).default(""),
  items: z.array(ExtractedItemSchema).max(40),
});

export const ConfirmMedicineItemSchema = z.object({
  tempId: z.string().min(1).max(32),
  name: z.string().trim().min(1).max(120),
  strength: z.string().trim().max(40).default(""),
  form: MedicineFormSchema.catch("tablet"),
  frequency: z.string().trim().max(40).default(""),
  duration: z.string().trim().max(40).default(""),
  extractionConfidence: z.number().min(0).max(1).default(1),
  chosenMedicineId: z.string().max(64).nullable().default(null),
});

export const AnalyzeRequestSchema = z.object({
  items: z.array(ConfirmMedicineItemSchema).min(1).max(40),
});
