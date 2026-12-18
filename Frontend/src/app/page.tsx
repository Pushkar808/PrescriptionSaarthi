"use client";

import { useRouter } from "next/navigation";
import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import { AppShell } from "@/components/ui/AppShell";
import { HomeHeader } from "@/components/ui/TaskHeader";
import { ErrorAlert } from "@/components/ui/ErrorAlert";
import { UploadCard } from "@/components/home/UploadCard";
import { SampleRxCard } from "@/components/home/SampleRxCard";
import { HowItWorks } from "@/components/home/HowItWorks";

export default function HomePage() {
  const router = useRouter();
  const { lang, errorCode, clearError, startFromFile, startFromSample } =
    usePrescription();
  const dict = getDictionary(lang);

  const handleFileSelected = async (file: File) => {
    const ok = await startFromFile(file);
    if (ok) {
      router.push("/reading");
    }
  };

  const handleTrySample = () => {
    void startFromSample();
  };

  return (
    <AppShell className="justify-between gap-gutter-xl">
      <HomeHeader />

      <main className="flex flex-col gap-gutter-xl">
        {errorCode ? (
          <ErrorAlert
            message={dict.errors[errorCode]}
            onDismiss={clearError}
          />
        ) : null}

        <UploadCard onFileSelected={handleFileSelected} />

        <SampleRxCard onTrySample={handleTrySample} />

        <HowItWorks />
      </main>

      <footer className="pt-gutter-sm pb-gutter-xs flex items-center justify-center gap-gutter-xs text-light-on-surface-variant">
        <span
          className="material-symbols-outlined text-[16px] text-light-primary shrink-0"
          aria-hidden="true"
        >
          lock
        </span>
        <span className="font-label text-label-sm text-light-on-surface-variant">
          {dict.home.privacyNote}
        </span>
      </footer>
    </AppShell>
  );
}
