import { normalizeText } from "./normalize.js";

/**
 * Maps Indian prescription frequency patterns to daily units.
 * Defaults to 1 with assumed=true when missing or unparseable.
 */
export function parseFrequency(rawFreq) {
  const f = normalizeText(rawFreq)
    .replace(/½/g, "0.5")
    .replace(/\b1\/2\b/g, "0.5");

  if (!f) {
    return { unitsPerDay: 1, assumed: true, asNeeded: false };
  }

  if (/\b(sos|prn|as needed|if needed)\b/.test(f)) {
    return { unitsPerDay: 0, assumed: false, asNeeded: true };
  }

  // Pattern like "1-0-1", "0.5-0-0.5", "1-1-1", "1-1-1-1"
  const dashPattern = f.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?/);
  if (dashPattern) {
    const sum =
      Number(dashPattern[1]) +
      Number(dashPattern[2]) +
      Number(dashPattern[3]) +
      (dashPattern[4] ? Number(dashPattern[4]) : 0);
    if (Number.isFinite(sum) && sum > 0) {
      return { unitsPerDay: sum, assumed: false, asNeeded: false };
    }
  }

  const halfPrefix = /\b0\.5\b/.test(f) ? 0.5 : 1;

  if (/\b(qid|q\.i\.d|four times)\b/.test(f)) {
    return { unitsPerDay: 4 * halfPrefix, assumed: false, asNeeded: false };
  }
  if (/\b(tds|tid|t\.d\.s|t\.i\.d|thrice|three times)\b/.test(f)) {
    return { unitsPerDay: 3 * halfPrefix, assumed: false, asNeeded: false };
  }
  if (/\b(bd|bid|b\.d|b\.i\.d|twice|two times)\b/.test(f)) {
    return { unitsPerDay: 2 * halfPrefix, assumed: false, asNeeded: false };
  }
  if (/\b(od|qd|o\.d|hs|h\.s|once|daily|night|bedtime|morning)\b/.test(f)) {
    return { unitsPerDay: 1 * halfPrefix, assumed: false, asNeeded: false };
  }

  return { unitsPerDay: 1, assumed: true, asNeeded: false };
}

/**
 * Parses duration strings like "5 days", "1 week", "2 weeks", "1 month", "x 7d".
 * Returns null if unknown.
 */
export function parseDuration(rawDuration) {
  const d = normalizeText(rawDuration);
  if (!d) return null;

  const dayMatch = d.match(/(\d+)\s*(?:days?|d)\b/);
  if (dayMatch) {
    const n = Number(dayMatch[1]);
    return n > 0 ? n : null;
  }

  const weekMatch = d.match(/(\d+)\s*(?:weeks?|wks?|w)\b/);
  if (weekMatch) {
    const n = Number(weekMatch[1]) * 7;
    return n > 0 ? n : null;
  }

  const monthMatch = d.match(/(\d+)\s*(?:months?|mos?|m)\b/);
  if (monthMatch) {
    const n = Number(monthMatch[1]) * 30;
    return n > 0 ? n : null;
  }

  return null;
}
