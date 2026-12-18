import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "../data");

function loadJsonOrFallback(primaryPath, fallbackPath, defaultValue) {
  if (fs.existsSync(primaryPath)) {
    return JSON.parse(fs.readFileSync(primaryPath, "utf8"));
  }
  if (fallbackPath && fs.existsSync(fallbackPath)) {
    console.warn(`Using fixture dataset at ${fallbackPath}`);
    return JSON.parse(fs.readFileSync(fallbackPath, "utf8"));
  }
  return defaultValue;
}

const config = loadConfig();

const medicines = loadJsonOrFallback(
  path.join(dataDir, "medicines.json"),
  path.join(dataDir, "fixtures/medicines.fixture.json"),
  []
);
const generics = loadJsonOrFallback(
  path.join(dataDir, "generics.json"),
  path.join(dataDir, "fixtures/generics.fixture.json"),
  []
);
const riskySalts = loadJsonOrFallback(
  path.join(dataDir, "risky_salts.json"),
  null,
  { narrowTherapeuticIndex: [], restricted: [] }
);

const app = createApp({ config, medicines, generics, riskySalts });

app.listen(config.PORT, () => {
  console.log(
    `PrescriptionSaathi API listening on port ${config.PORT} (medicines=${medicines.length}, generics=${generics.length})`
  );
});
