import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse";
import {
  buildSaltKey,
  buildSearchKey,
  normalizeFormAndRelease,
  normalizeText,
  parseComposition,
} from "../src/services/normalize.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "../data");
const rawDir = path.join(dataDir, "raw");

/**
 * Column mapping for raw CSV inputs. Adjust if dataset headers change.
 */
export const COLUMN_MAP = {
  medicines: {
    brand: "product_name",
    composition: "salt_composition",
    price: "product_price",
    manufacturer: "product_manufactured",
    subCategory: "sub_category",
    description: "medicine_desc",
  },
  janaushadhi: {
    name: "generic_name",
    unitSize: "unit_size",
    mrp: "mrp",
  },
};

function parsePrice(raw) {
  if (raw == null) return null;
  const cleaned = String(raw)
    .replace(/[^\d.]/g, "")
    .trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function parsePackSize(text, form) {
  const s = normalizeText(text);
  if (!s) return { packSize: null, packUnit: form };

  // e.g. "10's", "15's", "10s"
  const apostropheMatch = s.match(/\b(\d+(?:\.\d+)?)\s*'?s\b/);
  if (apostropheMatch) {
    const val = Number(apostropheMatch[1]);
    if (val > 0) return { packSize: val, packUnit: form };
  }

  // e.g. "strip of 15 tablets", "pack of 10 capsules", "bottle of 100 ml"
  const packMatch = s.match(
    /(?:strip|pack|box|bottle|vial|tube|jar|sachet)\s+of\s+(\d+(?:\.\d+)?)\s*(tablets?|tabs?|capsules?|caps?|ml|gm|g|units?|sachets?)?/i
  );
  if (packMatch) {
    const val = Number(packMatch[1]);
    if (val > 0) {
      return {
        packSize: val,
        packUnit: packMatch[2] ? normalizeText(packMatch[2]).replace(/s$/, "") : form,
      };
    }
  }

  // e.g. "100 ml", "10 tablets"
  const directMatch = s.match(/\b(\d+(?:\.\d+)?)\s*(tablets?|tabs?|capsules?|caps?|ml|gm|g)\b/i);
  if (directMatch) {
    const val = Number(directMatch[1]);
    if (val > 0) {
      return {
        packSize: val,
        packUnit: normalizeText(directMatch[2]).replace(/s$/, ""),
      };
    }
  }

  return { packSize: null, packUnit: form };
}

async function processCsvStream(filePath, onRow) {
  return new Promise((resolve, reject) => {
    const parser = fs
      .createReadStream(filePath, { encoding: "utf8" })
      .pipe(
        parse({
          columns: true,
          skip_empty_lines: true,
          relax_column_count: true,
          trim: true,
        })
      );

    parser.on("data", onRow);
    parser.on("end", resolve);
    parser.on("error", reject);
  });
}

async function buildGenerics(filePath) {
  const generics = [];
  const skipped = [];
  let totalRows = 0;

  await processCsvStream(filePath, (row) => {
    totalRows++;
    const name = row[COLUMN_MAP.janaushadhi.name]?.trim();
    const unitSize = row[COLUMN_MAP.janaushadhi.unitSize]?.trim() ?? "";
    const mrp = parsePrice(row[COLUMN_MAP.janaushadhi.mrp]);

    if (!name) {
      skipped.push({ row: totalRows, reason: "missing_name" });
      return;
    }

    const salts = parseComposition(name);
    const saltKey = buildSaltKey(salts);
    if (!saltKey) {
      skipped.push({ row: totalRows, name, reason: "unparseable_composition" });
      return;
    }

    const { form, release } = normalizeFormAndRelease(name, "tablet");
    const { packSize, packUnit } = parsePackSize(unitSize, form);
    const pricePerUnit =
      mrp != null && packSize != null && packSize > 0
        ? Math.round((mrp / packSize) * 100) / 100
        : null;

    generics.push({
      id: `g_${String(generics.length + 1).padStart(6, "0")}`,
      source: "janaushadhi",
      brand: name,
      searchKey: buildSearchKey(name),
      manufacturer: "BPPI / Jan Aushadhi",
      salts,
      saltKey,
      form,
      release,
      mrp,
      packSize,
      packUnit,
      pricePerUnit,
    });
  });

  return { generics, skipped, totalRows };
}

async function buildMedicines(filePath, outJsonPath) {
  const skipped = [];
  const brandKeys = new Set();
  let totalRows = 0;
  let validCount = 0;
  let withPricePerUnit = 0;

  const stream = fs.createWriteStream(outJsonPath, { encoding: "utf8" });
  stream.write("[\n");
  let first = true;

  await processCsvStream(filePath, (row) => {
    totalRows++;
    const brand = row[COLUMN_MAP.medicines.brand]?.trim();
    const comp = row[COLUMN_MAP.medicines.composition]?.trim();
    const mrp = parsePrice(row[COLUMN_MAP.medicines.price]);
    const manufacturer = row[COLUMN_MAP.medicines.manufacturer]?.trim() ?? "";
    const desc = row[COLUMN_MAP.medicines.description] ?? "";

    if (!brand || !comp) {
      if (skipped.length < 500) {
        skipped.push({ row: totalRows, brand: brand ?? "", reason: "missing_brand_or_composition" });
      }
      return;
    }

    const salts = parseComposition(comp);
    const saltKey = buildSaltKey(salts);
    if (!saltKey) {
      if (skipped.length < 500) {
        skipped.push({ row: totalRows, brand, comp, reason: "unparseable_composition" });
      }
      return;
    }

    const { form, release } = normalizeFormAndRelease(brand, "tablet");
    // Try extracting pack size from brand first, then first 250 chars of description
    let pack = parsePackSize(brand, form);
    if (!pack.packSize && desc) {
      pack = parsePackSize(desc.slice(0, 250), form);
    }

    const pricePerUnit =
      mrp != null && pack.packSize != null && pack.packSize > 0
        ? Math.round((mrp / pack.packSize) * 100) / 100
        : mrp; // If packSize unknown on single-unit price datasets, pricePerUnit remains null? Wait: per spec 6.4:
    // "If pack size can't be parsed, set pricePerUnit: null and still keep the row."
    const finalPricePerUnit =
      mrp != null && pack.packSize != null && pack.packSize > 0
        ? Math.round((mrp / pack.packSize) * 100) / 100
        : null;

    if (finalPricePerUnit != null) withPricePerUnit++;
    validCount++;
    brandKeys.add(`${saltKey}|${form}|${release}`);

    const entry = {
      id: `m_${String(validCount).padStart(6, "0")}`,
      brand,
      searchKey: buildSearchKey(brand),
      manufacturer,
      salts,
      saltKey,
      form,
      release,
      mrp,
      packSize: pack.packSize,
      packUnit: pack.packUnit,
      pricePerUnit: finalPricePerUnit,
    };

    if (!first) stream.write(",\n");
    first = false;
    stream.write(JSON.stringify(entry));
  });

  await new Promise((resolve, reject) => {
    stream.end("\n]\n", resolve);
    stream.on("error", reject);
  });

  return { validCount, totalRows, skipped, withPricePerUnit, brandKeys };
}

async function main() {
  const medCsv = path.join(rawDir, "medicines_raw.csv");
  const janCsv = path.join(rawDir, "janaushadhi_raw.csv");

  if (!fs.existsSync(medCsv) || !fs.existsSync(janCsv)) {
    console.error("Missing raw CSV files in Backend/data/raw/");
    process.exit(1);
  }

  console.log("Building generics.json from janaushadhi_raw.csv...");
  const janResult = await buildGenerics(janCsv);
  fs.writeFileSync(
    path.join(dataDir, "generics.json"),
    JSON.stringify(janResult.generics, null, 2)
  );

  console.log("Building medicines.json from medicines_raw.csv (streaming)...");
  const medResult = await buildMedicines(medCsv, path.join(dataDir, "medicines.json"));

  const genericKeySet = new Set(
    janResult.generics.map((g) => `${g.saltKey}|${g.form}|${g.release}`)
  );
  let equivKeys = 0;
  for (const k of medResult.brandKeys) {
    if (genericKeySet.has(k)) equivKeys++;
  }

  const janWithPpu = janResult.generics.filter((g) => g.pricePerUnit != null).length;

  const report = {
    generatedAt: new Date().toISOString(),
    medicines: {
      totalRows: medResult.totalRows,
      kept: medResult.validCount,
      skippedSampleCount: medResult.skipped.length,
      withPricePerUnitPercent:
        medResult.validCount > 0
          ? Math.round((medResult.withPricePerUnit / medResult.validCount) * 1000) / 10
          : 0,
    },
    generics: {
      totalRows: janResult.totalRows,
      kept: janResult.generics.length,
      skippedCount: janResult.skipped.length,
      withPricePerUnitPercent:
        janResult.generics.length > 0
          ? Math.round((janWithPpu / janResult.generics.length) * 1000) / 10
          : 0,
    },
    uniqueSaltFormReleaseWithGenericEquivalent: equivKeys,
    skippedSamples: {
      generics: janResult.skipped.slice(0, 50),
      medicines: medResult.skipped.slice(0, 50),
    },
  };

  fs.writeFileSync(path.join(dataDir, "build-report.json"), JSON.stringify(report, null, 2));
  console.log("Build report:", JSON.stringify({
    medicines: report.medicines,
    generics: report.generics,
    uniqueSaltFormReleaseWithGenericEquivalent: report.uniqueSaltFormReleaseWithGenericEquivalent,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
