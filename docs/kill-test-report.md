# Kill-test report (K1–K8)

Executed by Opus on 2026-11-21. Thresholds and gate table: `planning/KILL-TEST.md`, **unchanged**. Machine-readable results: `docs/kill-test-results.json` (regenerate with `npm run killtest`; needs `data/raw/phone_data.zip`, `data/ingestion-report.json` and `data/calibration.json`). Cross-browser evidence: `docs/evidence/k2-*.json`, `docs/evidence/playwright-final.txt`.

> **Gate decision: CONDITIONAL GO — with a logged deviation at K1.** The induced-tremor data were ingested and every ingestion check passes, but the dataset does not document which condition code is which stimulation level. The project owner approved (2026-11-21) using the only assignment consistent with the published error rates, as an **exploratory deviation**. Under that deviation K2, K3, K4, K7 and K8 pass; K6 meets its error and interpolation thresholds but its uncertainty intervals under-cover. Consequence per the plan: an **exploratory MVP**, stronger caveats, and **no “checked on held-out participants” wording**.

## Deviations and Opus-set criteria (logged before results)

1. **K1 step 3 (level encoding) — owner-approved deviation.** Mapping C10 = none, C01 = light, C02 = medium, C03 = strong is *inferred*: it is the unique one of 24 assignments that reproduces the published per-level error rates within the ±1.0 pp tolerance (largest difference 0.04 pp), and per-code mean offsets rise in the same order. This reuses the K1 step-6 numbers to choose labels, so step 6 is no longer an independent check. Recorded in `data/ingestion-report.json` (`levelMappingSource`) and `data/calibration.json`.
2. **K6 coverage criterion — set by Opus before computing K6.** The plan names interval coverage as a K6 failure mode without a threshold. Fixed in `tools/killtest/empirical.ts` before the first run: coverage below 80 % for the nominal 90 % participant-bootstrap interval counts as a partial failure.
3. **px per dp:** 125/48 device px per dp, from the paper’s “48 dp ≈ 125 px”, combined with A1 (1 dp = 1 CSS px). Measured widths become 34.0 / 51.0 / 81.6 CSS px.

## Summary

| Gate | Kind | Status | Key evidence |
|---|---|---|---|
| K1 dataset ingestion | ingestion | **PASS under deviation** | 14,688 / 14,688 rows; Miss agreement 100.00 %; level coding inferred |
| K2 reproducibility | invariant | **PASS** | Node, Chromium, Firefox, WebKit identical hashes (W1 on 4 specimens, M1 on 2); Node replays browser exports |
| K3 classification | invariant | **PASS** | partition, isolated target, M0, translation; DOM oracle 98.6–100 % |
| K4 controlled layouts | invariant + expectation | **PASS** | superset invariant; real levels order miss rates at every width |
| K5 in-sample consistency | fit check | **Reported** | simulated vs observed miss, mean |diff| 0.08 pp |
| K6 held-out validation | empirical | **PARTIAL (coverage)** | MAE M1 4.29 pp vs B0 10.09, B1 4.23; leave-one-width-out 4.58 pp; coverage 43 % |
| K7 information beyond geometry | empirical | **PASS** | 5 of 12 geometry-passing pairs separated by participant-bootstrap intervals |
| K8 paired comparison | invariant + expectation | **PASS** | identical → 0; A/A 2.5 % (W1) and 4 % (M1) |

## K1 — dataset

Archive downloaded by the user from the Strathclyde record (doi:10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679, CC BY 4.0) into `data/raw/` (git-ignored, not redistributed).

| Step | Result |
|---|---|
| 1 SHA-256 | `b80a08579ae8536d65f34bea3a7aa733045d98698aacca3475d3de04ebdbeaf7` (13,593,419 bytes) |
| 2 Inventory and schema | 384 files: 96 each of `_sd1`, `_sd2`, `_s_a`, `_s_g` (24 participants × 4 sessions). All documented sd1 columns present; `FingerDownUpTime(ms)`, `MT(ms)`, `SensorT(ms)` carry unit suffixes the documentation omits (aliased, reported). |
| 3 Level encoding | Codes C01, C02, C03, C10; undocumented in files and paper. Session order is an exact 4 × 4 balanced Latin square (G01: C10 C01 C02 C03 · G02: C01 C03 C10 C02 · G03: C03 C02 C01 C10 · G04: C02 C10 C03 C01). **Mapping inferred — deviation 1.** |
| 4 Row count | 14,688 = published (24 × 4 × 9 A×W cells × 17). No exclusions needed. |
| 5 Miss recomputation | 100.00 % agreement (threshold ≥ 99 %). |
| 6 Per-level error rate | none 3.87 %, light 6.56 %, medium 12.34 %, strong 19.17 % vs 3.9 / 6.6 / 12.3 / 19.2 — within tolerance, **but circular** under deviation 1. |

Calibration `data/calibration.json` (SHA-256 of canonical JSON `2d497d22…98bd`): 12 tables (4 levels × 3 widths), 14,688 Select − Target offsets in the movement frame, CSS px, with participant indices; amplitudes pooled.

## K2 — reproducibility

Philox4x32-10 (Random123 vectors), exact Irwin–Hall normals for W1, integer-indexed resampling for M1, SHA-256 hashes. Node: identical hash on rerun (`3e6d078a…0606`, W1) and for M1 (`b0f0dfd5…59b6`), prefix property, seed sensitivity. Browsers: each specimen’s snapshot and result hash identical in Chromium, Firefox and WebKit for W1 (all four specimens) and M1 (dialog, settings); Node reproduces every exported file (`docs/evidence/k2-*.json`).

## K3 — classification

Unchanged from the first run: partition, isolated target with zero wrong-target events, M0 interior aim, translation invariance, Kiro’s 15 hand fixtures; M1 isolated target also gives zero wrong-target events (unit test). DOM oracle 98.6–100 % (Chromium/WebKit one-pixel edge rows).

## K4 — controlled layouts

- Invariant (superset region): holds.
- **Real levels (M1):** isolated-circle miss rate rises none → light → medium → strong at every measured width: 34 px 9.2 → 13.9 → 26.6 → 38.5 %; 51 px 2.0 → 4.5 → 8.6 → 15.2 %; 82 px 0.5 → 0.6 → 1.0 → 3.7 % (8,000 trials per cell).
- W1 gap and spread sweeps also behave as expected (see JSON, `K4-expectation`).

## K5 — consistency with the evidence (fit check, not validation)

M1 built on all 24 participants, simulated on the study geometry (isolated circles, 20,000 trials per cell), vs observed miss in the 12 level × width cells: mean |difference| **0.08 pp** (e.g. strong 34 px 38.6 % observed vs 38.4 % simulated). Offsets show a small undershoot along the movement direction (−1.3 to −2.5 CSS px) and near-isotropy (SD along / SD across 1.04–1.09). Amplitude effects were not evaluated (amplitudes are pooled in the calibration).

## K6 — held-out validation

Grouped 6-fold by participant (4 per fold), 72 held-out level × width cells.

| Measure | Result | Pre-registered rule |
|---|---|---|
| MAE, M1 | **4.29 pp** | ≤ B0 and ≤ B1 + 1.5 pp → **pass** |
| MAE, B0 (pooled training rate) | 10.09 pp | |
| MAE, B1 (training cell rate) | 4.23 pp | |
| Leave-one-width-out (train 34 + 81.6 px, predict 51 px) | **4.58 pp** | ≤ 5 pp → **pass (narrowly)** |
| Distribution radii 0.25 W / 0.5 W / 0.75 W, MAE | 7.8 / 4.2 / 1.6 pp | reported |
| Coverage of 90 % participant-bootstrap interval | **43 %** (predictive 4-participant variant: 74 %) | < 80 % → **partial failure** (deviation 2) |

Honest reading: at measured widths M1’s expected miss rate equals B1 by construction, so beating B0 and matching B1 is expected rather than impressive; the informative results are the narrow leave-one-width-out pass (A7 interpolation) and the poor coverage. The participant-bootstrap interval describes uncertainty about the *mean of these 24 people*; it is much narrower than the variation between small groups of new people. The app therefore labels it as too narrow wherever it is shown.

## K7 — information beyond SC 2.5.8 geometry

M1 strong, 2,000 trials per layout, 95 % participant-bootstrap intervals (200 replicates). **5 of 12** layout pairs in which every control meets the SC 2.5.8 geometry have non-overlapping intervals — e.g. stacked buttons with a 4 vs 16 px gap: 2.03 % [0.91–3.65] vs 0.20 % [0.00–0.81]; 28 px squares, 4 vs 20 px gap: 5.47 % [3.95–7.50] vs 0.41 % [0.00–1.01]. Pass (≥ 3). A 24 px isolated target: 59.9 % miss, 0 % wrong target. **Caveat:** this shows additional *information*, not additional *validity*. The dataset has no ground truth for wrong-target rates, A3/A4 are untested, layouts below 34 px are extrapolated, and K6 shows these intervals under-cover.

## K8 — paired comparison

Identical layouts → exactly 0 (W1 and M1). A/A over 200 seed pairs: 5/200 = 2.5 % (W1) and 8/200 = 4 % (M1) exclude 0. Paired example (W1, gap 8 → 24 px): Cancel → Delete 0.28 % → 0.00 %, paired difference −0.28 pp, 95 % paired bootstrap −0.56 to −0.07 pp.

## What may be said (CONDITIONAL GO)

May say: “estimated under an exploratory model drawn from induced-tremor touchscreen data from 24 adults without a tremor condition; stimulation-level coding inferred; within the measured range 34–82 CSS px”. Must not say: “checked on held-out participants”, any claim of formal model checking, anything clinical, any population claim, any WCAG conformance claim.

## Limitations

Induced tremor in adults without a tremor condition; one phone; isolated circular targets; three widths; touch only; aim-point, rectangle and crowding assumptions untested; thresholds chosen by judgement; **level coding inferred, not documented; participant intervals under-cover on held-out people.**
