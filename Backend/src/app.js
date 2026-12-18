import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { createUploadMiddleware } from "./middleware/upload.js";
import { createAnalyzeRouter } from "./routes/analyze.js";
import { createExtractRouter } from "./routes/extract.js";
import { createHealthRouter } from "./routes/health.js";
import { createMatcher } from "./services/matcher.js";

export function createApp({
  config,
  medicines = [],
  generics = [],
  riskySalts = { narrowTherapeuticIndex: [], restricted: [] },
  extractor,
}) {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());

  const allowedOrigins = config.ALLOWED_ORIGIN.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
    })
  );

  app.use(express.json({ limit: "256kb" }));
  app.use("/api", createRateLimiter(config.RATE_LIMIT_PER_MIN));

  const upload = createUploadMiddleware(config.MAX_UPLOAD_MB);
  const matcher = createMatcher(medicines);

  app.use(
    "/api/health",
    createHealthRouter({
      medicinesCount: medicines.length,
      genericsCount: generics.length,
    })
  );
  app.use("/api/extract", createExtractRouter({ upload, config, extractor }));
  app.use(
    "/api/analyze",
    createAnalyzeRouter({
      matcher,
      medicines,
      generics,
      riskySalts,
    })
  );

  app.use(errorHandler);

  return app;
}
