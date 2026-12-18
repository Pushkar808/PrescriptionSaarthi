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
  tempId: z.string().min(1).max(32),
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
  isManual: z.boolean().optional(),
});

export const ExtractResponseSchema = z.object({
  legibility: LegibilitySchema.catch("fair"),
  languageNotes: z.string().max(300).default(""),
  items: z.array(ExtractedItemSchema).max(40),
});

export const ConfirmMedicineItemSchema = z.object({
  tempId: z.string().min(1).max(32),
  name: z.string().trim().min(1).max(120),
  strength: z.string().trim().max(40),
  form: MedicineFormSchema,
  frequency: z.string().trim().max(40),
  duration: z.string().trim().max(40),
  extractionConfidence: z.number().min(0).max(1),
  chosenMedicineId: z.string().max(64).nullable(),
});

export const AnalyzeRequestSchema = z.object({
  items: z.array(ConfirmMedicineItemSchema).min(1).max(40),
});

export const MedicineSaltSchema = z.object({
  name: z.string().min(1).max(120),
  strengthValue: z.number().nonnegative(),
  strengthUnit: z.string().min(1).max(20),
});

export const MedicineEntrySchema = z.object({
  id: z.string().min(1).max(64),
  brand: z.string().min(1).max(160),
  searchKey: z.string().max(160),
  manufacturer: z.string().max(120),
  salts: z.array(MedicineSaltSchema),
  saltKey: z.string().max(200),
  form: MedicineFormSchema,
  release: ReleaseTypeSchema.catch("immediate"),
  mrp: z.number().nonnegative().nullable(),
  packSize: z.number().positive().nullable(),
  packUnit: z.string().max(24),
  pricePerUnit: z.number().nonnegative().nullable(),
  source: z.enum(["janaushadhi", "brand"]).optional(),
});

export const AlternativeEntrySchema = MedicineEntrySchema.extend({
  source: z.enum(["janaushadhi", "brand"]),
  savingPerUnit: z.number().nullable(),
  savingPercent: z.number().nullable(),
  estimatedMonthlySaving: z.number().nullable(),
  isSplitCombination: z.boolean().optional(),
  components: z.array(MedicineEntrySchema).optional(),
});

export const SafetyFlagSchema = z.object({
  code: z.enum([
    "LOW_READ_CONFIDENCE",
    "NEEDS_CONFIRMATION",
    "NTI_DRUG",
    "RESTRICTED",
    "COMBINATION_NO_EXACT",
    "NO_GENERIC",
    "FREQUENCY_ASSUMED",
    "FORM_MISMATCH",
    "PEDIATRIC_OR_SYRUP_CHECK",
    "AS_NEEDED",
    "SPLIT_SALT_COMBINATION",
  ]),
  severity: z.enum(["info", "warning", "error"]),
});

export const AnalyzeResultItemSchema = z.object({
  tempId: z.string().min(1),
  inputName: z.string().default(""),
  inputStrength: z.string().default(""),
  inputForm: MedicineFormSchema.catch("tablet"),
  inputFrequency: z.string().default(""),
  inputDuration: z.string().default(""),
  status: z.enum([
    "matched",
    "needs_confirmation",
    "no_match",
    "no_generic",
    "restricted",
  ]),
  matchedBy: z.enum(["brand", "salt"]).optional(),
  prescribed: MedicineEntrySchema.nullable(),
  candidates: z.array(MedicineEntrySchema).default([]),
  alternatives: z.array(AlternativeEntrySchema).default([]),
  flags: z.array(SafetyFlagSchema).default([]),
  unitsPerDay: z.number().nonnegative().default(1),
  durationDays: z.number().positive().nullable().default(null),
});

export const AnalyzeResponseSchema = z.object({
  results: z.array(AnalyzeResultItemSchema),
  totals: z.object({
    estimatedSaving: z.number().nonnegative(),
    currency: z.literal("INR"),
    itemsWithAlternatives: z.number().int().nonnegative(),
  }),
  disclaimerVersion: z.string().default("v1"),
});
