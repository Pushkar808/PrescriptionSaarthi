import {
  AnalyzeRequestSchema,
  AnalyzeResponseSchema,
  ExtractResponseSchema,
} from "@/schemas/prescription";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  ApiErrorCode,
  ExtractResponse,
} from "@/types/prescription";
import { mockAnalyzePrescription, mockExtractPrescription } from "./mockEngine";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";
const REQUEST_TIMEOUT_MS = 25_000;

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.name = "ApiClientError";
  }
}

function createTimeoutSignal(externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

/**
 * Extracts medicine lines from an uploaded prescription image.
 * Switches cleanly from mock engine to `POST /api/extract` when NEXT_PUBLIC_USE_MOCK_API="false".
 */
export async function extractPrescription(
  file: File | null,
  options: { isSample?: boolean; signal?: AbortSignal } = {}
): Promise<ExtractResponse> {
  const { isSample = false, signal: externalSignal } = options;

  if (USE_MOCK_API) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 1400);
      externalSignal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });
    const mockData = await mockExtractPrescription(isSample);
    return ExtractResponseSchema.parse(mockData);
  }

  if (!file) {
    throw new ApiClientError("EXTRACTION_FAILED");
  }

  const formData = new FormData();
  formData.append("image", file);

  const { signal, cleanup } = createTimeoutSignal(externalSignal);

  try {
    const response = await fetch(`${API_BASE}/api/extract`, {
      method: "POST",
      body: formData,
      signal,
    });

    if (!response.ok) {
      let bodyError: string | undefined;
      try {
        const json = (await response.json()) as { error?: string };
        bodyError = json.error;
      } catch {
        bodyError = undefined;
      }
      if (response.status === 503 || bodyError === "BUSY") {
        throw new ApiClientError("BUSY");
      }
      throw new ApiClientError("EXTRACTION_FAILED");
    }

    const raw = await response.json();
    const parsed = ExtractResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiClientError("EXTRACTION_FAILED");
    }
    if (parsed.data.items.length === 0) {
      throw new ApiClientError("EMPTY_EXTRACTION");
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiClientError("NETWORK_ERROR");
  } finally {
    cleanup();
  }
}

/**
 * Matches confirmed medicine items against verified datasets and returns generic savings.
 * Switches cleanly from mock engine to `POST /api/analyze` when NEXT_PUBLIC_USE_MOCK_API="false".
 */
export async function analyzePrescription(
  payload: AnalyzeRequest,
  externalSignal?: AbortSignal
): Promise<AnalyzeResponse> {
  const validatedPayload = AnalyzeRequestSchema.parse(payload);

  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const mockResult = await mockAnalyzePrescription(validatedPayload);
    return AnalyzeResponseSchema.parse(mockResult);
  }

  const { signal, cleanup } = createTimeoutSignal(externalSignal);

  try {
    const response = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validatedPayload),
      signal,
    });

    if (!response.ok) {
      if (response.status === 503) {
        throw new ApiClientError("BUSY");
      }
      throw new ApiClientError("ANALYZE_FAILED");
    }

    const raw = await response.json();
    const parsed = AnalyzeResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiClientError("ANALYZE_FAILED");
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiClientError("NETWORK_ERROR");
  } finally {
    cleanup();
  }
}

export async function checkHealth(): Promise<{
  ok: boolean;
  medicines: number;
  generics: number;
}> {
  if (USE_MOCK_API) {
    return { ok: true, medicines: 6, generics: 4 };
  }
  const response = await fetch(`${API_BASE}/api/health`);
  if (!response.ok) {
    throw new Error("Health check failed");
  }
  return response.json();
}
