import rateLimit from "express-rate-limit";

export function createRateLimiter(maxPerMin) {
  return rateLimit({
    windowMs: 60 * 1000,
    max: maxPerMin,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "BUSY" },
  });
}
