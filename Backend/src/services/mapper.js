import { buildSaltKey, normalizeText } from "./normalize.js";

function dedupeAlternatives(sortedList, prescribed, isBrandFallback) {
  const seenKeys = new Set();
  const seenManufacturers = new Set();
  const prescribedKey = normalizeText(prescribed.searchKey || prescribed.brand);
  const prescribedMfg = normalizeText(prescribed.manufacturer);
  const picked = [];

  for (const item of sortedList) {
    const key = normalizeText(item.searchKey || item.brand);
    if (!key || seenKeys.has(key)) continue;
    if (isBrandFallback && key === prescribedKey) continue;

    const mfg = normalizeText(item.manufacturer);
    if (isBrandFallback && mfg) {
      // Avoid repeating the same company or suggesting the exact same company's brand
      if (mfg === prescribedMfg || seenManufacturers.has(mfg)) continue;
      seenManufacturers.add(mfg);
    }

    seenKeys.add(key);
    picked.push(item);
    if (picked.length >= 3) break;
  }

  return picked;
}

export function findAlternatives({
  prescribed,
  generics,
  medicines,
  unitsPerDay,
  durationDays,
}) {
  if (!prescribed || !prescribed.saltKey) return [];

  const isExactMatch = (candidate) =>
    candidate.saltKey === prescribed.saltKey &&
    candidate.form === prescribed.form &&
    candidate.release === prescribed.release &&
    candidate.pricePerUnit != null &&
    prescribed.pricePerUnit != null &&
    candidate.pricePerUnit < prescribed.pricePerUnit;

  // 1. Jan Aushadhi / generic products first
  const genericSorted = generics
    .filter(isExactMatch)
    .sort((a, b) => a.pricePerUnit - b.pricePerUnit);

  let matches = dedupeAlternatives(genericSorted, prescribed, false).map((g) => ({
    ...g,
    source: g.source || "janaushadhi",
  }));

  // 1b. Split-salt Jan Aushadhi combination: if multi-salt with no single FDC generic,
  // check if separate single-salt Jan Aushadhi generics cover every salt (same strength, form, release)
  if (
    matches.length === 0 &&
    Array.isArray(prescribed.salts) &&
    prescribed.salts.length >= 2 &&
    prescribed.pricePerUnit != null
  ) {
    const components = [];
    const seenComponentIds = new Set();

    for (const salt of prescribed.salts) {
      const singleKey = buildSaltKey([salt]);
      const singleMatch = generics
        .filter(
          (g) =>
            g.salts?.length === 1 &&
            g.saltKey === singleKey &&
            g.form === prescribed.form &&
            g.release === prescribed.release &&
            g.pricePerUnit != null &&
            !seenComponentIds.has(g.id)
        )
        .sort((a, b) => a.pricePerUnit - b.pricePerUnit)[0];

      if (!singleMatch) {
        components.length = 0;
        break;
      }
      seenComponentIds.add(singleMatch.id);
      components.push({ ...singleMatch, source: singleMatch.source || "janaushadhi" });
    }

    if (components.length === prescribed.salts.length) {
      const combinedPrice =
        Math.round(components.reduce((sum, c) => sum + c.pricePerUnit, 0) * 100) / 100;
      if (combinedPrice < prescribed.pricePerUnit) {
        matches = [
          {
            id: `split_${components.map((c) => c.id).join("_")}`,
            source: "janaushadhi",
            brand: components.map((c) => c.brand).join(" + "),
            searchKey: components.map((c) => c.searchKey).join(" + "),
            manufacturer: "BPPI / Jan Aushadhi",
            salts: prescribed.salts,
            saltKey: prescribed.saltKey,
            form: prescribed.form,
            release: prescribed.release,
            mrp: null,
            packSize: null,
            packUnit: prescribed.packUnit,
            pricePerUnit: combinedPrice,
            isSplitCombination: true,
            components,
          },
        ];
      }
    }
  }

  // 2. Only when no Jan Aushadhi product (or split-salt) exists, include cheaper branded equivalents
  if (matches.length === 0) {
    const brandSorted = medicines
      .filter((m) => m.id !== prescribed.id && isExactMatch(m))
      .sort((a, b) => a.pricePerUnit - b.pricePerUnit);

    matches = dedupeAlternatives(brandSorted, prescribed, true).map((m) => ({
      ...m,
      source: "brand",
    }));
  }

  const effectiveDays = Math.min(durationDays ?? 30, 30);

  return matches.map((alt) => {
    const savingPerUnit =
      prescribed.pricePerUnit != null && alt.pricePerUnit != null
        ? Math.round((prescribed.pricePerUnit - alt.pricePerUnit) * 100) / 100
        : null;

    const savingPercent =
      savingPerUnit != null && prescribed.pricePerUnit > 0
        ? Math.round((savingPerUnit / prescribed.pricePerUnit) * 100)
        : null;

    const estimatedMonthlySaving =
      savingPerUnit != null && unitsPerDay > 0
        ? Math.round(savingPerUnit * unitsPerDay * effectiveDays * 100) / 100
        : 0;

    return {
      ...alt,
      savingPerUnit,
      savingPercent,
      estimatedMonthlySaving,
    };
  });
}
