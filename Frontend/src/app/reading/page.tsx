"use client";

import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SAMPLE_IMAGE_URL,
  usePrescription,
} from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { AppShell } from "@/components/ui/AppShell";
import { TaskHeader } from "@/components/ui/TaskHeader";
import { ErrorAlert } from "@/components/ui/ErrorAlert";
import { ScanPreviewCard } from "@/components/reading/ScanPreviewCard";

function ReadingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSampleRoute = searchParams.get("sample") === "1";

  const {
    lang,
    imagePreviewUrl,
    isExtracting,
    extractStep,
    items,
    errorCode,
    clearError,
    startFromSample,
    abortExtraction,
  } = usePrescription();
  const dict = getDictionary(lang);
  const autoTriggeredSampleRef = useRef(false);

  useEffect(() => {
    if (
      isSampleRoute &&
      !imagePreviewUrl &&
      !isExtracting &&
      !errorCode &&
      items.length === 0 &&
      !autoTriggeredSampleRef.current
    ) {
      autoTriggeredSampleRef.current = true;
      void startFromSample();
    }
  }, [
    errorCode,
    imagePreviewUrl,
    isExtracting,
    isSampleRoute,
    items.length,
    startFromSample,
  ]);

  useEffect(() => {
    if (!isExtracting && !errorCode && items.length > 0) {
      const timer = setTimeout(() => {
        router.push("/confirm");
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [errorCode, isExtracting, items.length, router]);

  const effectiveImageUrl =
    imagePreviewUrl ?? (isSampleRoute ? SAMPLE_IMAGE_URL : null);

  if (!effectiveImageUrl) {
    return (
      <AppShell className="justify-between gap-gutter-lg">
        <TaskHeader
          title={dict.reading.headerTitle}
          backHref="/"
          backAriaLabel={dict.common.backToHome}
        />
        <main className="flex flex-col gap-gutter-md flex-1 justify-center">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md text-center">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {dict.home.takePhotoBtn}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {dict.home.heroDesc}
            </p>
            <Link
              href="/reading?sample=1"
              onClick={() => void startFromSample()}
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

  const isReady = !isExtracting && !errorCode && items.length > 0;

  return (
    <AppShell className="justify-between gap-gutter-lg">
      <TaskHeader
        title={dict.reading.headerTitle}
        backHref="/"
        backAriaLabel={dict.common.backToHome}
        onBackClick={abortExtraction}
      />

      <main className="flex flex-col gap-gutter-xl flex-1 justify-center">
        {errorCode ? (
          <ErrorAlert
            message={dict.errors[errorCode]}
            onDismiss={clearError}
          />
        ) : null}

        <ScanPreviewCard
          imageUrl={effectiveImageUrl}
          isExtracting={isExtracting}
          isReady={isReady}
          step={extractStep}
        />
      </main>

      <footer className="flex flex-col gap-gutter-sm pb-gutter-xs">
        <Link
          href={isReady ? "/confirm" : "#"}
          aria-disabled={!isReady}
          onClick={(e) => {
            if (!isReady) e.preventDefault();
          }}
          className={`inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full transition-colors duration-state-change ease-state-change ${
            isReady
              ? "bg-light-primary text-light-on-primary hover:bg-light-primary-container"
              : "bg-light-primary/60 text-light-on-primary pointer-events-none"
          }`}
        >
          <span className="font-label text-label-lg whitespace-nowrap">
            {dict.reading.continuePreview}
          </span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </Link>

        <Link
          href="/"
          onClick={abortExtraction}
          className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
        >
          <span className="font-label text-label-lg whitespace-nowrap">
            {dict.reading.cancelBtn}
          </span>
        </Link>
      </footer>
    </AppShell>
  );
}

export default function ReadingPage() {
  return (
    <Suspense fallback={null}>
      <ReadingContent />
    </Suspense>
  );
}
