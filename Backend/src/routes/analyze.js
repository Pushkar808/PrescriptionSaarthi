import { Router } from "express";
import { AnalyzeRequestSchema } from "../schemas.js";
import { parseDuration, parseFrequency } from "../services/frequency.js";
import { findAlternatives } from "../services/mapper.js";
import { evaluateSafety } from "../services/safety.js";

export function createAnalyzeRouter({ matcher, medicines, generics, riskySalts }) {
  const router = Router();

  router.post("/", (req, res) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "INVALID_REQUEST" });
    }

    const results = [];
    let totalEstimatedSaving = 0;
    let itemsWithAlternatives = 0;

    for (const item of parsed.data.items) {
      const { unitsPerDay, assumed: assumedFrequency, asNeeded } = parseFrequency(item.frequency);
      const durationDays = parseDuration(item.duration);

      const match = matcher.matchMedicine(item);
      const prescribed = match.prescribed;

      // Preliminary safety check (detects restricted before exposing alternatives)
      const prelimSafety = evaluateSafety({
        item,
        prescribed,
        matchStatus: match.status,
        formMismatch: match.formMismatch,
        alternativesCount: 0,
        assumedFrequency,
        asNeeded,
        riskySalts,
      });

      if (prelimSafety.isRestricted) {
        results.push({
          tempId: item.tempId,
          inputName: item.name,
          inputStrength: item.strength,
          inputForm: item.form,
          inputFrequency: item.frequency,
          inputDuration: item.duration,
          status: "restricted",
          matchedBy: match.matchedBy,
          prescribed,
          candidates: [],
          alternatives: [],
          flags: prelimSafety.flags,
          unitsPerDay,
          durationDays,
        });
        continue;
      }

      let alternatives = [];
      let finalStatus = match.status;

      if (match.status === "matched" && prescribed) {
        alternatives = findAlternatives({
          prescribed,
          generics,
          medicines,
          unitsPerDay,
          durationDays,
        });

        if (alternatives.length === 0) {
          finalStatus = "no_generic";
        }
      }

      const finalSafety = evaluateSafety({
        item,
        prescribed,
        matchStatus: match.status,
        formMismatch: match.formMismatch,
        alternativesCount: alternatives.length,
        hasSplitCombination: alternatives.some((a) => a.isSplitCombination),
        assumedFrequency,
        asNeeded,
        riskySalts,
      });

      if (alternatives.length > 0) {
        itemsWithAlternatives += 1;
        const bestMonthly = alternatives[0].estimatedMonthlySaving ?? 0;
        totalEstimatedSaving += bestMonthly;
      }

      results.push({
        tempId: item.tempId,
        inputName: item.name,
        inputStrength: item.strength,
        inputForm: item.form,
        inputFrequency: item.frequency,
        inputDuration: item.duration,
        status: finalStatus,
        matchedBy: match.matchedBy,
        prescribed,
        candidates: finalStatus === "needs_confirmation" ? match.candidates : [],
        alternatives,
        flags: finalSafety.flags,
        unitsPerDay,
        durationDays,
      });
    }

    return res.json({
      results,
      totals: {
        estimatedSaving: Math.round(totalEstimatedSaving * 100) / 100,
        currency: "INR",
        itemsWithAlternatives,
      },
      disclaimerVersion: "v1",
    });
  });

  return router;
}
