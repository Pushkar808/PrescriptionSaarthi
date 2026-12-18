import { describe, expect, it } from "vitest";
import { parseDuration, parseFrequency } from "../src/services/frequency.js";

describe("frequency & duration parser", () => {
  it("parses standard Indian abbreviations", () => {
    expect(parseFrequency("OD")).toEqual({ unitsPerDay: 1, assumed: false, asNeeded: false });
    expect(parseFrequency("BD")).toEqual({ unitsPerDay: 2, assumed: false, asNeeded: false });
    expect(parseFrequency("TDS")).toEqual({ unitsPerDay: 3, assumed: false, asNeeded: false });
    expect(parseFrequency("QID")).toEqual({ unitsPerDay: 4, assumed: false, asNeeded: false });
  });

  it("parses dash patterns and half-tablet patterns", () => {
    expect(parseFrequency("1-0-1")).toEqual({ unitsPerDay: 2, assumed: false, asNeeded: false });
    expect(parseFrequency("0.5-0-0.5")).toEqual({ unitsPerDay: 1, assumed: false, asNeeded: false });
    expect(parseFrequency("½ OD")).toEqual({ unitsPerDay: 0.5, assumed: false, asNeeded: false });
  });

  it("handles SOS/PRN and unknown frequency", () => {
    expect(parseFrequency("SOS")).toEqual({ unitsPerDay: 0, assumed: false, asNeeded: true });
    expect(parseFrequency("")).toEqual({ unitsPerDay: 1, assumed: true, asNeeded: false });
    expect(parseFrequency("gibberish")).toEqual({ unitsPerDay: 1, assumed: true, asNeeded: false });
  });

  it("parses durations accurately", () => {
    expect(parseDuration("5 days")).toBe(5);
    expect(parseDuration("x 7d")).toBe(7);
    expect(parseDuration("2 weeks")).toBe(14);
    expect(parseDuration("1 month")).toBe(30);
    expect(parseDuration("unknown")).toBeNull();
  });
});
