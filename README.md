# PrescriptionSaathi

Bilingual (English / Hindi), mobile-first web app that reads handwritten Indian prescriptions using Gemini Vision and finds exact-match, cheaper generic (primarily Jan Aushadhi) alternatives from a verified local dataset.

> **Core principle:** The LLM only reads. The dataset decides.

## Architecture
- **Frontend (`Frontend/`)**: Next.js 16 + React 19 + Tailwind CSS 4 (`/` Home → `/reading` → `/confirm` → `/results`).
- **Backend (`Backend/`)**: Node.js + Express REST API (`/api/health`, `/api/extract`, `/api/analyze`), in-memory image processing, Fuse.js fuzzy matching, exact `(saltKey, form, release)` generic mapping, and rule-based safety flags.
- **Infra (`infra/`)**: Idempotent `gcloud` bootstrap (`infra/setup.sh`) for GCP project `geminisprint26del-4711` in `asia-south1` with Secret Manager, Artifact Registry, least-privilege IAM, and a \$5/month budget cap.

## Project Structure
```text
├── Backend/        # Node/Express API, data pipeline, safety & matching services, vitest
├── Frontend/       # Existing Next.js mobile-first bilingual UI
├── infra/          # setup.sh (and teardown.sh in Phase 6)
├── sample/         # Sample prescription images
├── agent.md        # Implementation specification
└── DECISIONS.md    # Architecture choices & trade-offs
```

## Phase Status
- [x] **Phase 1**: Design & Cost Estimate
- [x] **Phase 2**: Bootstrap Infra (`infra/setup.sh`)
- [x] **Phase 3**: Build Locally (`Backend/` data pipeline, API, and `Frontend/` integration)
- [x] **Phase 4**: Automated Tests & Gemini Eval Set (37/37 tests passing)
- [~] **Phase 5**: Deploy to Cloud Run (ready; requires `gcloud auth login` with `geminisprint26del-4711` project access)
- [x] **Phase 6**: Logging, Alerts (`infra/monitoring.tf`), CI/CD (`cloudbuild.yaml`), & Teardown (`infra/teardown.sh`)

## Bootstrap GCP Infra (Phase 2)
```bash
chmod +x infra/setup.sh
./infra/setup.sh
```
Then store your Gemini API keys in Secret Manager (never commit `.env` or keys to git):
```bash
printf 'YOUR_PRIMARY_KEY' | gcloud secrets versions add gemini-api-key --data-file=- --project=geminisprint26del-4711
printf 'YOUR_BACKUP_KEY'  | gcloud secrets versions add gemini-api-key-backup --data-file=- --project=geminisprint26del-4711
```

## Disclaimer
> This tool gives information only and is not medical advice. Always confirm with your doctor or pharmacist before changing any medicine.
> *(Note: `risky_salts.json` must be reviewed by a qualified pharmacist/clinician before any real-world clinical use.)*
