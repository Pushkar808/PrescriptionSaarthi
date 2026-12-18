import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findAlternatives } from "../src/services/mapper.js";
import { createMatcher } from "../src/services/matcher.js";
import { evaluateSafety } from "../src/services/safety.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dirname, "../data/fixtures");
const medicines = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "medicines.fixture.json"), "utf8")
);
const generics = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "generics.fixture.json"), "utf8")
);
const riskySalts = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../data/risky_salts.json"), "utf8")
);

describe("matcher, mapper, and safety", () => {
  const matcher = createMatcher(medicines);

  it("matches a misspelled drug name Pantocld 40 to Pantocid 40", () => {
    const res = matcher.matchMedicine({
      tempId: "e1",
      name: "Pantocld",
      strength: "40mg",
      form: "tablet",
      frequency: "OD",
      duration: "10 days",
      extractionConfidence: 0.85,
      chosenMedicineId: null,
    });
    expect(["matched", "needs_confirmation"]).toContain(res.status);
    expect(res.prescribed?.id).toBe("m_000001");
  });

  it("never returns generic with different release type (SR vs immediate)", () => {
    const glycometSr = medicines.find((m) => m.id === "m_000005");
    const alts = findAlternatives({
      prescribed: glycometSr,
      generics,
      medicines,
      unitsPerDay: 2,
      durationDays: 30,
    });
    expect(alts).toEqual([]);
  });

  it("returns cheaper exact-match Jan Aushadhi alternative for Pantocid 40", () => {
    const pantocid = medicines.find((m) => m.id === "m_000001");
    const alts = findAlternatives({
      prescribed: pantocid,
      generics,
      medicines,
      unitsPerDay: 1,
      durationDays: 10,
    });
    expect(alts).toHaveLength(1);
    expect(alts[0].source).toBe("janaushadhi");
    expect(alts[0].saltKey).toBe(pantocid.saltKey);
    expect(alts[0].form).toBe(pantocid.form);
    expect(alts[0].release).toBe(pantocid.release);
    expect(alts[0].savingPerUnit).toBeCloseTo(8.27, 2);
  });

  it("deduplicates branded fallback alternatives by product and manufacturer", () => {
    const prescribed = {
      id: "m_p",
      brand: "BrandA 10 Tablet",
      searchKey: "branda 10",
      manufacturer: "CompanyA",
      salts: [{ name: "cetirizine", strengthValue: 10, strengthUnit: "mg" }],
      saltKey: "cetirizine:10mg",
      form: "tablet",
      release: "immediate",
      mrp: 50,
      packSize: 10,
      packUnit: "tablet",
      pricePerUnit: 5.0,
    };
    const pool = [
      prescribed,
      { ...prescribed, id: "m_dup1", pricePerUnit: 4.0 },
      { ...prescribed, id: "m_same_mfg", brand: "BrandA-Alt 10", searchKey: "branda-alt 10", pricePerUnit: 3.5 },
      { ...prescribed, id: "m_b1", brand: "BrandB 10", searchKey: "brandb 10", manufacturer: "CompanyB", pricePerUnit: 2.0 },
      { ...prescribed, id: "m_b2", brand: "BrandB-2 10", searchKey: "brandb-2 10", manufacturer: "CompanyB", pricePerUnit: 2.5 },
      { ...prescribed, id: "m_c1", brand: "BrandC 10", searchKey: "brandc 10", manufacturer: "CompanyC", pricePerUnit: 3.0 },
    ];
    const alts = findAlternatives({
      prescribed,
      generics: [],
      medicines: pool,
      unitsPerDay: 1,
      durationDays: 10,
    });
    expect(alts.map((a) => a.id)).toEqual(["m_b1", "m_c1"]);
  });

  it("never returns duplicate brand+manufacturer candidates in needs_confirmation", () => {
    const dupPool = [
      {
        id: "d_1",
        brand: "Amoxycillin 500mg Capsule",
        searchKey: "amoxycillin 500mg",
        manufacturer: "Jagsonpal Pharmaceuticals Ltd",
        salts: [{ name: "amoxicillin", strengthValue: 500, strengthUnit: "mg" }],
        saltKey: "amoxicillin:500mg",
        form: "capsule",
        release: "immediate",
        mrp: 50,
        packSize: 10,
        packUnit: "capsule",
        pricePerUnit: 5.0,
      },
      {
        id: "d_2",
        brand: "Amoxycillin 500mg Capsule",
        searchKey: "amoxycillin 500mg",
        manufacturer: "Jagsonpal Pharmaceuticals Ltd",
        salts: [{ name: "amoxicillin", strengthValue: 500, strengthUnit: "mg" }],
        saltKey: "amoxicillin:500mg",
        form: "capsule",
        release: "immediate",
        mrp: 52,
        packSize: 10,
        packUnit: "capsule",
        pricePerUnit: 5.2,
      },
      {
        id: "d_3",
        brand: "Amoxycillin 500mg Capsule",
        searchKey: "amoxycillin 500mg",
        manufacturer: "Cipla Ltd",
        salts: [{ name: "amoxicillin", strengthValue: 500, strengthUnit: "mg" }],
        saltKey: "amoxicillin:500mg",
        form: "capsule",
        release: "immediate",
        mrp: 48,
        packSize: 10,
        packUnit: "capsule",
        pricePerUnit: 4.8,
      },
    ];
    const m = createMatcher(dupPool);
    const res = m.matchMedicine({
      tempId: "e1",
      name: "Amoxicillin (Himox)",
      strength: "500mg",
      form: "capsule",
      frequency: "TDS",
      duration: "7 days",
      extractionConfidence: 0.9,
      chosenMedicineId: null,
    });
    const keys = res.candidates.map((c) => `${c.brand}|${c.manufacturer}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("recommends split-salt separate generics when no single FDC generic exists", () => {
    const prescribedCombo = {
      id: "m_combo",
      brand: "Nimulid-P Tablet",
      searchKey: "nimulid-p",
      manufacturer: "Panacea",
      salts: [
        { name: "paracetamol", strengthValue: 325, strengthUnit: "mg" },
        { name: "nimesulide", strengthValue: 100, strengthUnit: "mg" },
      ],
      saltKey: "nimesulide:100mg+paracetamol:325mg",
      form: "tablet",
      release: "immediate",
      mrp: 100,
      packSize: 10,
      packUnit: "tablet",
      pricePerUnit: 10.0,
    };

    const singleGenerics = [
      {
        id: "g_para",
        source: "janaushadhi",
        brand: "Paracetamol Tablets IP 325 mg",
        searchKey: "paracetamol 325 mg",
        manufacturer: "BPPI / Jan Aushadhi",
        salts: [{ name: "paracetamol", strengthValue: 325, strengthUnit: "mg" }],
        saltKey: "paracetamol:325mg",
        form: "tablet",
        release: "immediate",
        mrp: 8,
        packSize: 10,
        packUnit: "tablet",
        pricePerUnit: 0.8,
      },
      {
        id: "g_nime",
        source: "janaushadhi",
        brand: "Nimesulide Tablets IP 100 mg",
        searchKey: "nimesulide 100 mg",
        manufacturer: "BPPI / Jan Aushadhi",
        salts: [{ name: "nimesulide", strengthValue: 100, strengthUnit: "mg" }],
        saltKey: "nimesulide:100mg",
        form: "tablet",
        release: "immediate",
        mrp: 12,
        packSize: 10,
        packUnit: "tablet",
        pricePerUnit: 1.2,
      },
    ];

    const alts = findAlternatives({
      prescribed: prescribedCombo,
      generics: singleGenerics,
      medicines: [],
      unitsPerDay: 2,
      durationDays: 5,
    });

    expect(alts).toHaveLength(1);
    expect(alts[0].isSplitCombination).toBe(true);
    expect(alts[0].components).toHaveLength(2);
    expect(alts[0].pricePerUnit).toBeCloseTo(2.0, 2);
    expect(alts[0].savingPerUnit).toBeCloseTo(8.0, 2);
  });

  it("flags NTI_DRUG for levothyroxine and RESTRICTED for alprazolam", () => {
    const nti = evaluateSafety({
      item: { name: "Thyronorm", form: "tablet", extractionConfidence: 0.9 },
      prescribed: medicines.find((m) => m.id === "m_000003"),
      matchStatus: "matched",
      formMismatch: false,
      alternativesCount: 1,
      assumedFrequency: false,
      asNeeded: false,
      riskySalts,
    });
    expect(nti.isRestricted).toBe(false);
    expect(nti.flags.some((f) => f.code === "NTI_DRUG")).toBe(true);

    const restricted = evaluateSafety({
      item: { name: "Alprax", form: "tablet", extractionConfidence: 0.9 },
      prescribed: medicines.find((m) => m.id === "m_000004"),
      matchStatus: "matched",
      formMismatch: false,
      alternativesCount: 0,
      assumedFrequency: false,
      asNeeded: false,
      riskySalts,
    });
    expect(restricted.isRestricted).toBe(true);
    expect(restricted.flags.some((f) => f.code === "RESTRICTED")).toBe(true);
  });
});
