import Fuse from "fuse.js";
import {
  buildSearchKey,
  normalizeSaltName,
  normalizeText,
  parseStrengthString,
} from "./normalize.js";

export function createMatcher(medicines) {
  const byId = new Map(medicines.map((m) => [m.id, m]));
  const bySaltName = new Map();

  for (const med of medicines) {
    if (!Array.isArray(med.salts)) continue;
    for (const s of med.salts) {
      const key = normalizeSaltName(s.name);
      if (!key) continue;
      let list = bySaltName.get(key);
      if (!list) {
        list = [];
        bySaltName.set(key, list);
      }
      list.push(med);
    }
  }

  const fuse = new Fuse(medicines, {
    keys: [
      { name: "brand", weight: 0.7 },
      { name: "searchKey", weight: 0.2 },
      { name: "salts.name", weight: 0.1 },
    ],
    threshold: 0.4,
    includeScore: true,
    ignoreLocation: true,
  });

  function hasMatchingStrength(med, parsedStrength) {
    if (!parsedStrength || !Array.isArray(med.salts)) return false;
    return med.salts.some(
      (s) =>
        s.strengthValue === parsedStrength.strengthValue &&
        normalizeText(s.strengthUnit) === parsedStrength.strengthUnit
    );
  }

  function dedupeRanked(hits) {
    const seen = new Set();
    const unique = [];
    for (const h of hits) {
      const key = `${normalizeText(h.item.brand)}|${normalizeText(h.item.manufacturer)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(h);
    }
    return unique;
  }

  function rankResults(rawHits, parsedStrength) {
    const scored = rawHits
      .map((hit) => {
        let confidence = 1 - (hit.score ?? 1);
        if (parsedStrength) {
          if (hasMatchingStrength(hit.item, parsedStrength)) {
            confidence = Math.min(1, confidence + 0.15);
          } else {
            confidence = Math.max(0, confidence - 0.25);
          }
        }
        return { item: hit.item, confidence };
      })
      .sort((a, b) => b.confidence - a.confidence);
    return dedupeRanked(scored);
  }

  function matchMedicine(inputItem) {
    if (inputItem.chosenMedicineId && byId.has(inputItem.chosenMedicineId)) {
      const chosen = byId.get(inputItem.chosenMedicineId);
      const formMismatch = Boolean(inputItem.form && chosen.form && inputItem.form !== chosen.form);
      return {
        status: "matched",
        matchedBy: "brand",
        prescribed: chosen,
        candidates: [],
        formMismatch,
      };
    }

    const parsedStrength = parseStrengthString(inputItem.strength);
    const cleanedName = buildSearchKey(inputItem.name) || normalizeText(inputItem.name);
    const strengthNum = parsedStrength ? String(parsedStrength.strengthValue) : "";
    const query =
      strengthNum && !cleanedName.includes(strengthNum)
        ? `${cleanedName} ${strengthNum}`
        : cleanedName;

    const brandHits = rankResults(fuse.search(query, { limit: 15 }), parsedStrength);
    let top = brandHits[0];
    let second = brandHits[1];
    let matchedBy = "brand";
    let ranked = brandHits;

    // Fallback to exact salt-name map if brand confidence is weak (< 0.7)
    if (!top || top.confidence < 0.7) {
      const saltQuery = normalizeSaltName(cleanedName);
      const exactSaltMeds = bySaltName.get(saltQuery) ?? [];
      if (exactSaltMeds.length > 0) {
        const saltHits = dedupeRanked(
          exactSaltMeds
            .map((med) => {
              let confidence = 0.75;
              if (parsedStrength) {
                confidence = hasMatchingStrength(med, parsedStrength) ? 0.9 : 0.55;
              }
              return { item: med, confidence };
            })
            .sort((a, b) => {
              if (Math.abs(b.confidence - a.confidence) > 0.05) {
                return b.confidence - a.confidence;
              }
              return (a.item.pricePerUnit ?? Infinity) - (b.item.pricePerUnit ?? Infinity);
            })
        );

        if (saltHits[0] && (!top || saltHits[0].confidence > top.confidence)) {
          ranked = saltHits;
          top = saltHits[0];
          second = saltHits[1];
          matchedBy = "salt";
        }
      }
    }

    if (!top || top.confidence < 0.5) {
      return {
        status: "no_match",
        matchedBy,
        prescribed: null,
        candidates: [],
        formMismatch: false,
      };
    }

    const formMismatch = Boolean(inputItem.form && top.item.form && inputItem.form !== top.item.form);
    const gap = second ? top.confidence - second.confidence : 1;

    if (!formMismatch && top.confidence >= 0.8 && (gap >= 0.1 || matchedBy === "salt")) {
      return {
        status: "matched",
        matchedBy,
        prescribed: top.item,
        candidates: [],
        formMismatch: false,
      };
    }

    return {
      status: "needs_confirmation",
      matchedBy,
      prescribed: top.item,
      candidates: ranked.slice(0, 3).map((r) => r.item),
      formMismatch,
    };
  }

  return { matchMedicine };
}
