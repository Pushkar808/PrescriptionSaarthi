"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import type { ExtractedItem, MedicineForm } from "@/types/prescription";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface MedicineRowProps {
  item: ExtractedItem;
  onChange: (tempId: string, patch: Partial<ExtractedItem>) => void;
  onDelete: (tempId: string) => void;
}

const MEDICINE_FORMS: MedicineForm[] = [
  "tablet",
  "capsule",
  "syrup",
  "suspension",
  "drops",
  "injection",
  "cream",
  "ointment",
  "gel",
  "inhaler",
  "powder",
  "other",
];

export function MedicineRow({ item, onChange, onDelete }: MedicineRowProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const isLowConfidence = !item.isManual && item.confidence < 0.6;
  const isMediumConfidence =
    !item.isManual && item.confidence >= 0.6 && item.confidence < 0.8;

  const badgeVariant = item.isManual
    ? "neutral"
    : isLowConfidence
      ? "error"
      : isMediumConfidence
        ? "warning"
        : "success";

  const badgeIcon = item.isManual
    ? undefined
    : isLowConfidence
      ? "error"
      : isMediumConfidence
        ? "warning"
        : "verified";

  const badgeLabel = item.isManual
    ? dict.confirm.addedManually
    : isLowConfidence
      ? `${dict.confirm.lowConfidence} · ${item.confidence.toFixed(2)}`
      : isMediumConfidence
        ? `${dict.confirm.checkReading} · ${item.confidence.toFixed(2)}`
        : `${dict.confirm.highMatch} · ${item.confidence.toFixed(2)}`;

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <StatusBadge
          variant={badgeVariant}
          icon={badgeIcon}
          label={badgeLabel}
          tabular={!item.isManual}
        />
        <button
          type="button"
          onClick={() => onDelete(item.tempId)}
          aria-label={`${dict.confirm.deleteRowAria} ${item.name || ""}`.trim()}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors duration-state-change cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            delete
          </span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <label className="col-span-2 flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {isLowConfidence
              ? dict.confirm.medicineNameVerify
              : dict.confirm.medicineName}
          </span>
          <input
            type="text"
            value={item.name}
            maxLength={120}
            placeholder={dict.confirm.medicineNamePlaceholder}
            onChange={(e) => onChange(item.tempId, { name: e.target.value })}
            className={`w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border font-body text-body-lg text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary ${
              isLowConfidence
                ? "border-light-error"
                : "border-light-outline-variant"
            }`}
          />
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {dict.confirm.strength}
          </span>
          <input
            type="text"
            value={item.strength}
            maxLength={40}
            placeholder={dict.confirm.strengthPlaceholder}
            onChange={(e) => onChange(item.tempId, { strength: e.target.value })}
            className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {dict.confirm.form}
          </span>
          <select
            value={item.form}
            onChange={(e) =>
              onChange(item.tempId, { form: e.target.value as MedicineForm })
            }
            className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {MEDICINE_FORMS.map((f) => (
              <option key={f} value={f}>
                {dict.forms[f]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {dict.confirm.frequency}
          </span>
          <input
            type="text"
            value={item.frequency}
            maxLength={40}
            placeholder={dict.confirm.frequencyPlaceholder}
            onChange={(e) =>
              onChange(item.tempId, { frequency: e.target.value })
            }
            className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {dict.confirm.duration}
          </span>
          <input
            type="text"
            value={item.duration}
            maxLength={40}
            placeholder={dict.confirm.durationPlaceholder}
            onChange={(e) =>
              onChange(item.tempId, { duration: e.target.value })
            }
            className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </label>
      </div>
    </article>
  );
}
