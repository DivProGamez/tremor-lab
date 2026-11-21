---
inclusion: always
---

# Technical steering

## Stack

TypeScript strict · React · Vite · Vitest · fast-check · Playwright. Static hosting only. No backend, no runtime LLM, no analytics. Fonts self-hosted.

## Layer dependency rule

```
engine (pure) ← dom (reads browser) ← ui (React)
```

- `src/engine/**` must import nothing from the DOM, `window`, `document`, or Node built-ins unavailable in a browser.
- The engine must run identically in Node.js (Vitest node environment) and in any browser.
- `tools/ingest/**` runs at build time under Node only; it must never be imported by browser code.

## Determinism rules

- RNG uses a seeded, counter-based algorithm (xoshiro256** or equivalent).
- No `Math.random()` anywhere in `src/engine/**`. Enforced by ESLint rule.
- No engine-dependent floating-point functions (`Math.sin`, `Math.log`, etc.) in the draw path.
- All intermediate values in the RNG are 32-bit integers; use `Math.imul` for multiplication.
- Counter mode gives the prefix property: trial *i* is identical whether N is 1,000 or 10,000.

## No synthesized browser input

- `src/engine/**` and `src/dom/**` contain no `.click()`, `dispatchEvent`, or pointer/touch event construction.
- Specimen controls are inert mock handlers; no network or storage effects.
- Enforced by: ESLint rule and a Playwright test that records zero input events on the specimen during a run.

## CSS patch allow-list

Patches may only set these properties: `gap`, `margin`, `padding`, `min-width`, `min-height`, `width`, `height`, `flex-direction`, `order`. No `url()`, no `@import`, no `<script>`. Patches go into one dedicated `<style>` element scoped to the specimen container.

## Reproducibility

- Result hash = SHA-256 of (app version, calibration hash, snapshot hash, config, outcomes).
- Export contains everything needed to replay; import reruns and reports whether the hash matches.
- Rollback is verified by comparing the snapshot hash with the baseline.

## TypeScript config

- `strict: true`, `noImplicitAny: true`, `strictNullChecks: true`.
- Target: `ES2022`. Module: `ESNext`.
- Path aliases: `@engine/*` → `src/engine/*`, `@dom/*` → `src/dom/*`.
