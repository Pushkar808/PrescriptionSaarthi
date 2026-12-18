#!/usr/bin/env bash
# Idempotent teardown script for PrescriptionSaathi GCP resources.
# Usage:
#   chmod +x infra/teardown.sh
#   ./infra/teardown.sh

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-geminisprint26del-4711}"
REGION="${REGION:-asia-south1}"
AR_REPO="${AR_REPO:-prescription-saathi}"
SA_NAME="${SA_NAME:-sa-prescription-api}"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

echo "==> Deleting Cloud Run services in ${REGION}"
for SVC in prescription-saathi-web prescription-saathi-api; do
  if gcloud run services describe "${SVC}" --region="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud run services delete "${SVC}" --region="${REGION}" --project="${PROJECT_ID}" --quiet
  else
    echo "    Service ${SVC} not found; skipping."
  fi
done

echo "==> Deleting Artifact Registry repository ${AR_REPO}"
if gcloud artifacts repositories describe "${AR_REPO}" --location="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories delete "${AR_REPO}" --location="${REGION}" --project="${PROJECT_ID}" --quiet
else
  echo "    Repository ${AR_REPO} not found; skipping."
fi

echo "==> Deleting Secret Manager secrets"
for SECRET_NAME in gemini-api-key gemini-api-key-backup; do
  if gcloud secrets describe "${SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud secrets delete "${SECRET_NAME}" --project="${PROJECT_ID}" --quiet
  else
    echo "    Secret ${SECRET_NAME} not found; skipping."
  fi
done

echo "==> Deleting runtime service account ${SA_EMAIL}"
if gcloud iam service-accounts describe "${SA_EMAIL}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud iam service-accounts delete "${SA_EMAIL}" --project="${PROJECT_ID}" --quiet
else
  echo "    Service account ${SA_EMAIL} not found; skipping."
fi

echo "==> Teardown complete."
