import type {
  AlternativeEntry,
  AnalyzeRequest,
  AnalyzeResponse,
  AnalyzeResultItem,
  ExtractResponse,
  MedicineEntry,
  SafetyFlag,
} from "@/types/prescription";

/**
 * Local demo catalog following the exact schema in agent.md.
 * Used only while NEXT_PUBLIC_USE_MOCK_API is enabled before connecting the Express/Cloud Run backend.
 */
const BRANDED_CATALOG: MedicineEntry[] = [
  {
    id: "m_pantocid_40",
    brand: "Pantocid 40",
    searchKey: "pantocid 40",
    manufacturer: "Sun Pharma",
    salts: [{ name: "pantoprazole", strengthValue: 40, strengthUnit: "mg" }],
    saltKey: "pantoprazole:40mg",
    form: "tablet",
    release: "immediate",
    mrp: 142.0,
    packSize: 15,
    packUnit: "tablet",
    pricePerUnit: 9.47,
  },
  {
    id: "m_pan_40",
    brand: "Pan 40",
    searchKey: "pan 40",
    manufacturer: "Alkem",
    salts: [{ name: "pantoprazole", strengthValue: 40, strengthUnit: "mg" }],
    saltKey: "pantoprazole:40mg",
    form: "tablet",
    release: "immediate",
    mrp: 155.0,
    packSize: 15,
    packUnit: "tablet",
    pricePerUnit: 10.33,
  },
  {
    id: "m_augmentin_625",
    brand: "Augmentin 625 Duo",
    searchKey: "augmentin 625 duo",
    manufacturer: "GSK",
    salts: [
      { name: "amoxicillin", strengthValue: 500, strengthUnit: "mg" },
      { name: "clavulanic acid", strengthValue: 125, strengthUnit: "mg" },
    ],
    saltKey: "amoxicillin:500mg+clavulanic acid:125mg",
    form: "tablet",
    release: "immediate",
    mrp: 223.0,
    packSize: 10,
    packUnit: "tablet",
    pricePerUnit: 22.3,
  },
  {
    id: "m_dolo_650",
    brand: "Dolo 650",
    searchKey: "dolo 650",
    manufacturer: "Micro Labs",
    salts: [{ name: "paracetamol", strengthValue: 650, strengthUnit: "mg" }],
    saltKey: "paracetamol:650mg",
    form: "tablet",
    release: "immediate",
    mrp: 33.76,
    packSize: 15,
    packUnit: "tablet",
    pricePerUnit: 2.25,
  },
  {
    id: "m_thyronorm_50",
    brand: "Thyronorm 50mcg",
    searchKey: "thyronorm 50mcg",
    manufacturer: "Abbott",
    salts: [{ name: "levothyroxine", strengthValue: 50, strengthUnit: "mcg" }],
    saltKey: "levothyroxine:50mcg",
    form: "tablet",
    release: "immediate",
    mrp: 185.0,
    packSize: 100,
    packUnit: "tablet",
    pricePerUnit: 1.85,
  },
  {
    id: "m_alprax_025",
    brand: "Alprax 0.25",
    searchKey: "alprax 0.25",
    manufacturer: "Torrent Pharma",
    salts: [{ name: "alprazolam", strengthValue: 0.25, strengthUnit: "mg" }],
    saltKey: "alprazolam:0.25mg",
    form: "tablet",
    release: "immediate",
    mrp: 38.0,
    packSize: 15,
    packUnit: "tablet",
    pricePerUnit: 2.53,
  },
];

const GENERICS_CATALOG: MedicineEntry[] = [
  {
    id: "g_pantoprazole_40",
    brand: "Pantoprazole 40mg Tab",
    searchKey: "pantoprazole 40",
    manufacturer: "BPPI Jan Aushadhi",
    salts: [{ name: "pantoprazole", strengthValue: 40, strengthUnit: "mg" }],
    saltKey: "pantoprazole:40mg",
    form: "tablet",
    release: "immediate",
    mrp: 25.0,
    packSize: 10,
    packUnit: "tablet",
    pricePerUnit: 2.5,
    source: "janaushadhi",
  },
  {
    id: "g_augmentin_625",
    brand: "Amoxicillin 500mg + Clavulanic Acid 125mg Tab",
    searchKey: "amoxicillin clavulanic acid 625",
    manufacturer: "BPPI Jan Aushadhi",
    salts: [
      { name: "amoxicillin", strengthValue: 500, strengthUnit: "mg" },
      { name: "clavulanic acid", strengthValue: 125, strengthUnit: "mg" },
    ],
    saltKey: "amoxicillin:500mg+clavulanic acid:125mg",
    form: "tablet",
    release: "immediate",
    mrp: 68.0,
    packSize: 10,
    packUnit: "tablet",
    pricePerUnit: 6.8,
    source: "janaushadhi",
  },
  {
    id: "g_paracetamol_650",
    brand: "Paracetamol 650mg Tab",
    searchKey: "paracetamol 650",
    manufacturer: "BPPI Jan Aushadhi",
    salts: [{ name: "paracetamol", strengthValue: 650, strengthUnit: "mg" }],
    saltKey: "paracetamol:650mg",
    form: "tablet",
    release: "immediate",
    mrp: 11.0,
    packSize: 15,
    packUnit: "tablet",
    pricePerUnit: 0.73,
    source: "janaushadhi",
  },
  {
    id: "g_levothyroxine_50",
    brand: "Levothyroxine 50mcg",
    searchKey: "levothyroxine 50mcg",
    manufacturer: "BPPI Jan Aushadhi",
    salts: [{ name: "levothyroxine", strengthValue: 50, strengthUnit: "mcg" }],
    saltKey: "levothyroxine:50mcg",
    form: "tablet",
    release: "immediate",
    mrp: 65.0,
    packSize: 100,
    packUnit: "tablet",
    pricePerUnit: 0.65,
    source: "janaushadhi",
  },
];

const NTI_SALTS = [
  "levothyroxine",
  "warfarin",
  "acenocoumarol",
  "phenytoin",
  "carbamazepine",
  "valproate",
  "lamotrigine",
  "levetiracetam",
  "phenobarbital",
  "lithium",
  "digoxin",
  "cyclosporine",
  "tacrolimus",
  "theophylline",
];

const RESTRICTED_SALTS = [
  "insulin",
  "morphine",
  "fentanyl",
  "tramadol",
  "codeine",
  "alprazolam",
  "clonazepam",
  "diazepam",
  "lorazepam",
  "zolpidem",
  "methylphenidate",
  "buprenorphine",
];

function parseUnitsPerDay(freq: string): { unitsPerDay: number; assumed: boolean; asNeeded: boolean } {
  const f = freq.trim().toUpperCase();
  if (!f) return { unitsPerDay: 1, assumed: true, asNeeded: false };
  if (/(SOS|PRN)/.test(f)) return { unitsPerDay: 0, assumed: false, asNeeded: true };
  if (/(QID|1-1-1-1)/.test(f)) return { unitsPerDay: 4, assumed: false, asNeeded: false };
  if (/(TDS|TID|1-1-1)/.test(f)) return { unitsPerDay: 3, assumed: false, asNeeded: false };
  if (/(BD|BID|1-0-1|1-1-0|0-1-1)/.test(f)) return { unitsPerDay: 2, assumed: false, asNeeded: false };
  if (/(OD|QD|HS|1-0-0|0-0-1|0-1-0)/.test(f)) return { unitsPerDay: 1, assumed: false, asNeeded: false };
  return { unitsPerDay: 1, assumed: true, asNeeded: false };
}

function parseDurationDays(duration: string): number | null {
  const d = duration.trim().toLowerCase();
  const dayMatch = d.match(/(\d+)\s*(d|day|days)/);
  if (dayMatch) return Number(dayMatch[1]);
  const weekMatch = d.match(/(\d+)\s*(w|wk|week|weeks)/);
  if (weekMatch) return Number(weekMatch[1]) * 7;
  const monthMatch = d.match(/(\d+)\s*(m|mo|month|months)/);
  if (monthMatch) return Number(monthMatch[1]) * 30;
  return null;
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b(tab|tablet|tablets|cap|capsule|syp|syrup|inj|injection)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function mockExtractPrescription(isSample: boolean): Promise<ExtractResponse> {
  if (isSample) {
    return {
      legibility: "good",
      languageNotes: "English prescription (sample)",
      items: [
        {
          tempId: "e1",
          rawText: "Tab. Pantocid 40 mg (OD - Once Daily)",
          name: "Pantocid",
          strength: "40mg",
          form: "tablet",
          frequency: "OD",
          duration: "10 days",
          confidence: 0.94,
        },
        {
          tempId: "e2",
          rawText: "Tab. Augmentin 625 mg (BD - Twice Daily)",
          name: "Augmentin 625 Duo",
          strength: "625mg",
          form: "tablet",
          frequency: "BD",
          duration: "5 days",
          confidence: 0.72,
        },
        {
          tempId: "e3",
          rawText: "Tab. Pantocld 40 mg (OD)",
          name: "Pantocld",
          strength: "40mg",
          form: "tablet",
          frequency: "OD",
          duration: "15 days",
          confidence: 0.48,
        },
        {
          tempId: "e4",
          rawText: "Tab. Thyronorm 50 mcg (OD)",
          name: "Thyronorm 50mcg",
          strength: "50mcg",
          form: "tablet",
          frequency: "OD",
          duration: "30 days",
          confidence: 0.91,
        },
        {
          tempId: "e5",
          rawText: "Tab. Alprax 0.25 mg (HS)",
          name: "Alprax 0.25",
          strength: "0.25mg",
          form: "tablet",
          frequency: "HS",
          duration: "10 days",
          confidence: 0.88,
        },
      ],
    };
  }

  return {
    legibility: "good",
    languageNotes: "English prescription (demo mode)",
    items: [
      {
        tempId: "e1",
        rawText: "Tab. Pantocid 40 mg OD",
        name: "Pantocid",
        strength: "40mg",
        form: "tablet",
        frequency: "OD",
        duration: "10 days",
        confidence: 0.94,
      },
      {
        tempId: "e2",
        rawText: "Tab. Augmentin 625 mg BD",
        name: "Augmentin 625 Duo",
        strength: "625mg",
        form: "tablet",
        frequency: "BD",
        duration: "5 days",
        confidence: 0.76,
      },
      {
        tempId: "e3",
        rawText: "Tab. Dolo 650 mg SOS",
        name: "Dolo 650",
        strength: "650mg",
        form: "tablet",
        frequency: "SOS",
        duration: "5 days",
        confidence: 0.92,
      },
    ],
  };
}

export async function mockAnalyzePrescription(request: AnalyzeRequest): Promise<AnalyzeResponse> {
  const results: AnalyzeResultItem[] = [];
  let totalEstimatedSaving = 0;
  let itemsWithAlternatives = 0;

  for (const item of request.items) {
    const flags: SafetyFlag[] = [];
    if (item.extractionConfidence < 0.6) {
      flags.push({ code: "LOW_READ_CONFIDENCE", severity: "warning" });
    }
    if (item.form === "syrup" || item.form === "suspension" || item.form === "drops") {
      flags.push({ code: "PEDIATRIC_OR_SYRUP_CHECK", severity: "info" });
    }

    const { unitsPerDay, assumed, asNeeded } = parseUnitsPerDay(item.frequency);
    if (assumed) flags.push({ code: "FREQUENCY_ASSUMED", severity: "info" });
    if (asNeeded) flags.push({ code: "AS_NEEDED", severity: "info" });
    const durationDays = parseDurationDays(item.duration);

    let prescribed: MedicineEntry | null = null;
    let candidates: MedicineEntry[] = [];
    let needsConfirmation = false;

    if (item.chosenMedicineId) {
      prescribed = BRANDED_CATALOG.find((m) => m.id === item.chosenMedicineId) ?? null;
    } else {
      const q = normalizeQuery(`${item.name} ${item.strength}`);
      if (q.includes("pantocld")) {
        needsConfirmation = true;
        candidates = BRANDED_CATALOG.filter(
          (m) => m.id === "m_pantocid_40" || m.id === "m_pan_40"
        );
      } else {
        prescribed =
          BRANDED_CATALOG.find((m) => {
            const brandNorm = m.searchKey;
            const nameNorm = normalizeQuery(item.name);
            return (
              brandNorm.includes(nameNorm) ||
              nameNorm.includes(brandNorm) ||
              m.salts.some((s) => nameNorm.includes(s.name))
            );
          }) ?? null;
      }
    }

    if (needsConfirmation) {
      flags.push({ code: "NEEDS_CONFIRMATION", severity: "warning" });
      results.push({
        tempId: item.tempId,
        inputName: item.name,
        inputStrength: item.strength,
        inputForm: item.form,
        inputFrequency: item.frequency,
        inputDuration: item.duration,
        status: "needs_confirmation",
        prescribed: null,
        candidates,
        alternatives: [],
        flags,
        unitsPerDay,
        durationDays,
      });
      continue;
    }

    if (!prescribed) {
      results.push({
        tempId: item.tempId,
        inputName: item.name,
        inputStrength: item.strength,
        inputForm: item.form,
        inputFrequency: item.frequency,
        inputDuration: item.duration,
        status: "no_match",
        prescribed: null,
        candidates: [],
        alternatives: [],
        flags,
        unitsPerDay,
        durationDays,
      });
      continue;
    }

    const hasRestrictedSalt = prescribed.salts.some((s) =>
      RESTRICTED_SALTS.some((r) => s.name.toLowerCase().includes(r))
    );

    if (hasRestrictedSalt) {
      flags.push({ code: "RESTRICTED", severity: "warning" });
      results.push({
        tempId: item.tempId,
        inputName: item.name,
        inputStrength: item.strength,
        inputForm: item.form,
        inputFrequency: item.frequency,
        inputDuration: item.duration,
        status: "restricted",
        prescribed,
        candidates: [],
        alternatives: [],
        flags,
        unitsPerDay,
        durationDays,
      });
      continue;
    }

    const hasNtiSalt = prescribed.salts.some((s) =>
      NTI_SALTS.some((n) => s.name.toLowerCase().includes(n))
    );
    if (hasNtiSalt) {
      flags.push({ code: "NTI_DRUG", severity: "warning" });
    }

    if (item.form !== prescribed.form) {
      flags.push({ code: "FORM_MISMATCH", severity: "warning" });
    }

    const exactGenerics = GENERICS_CATALOG.filter(
      (g) =>
        g.saltKey === prescribed!.saltKey &&
        g.form === prescribed!.form &&
        g.release === prescribed!.release &&
        g.pricePerUnit != null &&
        prescribed!.pricePerUnit != null &&
        g.pricePerUnit < prescribed!.pricePerUnit
    ).sort((a, b) => (a.pricePerUnit ?? 0) - (b.pricePerUnit ?? 0));

    const alternatives: AlternativeEntry[] = exactGenerics.slice(0, 3).map((g) => {
      const savingPerUnit =
        prescribed!.pricePerUnit != null && g.pricePerUnit != null
          ? Number((prescribed!.pricePerUnit - g.pricePerUnit).toFixed(2))
          : null;
      const savingPercent =
        savingPerUnit != null && prescribed!.pricePerUnit
          ? Math.round((savingPerUnit / prescribed!.pricePerUnit) * 100)
          : null;
      const effectiveDays = Math.min(durationDays ?? 30, 30);
      const estimatedMonthlySaving =
        savingPerUnit != null && unitsPerDay > 0
          ? Number((savingPerUnit * unitsPerDay * effectiveDays).toFixed(2))
          : null;

      return {
        ...g,
        source: g.source ?? "janaushadhi",
        savingPerUnit,
        savingPercent,
        estimatedMonthlySaving,
      };
    });

    if (alternatives.length === 0) {
      flags.push({ code: "NO_GENERIC", severity: "info" });
      results.push({
        tempId: item.tempId,
        inputName: item.name,
        inputStrength: item.strength,
        inputForm: item.form,
        inputFrequency: item.frequency,
        inputDuration: item.duration,
        status: "no_generic",
        prescribed,
        candidates: [],
        alternatives: [],
        flags,
        unitsPerDay,
        durationDays,
      });
      continue;
    }

    const topMonthly = alternatives[0].estimatedMonthlySaving;
    if (topMonthly != null) {
      totalEstimatedSaving += topMonthly;
    }
    itemsWithAlternatives += 1;

    results.push({
      tempId: item.tempId,
      inputName: item.name,
      inputStrength: item.strength,
      inputForm: item.form,
      inputFrequency: item.frequency,
      inputDuration: item.duration,
      status: "matched",
      prescribed,
      candidates: [],
      alternatives,
      flags,
      unitsPerDay,
      durationDays,
    });
  }

  return {
    results,
    totals: {
      estimatedSaving: Number(totalEstimatedSaving.toFixed(2)),
      currency: "INR",
      itemsWithAlternatives,
    },
    disclaimerVersion: "v1",
  };
}
