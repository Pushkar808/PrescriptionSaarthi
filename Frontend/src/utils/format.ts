import type { AnalyzeResponse, Language, MedicineForm } from "@/types/prescription";
import { getDictionary } from "@/i18n";

export function formatInr(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export function formatShortInr(amount: number): string {
  return Number.isInteger(amount) ? `₹${amount}` : `₹${amount.toFixed(2)}`;
}

export function getUnitAbbreviation(form: MedicineForm): string {
  switch (form) {
    case "tablet":
      return "tab";
    case "capsule":
      return "cap";
    case "syrup":
    case "suspension":
      return "ml";
    case "drops":
      return "ml";
    case "injection":
      return "vial";
    default:
      return "unit";
  }
}

export function formatSaltsLine(
  salts: Array<{ name: string; strengthValue: number; strengthUnit: string }>,
  formLabel: string,
  frequency?: string
): string {
  const saltText = salts
    .map((s) => `${capitalizeWords(s.name)} ${s.strengthValue}${s.strengthUnit}`)
    .join(" + ");

  const parts = [saltText, formLabel, frequency?.trim()].filter(Boolean);
  return parts.join(" · ");
}

export function capitalizeWords(value: string): string {
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function buildShareSummaryText(data: AnalyzeResponse, lang: Language): string {
  const dict = getDictionary(lang);
  const lines: string[] = [
    dict.results.shareTitle,
    `${dict.results.estLabel}: ${formatInr(data.totals.estimatedSaving)}`,
    "",
  ];

  for (const item of data.results) {
    const label = item.prescribed?.brand ?? item.inputName;
    if (item.status === "restricted") {
      lines.push(`• ${label}: ${dict.results.restrictedMsg}`);
    } else if (item.status === "matched" && item.alternatives.length > 0) {
      const topAlt = item.alternatives[0];
      const unit = getUnitAbbreviation(topAlt.form);
      const priceText =
        topAlt.pricePerUnit != null ? `${formatInr(topAlt.pricePerUnit)}/${unit}` : dict.common.priceNotAvailable;
      const saveText =
        topAlt.savingPerUnit != null && topAlt.savingPercent != null
          ? ` (${dict.results.savePrefix} ${formatInr(topAlt.savingPerUnit)} / ${topAlt.savingPercent}%)`
          : "";
      lines.push(`• ${label} → ${topAlt.brand} (${priceText})${saveText}`);
    } else if (item.status === "needs_confirmation") {
      lines.push(`• ${label}: ${dict.results.confirmMatchBadge}`);
    } else {
      lines.push(`• ${label}: ${dict.results.noGenericTag}`);
    }
  }

  lines.push("", dict.results.disclaimer);
  return lines.join("\n");
}
