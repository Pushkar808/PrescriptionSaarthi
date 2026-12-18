# SETUP_CHECKLIST.md: What You Need to Prepare

Do these **before** you hand `agent.md` to your coding assistant. Tick each box as you go.
Estimated time: 1 to 2 hours (most of it is data cleaning and waiting for downloads).

---

## 1. Accounts & Keys

### 1.1 Gemini API key (required)
- [ ] Go to **Google AI Studio** (aistudio.google.com) and sign in with a Google account.
- [ ] Click **Get API key** → create a key.
- [ ] Create a **second key** (ideally from a second Google account or project) as a backup for rate limits.
- [ ] Note the model names your key can use (AI Studio lists them). You'll set `GEMINI_MODEL` to a current **Flash** model.
- [ ] Do a quick test of the key in AI Studio by uploading a prescription photo and asking it to list the medicines. This also tells you how readable your sample images are.

Save these (you'll paste them into `server/.env`, never into git):
```
GEMINI_API_KEY=
GEMINI_API_KEY_BACKUP=
GEMINI_MODEL=
```

### 1.2 Google Cloud project (required for deployment)
- [ ] Create a project at console.cloud.google.com. Note the **Project ID**.
- [ ] **Enable billing** on the project. Cloud Run, Cloud Build and Secret Manager require a billing account even though usage at prototype scale should stay within free tiers. Set a **budget alert** (e.g. ₹500) so you're notified of any spend.
- [ ] Enable these APIs (APIs & Services → Library, or via `gcloud services enable`):
  - Cloud Run Admin API
  - Cloud Build API
  - Artifact Registry API
  - Secret Manager API
- [ ] Optional: Maps JavaScript / Places API (only if you want an in-app map instead of the search link).

### 1.3 Firebase (required for hosting the frontend)
- [ ] Go to console.firebase.google.com → **Add project** → choose the **same GCP project** from 1.2.
- [ ] No need to enable Firestore or Auth for the MVP.

### 1.4 GitHub (recommended)
- [ ] Create an empty repo named `prescription-saathi` (private is fine).

---

## 2. Software on Your Laptop
- [ ] **Node.js 20 LTS** (`node -v` should print v20.x)
- [ ] **Git** (`git --version`)
- [ ] **Google Cloud CLI** (`gcloud --version`), then run:
  ```
  gcloud auth login
  gcloud config set project <YOUR_PROJECT_ID>
  gcloud config set run/region asia-south1
  ```
- [ ] **Firebase CLI**:
  ```
  npm install -g firebase-tools
  firebase login
  ```
- [ ] **Docker Desktop** (optional; `gcloud run deploy --source` builds in the cloud, but Docker helps local testing)
- [ ] A code editor and your **coding assistant** of choice, set up to read `agent.md` in the project root.

---

## 3. Data (the most important part)

The app is only as good as these two datasets. Put the files in `server/data/raw/`.

### 3.1 Branded medicines dataset → `medicines_raw.csv`
- [ ] Make a free **Kaggle** account.
- [ ] Search Kaggle for **"Indian medicine dataset"** and pick one that includes: **brand name, price, manufacturer, composition (salts + strengths), and pack size**.
- [ ] Download it, rename it `medicines_raw.csv`.
- [ ] Open it and **write down the column names** (you'll give them to the agent if asked).
- [ ] Check the licence on the dataset page and make a note of it for your README.

What good looks like: one row per brand, composition column like `Pantoprazole (40mg)`, a price, and a pack size like `strip of 15 tablets`.

### 3.2 Jan Aushadhi product list → `janaushadhi_raw.csv` (or .xlsx)
- [ ] Find the official **Jan Aushadhi product list with MRP** on the PMBI / Jan Aushadhi website (it's usually a downloadable PDF or Excel).
- [ ] If it's a PDF, convert it to CSV/Excel (copy the tables into a spreadsheet, or ask your coding assistant to write a small PDF-to-CSV script).
- [ ] Needed columns: **generic drug name, strength, dosage form, pack size, MRP**.
- [ ] Spot-check 10 rows against the original to confirm nothing got scrambled.

### 3.3 Cross-check (15 minutes, worth it)
- [ ] Pick 5 common medicines (e.g. pantoprazole 40, paracetamol 500, metformin 500, amlodipine 5, cetirizine 10). Confirm each one exists in **both** files, so your demo has guaranteed hits.
- [ ] Note any naming differences you see (e.g. "Amoxycillin" vs "Amoxicillin"); tell the agent so it can extend the synonym list.

---

## 4. Test Prescriptions → `sample/`
- [ ] Collect **6 to 10** prescription images:
  - 3 fairly clear
  - 3 messy handwriting
  - 1 with Hindi or mixed-language text
  - 1 that contains a sensitive drug (e.g. thyroid or epilepsy medicine) to test the safety flag
- [ ] **Remove personal information** (patient name, phone, address, doctor registration number) by blacking it out or cropping before saving.
- [ ] Save as JPG/PNG under ~3 MB each; name them `rx-01-clear.jpg`, `rx-02-messy.jpg`, etc.
- [ ] If you can't find real ones, write 3 or 4 yourself in a messy style using medicines you've confirmed are in your datasets.

> Don't use anyone's real prescription in a public repo or a public demo without their permission.

---

## 5. Configuration Values to Decide
Fill this in; the agent will ask for it.

| Item | Your value |
|---|---|
| GCP Project ID | |
| Region (suggested: `asia-south1`, Mumbai) | |
| Firebase hosting URL (`<project-id>.web.app`) | |
| Backend service name (suggested: `prescription-saathi-api`) | |
| App name shown to users | PrescriptionSaathi |
| Languages (MVP) | English, Hindi |

---

## 6. Folder to Prepare Before Starting
```
prescription-saathi/
├── agent.md                    ← copy the spec here
├── sample/                     ← your test prescriptions
└── server/
    └── data/
        └── raw/
            ├── medicines_raw.csv
            └── janaushadhi_raw.csv
```
Then run `git init`, connect your GitHub repo, and commit this starting state.

---

## 7. Kick-off Prompt for Your Coding Assistant
Paste this as the first message:

> Read `agent.md` fully and follow its build order in section 13. Start with steps 1 and 2. Before writing the data build script, open the files in `server/data/raw/`, print their headers, and show me the column mapping you plan to use. Ask me before assuming anything listed in section 15. Commit after each step and tell me how to run and test what you just built.

---

## 8. Pre-Flight Checks (run these before asking the agent to deploy)
- [ ] `node -v` → v20.x
- [ ] `gcloud config list` shows your project and region
- [ ] `firebase projects:list` shows your project
- [ ] Gemini key works in AI Studio with a sample prescription
- [ ] Both raw data files open correctly and have the columns listed above
- [ ] `.env` is in `.gitignore` (never commit keys)
- [ ] Budget alert is set in Google Cloud Billing

## 9. Store Secrets for Production (after the first backend deploy is planned)
```
echo -n "YOUR_KEY" | gcloud secrets create gemini-api-key --data-file=-
echo -n "YOUR_BACKUP_KEY" | gcloud secrets create gemini-api-key-backup --data-file=-
```
Then give the Cloud Run service account the **Secret Manager Secret Accessor** role (the agent's README will show the exact command; Cloud Run's default compute service account is usually what needs it).

---

## 10. Reality Checks
- Gemini free-tier limits can change and can throttle you; keep the backup key and test with a few images, not hundreds.
- Datasets from Kaggle may be outdated, so prices are **indicative**. Say so in the UI and in any pitch.
- Have a pharmacist or doctor friend glance at `risky_salts.json` and a few sample results if you plan to show this to the public. Until then, label it a **prototype**.
- If anything in `gcloud` or `firebase` commands differs on your machine, the CLIs' `--help` output is the source of truth, and the agent should adapt.
