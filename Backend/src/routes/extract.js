import { Router } from "express";
import { detectImageMimeType } from "../middleware/upload.js";
import { extractPrescriptionFromImage } from "../services/gemini.js";

export function createExtractRouter({ upload, config, extractor = extractPrescriptionFromImage }) {
  const router = Router();

  router.post("/", upload.single("image"), async (req, res, next) => {
    try {
      const file = req.file;
      if (!file || !file.buffer) {
        return res.status(400).json({ error: "UNSUPPORTED_FILE" });
      }

      const detectedMime = detectImageMimeType(file.buffer);
      if (!detectedMime) {
        return res.status(400).json({ error: "UNSUPPORTED_FILE" });
      }

      const result = await extractor({
        buffer: file.buffer,
        mimeType: detectedMime,
        config,
      });

      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
