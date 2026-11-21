---
inclusion: always
---

# Science claims steering

## Allowed wording (use these forms)

- "Estimated under an exploratory model drawn from induced-tremor touchscreen data from 24 adults without a tremor condition."
- "Drawn from published touch-offset data (Dunlop & MacKenzie, Sensors 2026)."
- "Within the measured range (approximately 34–82 CSS px)."
- "Extrapolated — results outside the measured width range are less reliable."
- "Exploratory. Not a clinical or compliance tool."
- "K6 held-out checked" — **only** after K6 has been run and passed.
- "Within measured widths only" — for CONDITIONAL GO gate outcome.

## Forbidden wording (never use)

| Forbidden | Reason |
|-----------|--------|
| "predicts" (without qualification) | Implies validated generalisability not yet earned |
| "diagnoses" | Clinical claim; out of scope |
| "patients" | Implies clinical population |
| "people with Parkinson's will…" | Unsupported population |
| "WCAG compliant" / "WCAG certified" | Only a geometry check is performed |
| "validated" | Cannot be claimed without K6 passing |
| "confirmed" / "proven" | Same as validated |
| "risk score" | Composite score is excluded from scope |
| "3.9 / 6.6 / 12.3 / 19.2% error rate" (as own result) | These are the study's aggregate figures; use only as published context, never as our model output |
| Any specific error rate without an uncertainty interval | Rates must always be paired with an interval |

## Seven model assumptions (all must be shown in the Evidence drawer)

| ID | Assumption | Status |
|----|-----------|--------|
| A1 | 1 CSS px on the specimen = 1 dp on the study phone | Untested — cannot be verified without device comparison |
| A2 | Users aim at the visual centre of the intended control | Untested — measured bias may refine this |
| A3 | A rectangular control's scatter is governed by its smaller dimension | Untested — weakest assumption |
| A4 | Scatter measured on an isolated target is unchanged by nearby controls | Untested — weakest assumption |
| A5 | Lift position (SelectX/Y) decides activation; finger-down is a sensitivity analysis | Assumption — alternative tested in K1 |
| A6 | Intended-target mix is chosen by the user (default equal weighting) | Design choice |
| A7 | Scatter at untested widths is interpolated between measured widths | Partly testable via leave-one-width-out in K6 |

## Status labels (use consistently)

- **VERIFIED** — read in the original source this session
- **DOCUMENTED** — stated in docs, not confirmed against files
- **ASSUMPTION** — ours; must appear in the UI
- **UNSUPPORTED** — do not claim at all

## Supported width range

Measured widths: 89 / 133 / 213 device px ≈ **34 / 51 / 82 CSS px** (at ~2.6 dp/CSS px).
Results for targets under ~34 CSS px or over ~82 CSS px are extrapolated and must carry an inline flag.
Nothing in the data covers 24 CSS px; that target size must never appear in a specimen without an extrapolation flag.

## Wrong-target rates

Wrong-target (confusion) rates are **not** directly measured in the dataset (each trial had one active target). They are a geometric inference: an endpoint that falls on an adjacent target. This distinction must be stated in the Evidence drawer. Do not describe wrong-target rates as "observed" or "measured in the study".

## Kill-test gate constraints

Do not claim any of the following before the corresponding gate passes:

- "K6 held-out checked" → requires K6 pass
- "Validated on held-out participants" → requires K6 pass
- "Calibration complete" → requires K1 pass
- "Cross-browser reproducibility confirmed" → requires Spec 2 Playwright test
