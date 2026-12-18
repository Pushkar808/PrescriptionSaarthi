"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";

export function LanguageToggle() {
  const { lang, setLang } = usePrescription();
  const dict = getDictionary(lang);

  return (
    <div
      className="inline-flex items-center p-gutter-xs rounded-full bg-light-surface-container border border-light-outline-variant shrink-0"
      role="group"
      aria-label={dict.common.langToggleAria}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`min-h-[36px] px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer ${
          lang === "en"
            ? "bg-light-primary text-light-on-primary"
            : "text-light-on-surface-variant hover:text-light-on-surface"
        }`}
      >
        <span>EN</span>
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        aria-pressed={lang === "hi"}
        className={`min-h-[36px] px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer ${
          lang === "hi"
            ? "bg-light-primary text-light-on-primary"
            : "text-light-on-surface-variant hover:text-light-on-surface"
        }`}
      >
        <span>हिं</span>
      </button>
    </div>
  );
}
