const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.8;

export interface CompressedImageResult {
  file: File;
  previewDataUrl: string;
  width: number;
  height: number;
}

/**
 * Downsizes prescription images to max 1600px on longest edge at 0.8 JPEG quality.
 * Re-encoding through <canvas> also strips camera EXIF/GPS metadata for privacy.
 */
export async function compressImage(inputFile: File): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(inputFile);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to decode image"));
      image.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
    const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image compression failed"))),
        "image/jpeg",
        JPEG_QUALITY
      );
    });

    const previewDataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const sanitizedName = "prescription.jpg";
    const compressedFile = new File([blob], sanitizedName, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      previewDataUrl,
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
