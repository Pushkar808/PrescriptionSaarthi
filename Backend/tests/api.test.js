import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dirname, "../data/fixtures");
const medicines = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "medicines.fixture.json"), "utf8")
);
const generics = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, "generics.fixture.json"), "utf8")
);
const riskySalts = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../data/risky_salts.json"), "utf8")
);

const testConfig = {
  PORT: 0,
  NODE_ENV: "test",
  GEMINI_API_KEY: "",
  GEMINI_API_KEY_BACKUP: "",
  GEMINI_MODEL: "gemini-4-hydrogen",
  MOCK_GEMINI: true,
  ALLOWED_ORIGIN: "*",
  MAX_UPLOAD_MB: 5,
  RATE_LIMIT_PER_MIN: 100,
};

const app = createApp({
  config: testConfig,
  medicines,
  generics,
  riskySalts,
});

describe("API integration tests", () => {
  it("GET /api/health returns counts", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      medicines: medicines.length,
      generics: generics.length,
    });
  });

  it("POST /api/analyze returns alternatives, restricted block, and totals", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({
        items: [
          {
            tempId: "e1",
            name: "Pantocid",
            strength: "40mg",
            form: "tablet",
            frequency: "OD",
            duration: "10 days",
            extractionConfidence: 0.9,
            chosenMedicineId: null,
          },
          {
            tempId: "e2",
            name: "Alprax",
            strength: "0.5mg",
            form: "tablet",
            frequency: "HS",
            duration: "10 days",
            extractionConfidence: 0.9,
            chosenMedicineId: null,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.disclaimerVersion).toBe("v1");
    expect(res.body.results).toHaveLength(2);
    expect(res.body.results[0].status).toBe("matched");
    expect(res.body.results[0].alternatives.length).toBeGreaterThan(0);
    expect(res.body.results[1].status).toBe("restricted");
    expect(res.body.results[1].alternatives).toEqual([]);
    expect(res.body.totals.itemsWithAlternatives).toBe(1);
    expect(res.body.totals.estimatedSaving).toBeGreaterThan(0);
  });

  it("POST /api/analyze rejects empty items with 400", async () => {
    const res = await request(app).post("/api/analyze").send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_REQUEST");
  });

  it("POST /api/extract rejects non-image magic bytes", async () => {
    const res = await request(app)
      .post("/api/extract")
      .attach("image", Buffer.from("not-an-image-payload-123456"), "fake.jpg");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("UNSUPPORTED_FILE");
  });

  it("POST /api/extract accepts valid JPEG magic bytes (mocked Gemini)", async () => {
    const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const res = await request(app)
      .post("/api/extract")
      .attach("image", jpegHeader, "rx.jpg");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items[0].tempId).toBe("e1");
  });
});
