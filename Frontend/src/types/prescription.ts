export type Language = "en" | "hi";

export type Legibility = "good" | "fair" | "poor";

export type MedicineForm =
  | "tablet"
  | "capsule"
  | "syrup"
  | "suspension"
  | "injection"
  | "drops"
  | "cream"
  | "ointment"
  | "gel"
  | "inhaler"
  | "powder"
  | "other";

export type ReleaseType = "immediate" | "sr" | "er" | "xr" | "mr" | "dr";

export type SafetyFlagCode =
  | "LOW_READ_CONFIDENCE"
  | "NEEDS_CONFIRMATION"
  | "NTI_DRUG"
  | "RESTRICTED"
  | "COMBINATION_NO_EXACT"
  | "NO_GENERIC"
  | "FREQUENCY_ASSUMED"
  | "FORM_MISMATCH"
  | "PEDIATRIC_OR_SYRUP_CHECK"
  | "AS_NEEDED"
  | "SPLIT_SALT_COMBINATION";

export type FlagSeverity = "info" | "warning" | "error";

export interface SafetyFlag {
  code: SafetyFlagCode;
  severity: FlagSeverity;
}

export interface ExtractedItem {
  tempId: string;
  rawText: string;
  name: string;
  strength: string;
  form: MedicineForm;
  frequency: string;
  duration: string;
  confidence: number;
  isManual?: boolean;
}

export interface ExtractResponse {
  legibility: Legibility;
  languageNotes: string;
  items: ExtractedItem[];
}

export interface ConfirmMedicineItem {
  tempId: string;
  name: string;
  strength: string;
  form: MedicineForm;
  frequency: string;
  duration: string;
  extractionConfidence: number;
  chosenMedicineId: string | null;
}

export interface MedicineSalt {
  name: string;
  strengthValue: number;
  strengthUnit: string;
}

export interface MedicineEntry {
  id: string;
  brand: string;
  searchKey: string;
  manufacturer: string;
  salts: MedicineSalt[];
  saltKey: string;
  form: MedicineForm;
  release: ReleaseType;
  mrp: number | null;
  packSize: number | null;
  packUnit: string;
  pricePerUnit: number | null;
  source?: "janaushadhi" | "brand";
}

export interface AlternativeEntry extends MedicineEntry {
  source: "janaushadhi" | "brand";
  savingPerUnit: number | null;
  savingPercent: number | null;
  estimatedMonthlySaving: number | null;
  isSplitCombination?: boolean;
  components?: MedicineEntry[];
}

export type AnalyzeResultStatus =
  | "matched"
  | "needs_confirmation"
  | "no_match"
  | "no_generic"
  | "restricted";

export interface AnalyzeResultItem {
  tempId: string;
  inputName: string;
  inputStrength: string;
  inputForm: MedicineForm;
  inputFrequency: string;
  inputDuration: string;
  status: AnalyzeResultStatus;
  matchedBy?: "brand" | "salt";
  prescribed: MedicineEntry | null;
  candidates: MedicineEntry[];
  alternatives: AlternativeEntry[];
  flags: SafetyFlag[];
  unitsPerDay: number;
  durationDays: number | null;
}

export interface AnalyzeTotals {
  estimatedSaving: number;
  currency: "INR";
  itemsWithAlternatives: number;
}

export interface AnalyzeRequest {
  items: ConfirmMedicineItem[];
}

export interface AnalyzeResponse {
  results: AnalyzeResultItem[];
  totals: AnalyzeTotals;
  disclaimerVersion: string;
}

export type ApiErrorCode =
  | "EXTRACTION_FAILED"
  | "BUSY"
  | "NETWORK_ERROR"
  | "UNSUPPORTED_FILE"
  | "FILE_TOO_LARGE"
  | "EMPTY_EXTRACTION"
  | "ANALYZE_FAILED";
