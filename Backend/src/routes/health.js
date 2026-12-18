import { Router } from "express";

export function createHealthRouter({ medicinesCount, genericsCount }) {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json({
      ok: true,
      medicines: medicinesCount,
      generics: genericsCount,
    });
  });

  return router;
}
