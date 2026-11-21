# Opus implementation report

**Author:** Claude Opus 5.5 (Claude Code desktop), session of 2026-11-21.
**Inputs:** Fable's `planning/` (unchanged), Kiro's Spec 01 foundation, `.kiro/`, reports, and the eight approved images in `Screen App/`.
**Scope of this session:** audit, implementation, tests, browser verification, documentation. Everything listed here was written by Opus unless marked otherwise.

## 1. Audit of the inherited state (independently checked)

| Kiro claim | Opus finding | Evidence |
|---|---|---|
| 115 tests passing in 10 files | **Reproduced**: 115 / 115 passed. | `npx vitest run` before any edit |
| “TypeScript compiles cleanly under strict settings” | **Not true**: `tsc --noEmit` reported 6 errors (unused locals/params in `stats.ts`, `dom-free.test.ts`, `ingest.ts`). TypeScript was also missing from `node_modules/.bin` until `npm install` completed. | session log |
| Vitest “two environments” engine/ui | **Never active**: `test.projects` is a Vitest ≥ 3.2 key; with Vitest 2.1 it is ignored, so `npm run test:engine` found no files. | fixed with `vitest.workspace.ts` |
| RNG is xoshiro256** | The stream is deterministic, but `mul64` does not compute the low 64 bits of a 64 × 64 product (BigInt comparison failed 3/3 cases), so it is not reference xoshiro256** and has no external vectors; `atIndex` is O(n). | `mulcheck` in session; Philox replacement below |
| `npm run lint` | Could not run: ESLint 9 ignores `.eslintrc.json`; the `@typescript-eslint` install was also incomplete. | fixed with `eslint.config.js` + reinstall |
| CSP in `index.html` | Blocks the React-refresh inline preamble, so `npm run dev` could not hydrate. | moved to build-time injection |
| `npm run build` = `tsc && vite build` | `tsc` emitted JS into `dist/` (no `noEmit`). | now `tsc --noEmit && vite build` |
| K1 blocked | **Verified absent**: `data/raw/` is empty; a search of the user profile found no `phone_data.zip`. | §3 |

Kiro's tests, specs, steering, hooks, reports and engine modules are preserved. Edits to Kiro files are minimal and listed in §6.

## 2. Engine (pure, DOM-free; runs in Node and all three browsers)

| Module | Purpose |
|---|---|
| `engine/rng/philox.ts` | Philox4x32-10 counter RNG with exact `mulhi32`; random access per (seed, stream, trial, draw); exact Irwin–Hall(12) normal approximation (no `log/sin/cos`). Checked against the three Random123 known-answer vectors. |
| `engine/hash/sha256.ts` | FIPS 180-4 SHA-256 + canonical JSON (sorted keys, rejects NaN/∞). Checked against FIPS vectors and `node:crypto`. |
| `engine/geometry/snapshotHash.ts` | SHA-256 snapshot identity and builder (Kiro's djb2 `hashSnapshot` kept for compatibility). |
| `engine/model/sampler.ts` | Sampler interface; **M0** zero-noise; **W1** what-if isotropic spread (user σ, not calibrated); presets 4/8/12/16 px. |
| `engine/model/m1.ts` | M1 empirical resampler against Kiro's `CalibrationData` (participant → record → spread ratio A7 → exact quarter-turn rotation). Unit-testable, **never constructed by the app** (no calibration). |
| `engine/experiment/experiment.ts` | Config validation (seed 0…2³²−1, trials 1…20,000, σ, intent weights), common-random-number trial allocation (intent chosen over ids sorted by id, never DOM order), chunkable `runTrialRange`, SHA-256 result hash over app/engine version, sampler, snapshot hash, config and every endpoint/outcome. |
| `engine/stats/summary.ts` | Per-control hit/wrong/miss, wrong-neighbour pairs, matrix, Wilson intervals, headline pair and the required headline sentence built only from counts. |
| `engine/stats/paired.ts` | Paired comparison: pairing checks (seed, trials, model, control set, intent mix), paired-bootstrap percentile interval with Philox resampling, exact zero for identical outcomes, Newcombe hybrid-score interval when not paired. |
| `engine/wcag/wcag.ts` | SC 2.5.8 size/spacing geometry only, labelled “not a WCAG conformance verdict”; exceptions reported as not assessed. |
| `engine/repair/repair.ts` | Allow-list (`gap, margin, padding, min-width, min-height, width, height, flex-direction, order`), strict selector/value validation (no `url()`, `@import`, braces, semicolons), scoped CSS output, CSS diff, deterministic candidate grid, geometric change, ranking by smallest sufficient change. |
| `engine/evidence/evidence.ts` | Evidence file build/serialise, strict schema parsing of untrusted JSON, replay with hash comparison and readable differences. |
| `engine/layouts/fixtures.ts` | DOM-free fixtures mirroring the specimens, for the kill test and sweeps. |

## 3. Data gate K1 and ingestion

**Update (later the same day):** at the user's request Opus located the file on the Strathclyde record; the automated download hit a Cloudflare human check, which Opus did not attempt to bypass; the user downloaded it. Ingestion of the real archive passed the schema (with unit-suffix aliases), row-count (14,688) and Miss (100.00 %) checks and stopped at level encoding. Details: `docs/kill-test-report.md` § K1.

**Deviation and empirical run:** the owner approved the inferred level coding as a logged deviation. Opus then built `tools/ingest/calibrate.ts` → `data/calibration.json`, the calibration registry (`engine/model/calibrationRegistry.ts`), participant bootstrap (`engine/stats/bootstrap.ts`), M1 in the app (default model, four stimulation levels, participant interval first), and the empirical kill test (`tools/killtest/empirical.ts`). Result: CONDITIONAL GO.

Original note:

The archive is absent, so K1 is **BLOCKED** and the product follows the pre-registered *NO-GO, calibration only* path: a transparent what-if spread explorer. `tools/ingest/ingest.ts` (Kiro scaffold) was completed so a human can run it the moment the archive is placed: central-directory ZIP reader with deflate, sd1 parsing (tab or comma), schema mismatch report, condition inventory, level decoding **only when unambiguous** (never guessed), row reconciliation against 14,688, Miss recomputation, per-level ingestion check, and a JSON report that holds aggregates only. It is tested on a synthetic in-memory archive that is labelled as synthetic. No study numbers were invented anywhere.

## 4. DOM layer

`dom/extract.ts` (real `getBoundingClientRect`, border-radius → rect/rounded/circle, z-order, rotation/skew flag, occlusion via `elementFromPoint`, 1/64 px quantisation), `dom/hittest.ts` (read-only oracle), `dom/patch.ts` (one scoped `<style>` per instance, apply/rollback), `dom/inputMonitor.ts` (passive capture-phase counters). ESLint forbids `.click()`, `dispatchEvent` and event construction in `engine/` and `dom/`; Playwright asserts zero input events during runs.

## 5. Application (8 reference screens + 3 supporting routes)

Routes: `#/splash` (AM-1), `#/workspaces` (AM-2), `#/home` (AM-3), `#/experiment` (AM-4), `#/scan` (AM-5), `#/repair` (AM-6), `#/sessions` + `#/protocols` (AM-7), `#/settings` (AM-8), plus `#/analysis` and `#/evidence` (replacing “Participants”). Mapping and every forced deviation: `docs/design/SCREEN-MAPPING.md`. Design tokens, logo construction and component states: `docs/design/TREMOR-LAB-DESIGN-SYSTEM.md`.

Four inert specimens with fixed CSS px geometry (font-independent, identical snapshot hashes across engines): Delete-account action sheet, icon toolbar (32 px icons, flagged extrapolated), list rows with trailing Delete, phone settings panel. Hidden `base` and `probe` instances provide the canonical baseline and candidate evaluation; visible instances are cross-checked by hash.

## 6. Edits to Kiro-authored files (complete list)

| File | Change | Why |
|---|---|---|
| `src/engine/stats/stats.ts` | parameter `intendedId` → `_intendedId` with comment | tsc `noUnusedParameters` error |
| `tests/engine/dom-free.test.ts` | added `void pairedComparison` with comment | tsc `noUnusedLocals` error |
| `src/engine/index.ts` | appended exports for new modules (existing exports untouched) | public API |
| `tools/ingest/ingest.ts` | completed per Kiro's handoff (types and blocked-path messages kept) | K1 pipeline |
| `src/ui/App.tsx` | replaced; Kiro's original preserved verbatim as `src/ui/legacy/KiroAppShell.tsx` | real app |
| `src/main.tsx` | font and stylesheet imports | self-hosted fonts |
| `index.html` | CSP meta moved to build-time plugin; description meta | dev server could not run |
| `vite.config.ts` | CSP plugin, `assetsInlineLimit: 0` | CSP-compatible fonts |
| `playwright.config.ts` | production preview server, reporters, viewport | real browser tests |
| `package.json` | scripts (`build` no-emit, `preview`, `lint`, `claims`, `killtest`, `test:e2e`, `screenshots`, `verify`), deps | working toolchain |

Kiro's `.eslintrc.json`, `vitest.config.ts`, `tokens.css`, specs, steering and hooks are unchanged. `vitest.workspace.ts` and `eslint.config.js` are new files that make Kiro's intended configuration effective.

## 7. Verification

See `docs/FINAL-AUDIT.md` for gate-by-gate status with commands and evidence paths, and `docs/kill-test-report.md` for K1–K8.

## 8. What Opus did not do

- Did not pass the Cloudflare human check on the dataset host (the user downloaded the archive).
- Did not deploy, create a GitHub repository, push, or record the video.
- Did not run tests on real touch hardware or with any people.
