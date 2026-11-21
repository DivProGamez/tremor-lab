# Kill Test Status

**Date:** 2026-11-21  
**Session:** Kiro (Spec 1 foundation)  
**Overall gate decision:** NOT YET — K1 blocked; K4–K7 not run

---

## Gate status per criterion

| Gate | Status | Evidence |
|------|--------|----------|
| **K1** Dataset | 🔴 **BLOCKED** | `data/raw/phone_data.zip` absent. Ingestion tool exists but cannot run. Schema validation tested on mock TSV (7 unit tests pass). No calibration data. |
| **K2** Reproducibility (Node) | 🟡 **PARTIAL PASS** | Determinism: ✓ unit + property tests. Prefix property: ✓ unit + property tests. Stream independence: ✓. Cross-browser engine equality: NOT RUN (deferred to Spec 2 Playwright). Known-answer vectors: not committed (array empty). |
| **K3** Classification | 🟢 **PASS** | All invariants green: partition (every endpoint = exactly one outcome), isolated target (no wrong-target), M0 interior aim (always hit), translation invariance, z-order, occlusion, rounded corners. 15 unit tests + 4 property tests. |
| **K4** Sensible behaviour | ⬜ **NOT RUN** | Requires experiment runner (not built) and M1 model (K1 blocked). |
| **K5** Consistency with evidence | ⬜ **NOT RUN** | Requires dataset (K1 blocked) and experiment runner. |
| **K6** Held-out validation | ⬜ **NOT RUN** | Requires dataset (K1 blocked) and experiment runner. |
| **K7** Information beyond WCAG | ⬜ **NOT RUN** | Requires WCAG geometry module and experiment runner. |
| **K8** Fair paired comparison | 🟡 **PARTIAL PASS** | Identical layouts → difference exactly 0: ✓ unit test + property test. Common random numbers implementation: ✓. A/A test over 200 seeds: NOT RUN (requires experiment runner). Bootstrap paired interval: NOT IMPLEMENTED. |

---

## Invariants confirmed

The following invariants from `planning/KILL-TEST.md` are confirmed with evidence:

| Invariant | Test file | Method |
|-----------|-----------|--------|
| Same seed + config → same outcomes | `rng.test.ts`, `rng.property.test.ts` | Unit + fast-check |
| Prefix: trial i identical for any N | `rng.test.ts`, `rng.property.test.ts` | Unit + fast-check |
| Every endpoint has exactly one outcome | `classify.property.test.ts` | fast-check property |
| Translating layout preserves classification | `classify.property.test.ts` | fast-check property |
| Isolated target → zero wrong-target | `classify.test.ts`, `classify.property.test.ts` | Unit + fast-check |
| M0 interior aim → always hit | `classify.test.ts`, `classify.property.test.ts` | Unit + fast-check |
| Identical layouts → paired diff exactly 0 | `stats.test.ts`, `stats.property.test.ts` | Unit + fast-check |
| Engine loads in Node without DOM | `dom-free.test.ts` | Node environment import test |

---

## Statistical expectations (K4) — NOT RUN

The following are statistical expectations (not invariants) that require the experiment runner:
- Miss rate ordered: none ≤ light ≤ medium ≤ strong
- Wrong-neighbour rate tends to fall as gap grows
- Monotonicity when target grows without gap change

---

## Empirical validation (K5, K6) — BLOCKED

K5 and K6 require:
1. `data/raw/phone_data.zip` downloaded and validated (K1)
2. Calibration data built (`tools/ingest/ingest.ts` completion)
3. M1 model implemented (`src/engine/model/m1.ts`)
4. Experiment runner built (`src/engine/experiment/experiment.ts`)
5. Hold-out split logic by participant

None of these conditions are met.

---

## K7 — Information beyond WCAG (NOT RUN)

Requires:
1. WCAG geometry check (`src/engine/wcag/wcag.ts`)
2. Experiment runner
3. 12 synthetic layout pairs

---

## Final gate decision

**Current decision: CONDITIONAL — cannot determine GO/CONDITIONAL GO/NO-GO**

The concept is NOT invalidated. K3 invariants pass cleanly, which means the core classification logic is correct. K2 Node-side determinism passes.

The gate is blocked on K1 (dataset). Once K1 passes:
- If K6 passes: **GO** (full MVP, "held-out checked" wording permitted)
- If K6 partly fails: **CONDITIONAL GO** (measured widths only, stronger caveats)
- If K1 fails (levels undecodable): **NO-GO, calibration only** (what-if MVP)
- If K3 were to fail: **NO-GO, concept** — but K3 currently passes

---

## Limitations the report must state (from KILL-TEST.md)

When the kill-test report is eventually written, it must include:

> Induced tremor in adults without a tremor condition; one phone; isolated circular targets; three widths; touch only; aim-point, rectangle and crowding assumptions untested; thresholds chosen by judgement.

---

## Thresholds unchanged from planning

All numeric thresholds in `planning/KILL-TEST.md` are unchanged:
- Miss agreement ≥ 99%
- Per-level error rates within ±1.0 pp of 3.9/6.6/12.3/19.2%
- K6 error ≤ B0 and ≤ B1 + 1.5 pp
- Leave-one-width-out error ≤ 5 pp
- A/A test: 95% interval excludes 0 in ≤ ~10% of 200 seed pairs

No thresholds have been seen against data, so none have been changed.
