# AutoPulse
### Intelligent Vehicle Health and Predictive Maintenance Platform
**Predict. Prevent. Protect.** · Ayush Bhushan

AutoPulse is a responsive automotive health workspace for a university AIML engineering portfolio, designed for India's vehicle owners. The current release is a working **demo-first** application with optional browser-local personal records. All example vehicles and transactions are synthetic. No existing Supabase project has been modified.

[Live demo](https://autopulse-vehicle-health.vercel.app) · [GitHub repository](https://github.com/Codewizard1312/AutoPulse) · [Data documentation](docs/DATASETS.md)

![AutoPulse project artwork](docs/autopulse-linkedin.png)

## What works
- Multi-vehicle garage, editing and deletion, petrol/diesel/CNG/hybrid/EV categories, manual service intervals.
- Overview with transparent 0–100 assessment, known-data coverage, component observations, fuel and expenditure charts, outstanding reminders.
- Rule-based maintenance schedule and manual odometer/time intervals plus a trained experimental synthetic maintenance risk model, not a prediction of exact breakdowns.
- Full-tank fuel calculations accounting for partial fills, fuel cost records, service records, expense tracking and CSV export.
- Microphone/audio upload, actual waveform and spectral energy, quality validation, and experimental synthetic-trained audio classification with a signal-feature screen; uploads stay local.
- Automatic, on-device warning-symbol template matching (experimental check engine, oil pressure, charging and tyre pressure candidates); region overlay, manual confirmation and symbol-specific assistance.
- On-device experimental tyre texture and visible-damage classifiers for possible cracking, bulges and significant cuts, trained on synthetic photo panels; reviewable texture regions and inspection results. Confirmed physical damage overrides reassuring aggregate health.
- Input-based estimates and condition-linked parts/labour scenarios, plus trained synthetic service-cost and resale regressors; not market quotes or actual transactions.
- Local Tesseract OCR and PDF text/scanned-page extraction with manual field review and arithmetic validation; OBD CSV/JSON robust outlier and drift flags, trends and imported DTC fields; no Bluetooth commands.
- In-app reminders, notifications, garage comparison, structured vehicle assistant, exportable HTML report and JSON data.
- Light/dark appearance, mobile navigation and device-local storage.
- FastAPI advisory endpoints with OpenAPI docs, container definition, automated frontend and API tests.
- Experimental industrial model evaluation separated from product decisions.

## Architecture
```
Next.js / React / TypeScript + Recharts
  └── Browser storage (synthetic demo / local personal workspace)
      └── Deterministic advisory functions in lib/core.mjs

Browser intelligence → image pixels, audio features, OCR, sensor statistics, tabular models
  └── User review → guidance, cost assumptions, report, local record

Independent Python service (FastAPI / Pydantic)
  ├── /health
  ├── /v1/estimate
  ├── /v1/maintenance
  ├── /v1/valuation
  └── /v1/experiments/industrial/metrics

Future integration: Supabase PostgreSQL, auth, private object storage.
```
The deployed UI uses browser-local inference and deterministic logic; it does not call the independent Python service. No database cloud connection or account sign-in is configured in demo mode. The SQL migration in db/ is an unexecuted future starting point with ownership RLS and composite foreign keys; structured module fields and storage lifecycle need further production design before launch.

## Try the upgraded diagnostic intelligence
Open the deployed demo, choose **Tyre inspection** or **Warning lights**, then upload a photograph or choose a labeled synthetic example. The result is generated from image pixels (not file names), and supported matches populate a reviewable condition. Confirm the observation before saving. Edit example parts/labour/tax assumptions, download the assessment or copy a question for a mechanic. Engine Audio has two generated recording examples, Invoice Scanner has a synthetic invoice, and OBD Diagnostics has normal/warning exports. Maintenance, Service Estimator, and Resale Valuation have experimental learned scenarios in addition to the established transparent calculators.

## Local development
```bash
npm ci
npm run dev
npm test
npm run train:vision # optional: reproducible synthetic-only training
npm run train:damage
npm run train:audio
npm run train:tabular # Python NumPy and scikit-learn required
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
The AI4I 2020 UCI data is CC BY 4.0, synthetic industrial equipment data and **not automotive diagnostics evidence**. The model compares logistic regression, random forest and histogram gradient boosting with a development/validation/held-out test protocol. IDs and component-specific failure labels are excluded to prevent target leakage. Reported results are benchmark-only in backend/artifacts/metrics.json. See docs/DATASETS.md for attribution and limitations. The visual inspection module is an experimental demo: binary and multiclass logistic appearance classifiers trained on four generated tyre contact sheets, a shape-matching warning detector, audio signal classification, statistical OBD analysis and synthetic tabular models. Real road-vehicle datasets and independently validated model thresholds must precede any validated diagnostic use. See [vision model card](docs/VISION.md) and [intelligence release notes](docs/INTELLIGENCE.md). No fabricated automotive metrics, model confidence or market price estimates are shown.

## Security and privacy
Demo is local to the browser. Files are previewed but not uploaded to an external cloud. Device-local storage is not an authenticated encrypted vault; don't enter sensitive data on a shared device. Export or delete all records through Settings. The unexecuted migration uses private buckets and ownership-scoped RLS, but no production backend authentication or RLS test claims are made. Never expose Supabase service credentials in frontend code.

## Known limitations / completion checkpoint
- Production account login, recovery, onboarding, online cross-device sync, deployment of the FastAPI inference host, verified dataset-based vehicle models, validated automotive CV and audio fault inference, live market valuations, real vehicle-specific maintenance schedules, email delivery, certified roadworthiness, direct OBD hardware, sharing and role-restricted administration are not implemented.
- UI provides experimental image/audio inference, local OCR and PDF extraction, sensor flags and synthetic trained regressors/classifiers, plus deterministic calculators instead of pretending that diagnostics are validated.
- Service history and fuel logs have CSV exports; native XLSX and direct PDF generation are not yet implemented. Report HTML can be printed to PDF.
- No guarantee of error-free operation is made. Automated tests validate core logic, synthetic image integration fixtures and API contracts, not every browser, hardware device, or automotive scenario.

## Safety
This application is advisory and is not a substitute for qualified mechanical inspection. Follow your vehicle's manual, stop safely when indicated and arrange professional assistance. A score is not a safety certification.

## Author
Ayush Bhushan — B.Tech CSE (AIML). AutoPulse is a software engineering and applied machine-learning portfolio demonstration.
