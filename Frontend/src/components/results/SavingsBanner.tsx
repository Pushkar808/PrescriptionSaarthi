"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { formatInr } from "@/utils/format";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface SavingsBannerProps {
  estimatedSaving: number;
  itemsWithAlternatives: number;
}

export function SavingsBanner({
  estimatedSaving,
  itemsWithAlternatives,
}: SavingsBannerProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const subtext =
    itemsWithAlternatives === 0
      ? dict.results.estSubNone
      : `${dict.results.estSubPrefix} ${itemsWithAlternatives} ${
          itemsWithAlternatives === 1
            ? dict.results.estSubSingle
            : dict.results.estSubPlural
        }`;

  return (
    <section className="bg-light-primary-container text-light-on-primary-container rounded-xl p-gutter-xl flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-light-on-primary-container">
          {dict.results.estLabel}
        </span>
        <StatusBadge variant="secondary" label={dict.results.estimateTag} />
      </div>
      <p className="font-headline text-display-lg-mobile text-light-on-primary tabular-nums">
        {formatInr(estimatedSaving)}
      </p>
      <p className="font-body text-body-md text-light-on-primary-container">
        {subtext}
      </p>
    </section>
  );
}
