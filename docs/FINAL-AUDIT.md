# Final audit

Opus, 2026-11-21. Status values: **PASS** (checked, evidence linked) · **FAIL** · **BLOCKED** (cannot be done with what is available) · **NOT DONE** (possible but not performed in this session).

## Functional

| Gate | Status | Evidence |
|---|---|---|
| First screen shows the real Delete-account specimen, seeded condition, Run button, no numbers before a run | PASS | `flow.spec.ts` “initial load…”, screenshot `04a-experiment-before-run.png` |
| Run / pause / resume / cancel; cancelled runs report nothing | PASS (run, cancel paths exercised manually and in code review; pause/resume implemented, not covered by an automated test) | `LabContext.tsx` run loop |
| Headline sentence from computed counts only | PASS | `flow.spec.ts` regex; `experiment.test.ts` |
| Confusion matrix, per-control rates, Wilson intervals | PASS | `tests/ui/science.test.tsx`, engine tests |
| Propose → preview → paired compare → rollback with hash check | PASS (3 engines) | `flow.spec.ts` |
| Export → import → replay hash match; tampered file → mismatch | PASS (3 engines) | `flow.spec.ts` |
| Sessions saved locally, searchable, sortable, filterable, replay, export, delete with confirmation | PASS | `flow.spec.ts` sessions test |
| Protocols: built-in + user, load, duplicate, rename, delete | PASS (manual; no automated test) | `Records.tsx` |
| Settings saved and applied (theme, accent, scale, motion, contrast, targets, defaults, retention, start screen) | PASS (manual + screenshots); no automated test per control | `Settings.tsx`, `storage.ts` |
| Top search over real local data | PASS (manual) | `AppShell.tsx` |
| Every visible control active or disabled with a reason | PASS by review (M1 / dataset levels explained; built-in protocol rename/delete disabled with title) | — |

## Science and claims

| Gate | Status | Evidence |
|---|---|---|
| K1 dataset | PASS under owner-approved deviation (level coding inferred); steps 1, 2, 4, 5 PASS outright | `data/ingestion-report.json`, `docs/kill-test-report.md` |
| K2 determinism (Node + Chromium + Firefox + WebKit) | PASS | `docs/evidence/k2-*.json` |
| K3 classification invariants | PASS | Vitest, kill-test JSON |
| K4 invariant / expectation (what-if σ) | PASS / PASS | kill-test JSON |
| K5 fit check | Reported (0.08 pp) | kill-test JSON |
| K6 held-out | PARTIAL: error and interpolation pass; coverage 43 % fails | kill-test JSON |
| K7 information beyond geometry | PASS (5 / 12 pairs) | kill-test JSON |
| K8 paired comparison | PASS | kill-test JSON |
| Gate decision | CONDITIONAL GO with logged K1 deviation → exploratory dataset model + what-if explorer | `docs/kill-test-report.md` |
| No invented participants, measurements, calibration or validation | PASS by review | Only the 24 anonymised study participants, as recorded offsets; calibration derived from the real archive with hash; no held-out-checked wording |
| Claims check (word-boundary, README + docs + UI) | PASS | `node tools/claims/claims-check.mjs` (Kiro's 3 historical reports listed, not edited) |
| Composite scores, gauges, “certified”, “PASS safety threshold” | Absent | `SCREEN-MAPPING.md` |

## Engineering

| Gate | Status | Evidence |
|---|---|---|
| `tsc --noEmit` | PASS | `npm run typecheck` |
| ESLint incl. no `.click()/dispatchEvent/new *Event` in engine/dom, no `Math.random` in engine | PASS | `npm run lint`; rule firing checked on probe input |
| Vitest: 22 files, 192 tests | PASS | `docs/evidence/vitest-run.txt` |
| Playwright: 51 pass, 3 skipped by design | PASS | `docs/evidence/playwright-final.txt` |
| Engine DOM-free | PASS | Kiro's `dom-free.test.ts`; engine runs in Node for the kill test |

## Security

| Gate | Status | Evidence |
|---|---|---|
| Strict CSP in production build (`script-src 'self'`, no third-party origins, `object-src 'none'`) | PASS | `vite.config.ts`; all browser tests run against the CSP build |
| No network requests to other hosts; fonts and icons bundled | PASS by review | no fetch calls in `src/` |
| Patch allow-list, selector/value validation, scoped style element | PASS | `repair.test.ts` |
| Imported evidence treated as data, size-limited, schema-checked | PASS | `evidence.test.ts`, tampered-file test |
| `npm audit` reports 6 dev-dependency advisories (from Kiro's pinned toolchain) | NOT DONE (not upgraded in this session) | `npm audit` |

## Accessibility

| Gate | Status | Evidence |
|---|---|---|
| axe on 10 routes: 0 violations (any impact) | PASS | `docs/evidence/axe-report.json` |
| Keyboard-only run + matrix arrow navigation | PASS (Chromium, Firefox); WebKit skipped (macOS-style Tab focus) | `oracle-a11y.spec.ts` |
| Reduced motion | PASS | `oracle-a11y.spec.ts` |
| 640 px width (≈ 200 % zoom at 1280): no page overflow; Bench → Run → Readout → Protocol | PASS | `oracle-a11y.spec.ts` |
| Outcome by shape + colour + text; table equivalents | PASS by review | legend, matrix, tables |
| Dialog accessible names | PASS (bug found by tests and fixed) | `ui.tsx` Modal |
| Screen-reader walkthrough with a real screen reader | NOT DONE | — |

## Visual

| Gate | Status | Evidence |
|---|---|---|
| 8 reference screens implemented as real routes with shared components | PASS | `SCREEN-MAPPING.md` |
| Screenshots of the production build at 1920×1080, 1440×900, 1280×720, 390×844 | PASS | `docs/design/actual-screenshots/` |
| Side-by-side review against the 8 PNGs | PASS (performed by Opus visually; differences listed in the mapping) | `SCREEN-MAPPING.md` |
| Same brand, palette, radii, type, controls on all routes | PASS by review | design system |
| Light theme | Implemented; not screenshot-audited | Settings |

## Demo and delivery

| Gate | Status |
|---|---|
| Demo script with honest lines, seed, timings and checklist | PASS — `docs/DEMO-VIDEO-HANDOFF.md` |
| Video recorded and uploaded | NOT DONE (needs the human) |
| Git repository, public GitHub, licence visible, `/.kiro` committed | NOT DONE — the folder is not a git repository yet |
| Static deployment URL | NOT DONE — `dist/` is ready for any static host |
| Publishing rights for `Screen App/` images | Owner must confirm before making the repo public |
| Screenshot folder size (~20 MB of PNG) | Consider pruning full-page and 1440 captures before publishing |
