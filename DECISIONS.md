# Architecture & Design Decisions (`DECISIONS.md`)

## 1. Build Type: Web App with Gemini Vision (Non-Agentic)
- **Choice**: Deterministic Node/Express pipeline + Gemini Vision structured extraction.
- **Trade-off**: An autonomous ADK agent could chain tools dynamically, but our core safety invariant is **"the LLM only reads; the dataset decides."** Keeping matching, generic mapping, frequency parsing, and safety rules deterministic in code guarantees 100% grounded results and zero hallucinated drug substitutions.

## 2. Gemini Model: `gemini-2.5-flash`
- **Choice**: Default `GEMINI_MODEL=gemini-2.5-flash` (configurable via env var).
- **Trade-off**: Better handwriting/mixed-script OCR accuracy than older Flash models while staying inside the \$5/month budget (~1,000–3,000 prescriptions/month well under cap) and meeting the <10s latency target.

## 3. Frontend & Backend Deployment on Cloud Run (`min-instances=0`)
- **Choice**: Keep the existing Next.js 16 frontend in `Frontend/` (preserving its theme and 4-step UX) and build the Node/Express API in `Backend/`, both deployable to Cloud Run in `asia-south1` (Mumbai) with `min-instances=0`.
- **Trade-off**: Firebase Hosting static export is \$0 for static assets, whereas Cloud Run for Next.js also scales to zero (within the 2M free requests/month tier) and avoids rewriting Next.js config if SSR/headers are desired. Both stay within the \$5/month cap.

## 4. In-Memory Processing Only (No Database)
- **Choice**: Process uploaded prescription images and extracted medicine lists strictly in memory; no Firestore/Cloud SQL writes and no `localStorage` persistence (except language choice).
- **Trade-off**: Zero database cost and strong patient privacy by default; users cannot view past prescription history.

## 5. Jan Aushadhi Kendra Locator
- **Choice**: Deep-link to `https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me` instead of integrating the paid Google Maps Places API.
- **Trade-off**: \$0 API cost and zero key management on the client, at the cost of opening Google Maps in a new tab rather than rendering an embedded map.

## 6. Dataset Packaging
- **Choice**: Strip verbose text columns (`medicine_desc`, `side_effects`, `drug_interactions`) when building `Backend/data/medicines.json` from `medicine_raw.csv` (354 MB).
- **Trade-off**: Keeps the runtime JSON compact enough to load into Cloud Run `512Mi` RAM quickly on cold starts while retaining all fields needed for matching, pricing, and equivalence checks.
