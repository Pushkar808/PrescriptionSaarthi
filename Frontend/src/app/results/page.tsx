"use client";

import Link from "next/link";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { AppShell } from "@/components/ui/AppShell";
import { TaskHeader } from "@/components/ui/TaskHeader";
import { ErrorAlert } from "@/components/ui/ErrorAlert";
import { SavingsBanner } from "@/components/results/SavingsBanner";
import { ResultCard } from "@/components/results/ResultCard";
import { DisclaimerFooter } from "@/components/results/DisclaimerFooter";

export default function ResultsPage() {
  const {
    lang,
    analysisResult,
    isAnalyzing,
    errorCode,
    clearError,
    loadSampleIntoConfirm,
    selectCandidateForItem,
  } = usePrescription();
  const dict = getDictionary(lang);

  if (!analysisResult) {
    return (
      <AppShell className="gap-gutter-lg">
        <TaskHeader
          title={dict.results.headerTitle}
          backHref="/confirm"
          backAriaLabel={dict.common.backToConfirm}
        />
        <main className="flex flex-col gap-gutter-md flex-1 justify-center">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md text-center">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {dict.confirm.headerTitle}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {dict.confirm.headerSub}
            </p>
            <Link
              href="/confirm"
              onClick={() => void loadSampleIntoConfirm()}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg"
            >
              {dict.home.sampleTitle}
            </Link>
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

  return (
    <AppShell className="gap-gutter-lg">
      <TaskHeader
        title={dict.results.headerTitle}
        backHref="/confirm"
        backAriaLabel={dict.common.backToConfirm}
      />

      <main className="flex flex-col gap-gutter-lg">
        {errorCode ? (
          <ErrorAlert
            message={dict.errors[errorCode]}
            onDismiss={clearError}
          />
        ) : null}

        <SavingsBanner
          estimatedSaving={analysisResult.totals.estimatedSaving}
          itemsWithAlternatives={analysisResult.totals.itemsWithAlternatives}
        />

        {analysisResult.results.map((result) => (
          <ResultCard
            key={result.tempId}
            result={result}
            isUpdating={isAnalyzing}
            onSelectCandidate={(tempId, candId) => {
              void selectCandidateForItem(tempId, candId);
            }}
          />
        ))}
      </main>

      <DisclaimerFooter analysisResult={analysisResult} />
    </AppShell>
  );
}
