"use client";

import React from "react";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface UploadCardProps {
  onFileSelected: (file: File) => void;
}

export function UploadCard({ onFileSelected }: UploadCardProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <StatusBadge
          variant="success"
          icon="verified"
          label={dict.home.exactSaltPill}
        />
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <h1 className="font-headline text-display-lg-mobile text-light-on-surface text-balance">
          {dict.home.heroTitle}
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          {dict.home.heroDesc}
        </p>
      </div>

      <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
        <label className="cursor-pointer inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-[0.98] transition-colors duration-state-change ease-state-change focus-within:ring-2 focus-within:ring-light-primary focus-within:ring-offset-2">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            photo_camera
          </span>
          <span className="font-label text-label-lg whitespace-nowrap">
            {dict.home.takePhotoBtn}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            capture="environment"
            onChange={handleChange}
            className="sr-only"
            aria-label={dict.home.takePhotoBtn}
          />
        </label>

        <label className="cursor-pointer inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low active:scale-[0.98] transition-colors duration-state-change ease-state-change focus-within:ring-2 focus-within:ring-light-primary focus-within:ring-offset-2">
          <span
            className="material-symbols-outlined text-[18px] text-light-primary"
            aria-hidden="true"
          >
            photo_library
          </span>
          <span className="font-label text-label-md whitespace-nowrap">
            {dict.home.galleryBtn}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            onChange={handleChange}
            className="sr-only"
            aria-label={dict.home.galleryBtn}
          />
        </label>
      </div>
    </section>
  );
}
