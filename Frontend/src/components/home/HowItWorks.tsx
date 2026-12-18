"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";

export function HowItWorks() {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const steps = [
    {
      icon: "document_scanner",
      title: dict.home.step1Title,
      desc: dict.home.step1Desc,
    },
    {
      icon: "fact_check",
      title: dict.home.step2Title,
      desc: dict.home.step2Desc,
    },
    {
      icon: "savings",
      title: dict.home.step3Title,
      desc: dict.home.step3Desc,
    },
  ];

  return (
    <section className="flex flex-col gap-gutter-md" aria-labelledby="how-it-works-heading">
      <h2
        id="how-it-works-heading"
        className="font-headline text-headline-md text-light-on-surface"
      >
        {dict.home.howTitle}
      </h2>
      <div className="grid grid-cols-1 gap-gutter-sm">
        {steps.map((step) => (
          <div
            key={step.icon}
            className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex items-center gap-gutter-md"
          >
            <div className="w-10 h-10 rounded-md bg-light-surface-variant text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {step.icon}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-light-on-surface">
                {step.title}
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                {step.desc}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
