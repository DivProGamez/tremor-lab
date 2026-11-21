# Spec 01 — Scientific Kill Test and Deterministic Core

## Purpose

Establish a GO / CONDITIONAL GO / NO-GO decision on the core concept before any UI is built. All acceptance criteria below trace directly to K1–K8 in `planning/KILL-TEST.md`.

---

## Requirements

### REQ-01 — Dataset ingestion and schema validation (K1)

**Given** `data/raw/phone_data.zip` has been manually placed in the repository  
**When** the ingestion tool runs  
**Then** it produces a report at `docs/ingestion-report.md` containing:
- SHA-256 of the archive
- File inventory (all files in the zip)
- Column presence check for every documented sd1 field: Participant, Session, Block, Group, Condition, Mode, Trial, A, W, FromX, FromY, TargetX, TargetY, FingerDownX, FingerDownY, SelectX, SelectY, xDelta, FingerDownUpDelta, FingerDownUpTime, DistanceFromTargetCenter, Miss, MT, SensorT
- Stimulation-level encoding determination (what values Condition takes, how it maps to 0/15/19/23 mA)
- Row-count reconciliation against the documented 14,688 trials
- Recomputed `Miss` column agreement rate (must be ≥ 99% to pass)
- Per-level error rate comparison against 3.9 / 6.6 / 12.3 / 19.2 % (must be within ±1.0 pp to pass)

**If the archive is absent**, the tool exits with code 1, prints "K1 BLOCKED — dataset unavailable. Place phone_data.zip in data/raw/ before running.", and no calibration data is generated.

**Testable:** Schema validation code accepts a conforming mock TSV and rejects one with a missing column. This test does not require the real archive.

---

### REQ-02 — Deterministic seeded RNG (K2 — invariant)

**Given** a seed (integer) and a stream key (string)  
**When** the RNG is initialised and `nextUint32()` or `nextFloat()` is called  
**Then**:
- The same seed and stream key produce byte-identical sequences across two independent calls in the same process
- The same seed and stream key produce byte-identical sequences across Node.js and all tested browser engines
- Trial *i* of a stream with N = 10,000 is identical to trial *i* of a stream with N = 1,000 (prefix property)
- Two different stream keys from the same seed produce statistically independent sequences (χ² p > 0.01 on a 10,000-sample run)
- The implementation uses no `Math.random()` and no engine-dependent floating-point functions in the draw path

**Testable:** Known-answer vectors for specific (seed, stream, index) → value combinations are committed and verified on every run.

---

### REQ-03 — Hit classification (K3 — invariant)

**Given** a layout snapshot (a list of targets with shapes and bounds) and an endpoint (x, y)  
**When** `classify(endpoint, snapshot)` is called  
**Then**:
- The result is exactly one of: `hit(targetId)`, `wrong-target(targetId)`, or `miss`
- For every finite layout and endpoint, hit + wrong-target + miss = 1 (partition, not a count)
- An endpoint that falls within the bounds of the topmost target by z-order is a hit
- An endpoint outside all target bounds is a miss
- An endpoint inside a lower-z-order target when a higher one also covers it is classified as the higher target
- An isolated target (no other target within reach) produces no wrong-target outcomes for any endpoint

**Testable:** Hand-computed fixture suite with known expected outcomes. At least: interior hit, edge hit (closed/open convention documented), rounded corner inside, rounded corner outside, gap miss, overlap with higher-z target, isolation.

---

### REQ-04 — Trial outcomes partition (K3 / K8 — invariant)

**Given** an experiment config (seed, model, N, intent mix, layout snapshot)  
**When** the experiment runs to completion  
**Then** for every target:
- hit_count + wrong_target_count + miss_count == N_attempts_on_target
- All counts are non-negative integers
- No trial is double-counted or omitted

**Testable:** Property test with fast-check over arbitrary (but valid) configs and random layouts.

---

### REQ-05 — Translation invariance (K3 — invariant)

**Given** a layout snapshot S and its translated version S' (all targets shifted by the same vector)  
**When** both are classified against the same set of endpoints (also shifted by the same vector)  
**Then** the classification outcome for every endpoint is identical.

**Testable:** fast-check property over arbitrary layouts and translation vectors.

---

### REQ-06 — Isolated-target invariant (K3 — invariant)

**Given** a layout containing exactly one target  
**When** any endpoint is classified against it  
**Then** the outcome is `hit` or `miss`; `wrong-target` never appears.

**Testable:** fast-check property.

---

### REQ-07 — Zero-noise model accuracy (K3 / M0 — invariant)

**Given** model M0 (endpoint equals aim point)  
**When** the aim point is strictly inside a target's hit region  
**Then** the classification is always `hit`.

**Testable:** fast-check over arbitrary interior aim points and target shapes.

---

### REQ-08 — Statistical counts correctness (K8 partial — invariant)

**Given** a completed run of N trials  
**When** stats are computed  
**Then**:
- Σ hits + Σ wrong-targets + Σ misses == N (across all intended targets)
- All rates are in [0, 1]
- Wilson intervals contain their point estimate
- Bootstrap intervals are non-empty

**Testable:** Unit tests with known synthetic inputs; fast-check for interval containment.

---

### REQ-09 — Paired comparison with common random numbers (K8 — invariant)

**Given** two layout snapshots A and B run with the same experiment config  
**When** the paired comparison is computed  
**Then**:
- If A and B are identical, the paired difference is exactly 0 for every trial
- Each trial uses the same intended target, the same virtual participant index, and the same standardised draw

**Testable:** fast-check property: identical before/after → zero difference.

---

### REQ-10 — Engine is DOM-free

**Given** the `src/engine/**` modules  
**When** imported in a plain Node.js process without any browser globals  
**Then** they load and execute without error.

**Testable:** A test file that imports from `src/engine/index.ts` in Vitest's node environment (no jsdom, no happy-dom).

---

### REQ-11 — Ingestion module interface

**Given** a file path to a zip archive  
**When** `ingestDataset(path)` is called  
**Then** it returns a typed `IngestionResult` that is either:
- `{ ok: true, report: IngestionReport }` — schema valid, stats computed
- `{ ok: false, errors: string[] }` — with at least one human-readable error message

No silent defaults; no fabricated records.

**Testable:** Unit test with a minimal conforming mock TSV inside a zip; unit test with a TSV missing a required column.

---

## Non-requirements for this spec

- Full UI rendering
- Empirical model M1 or M2 calibration (requires the dataset)
- K5 / K6 held-out validation (requires the dataset)
- K7 WCAG-comparison battery (separate spec)
- Repair search
- Playwright browser tests
- Cross-browser engine equality (K2 browser half; deferred to Spec 2)
