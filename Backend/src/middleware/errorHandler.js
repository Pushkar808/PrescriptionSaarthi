export function errorHandler(err, _req, res, _next) {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "FILE_TOO_LARGE" });
  }
  const status = err?.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const code =
    err?.message && ["EXTRACTION_FAILED", "BUSY", "UNSUPPORTED_FILE", "FILE_TOO_LARGE", "INVALID_REQUEST"].includes(err.message)
      ? err.message
      : status === 503
        ? "BUSY"
        : "INTERNAL_ERROR";

  return res.status(status).json({ error: code });
}
