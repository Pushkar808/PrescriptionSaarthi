"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface ScanPreviewCardProps {
  imageUrl: string;
  isExtracting: boolean;
  isReady: boolean;
  step: 1 | 2 | 3;
}

export function ScanPreviewCard({
  imageUrl,
  isExtracting,
  isReady,
  step,
}: ScanPreviewCardProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const check1Done = isReady || (isExtracting && step >= 1);
  const check2Done = isReady || (isExtracting && step >= 3);
  const check3Done = isReady;

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-md">
      <div className="relative rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
        <img
          src={imageUrl}
          alt="Uploaded prescription being scanned"
          referrerPolicy="no-referrer"
          className="w-full h-64 object-cover"
        />
        {!isReady ? (
          <div className="scan-beam absolute top-3 left-0 right-0 h-1 bg-light-secondary-container opacity-90 pointer-events-none" />
        ) : null}
        <div className="absolute bottom-3 left-3">
          <StatusBadge
            variant="status"
            icon="auto_awesome"
            label={dict.reading.visionBadge}
          />
        </div>
      </div>

      <div className="flex flex-col gap-gutter-sm px-gutter-xs" aria-live="polite">
        <h2 className="font-headline text-headline-lg text-light-on-surface text-balance">
          {isReady
            ? dict.reading.readingReadyTitle
            : dict.reading.readingTitle}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          {isReady
            ? dict.reading.readingReadySub
            : dict.reading.readingSub}
        </p>
      </div>

      <div className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span
            className={`material-symbols-outlined text-[18px] ${
              check1Done ? "text-success" : "text-light-on-surface-variant"
            }`}
            style={check1Done ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            {check1Done ? "check_circle" : "radio_button_unchecked"}
          </span>
          <span className="font-body text-body-md text-light-on-surface">
            {dict.reading.check1}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span
            className={`material-symbols-outlined text-[18px] ${
              check2Done
                ? "text-success"
                : step >= 2
                  ? "text-light-primary animate-spin"
                  : "text-light-on-surface-variant"
            }`}
            style={check2Done ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            {check2Done
              ? "check_circle"
              : step >= 2
                ? "progress_activity"
                : "radio_button_unchecked"}
          </span>
          <span className="font-body text-body-md text-light-on-surface">
            {check2Done ? dict.reading.check2Done : dict.reading.check2}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span
            className={`material-symbols-outlined text-[18px] ${
              check3Done
                ? "text-success"
                : step >= 3
                  ? "text-light-primary"
                  : "text-light-on-surface-variant"
            }`}
            style={check3Done ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            {check3Done ? "check_circle" : "radio_button_unchecked"}
          </span>
          <span
            className={`font-body text-body-md ${
              check3Done ? "text-light-on-surface" : "text-light-on-surface-variant"
            }`}
          >
            {check3Done ? dict.reading.check3Done : dict.reading.check3}
          </span>
        </div>
      </div>
    </section>
  );
}
