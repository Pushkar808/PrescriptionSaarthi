"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  AnalyzeResponse,
  ApiErrorCode,
  ConfirmMedicineItem,
  ExtractedItem,
  Language,
  Legibility,
} from "@/types/prescription";
import {
  analyzePrescription,
  ApiClientError,
  extractPrescription,
} from "@/services/apiClient";
import { mockExtractPrescription } from "@/services/mockEngine";
import { compressImage } from "@/utils/compressImage";
import { validateImageFile } from "@/utils/fileValidation";

const LANG_STORAGE_KEY = "ps_lang";
export const SAMPLE_IMAGE_URL = "/sample/prescription-template_x.png";

interface PrescriptionContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  imagePreviewUrl: string | null;
  legibility: Legibility;
  items: ExtractedItem[];
  isExtracting: boolean;
  extractStep: 1 | 2 | 3;
  isAnalyzing: boolean;
  analysisResult: AnalyzeResponse | null;
  errorCode: ApiErrorCode | null;
  clearError: () => void;
  startFromFile: (file: File) => Promise<boolean>;
  startFromSample: () => Promise<void>;
  loadSampleIntoConfirm: () => Promise<void>;
  abortExtraction: () => void;
  updateItem: (tempId: string, patch: Partial<ExtractedItem>) => void;
  removeItem: (tempId: string) => void;
  addManualItem: () => void;
  runAnalysis: () => Promise<boolean>;
  selectCandidateForItem: (tempId: string, medicineId: string) => Promise<void>;
  resetSession: () => void;
}

const PrescriptionContext = createContext<PrescriptionContextValue | null>(null);

export function PrescriptionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Language>("en");
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [legibility, setLegibility] = useState<Legibility>("good");
  const [items, setItems] = useState<ExtractedItem[]>([]);
  const [chosenMedicineIds, setChosenMedicineIds] = useState<
    Record<string, string | null>
  >({});
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStep, setExtractStep] = useState<1 | 2 | 3>(1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(
    null
  );
  const [errorCode, setErrorCode] = useState<ApiErrorCode | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "hi" || saved === "en") {
        setLangState(saved);
        return;
      }
      if (
        typeof navigator !== "undefined" &&
        navigator.language.toLowerCase().startsWith("hi")
      ) {
        setLangState("hi");
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const clearError = useCallback(() => {
    setErrorCode(null);
  }, []);

  const clearPendingExtraction = useCallback(() => {
    if (stepTimerRef.current) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const abortExtraction = useCallback(() => {
    clearPendingExtraction();
    setIsExtracting(false);
  }, [clearPendingExtraction]);

  const resetSession = useCallback(() => {
    clearPendingExtraction();
    setImagePreviewUrl(null);
    setLegibility("good");
    setItems([]);
    setChosenMedicineIds({});
    setIsExtracting(false);
    setExtractStep(1);
    setIsAnalyzing(false);
    setAnalysisResult(null);
    setErrorCode(null);
  }, [clearPendingExtraction]);

  const runExtraction = useCallback(
    async (file: File | null, previewUrl: string, isSample: boolean) => {
      clearPendingExtraction();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setErrorCode(null);
      setAnalysisResult(null);
      setChosenMedicineIds({});
      setItems([]);
      setImagePreviewUrl(previewUrl);
      setIsExtracting(true);
      setExtractStep(1);

      stepTimerRef.current = setTimeout(() => {
        if (!controller.signal.aborted) {
          setExtractStep(2);
        }
      }, 450);

      try {
        const extracted = await extractPrescription(file, {
          isSample,
          signal: controller.signal,
        });
        if (stepTimerRef.current) {
          clearTimeout(stepTimerRef.current);
          stepTimerRef.current = null;
        }
        if (controller.signal.aborted) return;

        setExtractStep(3);
        setLegibility(extracted.legibility);
        setItems(extracted.items);
        setIsExtracting(false);
      } catch (err) {
        if (stepTimerRef.current) {
          clearTimeout(stepTimerRef.current);
          stepTimerRef.current = null;
        }
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setIsExtracting(false);
        if (err instanceof ApiClientError) {
          setErrorCode(err.code);
        } else {
          setErrorCode("EXTRACTION_FAILED");
        }
      }
    },
    [clearPendingExtraction]
  );

  const startFromFile = useCallback(
    async (file: File): Promise<boolean> => {
      setErrorCode(null);
      const validation = await validateImageFile(file);
      if (!validation.ok) {
        setErrorCode(validation.errorCode);
        return false;
      }

      try {
        const compressed = await compressImage(file);
        void runExtraction(compressed.file, compressed.previewDataUrl, false);
        return true;
      } catch {
        setErrorCode("EXTRACTION_FAILED");
        return false;
      }
    },
    [runExtraction]
  );

  const startFromSample = useCallback(async () => {
    if (process.env.NEXT_PUBLIC_USE_MOCK_API !== "false") {
      await runExtraction(null, SAMPLE_IMAGE_URL, true);
      return;
    }
    try {
      const res = await fetch(SAMPLE_IMAGE_URL);
      const blob = await res.blob();
      const file = new File([blob], "sample-prescription.png", {
        type: blob.type || "image/png",
      });
      await runExtraction(file, SAMPLE_IMAGE_URL, true);
    } catch {
      setErrorCode("EXTRACTION_FAILED");
    }
  }, [runExtraction]);

  const loadSampleIntoConfirm = useCallback(async () => {
    clearPendingExtraction();
    const extracted = await mockExtractPrescription(true);
    setErrorCode(null);
    setAnalysisResult(null);
    setChosenMedicineIds({});
    setImagePreviewUrl(SAMPLE_IMAGE_URL);
    setLegibility(extracted.legibility);
    setItems(extracted.items);
    setIsExtracting(false);
    setExtractStep(3);
  }, [clearPendingExtraction]);

  const updateItem = useCallback(
    (tempId: string, patch: Partial<ExtractedItem>) => {
      setItems((prev) =>
        prev.map((item) =>
          item.tempId === tempId ? { ...item, ...patch } : item
        )
      );
    },
    []
  );

  const removeItem = useCallback((tempId: string) => {
    setItems((prev) => prev.filter((item) => item.tempId !== tempId));
  }, []);

  const addManualItem = useCallback(() => {
    const newId = `m_${Date.now()}`;
    setItems((prev) => [
      ...prev,
      {
        tempId: newId,
        rawText: "",
        name: "",
        strength: "",
        form: "tablet",
        frequency: "OD",
        duration: "10 days",
        confidence: 1,
        isManual: true,
      },
    ]);
  }, []);

  const buildAnalyzePayload = useCallback(
    (
      sourceItems: ExtractedItem[],
      overrides: Record<string, string | null>
    ): ConfirmMedicineItem[] => {
      return sourceItems
        .filter((item) => item.name.trim().length > 0)
        .map((item) => ({
          tempId: item.tempId,
          name: item.name.trim(),
          strength: item.strength.trim(),
          form: item.form,
          frequency: item.frequency.trim(),
          duration: item.duration.trim(),
          extractionConfidence: item.confidence,
          chosenMedicineId: overrides[item.tempId] ?? null,
        }));
    },
    []
  );

  const runAnalysis = useCallback(async (): Promise<boolean> => {
    const payloadItems = buildAnalyzePayload(items, chosenMedicineIds);
    if (payloadItems.length === 0) {
      return false;
    }

    setErrorCode(null);
    setIsAnalyzing(true);
    try {
      const response = await analyzePrescription({ items: payloadItems });
      setAnalysisResult(response);
      setIsAnalyzing(false);
      return true;
    } catch (err) {
      setIsAnalyzing(false);
      if (err instanceof ApiClientError) {
        setErrorCode(err.code);
      } else {
        setErrorCode("ANALYZE_FAILED");
      }
      return false;
    }
  }, [buildAnalyzePayload, chosenMedicineIds, items]);

  const selectCandidateForItem = useCallback(
    async (tempId: string, medicineId: string) => {
      const nextOverrides = { ...chosenMedicineIds, [tempId]: medicineId };
      setChosenMedicineIds(nextOverrides);
      const payloadItems = buildAnalyzePayload(items, nextOverrides);
      if (payloadItems.length === 0) return;

      setIsAnalyzing(true);
      try {
        const response = await analyzePrescription({ items: payloadItems });
        setAnalysisResult(response);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setErrorCode(err.code);
        } else {
          setErrorCode("ANALYZE_FAILED");
        }
      } finally {
        setIsAnalyzing(false);
      }
    },
    [buildAnalyzePayload, chosenMedicineIds, items]
  );

  const value = useMemo<PrescriptionContextValue>(
    () => ({
      lang,
      setLang,
      imagePreviewUrl,
      legibility,
      items,
      isExtracting,
      extractStep,
      isAnalyzing,
      analysisResult,
      errorCode,
      clearError,
      startFromFile,
      startFromSample,
      loadSampleIntoConfirm,
      abortExtraction,
      updateItem,
      removeItem,
      addManualItem,
      runAnalysis,
      selectCandidateForItem,
      resetSession,
    }),
    [
      lang,
      setLang,
      imagePreviewUrl,
      legibility,
      items,
      isExtracting,
      extractStep,
      isAnalyzing,
      analysisResult,
      errorCode,
      clearError,
      startFromFile,
      startFromSample,
      loadSampleIntoConfirm,
      abortExtraction,
      updateItem,
      removeItem,
      addManualItem,
      runAnalysis,
      selectCandidateForItem,
      resetSession,
    ]
  );

  return (
    <PrescriptionContext.Provider value={value}>
      {children}
    </PrescriptionContext.Provider>
  );
}

export function usePrescription() {
  const ctx = useContext(PrescriptionContext);
  if (!ctx) {
    throw new Error(
      "usePrescription must be used within a PrescriptionProvider"
    );
  }
  return ctx;
}
