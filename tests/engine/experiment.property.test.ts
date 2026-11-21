/**
 * Property tests for the experiment pipeline (Opus). Invariants only — one
 * counterexample is a bug (planning/KILL-TEST.md).
 */
import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { runExperiment, equalIntentWeights, type ExperimentConfig } from '../../src/engine/experiment/experiment.js'
import { makeWhatIfSpread } from '../../src/engine/model/sampler.js'
import { summarize } from '../../src/engine/stats/summary.js'
import { comparePair } from '../../src/engine/stats/paired.js'
import { buildSnapshot } from '../../src/engine/geometry/snapshotHash.js'
import { rectTarget } from '../../src/engine/layouts/fixtures.js'
import { buildEvidence, parseEvidence, replayEvidence, serializeEvidence } from '../../src/engine/evidence/evidence.js'

const layoutArb = fc
  .array(
    fc.record({
      x: fc.integer({ min: 0, max: 300 }),
      y: fc.integer({ min: 0, max: 300 }),
      w: fc.integer({ min: 8, max: 120 }),
      h: fc.integer({ min: 8, max: 120 }),
    }),
    { minLength: 1, maxLength: 5 },
  )
  .map(rs => buildSnapshot(rs.map((r, i) => rectTarget(`t${i}`, `T${i}`, r.x, r.y, r.w, r.h, i === 0 ? 'safe' : 'destructive', 0, i)), 500, 500))

const config = (s: ReturnType<typeof buildSnapshot>, seed: number, trials: number, sigma: number): ExperimentConfig => ({
  seed,
  trials,
  sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: sigma },
  intentWeights: equalIntentWeights(s),
  activation: 'lift',
})

describe('pipeline invariants', () => {
  it('partition, rates in [0,1], intervals contain the point estimate', () => {
    fc.assert(
      fc.property(layoutArb, fc.integer({ min: 0, max: 0xffffffff }), fc.integer({ min: 1, max: 300 }), fc.integer({ min: 1, max: 40 }), (s, seed, n, sigma) => {
        const r = runExperiment(config(s, seed, n, sigma), s, makeWhatIfSpread(sigma))
        const sum = summarize(r, s)
        expect(sum.totals.hit + sum.totals.wrong + sum.totals.miss).toBe(n)
        for (const c of sum.controls) {
          for (const q of [c.hit, c.wrong, c.miss]) {
            expect(q.rate).toBeGreaterThanOrEqual(0)
            expect(q.rate).toBeLessThanOrEqual(1)
            expect(q.interval.lower).toBeLessThanOrEqual(q.rate + 1e-12)
            expect(q.interval.upper).toBeGreaterThanOrEqual(q.rate - 1e-12)
          }
        }
      }),
      { numRuns: 60 },
    )
  })

  it('determinism: same config twice gives the same hash', () => {
    fc.assert(
      fc.property(layoutArb, fc.integer({ min: 0, max: 0xffffffff }), (s, seed) => {
        const a = runExperiment(config(s, seed, 100, 10), s, makeWhatIfSpread(10))
        const b = runExperiment(config(s, seed, 100, 10), s, makeWhatIfSpread(10))
        expect(a.resultHash).toBe(b.resultHash)
      }),
      { numRuns: 40 },
    )
  })

  it('identical before/after layouts give a paired difference of exactly zero', () => {
    fc.assert(
      fc.property(layoutArb, fc.integer({ min: 0, max: 0xffffffff }), (s, seed) => {
        const a = runExperiment(config(s, seed, 200, 14), s, makeWhatIfSpread(14))
        const b = runExperiment(config(s, seed, 200, 14), s, makeWhatIfSpread(14))
        const ids = a.targetIds
        const c = comparePair(a, b, ids[0]!, ids[ids.length - 1]!)
        expect(c.difference).toBe(0)
        expect(c.verdict).toBe('identical')
      }),
      { numRuns: 40 },
    )
  })

  it('superset hit region with fixed draws never lowers hits (K4 invariant)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffffff }), fc.integer({ min: 0, max: 20 }), (seed, grow) => {
        // Grow target A's region symmetrically (centre fixed → same aim point); B unchanged and far away.
        const small = buildSnapshot([rectTarget('a', 'A', 100, 100, 40, 40), rectTarget('b', 'B', 400, 100, 40, 40)], 600, 300)
        const big = buildSnapshot([rectTarget('a', 'A', 100 - grow, 100 - grow, 40 + 2 * grow, 40 + 2 * grow), rectTarget('b', 'B', 400, 100, 40, 40)], 600, 300)
        const cs = config(small, seed, 300, 12)
        const a = summarize(runExperiment(cs, small, makeWhatIfSpread(12)), small)
        const b = summarize(runExperiment(cs, big, makeWhatIfSpread(12)), big)
        expect(b.controls.find(c => c.id === 'a')!.hit.k).toBeGreaterThanOrEqual(a.controls.find(c => c.id === 'a')!.hit.k)
      }),
      { numRuns: 40 },
    )
  })

  it('relabelling an unrelated, non-overlapping far target leaves a pair outcome unchanged', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffffff }), fc.string({ minLength: 1, maxLength: 10 }), (seed, label) => {
        const base = [rectTarget('a', 'A', 100, 100, 44, 44, 'safe'), rectTarget('b', 'B', 150, 100, 44, 44, 'destructive')]
        const s1 = buildSnapshot([...base, rectTarget('z', 'Far', 2000, 2000, 44, 44)], 3000, 3000)
        const s2 = buildSnapshot([...base, rectTarget('z', label, 2000, 2000, 44, 44)], 3000, 3000)
        const w = { a: 1, b: 1, z: 1 }
        const c = (s: typeof s1): ExperimentConfig => ({ ...config(s, seed, 300, 10), intentWeights: w })
        const r1 = runExperiment(c(s1), s1, makeWhatIfSpread(10))
        const r2 = runExperiment(c(s2), s2, makeWhatIfSpread(10))
        expect(Array.from(r1.arrays.activated)).toEqual(Array.from(r2.arrays.activated))
      }),
      { numRuns: 30 },
    )
  })

  it('export → import → replay reproduces the result hash', () => {
    fc.assert(
      fc.property(layoutArb, fc.integer({ min: 0, max: 0xffffffff }), (s, seed) => {
        const r = runExperiment(config(s, seed, 150, 9), s, makeWhatIfSpread(9))
        const f = buildEvidence({ specimen: { id: 'x', label: 'X' }, snapshot: s, result: r, headline: '', pairs: [], createdAt: 'now' })
        const p = parseEvidence(serializeEvidence(f))
        expect(p.ok).toBe(true)
        if (p.ok) expect(replayEvidence(p.file).match).toBe(true)
      }),
      { numRuns: 25 },
    )
  })
})
