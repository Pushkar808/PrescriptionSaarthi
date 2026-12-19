const SUFFIX_WORDS = new Set([
  "tablet",
  "tablets",
  "tab",
  "tabs",
  "capsule",
  "capsules",
  "cap",
  "caps",
  "syrup",
  "syp",
  "suspension",
  "susp",
  "inj",
  "injection",
  "drops",
  "drop",
  "cream",
  "ointment",
  "gel",
  "inhaler",
  "powder",
  "sr",
  "er",
  "xr",
  "mr",
  "dr",
  "cr",
  "ip",
  "bp",
  "usp",
]);

/**
 * Therapeutically equivalent salt synonyms & base-molecule normalizations.
 * Extend as raw dataset variants are discovered.
 */
export const SALT_SYNONYMS = {
  acetaminophen: "paracetamol",
  amoxycillin: "amoxicillin",
  cetrizine: "cetirizine",
  "levocetrizine": "levocetirizine",
  "pantoprazole sodium": "pantoprazole",
  "rabeprazole sodium": "rabeprazole",
  "omeprazole magnesium": "omeprazole",
  "esomeprazole magnesium": "esomeprazole",
  "metformin hydrochloride": "metformin",
  "atorvastatin calcium": "atorvastatin",
  "rosuvastatin calcium": "rosuvastatin",
  "amlodipine besylate": "amlodipine",
  "amlodipine besilate": "amlodipine",
  "azithromycin dihydrate": "azithromycin",
  "clavulanate potassium": "clavulanic acid",
  "potassium clavulanate": "clavulanic acid",
  "clavulanate": "clavulanic acid",
  "diclofenac sodium": "diclofenac",
  "diclofenac potassium": "diclofenac",
  "cetirizine hydrochloride": "cetirizine",
  "levocetirizine dihydrochloride": "levocetirizine",
  "montelukast sodium": "montelukast",
  "fexofenadine hydrochloride": "fexofenadine",
  "losartan potassium": "losartan",
  "pregabalin": "pregabalin",
};

export function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSearchKey(name) {
  const tokens = normalizeText(name)
    .replace(/[^a-z0-9.+%/\-\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((tok) => !SUFFIX_WORDS.has(tok));
  return tokens.join(" ").trim();
}

export function normalizeSaltName(rawName) {
  let s = normalizeText(rawName)
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(ip|bp|usp)\b/g, " ")
    .replace(
      /\b(tablets?|tabs?|capsules?|caps?|syrup|syp|suspension|susp|injection|inj|drops?|cream|ointment|gel|inhaler|powder|gastro[\s-]?resistan(?:t|ce)|prolonged[\s-]?release|sustained[\s-]?release|extended[\s-]?release|delayed[\s-]?release|modified[\s-]?release|enteric[\s-]?coated|film[\s-]?coated)\b/gi,
      " "
    )
    .replace(/\b(eq\.?|equivalent to|as)\b.*$/i, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (SALT_SYNONYMS[s]) {
    return SALT_SYNONYMS[s];
  }
  // Also strip trailing common salt descriptors if mapped base exists
  const stripped = s.replace(/\s+(hydrochloride|hcl|sodium|potassium|calcium|maleate|fumarate|tartrate|mesylate|besylate)$/, "").trim();
  if (SALT_SYNONYMS[stripped]) {
    return SALT_SYNONYMS[stripped];
  }
  return SALT_SYNONYMS[s] ?? s;
}

export function normalizeUnitAndValue(rawVal, rawUnit) {
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num < 0) {
    return { strengthValue: 0, strengthUnit: "" };
  }
  let unit = normalizeText(rawUnit).replace(/\./g, "");
  if (unit === "gm" || unit === "gms" || unit === "gram" || unit === "grams") {
    unit = "g";
  } else if (unit === "ug" || unit === "µg" || unit === "mcg") {
    unit = "mcg";
  } else if (unit === "mgs") {
    unit = "mg";
  } else if (unit === "mls") {
    unit = "ml";
  }

  // Convert simple g -> mg
  if (unit === "g" && num > 0 && num <= 20) {
    return {
      strengthValue: Math.round(num * 1000 * 1000) / 1000,
      strengthUnit: "mg",
    };
  }
  return { strengthValue: num, strengthUnit: unit };
}

/**
 * Parse raw composition strings such as:
 * - "Pantoprazole (40mg)"
 * - "Paracetamol (500mg) + Caffeine (30mg)"
 * - "Amoxycillin 500mg / Clavulanic Acid 125mg"
 * - "Aceclofenac 100mg and Paracetamol 325mg Tablets"
 */
export function parseComposition(rawComp) {
  const input = String(rawComp ?? "").trim();
  if (!input) return [];

  const parts = input
    .split(/\s*(?:\+|\/|,|\band\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const salts = [];
  for (const part of parts) {
    // Match "<name> (<num><unit>)" or "<name> <num> <unit>"
    const match = part.match(
      /^(.+?)\s*\(?\s*(\d+(?:\.\d+)?)\s*(mg|mcg|ug|µg|gm|gms|g|ml|iu|%|w\/w|w\/v)\s*\)?/i
    );
    if (match) {
      const name = normalizeSaltName(match[1]);
      const { strengthValue, strengthUnit } = normalizeUnitAndValue(match[2], match[3]);
      if (name && strengthUnit) {
        salts.push({ name, strengthValue, strengthUnit });
        continue;
      }
    }
    // Handle "<name> IP <num> <unit>" (common in Jan Aushadhi: "Aceclofenac Tablets IP 100 mg")
    const ipMatch = part.match(
      /^([a-zA-Z\s-]+?)\s+(?:tablets?|capsules?|syrup|injection|drops|cream|ointment|gel|ip|bp|usp|\s)+\s+(\d+(?:\.\d+)?)\s*(mg|mcg|ug|µg|gm|gms|g|ml|iu|%)/i
    );
    if (ipMatch) {
      const name = normalizeSaltName(
        ipMatch[1].replace(/\b(tablets?|capsules?|syrup|injection|drops|cream|ointment|gel|gastro-resistant|prolonged-release|sustained-release|extended-release|film-coated)\b/gi, " ")
      );
      const { strengthValue, strengthUnit } = normalizeUnitAndValue(ipMatch[2], ipMatch[3]);
      if (name && strengthUnit) {
        salts.push({ name, strengthValue, strengthUnit });
      }
    }
  }
  return salts;
}

export function buildSaltKey(salts) {
  if (!Array.isArray(salts) || salts.length === 0) return "";
  return [...salts]
    .map((s) => `${normalizeSaltName(s.name)}:${s.strengthValue}${normalizeText(s.strengthUnit)}`)
    .sort((a, b) => a.localeCompare(b))
    .join("+");
}

export function normalizeFormAndRelease(text, fallbackForm = "tablet") {
  const t = normalizeText(text);

  let release = "immediate";
  if (/\b(sr|sustained[\s-]?release)\b/.test(t)) release = "sr";
  else if (/\b(er|extended[\s-]?release)\b/.test(t)) release = "er";
  else if (/\b(xr)\b/.test(t)) release = "xr";
  else if (/\b(mr|modified[\s-]?release)\b/.test(t)) release = "mr";
  else if (/\b(dr|delayed[\s-]?release|gastro[\s-]?resistant|enteric[\s-]?coated)\b/.test(t)) release = "dr";

  let form = fallbackForm;
  if (/\b(tablet|tablets|tab|tabs)\b/.test(t)) form = "tablet";
  else if (/\b(capsule|capsules|cap|caps)\b/.test(t)) form = "capsule";
  else if (/\b(suspension|susp)\b/.test(t)) form = "suspension";
  else if (/\b(syrup|syp)\b/.test(t)) form = "syrup";
  else if (/\b(injection|inj|vial|ampoule)\b/.test(t)) form = "injection";
  else if (/\b(drops|drop)\b/.test(t)) form = "drops";
  else if (/\b(cream)\b/.test(t)) form = "cream";
  else if (/\b(ointment|oint)\b/.test(t)) form = "ointment";
  else if (/\b(gel)\b/.test(t)) form = "gel";
  else if (/\b(inhaler|rotacap|respules)\b/.test(t)) form = "inhaler";
  else if (/\b(powder|sachet)\b/.test(t)) form = "powder";

  return { form, release };
}

export function parseStrengthString(strengthStr) {
  const s = normalizeText(strengthStr);
  if (!s) return null;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ug|µg|gm|gms|g|ml|iu|%)/i);
  if (!m) return null;
  return normalizeUnitAndValue(m[1], m[2]);
}
