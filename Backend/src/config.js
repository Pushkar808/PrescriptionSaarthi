import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8080),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  GEMINI_API_KEY: z.string().trim().optional().default(""),
  GEMINI_API_KEY_BACKUP: z.string().trim().optional().default(""),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-4-hydrogen"),
  MOCK_GEMINI: z
    .string()
    .optional()
    .default("false")
    .transform((v) => v.toLowerCase() === "true"),
  ALLOWED_ORIGIN: z.string().trim().default("http://localhost:3000"),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(20).default(5),
  RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(20),
});

export function loadConfig(env = process.env) {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  const cfg = parsed.data;
  if (!cfg.MOCK_GEMINI && !cfg.GEMINI_API_KEY && cfg.NODE_ENV !== "test") {
    console.error(
      "FATAL: GEMINI_API_KEY is missing. Set GEMINI_API_KEY in .env (or set MOCK_GEMINI=true for local mock mode)."
    );
    process.exit(1);
  }
  return cfg;
}
