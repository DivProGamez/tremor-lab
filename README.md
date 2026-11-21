# Tremor Lab

*A checker tells you the button is 24 px. Tremor Lab estimates how often Cancel becomes Delete, shows its assumptions, and re-measures after the fix.*

Kiroween 2026 · Frankenstein category. Browser-only, local, seeded and reproducible. **Exploratory. Not a clinical, diagnostic or compliance tool.**

> **Status of the science (read first).** The induced-tremor touchscreen dataset (Dunlop & MacKenzie 2026, CC BY 4.0; 24 adults without a tremor condition) is ingested and passes every ingestion check, but it does **not document which condition code is which stimulation level**. The project owner approved using the only assignment consistent with the published error rates as a **logged exploratory deviation**. With that deviation the pre-registered kill test ends in **CONDITIONAL GO**: the dataset model (M1) beats a global baseline and interpolates between widths within threshold, but its participant intervals were **too narrow** on held-out people (43 % coverage of a nominal 90 % interval). Everything is labelled accordingly; nothing is clinical, diagnostic or a compliance check. Details: `docs/kill-test-report.md`.

## What it does

1. Renders a **real interface specimen** (Delete-account sheet, icon toolbar, list rows with trailing Delete, phone settings panel) and measures its controls from the DOM.
2. Runs a **seeded Monte Carlo experiment**: aimed touches at each control, endpoints from the selected model — **M1** resamples recorded touch offsets from the dataset at a chosen stimulation level (0 / 15 / 19 / 23 mA), **W1** uses a what-if spread you choose — each endpoint classified as hit / wrong target / miss against the measured geometry. The simulation never touches the page — no clicks, no events.
3. Reports a **wrong-neighbour confusion matrix** and a plain sentence, e.g. *“Of 996 attempts aimed at Cancel, 16 were classified as activating Delete account (1.6 %, participant interval 0.6 %–2.1 %) under the exploratory dataset model M1 (strong, 23 mA; inferred level coding).”* Every rate carries its interval; for M1 the participant-bootstrap interval leads.
4. Proposes **allow-listed CSS repairs** (gap, margin, padding, width, height, min-width, min-height, flex-direction, order), applies one in a **scoped, reversible preview**, reruns the **same seed and trial indices**, and reports the **paired difference** with a paired-bootstrap interval — or “No reliable change at this trial count.”
5. **Rolls back** and checks the geometry hash returns to baseline; **exports evidence** that **replays** to the same SHA-256 result hash in any browser or in Node.

## Quick start

```powershell
npm ci
npm run build
npm run preview
```

Open `http://localhost:4173/`. Development server: `npm run dev` (port 5173).

## Verify it yourself

```powershell
npm run verify
```

Runs `tsc --noEmit`, ESLint (including the no-synthesized-input rule), Vitest and the claims check.

```powershell
npx playwright install chromium firefox webkit
```

```powershell
npm run test:e2e
```

```powershell
npm run killtest
```

| Evidence | Where |
|---|---|
| Unit + property tests (192) | `npx vitest run` · log `docs/evidence/vitest-run.txt` |
| Browser tests, Chromium + Firefox + WebKit (51 pass, 3 intentional skips) | `docs/evidence/playwright-final.txt`, `docs/evidence/playwright-results-final.json` |
| Cross-engine hashes | `docs/evidence/k2-*.json` |
| DOM oracle agreement | `docs/evidence/oracle-*.json` |
| Accessibility scan (axe, 10 routes) | `docs/evidence/axe-report.json` |
| Kill test K1–K8 | `docs/kill-test-report.md`, `docs/kill-test-results.json` |
| Dataset ingestion and calibration | `data/ingestion-report.json`, `data/calibration.json` (derived, CC BY 4.0) |
| Real screenshots, 4 viewports | `docs/design/actual-screenshots/` |
| Final audit | `docs/FINAL-AUDIT.md` |

## Capabilities and their evidence

| Capability | Tested by |
|---|---|
| Deterministic Philox RNG, SHA-256 | `src/engine/rng/philox.test.ts` (Random123 vectors), `src/engine/hash/sha256.test.ts` (FIPS vectors) |
| Same hashes in Node, Chromium, Firefox, WebKit | `tests/playwright/determinism.spec.ts`, `src/engine/layouts/fixtures.test.ts` |
| Classification invariants | `src/engine/classify/*.test.ts`, `tests/engine/*.property.test.ts` |
| Zero input events during runs | `tests/playwright/flow.spec.ts` + lint rule in `eslint.config.js` |
| Paired comparison, identical → 0 | `src/engine/stats/paired.test.ts`, property test |
| CSS allow-list | `src/engine/repair/repair.test.ts` |
| Export → import → replay | `src/engine/evidence/evidence.test.ts`, property test, `flow.spec.ts` |
| Keyboard-only run, matrix arrow keys | `tests/playwright/oracle-a11y.spec.ts` (Chromium, Firefox) |
| Reduced motion, narrow layout order | `tests/playwright/oracle-a11y.spec.ts` |

## Architecture

`engine` (pure TypeScript, no DOM, runs in Node) ← `dom` (reads the rendered page, never triggers it) ← `ui` (React). Details: `planning/ARCHITECTURE.md`, `docs/OPUS-IMPLEMENTATION-REPORT.md`.

## Assumptions (shown in the app)

A1 1 CSS px = 1 dp on the study phone (125/48 device px per dp, from the paper) · A2 aim at the visual centre · A3 a rectangle's scatter follows its smaller side · A4 neighbours don't change scatter · A5 lift position activates · A6 intent mix chosen by you · A7 interpolation between measured widths (leave-one-width-out error 4.58 pp, threshold 5). Plus the logged deviation: stimulation-level coding inferred. Wrong-target rates are geometric inferences; the study measured one active target per trial.

## What it cannot tell you

How often any real person would activate the wrong control; anything clinical or about a population; whether a page conforms to WCAG (the SC 2.5.8 check is geometry only).

## Data and attribution

- Paper: Dunlop, M. D. & MacKenzie, I. S. (2026). *Modelling and Correcting the Effects of Tremor on Touchscreen Interaction.* Sensors 26(18), 5981. doi:10.3390/s26185981. CC BY 4.0.
- Dataset: University of Strathclyde, doi:10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679. CC BY 4.0. **Raw archive not redistributed** (git-ignored). `data/calibration.json` is a derived work (Select − Target offsets rotated into the movement frame and converted to CSS px; all other columns dropped) shared under the same CC BY 4.0 licence with this attribution. To reproduce: download `phone_data.zip` into `data/raw/`, then run `npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip --level-map "C10=none,C01=light,C02=medium,C03=strong" --level-map-source "<why>"` and `npx tsx tools/ingest/calibrate.ts`.
- Fonts: Manrope and JetBrains Mono (SIL OFL 1.1), self-hosted. Icons: Lucide (ISC).
- Code: MIT (`LICENSE`).

## How it was built (Kiro + planning + Opus)

| Who | What |
|---|---|
| Claude Fable 5.2 (2026-11-13) | `planning/` — vision, architecture, kill test, risks, science and prior art, UX, Kiro handoff. Unmodified. |
| Kiro (Claude Sonnet in Kiro IDE, 2026-11-21) | Spec 01 in `.kiro/specs/01-scientific-kill-test/`, five steering files, three hooks (engine tests on save, claims check on save, end-of-session check), project scaffolding, RNG/geometry/classification/M0/stats foundation, ingest scaffold, 115 tests. |
| Claude Opus 5.5 (2026-11-21) | Audit, Philox/SHA-256 engine, experiment runner, paired statistics, SC 2.5.8 geometry, repair search, evidence/replay, DOM layer, completed ingest, all eight screens, Playwright suite, kill-test run and documentation. See `docs/OPUS-IMPLEMENTATION-REPORT.md`. |

`/.kiro` is at the repository root and is not git-ignored. The full history is in `docs/BUILD_LOG.md`.

## Visual design

Approved reference images are in `Screen App/` (the owner must check publishing rights before the repository is made public). Screen-by-screen mapping and every deviation forced by scientific honesty: `docs/design/SCREEN-MAPPING.md`. Tokens and components: `docs/design/TREMOR-LAB-DESIGN-SYSTEM.md`.
