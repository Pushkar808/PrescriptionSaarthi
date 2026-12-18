import { describe, expect, it } from "vitest";
import {
  buildSaltKey,
  buildSearchKey,
  normalizeFormAndRelease,
  parseComposition,
} from "../src/services/normalize.js";

describe("normalize & composition parser", () => {
  it("parses single salt with parentheses", () => {
    const salts = parseComposition("Pantoprazole (40mg)");
    expect(salts).toEqual([
      { name: "pantoprazole", strengthValue: 40, strengthUnit: "mg" },
    ]);
    expect(buildSaltKey(salts)).toBe("pantoprazole:40mg");
  });

  it("parses multi-salt combinations and sorts saltKey alphabetically", () => {
    const salts = parseComposition("Amoxycillin 500mg / Clavulanic Acid 125mg");
    expect(salts).toHaveLength(2);
    expect(buildSaltKey(salts)).toBe("amoxicillin:500mg+clavulanic acid:125mg");
  });

  it("normalizes synonyms and converts g to mg", () => {
    const salts = parseComposition("Acetaminophen (1g)");
    expect(salts).toEqual([
      { name: "paracetamol", strengthValue: 1000, strengthUnit: "mg" },
    ]);
    expect(buildSaltKey(salts)).toBe("paracetamol:1000mg");
  });

  it("parses Jan Aushadhi IP format", () => {
    const salts = parseComposition("Aceclofenac Tablets IP 100 mg");
    expect(salts).toEqual([
      { name: "aceclofenac", strengthValue: 100, strengthUnit: "mg" },
    ]);
  });

  it("strips form suffixes in searchKey but preserves release type", () => {
    expect(buildSearchKey("Glycomet-SR 500 Tablet")).toBe("glycomet-sr 500");
    expect(normalizeFormAndRelease("Glycomet-SR 500 Tablet")).toEqual({
      form: "tablet",
      release: "sr",
    });
  });
});
