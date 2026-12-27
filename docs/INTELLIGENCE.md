# AutoPulse intelligence release

All computational features run on the user's device. Existing Supabase projects remain unchanged.

| Module | Method | Limits |
| --- | --- | --- |
| Tyre | L2 logistic texture and multiclass appearance models; local visual quality and distance checks | 24 related synthetic photo panels, generated and labeled for demonstration. Visual candidates only; subtype can be ambiguous. No calibrated real-world accuracy. |
| Dashboard | RGB segmentation, connected components, pixel template matching for amber check-engine / TPMS, red oil pressure / battery | No complete object-detector training corpus, and only the example check-engine symbol has integration tests. Confirm every indicator. |
| Audio | FFT features, waveform-quality checks, logistic classifier on simulated harmonic/impulse signals plus feature screening | Training 120 and synthetic test 40 numerically generated signals. Labels describe constructed signal patterns, not actual mechanical diagnoses. A generated audio fixture was used as a development check. No failure diagnosis or validated automotive accuracy. |
| Invoice | Tesseract.js 7 with local English LSTM model, PDF.js PDF extraction and first-three-page image rendering | OCR is probabilistic; missing or uncertain fields remain editable. Always verify amounts, dates and totals. Assets copied from pinned packages at build time. No cloud OCR. |
| OBD | Median absolute deviation with minimum feature scales and selected early/late drift screening | Flags statistical unusual patterns—not universal thresholds, code diagnosis or vehicle roadworthiness. Baseline shifts can be normal. Read-only, no hardware integration. |
| Maintenance | Standardized LogisticRegression on constructed synthetic labels | 2,700 training and 900 holdout scenario rows. No real failure probability or failure date. Actual schedule remains deterministic. |
| Service cost | Standardized Ridge on constructed artificial cost targets, error quantile range | 2,700/900 split. Not a current workshop quote or market-price estimator. |
| Resale | Standardized Ridge on artificial depreciation ratios, error quantile range | 2,700/900 split. No comparable listings, true transaction prices or value guarantee. |

## Reproduce
- npm ci; npm test; npm run build
- npm run train:vision; npm run train:damage; npm run train:audio
- pip install numpy scikit-learn; npm run train:tabular
- Exact synthetic model coefficients and metrics are committed in lib/*.json. Feature extraction lives in JavaScript and model inference is on-device. The separate FastAPI benchmark remains experimental and unused in the browser.
- Training uses only generated imagery and numerical simulated scenarios; real licensed road-vehicle data and separate validation are prerequisites for meaningful diagnostic performance claims.
- All demo repair figures and predicted ranges use invented or user-entered assumptions, not real workshop and market data. Guidance links to NHTSA TireWise and an example manufacturer owner's manual; the owner's specific manual and qualified mechanic take precedence.
