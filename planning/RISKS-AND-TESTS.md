# Risks and Tests

## Prioritised risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Dataset contents differ from documented schema, or stimulation level is not decodable | Medium | High | K1 is the first task; fallback is the what-if MVP |
| 2 | Compelling demos need small targets, but data covers only ~34–82 CSS px | High | High | Demo specimen uses in-range sizes with a tight gap; extrapolation flag everywhere |
| 3 | Isolated-target scatter does not transfer to crowded rectangular controls (A3, A4) | Unknown | High | State as untested; sensitivity toggle for A3; never call wrong-target rates validated |
| 4 | Schedule: nine days, shared credits, second project | High | High | Strict spec order, STOP conditions, cut list below |
| 5 | Overclaiming in copy, README or video | Medium | High | Claims steering file, claims check script, Opus copy audit |
| 6 | Cross-engine numeric drift breaks reproducibility | Medium | Medium | Integer-indexed sampling; hash equality tested in three engines |
| 7 | Geometric classifier disagrees with real hit testing | Medium | Medium | Playwright grid oracle; report agreement rate; restrict specimen CSS |
| 8 | Hold-out shows no gain over a lookup table | Medium | Low | Expected at calibration geometry; value claim rests on K7 and is worded accordingly |
| 9 | Judges read it as "another tremor simulator" | Medium | Medium | Lead with confusion matrix and paired rerun; name competitors openly |
| 10 | Insufficient visible Kiro usage | Low | High | Kiro does all implementation; build log; `/.kiro` committed |
| 11 | Licence or attribution gap | Low | Medium | CC BY 4.0 attribution in app, README and export; OSS licence file |

**Cut order if time runs out:** print view → density overlay → third specimen → M2 model → repair search grid (fall back to one fixed gap proposal). Never cut: determinism, classification tests, assumptions drawer, paired comparison.

## Edge cases

- Endpoint exactly on an edge or shared border; zero-size or hidden controls; nested interactive elements.
- Overlapping controls, negative margins, z-index and stacking contexts.
- Rounded corners, pill buttons, circular icon buttons.
- Label-plus-input pairs acting as one target.
- Endpoints outside the specimen bounds (count as miss, do not clip).
- Device pixel ratio ≠ 1, browser zoom, sub-pixel layout.
- Intent mix with zero weight; N = 0 or 1; seed 0, negative, or very large.
- Patch that causes wrapping and reorders controls.
- Rollback after window resize.

## Unit tests

- RNG: known-answer vectors, stream independence, prefix property.
- Model: offset tables load, range metadata, interpolation at and between measured widths.
- Geometry: containment for each shape, edge convention, z-order.
- Classify: hand-computed fixtures from K3.
- Stats: Wilson interval against published values; bootstrap on synthetic data with known answer; paired difference of identical inputs is zero.
- WCAG geometry: the 20 px with 4 px gap pass and zero-gap fail examples from the Understanding document.
- Repair: allow-list enforcement; rejected properties; smallest-change ordering.
- Ingest: schema mismatch produces a readable report, never a silent default.

## Property tests (fast-check)

- Outcomes partition: hit + wrong + miss = N for arbitrary layouts.
- Determinism: same config twice gives the same hash.
- Translation invariance of all rates.
- Isolated target never produces a wrong-target outcome.
- Superset hit region with fixed draws never lowers hits.
- Zero-noise model with interior aim always hits.
- Rates stay within [0, 1]; intervals contain their point estimate.
- Identical before and after layouts give a paired difference of exactly zero.
- Apply then rollback returns the original snapshot hash.
- Export then import then replay reproduces the result hash.
- Relabelling or reordering unrelated, non-overlapping targets leaves a given pair's outcome unchanged.

## Integration tests (Playwright)

- Extraction on each specimen matches a stored snapshot at fixed viewport.
- Geometric classifier versus `elementsFromPoint` on a grid; agreement reported, disagreements listed.
- Zero click, pointer or touch events reach the specimen during a run.
- Full flow: run → propose → preview → compare → rollback → export → import → hash match.
- Same seed gives the same result hash in Chromium, Firefox and WebKit.
- Keyboard-only completion of the full flow; automated accessibility scan on the lab UI.
- Reduced-motion mode shows final results without animation.
- Transform, scroll offset and zoom fixtures keep snapshots correct or flag them approximate.

## Evidence discipline

Every number quoted in the README, video or Devpost text must trace to a committed test output or the kill-test report. Anything else is removed.
