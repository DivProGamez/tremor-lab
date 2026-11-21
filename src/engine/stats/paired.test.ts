import { describe, it, expect } from 'vitest'
import { runExperiment, equalIntentWeights, type ExperimentConfig } from '../experiment/experiment.js'
import { makeWhatIfSpread } from '../model/sampler.js'
import { dialogPair } from '../layouts/fixtures.js'
import { comparePair, newcombeDifference } from './paired.js'
import { buildSnapshot } from '../geometry/snapshotHash.js'
import { rectTarget } from '../layouts/fixtures.js'

const cfg = (seed: number, s = dialogPair(8)): ExperimentConfig => ({
  seed,
  trials: 3000,
  sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: 12 },
  intentWeights: equalIntentWeights(s),
  activation: 'lift',
})

describe('paired comparison (K8)', () => {
  it('identical layouts → difference exactly 0, verdict identical', () => {
    const s = dialogPair(8)
    const a = runExperiment(cfg(7), s, makeWhatIfSpread(12))
    const b = runExperiment(cfg(7), s, makeWhatIfSpread(12))
    const c = comparePair(a, b, 'cancel', 'delete')
    expect(c.paired).toBe(true)
    expect(c.difference).toBe(0)
    expect(c.interval.lower).toBe(0)
    expect(c.interval.upper).toBe(0)
    expect(c.verdict).toBe('identical')
  })
  it('a wider gap reduces Cancel→Delete with a paired interval below zero', () => {
    const before = dialogPair(4)
    const after = dialogPair(32)
    const a = runExperiment(cfg(7, before), before, makeWhatIfSpread(12))
    const b = runExperiment(cfg(7, after), after, makeWhatIfSpread(12))
    const c = comparePair(a, b, 'cancel', 'delete')
    expect(c.paired).toBe(true)
    expect(c.rateAfter).toBeLessThan(c.rateBefore)
    expect(c.interval.upper).toBeLessThan(0)
    expect(c.verdict).toBe('reduced')
    expect(c.interval.lower).toBeLessThanOrEqual(c.difference)
    expect(c.interval.upper).toBeGreaterThanOrEqual(c.difference)
  })
  it('paired interval is reproducible', () => {
    const a = runExperiment(cfg(7, dialogPair(4)), dialogPair(4), makeWhatIfSpread(12))
    const b = runExperiment(cfg(7, dialogPair(12)), dialogPair(12), makeWhatIfSpread(12))
    expect(comparePair(a, b, 'cancel', 'delete')).toEqual(comparePair(a, b, 'cancel', 'delete'))
  })
  it('a changed control set is marked not paired', () => {
    const s = dialogPair(8)
    const extra = buildSnapshot([...s.targets, rectTarget('help', 'Help', 10, 10, 40, 40, 'neutral')], 400, 240)
    const a = runExperiment(cfg(7, s), s, makeWhatIfSpread(12))
    const b = runExperiment(cfg(7, extra), extra, makeWhatIfSpread(12))
    const c = comparePair(a, b, 'cancel', 'delete')
    expect(c.paired).toBe(false)
    expect(c.notPairedReason).toMatch(/not paired/)
    expect(c.interval.method).toBe('newcombe-hybrid-score')
  })
  it('different seeds are not paired', () => {
    const s = dialogPair(8)
    const c = comparePair(runExperiment(cfg(1), s, makeWhatIfSpread(12)), runExperiment(cfg(2), s, makeWhatIfSpread(12)), 'cancel', 'delete')
    expect(c.paired).toBe(false)
  })
})

describe('Newcombe hybrid score interval', () => {
  it("matches Newcombe (1998) Table II example: 56/70 vs 48/80 → (0.0524, 0.3339)", () => {
    // Newcombe reports p1 − p2 for 56/70 and 48/80: 0.2000 with interval 0.0524 to 0.3339.
    const iv = newcombeDifference(48, 80, 56, 70)
    expect(iv.lower).toBeCloseTo(0.0524, 3)
    expect(iv.upper).toBeCloseTo(0.3339, 3)
  })
})
