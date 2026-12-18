#!/usr/bin/env bash
# Idempotent GCP infrastructure bootstrap for PrescriptionSaathi
# Usage:
#   chmod +x infra/setup.sh
#   ./infra/setup.sh
# Optional env overrides: PROJECT_ID, REGION, BILLING_ACCOUNT

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-geminisprint26del-4711}"
REGION="${REGION:-asia-south1}"
AR_REPO="${AR_REPO:-prescription-saathi}"
SA_NAME="${SA_NAME:-sa-prescription-api}"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

echo "==> Setting active GCP project and Cloud Run region"
# Set default project for subsequent gcloud commands
gcloud config set project "${PROJECT_ID}" --quiet
# Set default Cloud Run region to Mumbai (asia-south1)
gcloud config set run/region "${REGION}" --quiet

echo "==> Enabling required GCP APIs"
# Enable Cloud Run, Cloud Build, Artifact Registry, Secret Manager, Logging, Monitoring, and Budgets APIs
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  logging.googleapis.com \
  monitoring.googleapis.com \
  billingbudgets.googleapis.com \
  --project="${PROJECT_ID}" --quiet

echo "==> Creating dedicated least-privilege runtime service account"
# Create runtime service account if it does not already exist
if ! gcloud iam service-accounts describe "${SA_EMAIL}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud iam service-accounts create "${SA_NAME}" \
    --display-name="PrescriptionSaathi API Runtime SA" \
    --description="Least-privilege runtime identity for prescription-saathi-api on Cloud Run" \
    --project="${PROJECT_ID}" --quiet
fi

# Grant log writer role so Cloud Run can emit structured operational logs (no PII/images)
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/logging.logWriter" \
  --condition=None --quiet >/dev/null

# Grant metric writer role for Cloud Monitoring metrics
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/monitoring.metricWriter" \
  --condition=None --quiet >/dev/null

echo "==> Creating Artifact Registry Docker repository"
# Create Docker repository in asia-south1 if missing
if ! gcloud artifacts repositories describe "${AR_REPO}" --location="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${AR_REPO}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="Docker images for PrescriptionSaathi" \
    --project="${PROJECT_ID}" --quiet
fi

echo "==> Creating Secret Manager placeholders and IAM bindings"
for SECRET_NAME in gemini-api-key gemini-api-key-backup; do
  # Create secret metadata if missing (add secret value manually via stdin or console)
  if ! gcloud secrets describe "${SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud secrets create "${SECRET_NAME}" \
      --replication-policy=automatic \
      --project="${PROJECT_ID}" --quiet
  fi
  # Grant the runtime SA read-only access to this secret
  gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/secretmanager.secretAccessor" \
    --project="${PROJECT_ID}" --quiet >/dev/null
done

echo "==> Configuring \$5/month budget alert (50%, 90%, 100%)"
if [ -z "${BILLING_ACCOUNT:-}" ]; then
  # Look up the billing account linked to this project
  BILLING_ACCOUNT="$(gcloud billing projects describe "${PROJECT_ID}" --format="value(billingAccountName)" 2>/dev/null | sed 's|billingAccounts/||')"
fi

if [ -n "${BILLING_ACCOUNT}" ]; then
  EXISTING_BUDGET="$(gcloud billing budgets list --billing-account="${BILLING_ACCOUNT}" --filter="displayName=PrescriptionSaathi-Monthly-Cap" --format="value(name)" 2>/dev/null || true)"
  if [ -z "${EXISTING_BUDGET}" ]; then
    # Create a $5 USD monthly budget with alerts at 50%, 90%, and 100%
    gcloud billing budgets create \
      --billing-account="${BILLING_ACCOUNT}" \
      --display-name="PrescriptionSaathi-Monthly-Cap" \
      --budget-amount=5USD \
      --filter-projects="projects/${PROJECT_ID}" \
      --threshold-rule=percent=0.50 \
      --threshold-rule=percent=0.90 \
      --threshold-rule=percent=1.00 \
      --quiet
  else
    echo "    Budget 'PrescriptionSaathi-Monthly-Cap' already exists."
  fi
else
  echo "    Warning: No linked billing account detected; skipping budget creation."
fi

echo "==> Setup complete."
echo "Next: add your Gemini API keys to Secret Manager (never commit keys to git):"
echo "  printf 'YOUR_PRIMARY_KEY' | gcloud secrets versions add gemini-api-key --data-file=- --project=${PROJECT_ID}"
echo "  printf 'YOUR_BACKUP_KEY'  | gcloud secrets versions add gemini-api-key-backup --data-file=- --project=${PROJECT_ID}"
