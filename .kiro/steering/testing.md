---
inclusion: fileMatch
fileMatchPattern: "**/*.test.ts"
---

# Testing steering

## Three kinds of criteria — never mix them

| Kind | Description | Failure means |
|------|-------------|---------------|
| **Invariant** | Must hold exactly; one counterexample is a bug | Fix the code |
| **Statistical expectation** | Should hold within sampling error | Investigate; do not automatically fail or weaken the test |
| **Empirical validation** | Compared against held-out human data | Can legitimately fail; adjust the model, not the test |

## When to use fast-check

Use fast-check for **invariants** that must hold for all valid inputs:
- Partition: hit + wrong-target + miss counts sum to N
- Determinism: same (seed, config) → same hash
- Translation invariance: shifting layout preserves all outcomes
- Isolated target: no wrong-target outcomes
- Zero-noise interior aim: always hits
- Interval containment: interval always contains point estimate
- Paired zero difference: identical before/after → difference = 0
- Apply then rollback: snapshot hash returns to baseline

Do **not** use fast-check for statistical expectations (they can fail by chance).

## Writing invariant tests

- Provide explicit known-answer fixtures for numeric outputs (RNG, Wilson interval).
- Document the edge convention being tested (closed left/top, open right/bottom).
- If a test fails, do not change the invariant or weaken the assertion. Fix the production code.
- If you cannot fix it without changing the invariant, escalate and log in `docs/BUILD_LOG.md`.

## Writing property tests

```ts
import { fc } from '@fast-check/vitest'
// Always label what the invariant is in the description string.
it.prop([arbitraryLayout, arbitraryEndpoint])('partition invariant', (layout, endpoint) => {
  // ...
})
```

## Engine tests (node environment)

Engine tests run in Vitest's `node` environment (no jsdom). This is the K2/K3/K8 battery.
Import only from `src/engine/**` and `tests/engine/fixtures/**`.

## What tests must NOT do

- Do not generate fake participant records or fake endpoint observations.
- Do not use the study's aggregate error rates (3.9 / 6.6 / 12.3 / 19.2%) as expected values in a unit test. Those are the study's aggregate results; they are not a target the model is trained to reproduce.
- Do not suppress a failing invariant test with `.skip` or a weakened assertion.
- Do not mark a test as passing if the production module it covers does not exist yet.
- Do not claim cross-browser equality in a test that only ran in one engine.

## Test file placement

- Co-located unit tests: `src/engine/rng/rng.test.ts`, etc.
- Property tests: `tests/engine/*.property.test.ts`
- Fixtures: `tests/engine/fixtures/`
- Playwright integration tests: `tests/playwright/` (Spec 2+)
