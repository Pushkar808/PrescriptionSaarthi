"use client";

import { useState } from "react";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import type { AnalyzeResponse } from "@/types/prescription";
import { buildShareSummaryText } from "@/utils/format";

interface DisclaimerFooterProps {
  analysisResult: AnalyzeResponse;
}

const JAN_AUSHADHI_MAPS_URL =
  "https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me";

export function DisclaimerFooter({ analysisResult }: DisclaimerFooterProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const summaryText = buildShareSummaryText(analysisResult, lang);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: dict.results.shareTitle,
          text: summaryText,
        });
        return;
      } catch {
        // Fall through to clipboard copy if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <footer className="flex flex-col gap-gutter-md pt-gutter-sm pb-gutter-lg">
      <div className="bg-light-surface-container border border-light-outline-variant rounded-lg p-gutter-md flex items-start gap-gutter-sm">
        <span
          className="material-symbols-outlined text-[18px] text-light-primary shrink-0 mt-0.5"
          aria-hidden="true"
        >
          info
        </span>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          {dict.results.disclaimer}
        </p>
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <a
          href={JAN_AUSHADHI_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            location_on
          </span>
          <span className="font-label text-label-lg whitespace-nowrap">
            {dict.results.kendraBtn}
          </span>
        </a>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-[18px] text-light-primary"
            aria-hidden="true"
          >
            share
          </span>
          <span className="font-label text-label-lg whitespace-nowrap">
            {copied ? dict.results.shareCopied : dict.results.shareBtn}
          </span>
        </button>
      </div>
    </footer>
  );
}
