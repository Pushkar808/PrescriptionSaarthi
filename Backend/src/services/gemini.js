import { GoogleGenAI, Type } from "@google/genai";
import { GeminiExtractionSchema } from "../schemas.js";

const SYSTEM_PROMPT = `You are reading a photo of an Indian doctor's handwritten or printed prescription.
Extract ONLY the prescribed medicines. Ignore patient details, doctor details, diagnosis, vitals, and advice text.
Never guess unreadable text; lower the confidence instead.
If a name looks like a known drug but is ambiguous, give your best reading and a lower confidence.
Abbreviations: Tab=tablet, Cap=capsule, Syp=syrup, Inj=injection, OD=once daily, BD=twice daily,
TDS=three times daily, HS=at bedtime, SOS=if needed, AC=before food, PC=after food.
Text may mix English and Hindi/other Indian scripts. Return strict JSON matching the schema.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    legibility: {
      type: Type.STRING,
      enum: ["good", "fair", "poor"],
    },
    languageNotes: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rawText: { type: Type.STRING },
          name: { type: Type.STRING },
          strength: { type: Type.STRING },
          form: {
            type: Type.STRING,
            enum: [
              "tablet",
              "capsule",
              "syrup",
              "suspension",
              "injection",
              "drops",
              "cream",
              "ointment",
              "gel",
              "inhaler",
              "powder",
              "other",
            ],
          },
          frequency: { type: Type.STRING },
          duration: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ["rawText", "name", "strength", "form", "frequency", "duration", "confidence"],
      },
    },
  },
  required: ["legibility", "languageNotes", "items"],
};

function isQuotaOrRateLimitError(err) {
  const msg = String(err?.message ?? "").toLowerCase();
  const status = err?.status ?? err?.code;
  return status === 429 || msg.includes("429") || msg.includes("quota") || msg.includes("rate");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function extractPrescriptionFromImage({ buffer, mimeType, config }) {
  if (config.MOCK_GEMINI) {
    return {
      legibility: "good",
      languageNotes: "Mock extraction (MOCK_GEMINI=true)",
      items: [
        {
          tempId: "e1",
          rawText: "Tab Pantocid 40 OD x 10d",
          name: "Pantocid",
          strength: "40mg",
          form: "tablet",
          frequency: "OD",
          duration: "10 days",
          confidence: 0.91,
        },
        {
          tempId: "e2",
          rawText: "Tab Dolo 650 SOS",
          name: "Dolo",
          strength: "650mg",
          form: "tablet",
          frequency: "SOS",
          duration: "5 days",
          confidence: 0.87,
        },
      ],
    };
  }

  const keys = [config.GEMINI_API_KEY, config.GEMINI_API_KEY_BACKUP].filter(Boolean);
  if (keys.length === 0) {
    const err = new Error("EXTRACTION_FAILED");
    err.statusCode = 502;
    throw err;
  }

  const base64Image = buffer.toString("base64");
  let lastError = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const apiKey = attempt > 0 && keys[1] ? keys[1] : keys[0];
    const ai = new GoogleGenAI({ apiKey });

    try {
      const result = await callWithTimeout(
        ai.models.generateContent({
          model: config.GEMINI_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Image,
                  },
                },
                {
                  text: "Extract all prescribed medicines from this prescription image.",
                },
              ],
            },
          ],
          config: {
            systemInstruction: SYSTEM_PROMPT,
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
        25_000
      );

      let parsed = tryParseExtraction(result.text);
      if (!parsed) {
        // Retry once with stricter JSON reminder
        const retryResult = await callWithTimeout(
          ai.models.generateContent({
            model: config.GEMINI_MODEL,
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType, data: base64Image } },
                  {
                    text: "Return ONLY valid JSON matching the exact schema. Do not include markdown fences or commentary.",
                  },
                ],
              },
            ],
            config: {
              systemInstruction: SYSTEM_PROMPT,
              temperature: 0,
              responseMimeType: "application/json",
              responseSchema: RESPONSE_SCHEMA,
            },
          }),
          25_000
        );
        parsed = tryParseExtraction(retryResult.text);
      }

      if (!parsed) {
        const err = new Error("EXTRACTION_FAILED");
        err.statusCode = 502;
        throw err;
      }

      return {
        legibility: parsed.legibility,
        languageNotes: parsed.languageNotes,
        items: parsed.items.map((item, idx) => ({
          ...item,
          tempId: `e${idx + 1}`,
        })),
      };
    } catch (err) {
      lastError = err;
      if (isQuotaOrRateLimitError(err) && attempt < 2) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      if (isQuotaOrRateLimitError(err)) {
        const busy = new Error("BUSY");
        busy.statusCode = 503;
        throw busy;
      }
      if (err.statusCode) throw err;
      const fail = new Error("EXTRACTION_FAILED");
      fail.statusCode = 502;
      throw fail;
    }
  }

  const busy = new Error("BUSY");
  busy.statusCode = isQuotaOrRateLimitError(lastError) ? 503 : 502;
  throw busy;
}

function tryParseExtraction(text) {
  if (!text) return null;
  try {
    const raw = JSON.parse(text);
    const validated = GeminiExtractionSchema.safeParse(raw);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

function callWithTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      const t = setTimeout(() => {
        clearTimeout(t);
        const err = new Error("TIMEOUT");
        err.statusCode = 504;
        reject(err);
      }, ms);
    }),
  ]);
}
