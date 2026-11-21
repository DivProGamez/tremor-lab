# Tremor Lab — Project Vision

Kiroween 2026 · Frankenstein category · planned 2026-11-13 · deadline 2026-12-04 14:00 Pacific

## Product

A browser-only laboratory that estimates, for a real rendered interface, how often touch input recorded under **induced tremor** would miss a control or land on the wrong neighbour. It then proposes a small CSS change, applies it in a reversible preview, and reruns the *identical seeded experiment* to measure the difference.

Pitch line: *"A checker tells you the button is 24 px. Tremor Lab estimates how often Cancel becomes Delete, shows its assumptions, and re-measures after the fix."*

## Target users

- Front-end developers and designers reviewing irreversible actions (delete, pay, send).
- Accessibility specialists who need a quantitative argument beyond pass/fail.
- Educators teaching motor accessibility with inspectable evidence.

Not for clinicians, and not a compliance sign-off tool.

## Innovation (honest version)

Tremor simulators already exist (Funkify, CBrowser). The contribution is the combination:

1. Endpoint scatter drawn from a **published, licensed dataset** rather than an invented jitter.
2. **Wrong-neighbour confusion matrix**: intended control → activated control.
3. **Consequence tags**: findings read "attempts on Cancel that activate Delete", not a score.
4. **Paired before/after** with common random numbers and stated uncertainty.
5. **Reversible CSS repair** verified by rerunning the experiment.
6. **Replayable evidence file**: seed + geometry + model hash reproduce the numbers.

Unproven until the kill test passes: that the model predicts held-out participants, and that isolated-target data transfers to crowded layouts. See `SCIENCE-AND-PRIOR-ART.md`.

## MVP

- One controlled playground with three built-in specimens: Confirm/Cancel dialog, icon toolbar, list row with trailing Delete.
- Four study conditions (none / light / medium / strong induced stimulation).
- Seeded run, endpoint overlay, confusion matrix, intervals.
- Rule-based repair proposals from an allow-list of CSS properties; preview, rollback.
- Paired comparison and JSON + printable evidence export.
- Always-visible assumptions and supported-range indicator.

## Excluded

- Arbitrary website inspection, bookmarklet, extension (optional stretch; needs its own feasibility check).
- Desktop mouse simulation, clinical populations, severity scales, prevalence claims.
- WCAG conformance verdicts (only a labelled geometry check for comparison).
- Runtime LLM, backend, accounts, telemetry.
- Sensor (accelerometer/gyroscope) modelling and the paper's ML correction.
- Any composite "risk score" or gauge.

## Category fit: Frankenstein

Five parts that rarely share a body, stitched into one pipeline:

| Part | Source discipline |
|---|---|
| ISO 9241-411 pointing-task data | Experimental psychophysics |
| Seeded Monte Carlo, bootstrap intervals | Statistics |
| Real layout geometry and hit testing | Browser engine |
| Target-size geometry check | Accessibility standards |
| Scoped, reversible stylesheet patches | CSS engineering |

The lab aesthetic comes from the category; no horror decoration is needed.

## Demo storyboard (video under 3 minutes)

| Time | Beat |
|---|---|
| 0:00–0:15 | "Delete account?" dialog. Cancel and Delete side by side. The size check is satisfied. |
| 0:15–0:45 | Run, strong condition, fixed seed. Endpoints accumulate on the real buttons. Readout: intended Cancel → activated Delete, with interval. |
| 0:45–1:10 | Evidence drawer: dataset, model, assumptions, supported range. |
| 1:10–1:50 | Propose repair → CSS diff → apply preview → rerun same seed → paired difference. |
| 1:50–2:10 | Roll back (geometry hash returns to baseline). Export report; replay reproduces the hash. |
| 2:10–2:50 | How Kiro built it: specs, kill test first, hooks, property tests. What the tool does not claim. |

## Submission constraints (verified from the official rules)

- Working app URL, public GitHub repo with a visible open-source licence, `/.kiro` at repo root and not git-ignored.
- YouTube video under 3 minutes; written explanation of Kiro usage.
- Project must be new since 2026-10-30; other pre-existing work must be disclosed.
- Third-party data must be used under its licence (dataset is CC BY 4.0: attribute it).
- A second submission by the same entrant must be substantially different from the first.
