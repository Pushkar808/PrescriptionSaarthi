"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { AppShell } from "@/components/ui/AppShell";
import { TaskHeader } from "@/components/ui/TaskHeader";
import { ErrorAlert } from "@/components/ui/ErrorAlert";
import { ImagePreviewModal } from "@/components/confirm/ImagePreviewModal";
import { MedicineRow } from "@/components/confirm/MedicineRow";

export default function ConfirmPage() {
  const router = useRouter();
  const {
    lang,
    imagePreviewUrl,
    legibility,
    items,
    isAnalyzing,
    errorCode,
    clearError,
    loadSampleIntoConfirm,
    updateItem,
    removeItem,
    addManualItem,
    runAnalysis,
  } = usePrescription();
  const dict = getDictionary(lang);
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!imagePreviewUrl && items.length === 0) {
    return (
      <AppShell className="gap-gutter-lg">
        <TaskHeader
          title={dict.confirm.headerTitle}
          subtitle={dict.confirm.headerSub}
          backHref="/"
          backAriaLabel={dict.common.backToHome}
        />
        <main className="flex flex-col gap-gutter-md flex-1 justify-center">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md text-center">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {dict.confirm.headerTitle}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {dict.home.heroDesc}
            </p>
            <button
              type="button"
              onClick={() => void loadSampleIntoConfirm()}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg cursor-pointer"
            >
              {dict.home.sampleTitle}
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md"
            >
              {dict.common.backToHome}
            </Link>
          </div>
        </main>
      </AppShell>
    );
  }

  const handleFindOptions = async () => {
    setValidationError(null);
    const hasNamedItem = items.some((i) => i.name.trim().length > 0);
    if (!hasNamedItem) {
      setValidationError(dict.confirm.emptyListError);
      return;
    }

    const ok = await runAnalysis();
    if (ok) {
      router.push("/results");
    }
  };

  return (
    <AppShell className="gap-gutter-lg pb-28">
      <TaskHeader
        title={dict.confirm.headerTitle}
        subtitle={dict.confirm.headerSub}
        backHref="/"
        backAriaLabel={dict.common.backToHome}
      />

      <main className="flex flex-col gap-gutter-lg">
        {validationError ? (
          <ErrorAlert
            message={validationError}
            onDismiss={() => setValidationError(null)}
          />
        ) : null}

        {errorCode ? (
          <ErrorAlert
            message={dict.errors[errorCode]}
            onDismiss={clearError}
          />
        ) : null}

        {imagePreviewUrl ? (
          <ImagePreviewModal
            imageUrl={imagePreviewUrl}
            legibility={legibility}
          />
        ) : null}

        <section
          className="flex flex-col gap-gutter-md"
          aria-label={dict.confirm.listTitle}
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface tabular-nums">
              {dict.confirm.listTitle} ({items.length})
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {dict.confirm.editHint}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {items.map((item) => (
              <MedicineRow
                key={item.tempId}
                item={item}
                onChange={updateItem}
                onDelete={removeItem}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={addManualItem}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">
              {dict.confirm.addRowBtn}
            </span>
          </button>
        </section>
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-light-surface border-t border-light-outline-variant p-page-margin z-20">
        <div className="max-w-[390px] mx-auto">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleFindOptions}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-70 transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="font-label text-label-lg whitespace-nowrap">
              {isAnalyzing ? dict.confirm.analyzingBtn : dict.confirm.findBtn}
            </span>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}
