"use client";

import Link from "next/link";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { LanguageToggle } from "./LanguageToggle";

export function HomeHeader() {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  return (
    <header className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            prescriptions
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-headline text-title-lg text-light-on-surface leading-none truncate">
            {dict.common.brandName}
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant truncate">
            {dict.common.brandSub}
          </span>
        </div>
      </div>

      <LanguageToggle />
    </header>
  );
}

interface TaskHeaderProps {
  title: string;
  subtitle?: string;
  backHref: string;
  backAriaLabel: string;
  onBackClick?: () => void;
}

export function TaskHeader({
  title,
  subtitle,
  backHref,
  backAriaLabel,
  onBackClick,
}: TaskHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <Link
          href={backHref}
          onClick={onBackClick}
          aria-label={backAriaLabel}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </Link>
        <div className="flex flex-col min-w-0">
          <h1 className="font-headline text-headline-md text-light-on-surface leading-tight truncate">
            {title}
          </h1>
          {subtitle ? (
            <span className="font-label text-label-sm text-light-on-surface-variant truncate">
              {subtitle}
            </span>
          ) : null}
        </div>
      </div>

      <LanguageToggle />
    </header>
  );
}
