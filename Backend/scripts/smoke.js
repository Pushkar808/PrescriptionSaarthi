import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sampleDir = path.resolve(__dirname, "../../sample");
const baseUrl = (process.env.API_URL || "http://localhost:8080").replace(/\/$/, "");

async function main() {
  const files = fs
    .readdirSync(sampleDir)
    .filter((f) => /\.(jpe?g|png|webp|jfif)$/i.test(f));

  if (files.length === 0) {
    console.log("No sample images found in sample/");
    return;
  }

  for (const file of files) {
    const filePath = path.join(sampleDir, file);
    const buf = fs.readFileSync(filePath);
    const formData = new FormData();
    formData.append("image", new Blob([buf]), file);

    console.log(`\n=== Smoke test: ${file} ===`);
    const res = await fetch(`${baseUrl}/api/extract`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    console.log("Status:", res.status);
    console.log(JSON.stringify(data, null, 2));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
