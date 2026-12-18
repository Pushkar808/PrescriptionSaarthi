import type { ApiErrorCode } from "@/types/prescription";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export type FileValidationResult =
  | { ok: true; mimeType: "image/jpeg" | "image/png" | "image/webp" }
  | { ok: false; errorCode: Extract<ApiErrorCode, "UNSUPPORTED_FILE" | "FILE_TOO_LARGE"> };

/**
 * Validates uploaded image files using both size limits and binary magic bytes
 * (never trusting filename extensions alone).
 */
export async function validateImageFile(file: File): Promise<FileValidationResult> {
  if (file.size > MAX_UPLOAD_BYTES || file.size === 0) {
    return { ok: false, errorCode: "FILE_TOO_LARGE" };
  }

  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(headerBuffer);

  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ok: true, mimeType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ok: true, mimeType: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ok: true, mimeType: "image/webp" };
  }

  return { ok: false, errorCode: "UNSUPPORTED_FILE" };
}
