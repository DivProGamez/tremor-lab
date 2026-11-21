# Architecture

## Stack

TypeScript (strict) · React · Vite · Vitest · fast-check · Playwright. Static hosting only. No backend, no runtime LLM, no analytics. Fonts self-hosted.

## Layers and dependency rule

`engine` (pure) ← `dom` (reads the browser) ← `ui` (React). The engine imports nothing from the DOM and runs unchanged in Node, which is how the kill test executes.

| Module | Responsibility |
|---|---|
| `tools/ingest` (build time, Node) | Read the raw archive, validate schema, emit `calibration.json` and an ingestion report |
| `engine/rng` | Seeded, counter-based streams keyed by (seed, stream, trial index) |
| `engine/model` | Endpoint samplers M0 / M1 / M2 behind one interface; supported-range metadata |
| `engine/geometry` | Hit regions (rect, rounded rect, circle), z-order, layout snapshot and its hash |
| `engine/classify` | Endpoint → hit / wrong-target / miss |
| `engine/experiment` | Config → trials → raw outcomes |
| `engine/stats` | Rates, confusion matrix, Wilson and bootstrap intervals, paired differences |
| `engine/wcag` | SC 2.5.8 size and spacing geometry (labelled non-conformance) |
| `engine/repair` | Candidate patch generation and smallest-sufficient-change search |
| `dom/extract` | Interactive elements → layout snapshot |
| `dom/hittest` | Read-only `elementsFromPoint` oracle |
| `dom/patch` | Scoped stylesheet apply / rollback |
| `ui/*` | Bench, protocol, readout, comparison, evidence drawer, export |

## Data flow

Raw archive → ingest → `calibration.json` (committed, with attribution and source hash) → model.
Specimen DOM → extract → layout snapshot → experiment(seed, level, N, intent mix) → outcomes → stats → views and export.
Repair → patch → new snapshot → same experiment config → paired stats.

## Core types (fields, not code)

- **Calibration**: source DOI, archive hash, device px per dp, per level × width offset tables in the movement frame with participant ids, supported width range.
- **LayoutSnapshot**: coordinate frame, viewport, list of targets (id, label, shape, bounds, corner radius, z-index, consequence tag, occluded flag), hash.
- **ExperimentConfig**: seed, model id, calibration hash, level, N, intent mix, approach-direction policy, activation rule (lift or down).
- **Trial**: index, intended target, aim point, endpoint, outcome, activated target.
- **Result**: per-target rates, confusion matrix, both interval types, range flags, config, snapshot hash, result hash.
- **Patch**: list of (selector, property, from, to), rationale, predicted effect.

## Algorithms

- **Units.** Everything in specimen-local CSS px. Calibration offsets are converted once using the device px-per-dp factor confirmed in K1.
- **Sampling (M1).** Per trial: pick intended target by intent mix; pick a virtual participant; pick an approach angle; draw a recorded offset for (level, nearest width); scale by the interpolated spread ratio; rotate into the approach direction; add to the aim point. Indices come from integer draws, so results are identical across engines.
- **Effective width.** Smaller dimension of the control (assumption A3); outside 34–82 CSS px the result is flagged extrapolated.
- **Classification.** Topmost region containing the endpoint, with a documented half-open edge convention. Occluded targets are excluded.
- **Uncertainty.** Wilson interval for Monte Carlo error; participant bootstrap (resample participants, rerun) for model uncertainty.
- **Paired comparison.** Common random numbers; paired bootstrap on per-trial outcome differences.
- **Repair search.** For each (intended → wrong) pair above a user threshold, generate candidates on a small grid (gap, min-size, padding), simulate each, rank by smallest geometric change that brings the paired interval below the threshold. Deterministic, rule-based.

## Browser geometry

- Targets: buttons, links, inputs, `[role=button]`, and labels mapped to their control.
- Bounds from `getBoundingClientRect` relative to the specimen container; transforms are therefore included. Rotated or skewed targets are marked "approximate bounds".
- Scrolling: snapshot taken with the specimen fully in view; the container offset is subtracted, so page scroll does not matter.
- Overlays: a target is occluded if the topmost element at sample points inside it is not itself or a descendant.
- Shadow DOM: open roots are traversed; closed roots are reported as opaque.
- Iframes: none in the playground. Cross-origin frames are out of scope.
- The geometric classifier is the source of truth; the DOM oracle is used in Playwright to measure agreement on a point grid and report any disagreement.

## Security and safety boundaries

- **No synthesized input, ever.** `engine` and `dom` contain no `.click()`, `dispatchEvent`, or pointer/touch event construction. Enforced by a lint rule and a Playwright test that records zero input events on the specimen during a run.
- Specimen controls are inert mock handlers with no network or storage effects.
- Patches go into one dedicated `<style>` element scoped to the specimen. Allow-list: `gap`, `margin`, `padding`, `min-width`, `min-height`, `width`, `height`, `flex-direction`, `order`. No `url()`, no `@import`, no script.
- Imported evidence files are schema-validated and treated as data only.
- Strict Content-Security-Policy; no third-party requests.

## Reproducibility

- Result hash = hash of (app version, calibration hash, snapshot hash, config, outcomes).
- Export contains everything needed to replay; import reruns and reports whether the hash matches.
- Rollback is verified by comparing the snapshot hash with the baseline.
- Layout is frozen at a fixed specimen width for the demo so the snapshot is stable across machines; fonts are bundled.

## Optional later (separate feasibility check)

Paste-your-own HTML into a sandboxed specimen; bookmarklet or extension for live sites.
