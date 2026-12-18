"use client";

import { useEffect, useState } from "react";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import type { Legibility } from "@/types/prescription";

interface ImagePreviewModalProps {
  imageUrl: string;
  legibility: Legibility;
}

export function ImagePreviewModal({
  imageUrl,
  legibility,
}: ImagePreviewModalProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const legibilityText =
    legibility === "good"
      ? dict.confirm.legibilityGood
      : legibility === "fair"
        ? dict.confirm.legibilityFair
        : dict.confirm.legibilityPoor;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full text-left bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex items-center gap-gutter-md hover:bg-light-surface-container transition-colors duration-state-change ease-state-change cursor-pointer"
      >
        <img
          src={imageUrl}
          alt={dict.confirm.previewTitle}
          referrerPolicy="no-referrer"
          className="w-12 h-14 object-cover rounded-sm border border-light-outline-variant shrink-0 bg-light-surface-container"
        />
        <div className="flex flex-col flex-1 min-w-0">
          <span className="font-title text-title-md text-light-on-surface">
            {dict.confirm.previewTitle}
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant">
            {dict.confirm.legibilityLabel}: {legibilityText} ·{" "}
            {dict.confirm.previewTapToZoom}
          </span>
        </div>
        <span
          className="material-symbols-outlined text-[22px] text-light-primary shrink-0"
          aria-hidden="true"
        >
          zoom_in
        </span>
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dict.confirm.zoomModalTitle}
          className="fixed inset-0 z-50 bg-light-inverse-surface p-page-margin flex flex-col justify-between"
        >
          <div className="flex items-center justify-between max-w-[390px] w-full mx-auto">
            <span className="font-title text-title-md text-light-inverse-on-surface">
              {dict.confirm.zoomModalTitle}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={dict.confirm.closeZoom}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-auto py-gutter-md">
            <img
              src={imageUrl}
              alt={dict.confirm.zoomModalTitle}
              referrerPolicy="no-referrer"
              className="w-full max-w-[360px] rounded-lg object-contain"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
