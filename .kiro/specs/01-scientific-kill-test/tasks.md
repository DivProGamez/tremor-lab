# Spec 01 — Tasks

Tasks are ordered. Complete each before starting the next. Mark status as you go: [ ] todo · [x] done · [!] blocked.

---

## Task 1 — Project infrastructure

**Status:** [x] done (Kiro session 2026-11-21)

- [x] `package.json` with TypeScript strict, Vite, Vitest, fast-check, Playwright config
- [x] `tsconfig.json` strict mode, `noImplicitAny`, `strictNullChecks`
- [x] `vitest.config.ts` with two environments: `node` (engine) and `jsdom` (ui)
- [x] `.gitignore` including `data/raw/`, `node_modules/`, `dist/`
- [x] `LICENSE` (MIT)
- [x] ESLint rule banning `Math.random` in `src/engine/**`

---

## Task 2 — Dataset gate (K1)

**Status:** [!] BLOCKED — `data/raw/phone_data.zip` not present

**To unblock:** Download from https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679
and place at `data/raw/phone_data.zip`. Then run `npx tsx tools/ingest/ingest.ts`.

- [ ] Run ingestion tool on real archive
- [ ] Verify SHA-256 matches download record
- [ ] Confirm sd1 column schema
- [ ] Determine Condition encoding
- [ ] Reconcile row count
- [ ] Recompute Miss column (≥ 99% agreement)
- [ ] Recompute per-level error rates (within ±1 pp of 3.9/6.6/12.3/19.2)
- [ ] Commit `docs/ingestion-report.md`
- [ ] Record SHA-256 in `docs/BUILD_LOG.md`

Ingestion module scaffold is in `tools/ingest/`; it returns `{ ok: false, errors: ["K1 BLOCKED..."] }` until the archive is present.

---

## Task 3 — RNG module (K2 invariants)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `src/engine/rng/rng.ts`
- [x] Known-answer fixture vectors
- [x] Unit tests: known answers, prefix property, stream independence
- [x] Property test: same seed + stream → identical sequence
- [x] Verify no `Math.random` appears in engine source (lint rule)

---

## Task 4 — Geometry module (K3 shape invariants)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `src/engine/geometry/types.ts`
- [x] Implement `src/engine/geometry/containment.ts` with documented edge convention
- [x] Implement `src/engine/geometry/snapshot.ts`
- [x] Fixture suite covering all shape kinds and edge cases
- [x] Unit tests against fixtures
- [x] Property test: translation invariance
- [x] Property test: containment result unchanged by translation

---

## Task 5 — Classification module (K3 invariants)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `src/engine/classify/classify.ts`
- [x] Unit tests against hand-computed fixture suite
- [x] Property test: partition (every endpoint has exactly one outcome)
- [x] Property test: isolated target → no wrong-target
- [x] Property test: M0 interior aim → always hit

---

## Task 6 — Model M0 and interface (K3)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `src/engine/model/interface.ts`
- [x] Implement `src/engine/model/m0.ts`
- [x] Stub `src/engine/model/m1-interface.ts` (types only, no calibration)
- [x] Unit test: M0 sample always returns aim point

---

## Task 7 — Stats module (K8 partial)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `src/engine/stats/stats.ts`
- [x] Wilson interval unit tests against published reference values
- [x] Unit test: sum of counts equals N
- [x] Unit test: rates in [0, 1]
- [x] Property test: interval contains point estimate

---

## Task 8 — Paired comparison (K8 invariants)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement paired difference logic
- [x] Property test: identical layouts → difference exactly 0

---

## Task 9 — DOM-free verification

**Status:** [x] done (Kiro session 2026-11-21)

- [x] `tests/engine/dom-free.test.ts` imports full engine in node environment and asserts no globals referenced

---

## Task 10 — Ingestion scaffold (K1 preparation)

**Status:** [x] done (Kiro session 2026-11-21)

- [x] Implement `tools/ingest/schema.ts` (SD1_COLUMNS constant)
- [x] Implement `tools/ingest/ingest.ts` (blocked path returns error; schema-check path)
- [x] Unit test: conforming mock → `{ ok: true }`
- [x] Unit test: missing column → `{ ok: false, errors: [...] }`

---

## Task 11 — App shell

**Status:** [x] done (Kiro session 2026-11-21)

- [x] `src/main.tsx` entry point
- [x] `src/App.tsx` minimal shell with zone placeholders
- [x] `index.html`
- [x] CSS tokens (graphite surface, phosphor accent, measurement-grid) — tokens only, no visual polish

---

## Deferred to Spec 2+

- Experiment runner (`engine/experiment`)
- DOM extraction (`dom/extract`)
- Hit-test oracle (`dom/hittest`)
- CSS patch and rollback (`dom/patch`)
- Full UI components
- Repair search
- Playwright tests
- K5, K6, K7 — require dataset or browser
