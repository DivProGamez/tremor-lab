---
inclusion: always
---

# Product steering

**Tremor Lab** is a browser-only laboratory that estimates how often touch input recorded under induced tremor would miss a control or land on the wrong neighbour, then proposes a small CSS repair and reruns the same seeded experiment to measure the difference.

It is **not** a clinical diagnosis tool, a Parkinson's simulator, or a WCAG conformance certifier.

## MVP scope

- One controlled playground with three built-in specimens: Confirm/Cancel dialog, icon toolbar, list row with Delete.
- Four study conditions mapped to 0/15/19/23 mA stimulation levels.
- Seeded run with endpoint overlay, confusion matrix, and uncertainty intervals.
- Rule-based CSS repair from an allow-list; reversible preview and rollback.
- Paired before/after comparison with common random numbers.
- JSON + printable evidence export; seed + geometry + model hash reproduce every number.
- Always-visible assumptions panel stating what has and has not been validated.

## Excluded from scope

- Arbitrary website inspection / bookmarklet / extension (optional stretch only).
- Desktop mouse or stylus simulation.
- Clinical populations, severity scales, or prevalence claims.
- WCAG conformance verdicts (geometry check only, labelled as such).
- Runtime LLM, backend, accounts, or telemetry.
- Sensor (accelerometer/gyroscope) modelling or the paper's ML correction.
- Any composite "risk score" or gauge.

## Competition context

Kiroween 2026 — Frankenstein category. Deadline 2026-12-04 14:00 Pacific.
Planning documents in `planning/` were written by Claude Fable 5.2 and are the project source of truth.
