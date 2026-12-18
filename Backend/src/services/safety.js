import { normalizeText } from "./normalize.js";

function matchesAnySalt(salts, inputName, list) {
  const names = [
    normalizeText(inputName),
    ...(Array.isArray(salts) ? salts.map((s) => normalizeText(s.name)) : []),
  ].filter(Boolean);

  return list.some((risky) => {
    const r = normalizeText(risky);
    return names.some((n) => n.includes(r));
  });
}

export function evaluateSafety({
  item,
  prescribed,
  matchStatus,
  formMismatch,
  alternativesCount,
  hasSplitCombination = false,
  assumedFrequency,
  asNeeded,
  riskySalts,
}) {
  const flags = [];
  const addFlag = (code, severity) => {
    if (!flags.some((f) => f.code === code)) {
      flags.push({ code, severity });
    }
  };

  if (item.extractionConfidence < 0.6) {
    addFlag("LOW_READ_CONFIDENCE", "warning");
  }
  if (matchStatus === "needs_confirmation") {
    addFlag("NEEDS_CONFIRMATION", "warning");
  }
  if (formMismatch) {
    addFlag("FORM_MISMATCH", "warning");
  }

  const salts = prescribed?.salts ?? [];
  const isRestricted =
    item.form === "injection" ||
    prescribed?.form === "injection" ||
    matchesAnySalt(salts, item.name, riskySalts?.restricted ?? []);

  if (isRestricted) {
    addFlag("RESTRICTED", "error");
  }

  if (matchesAnySalt(salts, item.name, riskySalts?.narrowTherapeuticIndex ?? [])) {
    addFlag("NTI_DRUG", "warning");
  }

  if (
    ["syrup", "suspension", "drops"].includes(item.form) ||
    ["syrup", "suspension", "drops"].includes(prescribed?.form)
  ) {
    addFlag("PEDIATRIC_OR_SYRUP_CHECK", "info");
  }

  if (asNeeded) {
    addFlag("AS_NEEDED", "info");
  } else if (assumedFrequency) {
    addFlag("FREQUENCY_ASSUMED", "info");
  }

  if (hasSplitCombination) {
    addFlag("SPLIT_SALT_COMBINATION", "info");
  }

  if (!isRestricted && matchStatus === "matched" && alternativesCount === 0) {
    if (salts.length > 1) {
      addFlag("COMBINATION_NO_EXACT", "info");
    } else {
      addFlag("NO_GENERIC", "info");
    }
  }

  return { flags, isRestricted };
}
