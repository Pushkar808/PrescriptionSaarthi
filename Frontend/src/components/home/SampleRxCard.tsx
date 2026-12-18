"use client";

import Link from "next/link";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";

interface SampleRxCardProps {
  onTrySample: () => void;
}

export function SampleRxCard({ onTrySample }: SampleRxCardProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  return (
    <Link
      href="/reading?sample=1"
      onClick={onTrySample}
      className="w-full text-left bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant rounded-lg p-gutter-lg flex items-center gap-gutter-md hover:opacity-95 active:scale-[0.99] transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary cursor-pointer"
    >
      <img
        src="/sample/prescription-template_x.png"
        alt="Sample handwritten Indian prescription"
        referrerPolicy="no-referrer"
        className="w-14 h-16 object-cover rounded-md border border-light-outline-variant shrink-0 bg-light-surface-container"
      />
      <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
        <span className="font-title text-title-md text-light-on-secondary-container">
          {dict.home.sampleTitle}
        </span>
        <span className="font-body text-body-md text-light-on-secondary-container">
          {dict.home.sampleSub}
        </span>
      </div>
      <span
        className="material-symbols-outlined text-[22px] text-light-on-secondary-container shrink-0"
        aria-hidden="true"
      >
        arrow_forward
      </span>
    </Link>
  );
}
