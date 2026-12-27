# AutoPulse
### Intelligent Vehicle Health and Predictive Maintenance Platform
**Predict. Prevent. Protect.** · Ayush Bhushan

[Live demo (Vercel)](https://autopulse-vehicle-health.vercel.app) · [Project documentation](docs/DATASETS.md)

![AutoPulse project artwork](docs/autopulse-linkedin.png)

AutoPulse is a responsive automotive health workspace for a university AIML engineering portfolio, designed for India's vehicle owners. The current release is a working **demo-first** application with optional browser-local personal records. All example vehicles and transactions are synthetic. No existing Supabase project has been modified.

## What works
- Multi-vehicle garage, editing and deletion, petrol/diesel/CNG/hybrid/EV categories, manual service intervals.
- Overview with transparent 0–100 assessment, known-data coverage, component observations, fuel and expenditure charts, outstanding reminders.
- Rule-based maintenance schedule and manual odometer/time intervals, not a prediction of exact breakdowns.
- Full-tank fuel calculations accounting for partial fills, fuel cost records, service records, expense tracking and CSV export.
- Microphone/audio upload and real waveform, duration, sample rate, RMS and clipping checks; uploaded audio stays local.
- Dashboard warning reference and local image preview; manual observations with safety recommendations.
- Tyre position and manual inspection results; critical conditions override aggregate health.
- Input-based service-cost calculation and illustrative depreciation scenarios; neither is advertised as a market quote.
- Invoice preview with manual review and arithmetic validation; OBD CSV/JSON numeric trend visualization; no Bluetooth commands.
- In-app reminders, notifications, garage comparison, structured vehicle assistant, exportable HTML report and JSON data.
- Light/dark appearance, mobile navigation and device-local storage.
- FastAPI advisory endpoints with OpenAPI docs, container definition, automated frontend and API tests.
- Experimental industrial model evaluation separated from product decisions.

## Architecture
```
Next.js / React / TypeScript + Recharts
  └── Browser storage (synthetic demo / local personal workspace)
      └── Deterministic advisory functions in lib/core.mjs

Independent Python service (FastAPI / Pydantic)
  ├── /health
  ├── /v1/estimate
  ├── /v1/maintenance
  ├── /v1/valuation
  └── /v1/experiments/industrial/metrics

Future integration: Supabase PostgreSQL, auth, private object storage.
```
The deployed UI uses the shared local deterministic logic; it does not call the independent Python service. No database cloud connection or account sign-in is configured in demo mode. The SQL migration in db/ is an unexecuted future starting point with ownership RLS and composite foreign keys; structured module fields and storage lifecycle need further production design before launch.

## Local development
```bash
npm ci
npm run dev
npm test
npm run build
```
Static output is generated into out/. For the Python API:
```bash
cd backend
python -m venv .venv
# Activate your virtual environment, then:
pip install -r requirements.txt
python -m unittest test_api
python train.py
uvicorn main:app --reload
```
Open http://localhost:8000/docs for the API reference. The training script generates an industrial model artifact and metrics from a fixed random split. Do not enable this model for vehicle inference.

## Machine learning and data ethics
The AI4I 2020 UCI data is CC BY 4.0, synthetic industrial equipment data and **not automotive diagnostics evidence**. The model compares logistic regression, random forest and histogram gradient boosting with a development/validation/held-out test protocol. IDs and component-specific failure labels are excluded to prevent target leakage. Reported results are benchmark-only in backend/artifacts/metrics.json. See docs/DATASETS.md for attribution and limitations. Real road-vehicle datasets and independently validated model thresholds must precede any automatic fault predictions. No fabricated automotive metrics, model confidence or market price estimates are shown.

## Security and privacy
Demo is local to the browser. Files are previewed but not uploaded to an external cloud. Device-local storage is not an authenticated encrypted vault; don't enter sensitive data on a shared device. Export or delete all records through Settings. The unexecuted migration uses private buckets and ownership-scoped RLS, but no production backend authentication or RLS test claims are made. Never expose Supabase service credentials in frontend code.

## Known limitations / completion checkpoint
- Production account login, recovery, onboarding, online cross-device sync, deployment of the FastAPI inference host, verified dataset-based vehicle models, automatic CV/OCR, audio fault inference, live market valuations, real vehicle-specific maintenance schedules, email delivery, certified roadworthiness, direct OBD hardware, sharing and role-restricted administration are not implemented.
- UI provides actual basic signal quality analysis, manual assessments and deterministic calculators instead of pretending that diagnostics are validated.
- Service history and fuel logs have CSV exports; native XLSX and direct PDF generation are not yet implemented. Report HTML can be printed to PDF.
- No guarantee of error-free operation is made. The existing automated tests validate core logic and API contracts, not every browser, hardware device, or automotive scenario.

## Safety
This application is advisory and is not a substitute for qualified mechanical inspection. Follow your vehicle's manual, stop safely when indicated and arrange professional assistance. A score is not a safety certification.

## Author
Ayush Bhushan — B.Tech CSE (AIML). AutoPulse is a software engineering and applied machine-learning portfolio demonstration.
