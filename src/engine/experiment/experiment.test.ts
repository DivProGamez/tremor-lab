import { describe, it, expect } from 'vitest'
import {
  runExperiment,
  validateConfig,
  equalIntentWeights,
  OUTCOME_HIT,
  type ExperimentConfig,
} from './experiment.js'
import { makeWhatIfSpread, ZERO_NOISE } from '../model/sampler.js'
import { dialogPair, isolatedCircle, twoSquares } from '../layouts/fixtures.js'
import { summarize, headlinePair, headlineSentence } from '../stats/summary.js'
import { translateSnapshot } from '../geometry/snapshot.js'
import { buildSnapshot } from '../geometry/snapshotHash.js'

const cfg = (snapshot = dialogPair(8), over: Partial<ExperimentConfig> = {}): ExperimentConfig => ({
  seed: 20261204,
  trials: 2000,
  sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: 12 },
  intentWeights: equalIntentWeights(snapshot),
  activation: 'lift',
  ...over,
})

describe('experiment runner (K2 determinism)', () => {
  it('same seed and config → identical result hash and endpoints', () => {
    const s = dialogPair(8)
    const a = runExperiment(cfg(s), s, makeWhatIfSpread(12))
    const b = runExperiment(cfg(s), s, makeWhatIfSpread(12))
    expect(a.resultHash).toBe(b.resultHash)
    expect(Array.from(a.arrays.ex)).toEqual(Array.from(b.arrays.ex))
  })
  it('prefix property: trial i is identical for N = 500 and N = 2000', () => {
    const s = dialogPair(8)
    const small = runExperiment(cfg(s, { trials: 500 }), s, makeWhatIfSpread(12))
    const big = runExperiment(cfg(s, { trials: 2000 }), s, makeWhatIfSpread(12))
    for (let i = 0; i < 500; i++) {
      expect(big.arrays.ex[i]).toBe(small.arrays.ex[i])
      expect(big.arrays.ey[i]).toBe(small.arrays.ey[i])
      expect(big.arrays.activated[i]).toBe(small.arrays.activated[i])
    }
  })
  it('different seeds produce different results', () => {
    const s = dialogPair(8)
    const a = runExperiment(cfg(s, { seed: 1 }), s, makeWhatIfSpread(12))
    const b = runExperiment(cfg(s, { seed: 2 }), s, makeWhatIfSpread(12))
    expect(a.resultHash).not.toBe(b.resultHash)
  })
  it('golden hash for the K2 fixture is stable (regression guard)', () => {
    const s = dialogPair(8)
    const r = runExperiment(cfg(s, { trials: 1000, seed: 42 }), s, makeWhatIfSpread(12))
    expect(r.resultHash).toMatchSnapshot()
  })
})

describe('experiment runner (K3 invariants)', () => {
  it('outcomes partition N', () => {
    const s = dialogPair(4)
    const r = runExperiment(cfg(s), s, makeWhatIfSpread(16))
    const sum = summarize(r, s)
    expect(sum.totals.hit + sum.totals.wrong + sum.totals.miss).toBe(2000)
  })
  it('isolated target never produces a wrong-target outcome', () => {
    const s = isolatedCircle(40)
    const r = runExperiment(cfg(s), s, makeWhatIfSpread(20))
    expect(summarize(r, s).totals.wrong).toBe(0)
  })
  it('M0 with interior aim always hits', () => {
    const s = dialogPair(0)
    const r = runExperiment({ ...cfg(s), sampler: { id: 'm0-zero-noise' } }, s, ZERO_NOISE)
    expect(Array.from(r.arrays.outcome).every(o => o === OUTCOME_HIT)).toBe(true)
  })
  it('translating the layout leaves all outcomes unchanged (integer offsets)', () => {
    const s = dialogPair(8)
    const t = translateSnapshot(s, 37, -11)
    const ts = buildSnapshot(t.targets, t.viewportWidth, t.viewportHeight)
    const a = runExperiment(cfg(s), s, makeWhatIfSpread(12))
    const b = runExperiment(cfg(ts), ts, makeWhatIfSpread(12))
    expect(Array.from(a.arrays.activated)).toEqual(Array.from(b.arrays.activated))
  })
})

describe('validation', () => {
  it('rejects invalid seeds, trial counts, σ and empty intent', () => {
    const s = dialogPair(8)
    expect(validateConfig(cfg(s, { seed: -1 }), s).length).toBeGreaterThan(0)
    expect(validateConfig(cfg(s, { seed: 2 ** 32 }), s).length).toBeGreaterThan(0)
    expect(validateConfig(cfg(s, { trials: 0 }), s).length).toBeGreaterThan(0)
    expect(validateConfig(cfg(s, { sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: 0 } }), s).length).toBeGreaterThan(0)
    expect(validateConfig(cfg(s, { intentWeights: { cancel: 0, delete: 0 } }), s).length).toBeGreaterThan(0)
    expect(validateConfig(cfg(s), s)).toEqual([])
  })
  it('seed 0 and seed 2^32−1 are valid', () => {
    const s = dialogPair(8)
    expect(validateConfig(cfg(s, { seed: 0 }), s)).toEqual([])
    expect(validateConfig(cfg(s, { seed: 4294967295 }), s)).toEqual([])
  })
})

describe('summary and headline', () => {
  it('headline uses only computed counts and the focus pair', () => {
    const s = dialogPair(8)
    const r = runExperiment(cfg(s), s, makeWhatIfSpread(12))
    const sum = summarize(r, s)
    const p = headlinePair(sum, { intendedId: 'cancel', activatedId: 'delete' })!
    expect(p.intendedId).toBe('cancel')
    const text = headlineSentence(p, 'the selected what-if spread')
    expect(text).toMatch(new RegExp(`^Of ${p.r.n} attempts aimed at Cancel, ${p.r.k} were classified as activating Delete account`))
  })
  it('K4 expectation: wrong-neighbour rate falls as the gap grows (σ fixed)', () => {
    const rates = [0, 8, 16, 32].map(g => {
      const s = twoSquares(44, g)
      const r = runExperiment(cfg(s, { trials: 4000 }), s, makeWhatIfSpread(12))
      const sum = summarize(r, s)
      return sum.pairs.find(p => p.intendedId === 'a' && p.activatedId === 'b')!.r.rate
    })
    for (let i = 1; i < rates.length; i++) expect(rates[i]!).toBeLessThanOrEqual(rates[i - 1]!)
  })
})
