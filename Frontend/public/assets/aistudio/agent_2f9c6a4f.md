# agent.md: PrescriptionSaathi Implementation Spec

You are the coding agent building **PrescriptionSaathi**, a web app. Read this whole file before writing code. Follow it literally; where it is silent, choose the simplest option and note the choice in `README.md`.

---

## 1. Product in one paragraph
A user uploads or captures a photo of a **handwritten Indian prescription**. A Gemini vision model extracts the medicines. The user reviews and edits the extracted list. The backend then matches each medicine against a **verified local medicine dataset** (grounding), finds **cheaper generic alternatives with the exact same salt(s), strength and dosage form** (mainly Jan Aushadhi products), applies **safety rules**, and returns prices and estimated savings. UI is bilingual (English / Hindi), mobile-first.

**Core principle: the LLM only reads. The dataset decides.** The model must never suggest, invent or choose alternatives. Every alternative shown to a user must come from a row in the local datasets.

## 2. Hard rules (never violate)
1. Never suggest a different salt, strength or dosage form. Exact match only.
2. Never suggest a change of dose, frequency or duration.
3. Never present output as medical advice. The disclaimer (section 9) must appear on every results view.
4. Never auto-substitute. The user must pass through the **Confirm** step before any alternative is shown.
5. Do not store prescription images or extracted text on disk or in a database. Process in memory only; no logging of image data or medicine lists.
6. Do not fabricate prices, stats or datasets. If data is missing, show "price not available".
7. Never expose the Gemini API key to the browser. It lives only on the server.
8. Controlled / injectable / insulin products: show **no** substitution suggestions (see `risky_salts.json`).

## 3. Tech stack (Google-centric)
| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS, PWA-friendly, no UI framework required |
| Frontend hosting | Firebase Hosting |
| Backend | Node.js 20 + Express (ES modules), REST |
| Backend hosting | Google Cloud Run (container) |
| AI | Gemini API (Flash model) via the official Google Gen AI SDK for Node (`@google/genai`). **Check the current SDK docs before coding**, as method names change. |
| Matching | Fuse.js |
| Validation | zod |
| Upload handling | multer with memory storage |
| Secrets | Local `.env`; Google Secret Manager in production |
| Data | JSON files loaded into memory at server start (no DB for MVP) |
| Optional later | Firestore, Cloud Translation, Cloud TTS, Maps Places API |

Package manager: npm. Use ESLint + Prettier defaults. Keep dependencies minimal.

## 4. Repository layout
```
prescription-saathi/
├── agent.md                      (this file)
├── README.md                     (you write: setup, run, deploy)
├── .gitignore                    (node_modules, .env, data/raw/, dist/)
├── package.json                  (root scripts only; npm workspaces)
├── client/
│   ├── index.html
│   ├── vite.config.js            (dev proxy: /api -> http://localhost:8080)
│   ├── tailwind.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js                (fetch wrappers)
│       ├── i18n/{en.json,hi.json,index.js}
│       ├── components/
│       │   ├── UploadCard.jsx
│       │   ├── ImagePreview.jsx
│       │   ├── ConfirmList.jsx
│       │   ├── MedicineRow.jsx
│       │   ├── ResultCard.jsx
│       │   ├── SavingsBanner.jsx
│       │   ├── FlagBadge.jsx
│       │   ├── LangToggle.jsx
│       │   ├── Disclaimer.jsx
│       │   └── Loader.jsx
│       └── utils/{compressImage.js,format.js}
├── server/
│   ├── package.json
│   ├── Dockerfile
│   ├── .env.example
│   ├── src/
│   │   ├── index.js              (Express app + startup data load)
│   │   ├── config.js             (env parsing with zod)
│   │   ├── routes/{extract.js,analyze.js,health.js}
│   │   ├── services/{gemini.js,matcher.js,mapper.js,safety.js,frequency.js,normalize.js}
│   │   ├── middleware/{rateLimit.js,errorHandler.js,upload.js}
│   │   └── schemas.js            (zod schemas for requests/responses)
│   ├── data/
│   │   ├── raw/                  (user drops CSV/XLSX here; git-ignored)
│   │   ├── medicines.json        (built)
│   │   ├── generics.json         (built)
│   │   └── risky_salts.json      (hand-written, section 8)
│   ├── scripts/build-data.js     (raw -> JSON, section 6)
│   └── tests/                    (vitest)
├── firebase.json                 (hosting + rewrite /api/** to Cloud Run)
├── .firebaserc
└── sample/                       (test prescription images added by the user)
```

## 5. Environment variables (`server/.env.example`)
```
PORT=8080
NODE_ENV=development
GEMINI_API_KEY=
GEMINI_API_KEY_BACKUP=
GEMINI_MODEL=gemini-2.5-flash        # keep configurable; user may change
ALLOWED_ORIGIN=http://localhost:5173
MAX_UPLOAD_MB=5
RATE_LIMIT_PER_MIN=20
```
Fail fast at startup with a clear message if `GEMINI_API_KEY` is missing.

## 6. Data pipeline (`server/scripts/build-data.js`)
The user will place raw files in `server/data/raw/`:
- `medicines_raw.csv` (Indian medicines dataset, usually has brand name, price, manufacturer, composition, pack size)
- `janaushadhi_raw.csv` or `.xlsx` (Jan Aushadhi product list: drug name, strength/unit, MRP)

**Column names will vary. Inspect the files first, print their headers, and write a `COLUMN_MAP` constant at the top of the script so the user can adjust it.** Then:

1. **Parse composition** into structured salts: `[{ name: "pantoprazole", strengthValue: 40, strengthUnit: "mg" }]`. Handle formats like `Pantoprazole (40mg)`, `Paracetamol (500mg) + Caffeine (30mg)`, `Amoxycillin 500mg / Clavulanic Acid 125mg`. Split on `+`, `/`, `,` and ` and `.
2. **Normalize** with `normalize.js`:
   - lowercase, trim, collapse spaces
   - strip suffix words in brand search keys: `tablet`, `tab`, `tablets`, `cap`, `capsule`, `syrup`, `inj`, `injection`, `sr`, `er`, `xr` (keep `sr/er/xr` in the stored form/release-type field; strip only in a separate `searchKey`)
   - salt synonyms map (extend as found): `acetaminophen→paracetamol`, `amoxycillin→amoxicillin`, `cetrizine→cetirizine`, `rabeprazole sodium→rabeprazole` (only for hydrochloride/sodium/etc. salt forms that are therapeutically the same entity; keep a documented list)
   - units to lowercase (`mg`, `mcg`, `g`, `ml`, `iu`); convert `g` to `mg` where simple
3. **Normalize dosage form** to one of: `tablet`, `capsule`, `syrup`, `suspension`, `injection`, `drops`, `cream`, `ointment`, `gel`, `inhaler`, `powder`, `other`. Keep a separate `release` field: `immediate`, `sr`, `er`, `xr`, `mr`, `dr` where detectable. **Different release types are NOT equivalent.**
4. **Compute `pricePerUnit`** from price and pack size (tablets/capsules per strip; ml per bottle). If pack size can't be parsed, set `pricePerUnit: null` and still keep the row.
5. Output:

`medicines.json` (branded items)
```json
{
  "id": "m_000123",
  "brand": "Pantocid 40",
  "searchKey": "pantocid 40",
  "manufacturer": "Sun Pharma",
  "salts": [{ "name": "pantoprazole", "strengthValue": 40, "strengthUnit": "mg" }],
  "saltKey": "pantoprazole:40mg",
  "form": "tablet",
  "release": "immediate",
  "mrp": 142.0,
  "packSize": 15,
  "packUnit": "tablet",
  "pricePerUnit": 9.47
}
```
`generics.json` (Jan Aushadhi / generic items), same shape with:
`"source": "janaushadhi"`, `"brand"` = generic product name, and `saltKey` built identically.

**`saltKey` rule:** each salt as `name:valueunit`, **sorted alphabetically, joined by `+`** (e.g. `amoxicillin:500mg+clavulanic acid:125mg`). Two products are equivalent only if `saltKey`, `form` and `release` are all equal.

6. Print a build report: counts, rows skipped with reasons (write skipped rows to `data/build-report.json`), percentage with parsed `pricePerUnit`, and how many branded items have at least one generic equivalent. Add `npm run build:data` to `server/package.json`.

## 7. Backend API

Base path `/api`. JSON in/out. CORS allows only `ALLOWED_ORIGIN`. Add `helmet`, `express-rate-limit` (per IP), request-size limits, and a global error handler that never leaks stack traces.

### 7.1 `GET /api/health`
Returns `{ "ok": true, "medicines": <count>, "generics": <count> }`.

### 7.2 `POST /api/extract`
- `multipart/form-data`, field `image` (jpeg/png/webp; max `MAX_UPLOAD_MB`; validate by magic bytes, not just the extension).
- Calls Gemini vision; returns:
```json
{
  "legibility": "good|fair|poor",
  "languageNotes": "string",
  "items": [
    {
      "tempId": "e1",
      "rawText": "Tab Pantocid 40 OD",
      "name": "Pantocid",
      "strength": "40mg",
      "form": "tablet",
      "frequency": "OD",
      "duration": "10 days",
      "confidence": 0.82
    }
  ]
}
```
- If Gemini returns invalid JSON, retry once with a stricter reminder; then return `502` with `{ "error": "EXTRACTION_FAILED" }`.
- On 429 / quota errors: retry with `GEMINI_API_KEY_BACKUP`, exponential backoff, max 2 retries; then `503 { "error": "BUSY" }`.
- Timeout: 25 s.

### 7.3 `POST /api/analyze`
Request (the user-confirmed list):
```json
{
  "items": [
    { "tempId": "e1", "name": "Pantocid", "strength": "40mg", "form": "tablet",
      "frequency": "OD", "duration": "10 days", "extractionConfidence": 0.82,
      "chosenMedicineId": null }
  ]
}
```
`chosenMedicineId` is set when the user picked one of the suggested candidates on the Confirm screen.

Response:
```json
{
  "results": [
    {
      "tempId": "e1",
      "status": "matched | needs_confirmation | no_match | no_generic | restricted",
      "prescribed": { "...medicine row..." },
      "candidates": [ "...top 3 medicine rows when needs_confirmation..." ],
      "alternatives": [
        {
          "...generic row...",
          "savingPerUnit": 6.97,
          "savingPercent": 74,
          "estimatedMonthlySaving": 418.2
        }
      ],
      "flags": [ { "code": "NTI_DRUG", "severity": "warning" } ],
      "unitsPerDay": 1,
      "durationDays": 10
    }
  ],
  "totals": { "estimatedSaving": 418.2, "currency": "INR", "itemsWithAlternatives": 3 },
  "disclaimerVersion": "v1"
}
```
Flags use **codes**, not sentences; the frontend maps codes to translated text.

### 7.4 Matching logic (`matcher.js`)
1. Build a Fuse index over `medicines.json` with keys `brand` (weight 0.7), `searchKey` (0.2), and `salts.name` (0.1); `threshold: 0.4`, `includeScore: true`, `ignoreLocation: true`.
2. Query = normalized `name` plus `strength`. If `strength` is present, **boost** candidates whose strength matches and **demote** those that don't.
3. `matchConfidence = 1 - fuseScore`. Status:
   - `>= 0.8` and the top hit is at least 0.1 ahead of the second hit → `matched`
   - `>= 0.5` → `needs_confirmation` (return top 3 candidates)
   - else → `no_match`
4. The prescription might list a **generic/salt name** instead of a brand (e.g. "Tab Pantoprazole 40"). Also search `salts.name`; if matched by salt, set `prescribed` as the cheapest branded entry for context and mark `matchedBy: "salt"`.
5. If `form` was extracted and conflicts with the match, add flag `FORM_MISMATCH` and downgrade to `needs_confirmation`.

### 7.5 Generic mapping (`mapper.js`)
```
alternatives = generics.filter(g =>
   g.saltKey === med.saltKey && g.form === med.form && g.release === med.release
 && g.pricePerUnit != null && med.pricePerUnit != null
 && g.pricePerUnit < med.pricePerUnit)
 .sortBy(pricePerUnit asc).take(3)
```
Also include cheaper **branded** alternatives with an identical `saltKey` / form / release **only** when no Jan Aushadhi product exists, labelled `source: "brand"`. Jan Aushadhi results always come first.

`estimatedMonthlySaving = savingPerUnit × unitsPerDay × min(durationDays ?? 30, 30)`. Mark it as an **estimate** in the UI.

### 7.6 Frequency parser (`frequency.js`)
Map to `unitsPerDay` (default `1` if unknown, and add flag `FREQUENCY_ASSUMED`):
`OD / QD / 1-0-0 / 0-0-1 / HS → 1`; `BD / BID / 1-0-1 / 1-1-0 / 0-1-1 → 2`; `TDS / TID / 1-1-1 → 3`; `QID / 1-1-1-1 → 4`; `SOS / PRN → 0` (no savings estimate; flag `AS_NEEDED`). Parse `½` and `0.5` patterns as half units. Duration: parse `5 days`, `1 week`, `2 weeks`, `1 month`, `x 7d`; unknown → null.

### 7.7 Safety engine (`safety.js`)
Flags (code → severity):
| Code | Trigger | Severity |
|---|---|---|
| `LOW_READ_CONFIDENCE` | extraction confidence < 0.6 | warning |
| `NEEDS_CONFIRMATION` | match status needs_confirmation | warning |
| `NTI_DRUG` | any salt in `risky_salts.json.narrowTherapeuticIndex` | warning, alternatives still shown but with a prominent "consult your doctor first" |
| `RESTRICTED` | salt in `restricted` (insulin, controlled/Schedule H1/X, injectables like biologics) | block: status `restricted`, **no alternatives returned** |
| `COMBINATION_NO_EXACT` | multi-salt product with no exact generic | info |
| `NO_GENERIC` | no equivalent | info |
| `FREQUENCY_ASSUMED` | frequency missing/unparseable | info |
| `FORM_MISMATCH` | see 7.4 | warning |
| `PEDIATRIC_OR_SYRUP_CHECK` | form is syrup/suspension/drops | info (check strength per ml) |

## 8. Starter `risky_salts.json` (extend as needed)
```json
{
  "narrowTherapeuticIndex": [
    "levothyroxine", "warfarin", "acenocoumarol", "phenytoin", "carbamazepine",
    "valproate", "sodium valproate", "lamotrigine", "levetiracetam", "phenobarbital",
    "lithium", "digoxin", "cyclosporine", "tacrolimus", "theophylline"
  ],
  "restricted": [
    "insulin", "morphine", "fentanyl", "tramadol", "codeine", "alprazolam",
    "clonazepam", "diazepam", "lorazepam", "zolpidem", "methylphenidate", "buprenorphine"
  ]
}
```
Match on salt **name substring, case-insensitive**. Note in README that a pharmacist/clinician should review this list before any real-world use.

## 9. Gemini integration (`services/gemini.js`)

**Prompt (system text for extraction):**
```
You are reading a photo of an Indian doctor's handwritten or printed prescription.
Extract ONLY the prescribed medicines. Ignore patient details, doctor details, diagnosis, vitals, and advice text.
Never guess unreadable text; lower the confidence instead.
If a name looks like a known drug but is ambiguous, give your best reading and a lower confidence.
Abbreviations: Tab=tablet, Cap=capsule, Syp=syrup, Inj=injection, OD=once daily, BD=twice daily,
TDS=three times daily, HS=at bedtime, SOS=if needed, AC=before food, PC=after food.
Text may mix English and Hindi/other Indian scripts. Return strict JSON matching the schema.
```
Use the SDK's structured-output / JSON mode with a response schema (`items[]` with `rawText, name, strength, form, frequency, duration, confidence`; plus `legibility`, `languageNotes`). `temperature: 0`. Validate the result with zod before returning; clamp `confidence` to 0..1; assign `tempId` as `e1, e2, …`.

Image handling: the client downsizes images (max 1600 px longest side, JPEG quality 0.8) before upload; the server must still accept up to `MAX_UPLOAD_MB`.

The disclaimer text (EN), stored in `en.json` and translated in `hi.json`:
> "This tool gives information only and is not medical advice. Always confirm with your doctor or pharmacist before changing any medicine."

## 10. Frontend specification

**Flow (single page with 4 states, no router required):**
1. **Home**: tagline, large "Take photo / Upload" button (`<input type="file" accept="image/*" capture="environment">` plus a gallery option), language toggle, three-step "how it works", and a "Try with a sample prescription" button that loads an image from `/sample/`.
2. **Reading**: loader with a message such as "Reading your prescription…" (translated). Show the image preview.
3. **Confirm**: image preview (tap to zoom) above an editable list. Each `MedicineRow` shows name, strength, form (select), frequency, duration, and a confidence badge (green ≥ 0.8, amber 0.6 to 0.8, red < 0.6). Users can edit fields, delete a row, or **add a row manually**. Primary button: "Find cheaper options".
4. **Results**: a `SavingsBanner` (total estimated monthly saving, labelled estimate) and one `ResultCard` per medicine:
   - prescribed brand, salt, price per unit and pack price
   - up to 3 alternatives, each with the source badge (e.g. "Jan Aushadhi"), price, and a "Save ₹X (Y%)" chip
   - flag badges with translated text
   - for `needs_confirmation`: show candidate chips ("Did you mean…?") and re-run analysis for that item when one is tapped (send `chosenMedicineId`)
   - for `restricted`: a neutral message "Ask your doctor or pharmacist about this medicine", with no price comparison
   - footer on every Results view: `Disclaimer` component, plus buttons "Find nearest Jan Aushadhi Kendra" (opens `https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me` in a new tab) and "Share" (Web Share API with plain-text summary; fall back to copy to clipboard).

**UX requirements**
- Mobile-first (design at 360 px width first), large tap targets (≥ 44 px), high contrast, readable at font-size ≥ 16 px.
- Accessible: labels on inputs, alt text, focus states, `aria-live` on loading and errors.
- Bilingual: all strings in `i18n/en.json` and `i18n/hi.json`; language persisted in `localStorage`; default from `navigator.language`.
- Error states for: network failure, `BUSY`, `EXTRACTION_FAILED`, unsupported/oversized file, empty extraction ("We couldn't read any medicines. Try a clearer photo in good light").
- Visual style: clean, calm healthcare palette (teal `#1A8C74` primary, saffron `#F2A33A` accent, off-white `#F4F1EA` background, dark ink `#0F2A2E`); Inter font; rounded cards.
- `utils/compressImage.js`: canvas-based resize before upload.
- Do not persist anything about prescriptions in `localStorage`; only the language choice.

## 11. Deployment

**Backend `Dockerfile`** (server/): Node 20-slim, `npm ci --omit=dev`, copy `src` and `data`, `CMD ["node","src/index.js"]`, listen on `process.env.PORT`.

**Cloud Run** (document these commands in README):
```
gcloud run deploy prescription-saathi-api \
  --source ./server --region asia-south1 --allow-unauthenticated \
  --set-env-vars ALLOWED_ORIGIN=https://<project-id>.web.app,GEMINI_MODEL=gemini-2.5-flash \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest,GEMINI_API_KEY_BACKUP=gemini-api-key-backup:latest \
  --memory 512Mi --max-instances 3
```
**Firebase Hosting** (`firebase.json`): serve `client/dist`, SPA fallback to `index.html`, and a rewrite:
```json
{ "source": "/api/**", "run": { "serviceId": "prescription-saathi-api", "region": "asia-south1" } }
```
This keeps the frontend and API same-origin, so no CORS pain in production.

Deploy order: `npm run build:data` → `gcloud run deploy …` → `npm run build --workspace client` → `firebase deploy --only hosting`.

## 12. Testing (vitest, in `server/tests/`)
Unit tests required for: composition parser, `saltKey` builder, frequency parser, duration parser, matcher (typo `Pantocld` → Pantocid), mapper (never returns different salt/strength/form), safety flags (NTI and restricted).
Add an integration test for `/api/analyze` using fixtures (no network). Mock Gemini in all tests.
Add a `scripts/smoke.js` that posts `sample/*.jpg` to a running server and prints the results.

## 13. Build order for the agent (follow in sequence; commit after each)
1. Scaffold monorepo, lint, `.gitignore`, env example, `/api/health`.
2. Data build script + normalizers + tests; run against raw data once the user provides it (if raw files are absent, create a **tiny synthetic fixture** in `server/data/fixtures/` clearly labelled as fake, so everything else can proceed).
3. `matcher`, `mapper`, `frequency`, `safety` + tests; `/api/analyze`.
4. `gemini.js` + `/api/extract` (mock when `GEMINI_API_KEY` is absent via `MOCK_GEMINI=true`).
5. Frontend: Home → Reading → Confirm → Results, wired to the API.
6. i18n (Hindi) and the share / maps actions.
7. Error states, accessibility pass, mobile polish.
8. Dockerfile, firebase config, README deploy section.
9. Smoke test with real sample prescriptions; fix prompt/matching issues.

## 14. Acceptance criteria (definition of done)
- [ ] Upload a photo → extracted list appears in under ~10 s on a normal connection.
- [ ] A misspelled drug name (e.g. "Pantocld 40") resolves to the right candidate or asks for confirmation.
- [ ] Results show only exact salt + strength + form + release equivalents.
- [ ] Narrow-therapeutic-index drugs show the "consult your doctor" flag; restricted drugs show no alternatives.
- [ ] Disclaimer is visible on every results view, in both languages.
- [ ] No prescription image or medicine list is persisted or logged server-side.
- [ ] The Gemini key never appears in client code or network responses.
- [ ] Works on a 360 px wide phone viewport; Lighthouse accessibility ≥ 90.
- [ ] `npm test` passes; `npm run build:data` produces a build report.
- [ ] Deployed: Firebase URL loads, `/api/health` returns ok through the rewrite.

## 15. Things to ask the user (don't guess)
- The exact raw dataset column names (after inspecting headers, report them and proceed with a best-guess `COLUMN_MAP`).
- GCP project ID and preferred region (default `asia-south1`).
- Whether to enable the optional Google Maps Places API (default: no, use the search URL).

## 16. Out of scope for the MVP
User accounts, database writes, ABHA/ABDM integration, payments, ordering medicines, diagnosis, dosage advice, drug-interaction checking, and pharmacy stock lookup. Leave clean extension points (separate service modules) but do not build them.
