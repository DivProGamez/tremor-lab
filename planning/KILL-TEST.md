# Kill Test

Run before any UI exists. Node + Vitest only. Budget: one working day. Output: `docs/kill-test-report.md` plus machine-readable results.

All numeric thresholds below are **pre-registered planner choices**, not derived from data. Change one only before looking at held-out results, with a reason in the build log.

## Three kinds of criteria (never mix them)

- **Invariant**: must hold exactly; one counterexample is a bug.
- **Statistical expectation**: should hold within sampling error; an exception triggers investigation, not automatic failure.
- **Empirical validation**: compared against held-out human data; can legitimately fail.

## Candidate models

- **M0 Zero-noise**: endpoint equals aim point (test fixture).
- **M1 Empirical resampler**: draw recorded offsets, rotated into the movement frame, from the matching level and nearest width; scale by interpolated spread for other widths.
- **M2 Parametric**: bivariate normal per level with width-dependent covariance.

Prefer M1 unless M2 is clearly better on hold-out. Welford's correction is excluded.

## K1 — Does the dataset support the model?

1. Human downloads `phone_data.zip` manually to `data/raw/`; record SHA-256.
2. Inventory files; assert sd1 columns against the documented schema; report every mismatch.
3. Determine how stimulation level is encoded. If it cannot be determined, per-level calibration is NO-GO.
4. Reconcile row count with the published 14,688 (excluded participants and repeated sequences explained).
5. Recompute `Miss` from geometry (`|Select − Target| > W/2`); agreement ≥ 99%.
6. Recompute per-level error rate; within ±1.0 percentage point of 3.9 / 6.6 / 12.3 / 19.2.

Step 6 is an **ingestion check only**. Those four numbers are never used to tune a model or cited as validation.

## K2 — Reproducibility (invariant)

- Same seed and config → byte-identical endpoints and result hash, across two runs and across Node, Chromium, Firefox and WebKit.
- Prefix property: trial *i* is identical whether N is 1,000 or 10,000.
- Different seeds produce different streams.
- Sampling uses only exactly-specified arithmetic (no `Math.random`, no engine-dependent `sin`/`log` in the draw path).

## K3 — Classification (invariant)

- Hand-computed fixtures: inside, edge, rounded corner, gap, overlap with z-order, outside everything.
- Every endpoint is exactly one of hit / wrong-target / miss; counts sum to N.
- Translating the whole layout leaves outcomes unchanged.
- An isolated target yields zero wrong-target events.
- M0 gives 100% hits when the aim point is inside the target.

## K4 — Sensible behaviour on controlled layouts

Sweeps: isolated circle across supported widths at each level; two targets across a gap sweep; size sweep.

- **Invariant** (same draws, spread held fixed): if a target's hit region becomes a superset and no other region changes, its hits never decrease.
- **Expectation**: miss rate ordered none ≤ light ≤ medium ≤ strong; wrong-neighbour rate tends to fall as the gap grows between side-by-side convex targets.
- **Explicitly not required**: monotonicity when enlarging a target shrinks a gap or creates overlap, when spread depends on width, or when a patch reorders controls.

## K5 — Consistency with the evidence (non-independent)

Simulate the study's own geometry with a model built on all participants; compare predicted and observed miss rate in the 12 level × width cells. Report offset bias, anisotropy along the movement axis, and whether amplitude matters. This is a fit check and is labelled as such.

## K6 — Held-out validation (empirical)

- Grouped 6-fold split **by participant** (4 per fold). Nothing from a held-out participant touches the model.
- Predict each held-out fold's miss rate per level × width cell.
- Baselines: **B0** global training miss rate; **B1** training cell lookup table.
- Distribution check: predicted versus observed fraction of endpoints inside radii 0.25 W, 0.5 W, 0.75 W.
- **Leave-one-width-out**: build on 89 and 213 px, predict 133 px.
- Report mean absolute error in percentage points and coverage of 90% participant-bootstrap intervals.

## K7 — Information beyond WCAG geometry

Battery of about 12 synthetic layout pairs. For each, compute the SC 2.5.8 size/spacing result and the simulated confusion matrix.

- Pass: at least 3 pairs where both layouts satisfy the geometry check yet wrong-activation rates differ with non-overlapping 95% participant-bootstrap intervals.
- Also show one undersized but isolated target (miss risk, no wrong-target risk).

Caveat to print in the report: this shows additional *information*, not additional *validity*. The dataset has no ground truth for wrong-target rates.

## K8 — Fair paired comparison

- Common random numbers: trial *i* uses the same intended control, the same virtual participant and the same standardised draw in both layouts.
- Identical layouts → difference exactly 0 (invariant).
- A/A test over 200 seed pairs: 95% interval excludes 0 in no more than ~10% (expectation).
- Report both absolute rates and the paired difference with a paired-bootstrap interval.
- If a patch adds or removes controls, the comparison is marked "not paired".

## Uncertainty policy

Report two intervals and never merge them silently: **Monte Carlo** (shrinks with N) and **participant bootstrap** (does not). The UI leads with the participant interval; otherwise a large N manufactures false precision.

## Gates

| Outcome | Condition | Consequence |
|---|---|---|
| **GO** | K1–K3, K8 pass; K6 error ≤ B0 and ≤ B1 + 1.5 pp; leave-one-width-out error ≤ 5 pp; K7 passes | Full MVP. May say "drawn from induced-tremor data, checked on held-out participants, within 34–82 CSS px" |
| **CONDITIONAL GO** | K1–K3, K8 pass; K6 partly fails (interpolation, coverage, or worse than B1) | Exploratory MVP: measured widths only or nearest-bin, stronger caveats, no "checked" wording |
| **NO-GO, calibration only** | No per-trial coordinates, levels undecodable, or data unobtainable | Smaller MVP: transparent what-if spread explorer with geometry and paired comparison; published aggregates shown as context only. Concept survives |
| **NO-GO, concept** | K2, K3 or K8 cannot be made to pass, or K7 shows no difference among geometry-passing layouts beyond uncertainty | Stop. The tool adds nothing over a target-size checker |

## Limitations the report must state

Induced tremor in adults without a tremor condition; one phone; isolated circular targets; three widths; touch only; aim-point, rectangle and crowding assumptions untested; thresholds chosen by judgement.
