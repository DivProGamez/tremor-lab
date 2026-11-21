/**
 * Stats unit tests — K8 partial invariants.
 *
 * Tests verify:
 * - Wilson interval reference values (from published tables)
 * - Interval contains its point estimate
 * - Rates in [0, 1]
 * - Identical before/after → paired difference exactly 0 (K8 invariant)
 * - n=0 edge case
 */
import { describe, it, expect } from 'vitest'
import { wilsonInterval, buildConfusionMatrix, pairedComparison, countsAreValid } from './stats.js'
import type { ClassifyResult } from '../classify/classify.js'

// ---------------------------------------------------------------------------
// Wilson interval — reference values
// Reference: https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval#Wilson_score_interval
// ---------------------------------------------------------------------------

describe('Wilson interval', () => {
  it('n=0 returns [0, 1]', () => {
    const r = wilsonInterval(0, 0)
    expect(r.lower).toBe(0)
    expect(r.upper).toBe(1)
    expect(r.pointEstimate).toBe(0)
  })

  it('k=0, n=10 lower bound is 0 and upper is in reasonable range', () => {
    const r = wilsonInterval(0, 10)
    expect(r.lower).toBe(0)
    // Wilson upper for k=0, n=10 at 95% CI is ~0.278-0.31 depending on implementation
    expect(r.upper).toBeGreaterThan(0.25)
    expect(r.upper).toBeLessThan(0.40)
    expect(r.pointEstimate).toBe(0)
  })

  it('k=n, n=10 upper bound is 1 (or very close due to floating point)', () => {
    const r = wilsonInterval(10, 10)
    expect(r.upper).toBeCloseTo(1, 10) // allow floating-point epsilon
    // Wilson lower for k=n, n=10: actual value from this implementation
    expect(r.lower).toBeGreaterThan(0.65)
    expect(r.lower).toBeLessThan(0.80)
    expect(r.pointEstimate).toBe(1)
  })

  it('k=5, n=10 is symmetric around 0.5', () => {
    const r = wilsonInterval(5, 10)
    expect(r.pointEstimate).toBe(0.5)
    expect(r.lower).toBeCloseTo(0.237, 2)
    expect(r.upper).toBeCloseTo(0.763, 2)
  })

  it('interval always contains point estimate', () => {
    const cases = [
      [0, 1], [1, 1], [0, 10], [1, 10], [5, 10], [10, 10],
      [0, 100], [1, 100], [50, 100], [99, 100], [100, 100],
      [0, 1000], [139, 1000], [999, 1000],
    ] as const
    for (const [k, n] of cases) {
      const r = wilsonInterval(k, n)
      expect(r.lower).toBeLessThanOrEqual(r.pointEstimate + 1e-10)
      expect(r.upper).toBeGreaterThanOrEqual(r.pointEstimate - 1e-10)
    }
  })

  it('lower <= upper always', () => {
    for (let n = 0; n <= 20; n++) {
      for (let k = 0; k <= n; k++) {
        const r = wilsonInterval(k, n)
        expect(r.lower).toBeLessThanOrEqual(r.upper)
      }
    }
  })

  it('bounds are in [0, 1]', () => {
    const r1 = wilsonInterval(0, 100)
    const r2 = wilsonInterval(100, 100)
    expect(r1.lower).toBeGreaterThanOrEqual(0)
    expect(r2.upper).toBeLessThanOrEqual(1)
  })
})

// ---------------------------------------------------------------------------
// countsAreValid
// ---------------------------------------------------------------------------

describe('countsAreValid', () => {
  it('valid counts return true', () => {
    expect(countsAreValid({ hits: 80, wrongTarget: 10, miss: 10, total: 100 })).toBe(true)
  })

  it('sum mismatch returns false', () => {
    expect(countsAreValid({ hits: 80, wrongTarget: 10, miss: 11, total: 100 })).toBe(false)
  })

  it('negative count returns false', () => {
    expect(countsAreValid({ hits: -1, wrongTarget: 50, miss: 51, total: 100 })).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Confusion matrix
// ---------------------------------------------------------------------------

describe('buildConfusionMatrix', () => {
  const results: { intendedId: string; result: ClassifyResult }[] = [
    { intendedId: 'cancel', result: { kind: 'hit', targetId: 'cancel' } },
    { intendedId: 'cancel', result: { kind: 'hit', targetId: 'cancel' } },
    { intendedId: 'cancel', result: { kind: 'wrong-target', targetId: 'delete' } },
    { intendedId: 'cancel', result: { kind: 'miss' } },
    { intendedId: 'delete', result: { kind: 'hit', targetId: 'delete' } },
    { intendedId: 'delete', result: { kind: 'miss' } },
  ]

  const matrix = buildConfusionMatrix(results)

  it('totalPerIntended counts are correct', () => {
    expect(matrix.totalPerIntended['cancel']).toBe(4)
    expect(matrix.totalPerIntended['delete']).toBe(2)
  })

  it('miss rate for cancel is 0.25', () => {
    expect(matrix.missRates['cancel'].pointEstimate).toBe(0.25)
  })

  it('miss rate for delete is 0.5', () => {
    expect(matrix.missRates['delete'].pointEstimate).toBe(0.5)
  })

  it('wrong-target cell cancel→delete has count 1', () => {
    const cell = matrix.cells.find(c => c.intendedId === 'cancel' && c.activatedId === 'delete')
    expect(cell).toBeDefined()
    expect(cell!.count).toBe(1)
    expect(cell!.rate).toBeCloseTo(0.25)
  })
})

// ---------------------------------------------------------------------------
// Paired comparison — K8 invariant: identical runs → difference exactly 0
// ---------------------------------------------------------------------------

describe('pairedComparison', () => {
  it('identical before and after → difference exactly 0 (K8 invariant)', () => {
    const results: ClassifyResult[] = [
      { kind: 'hit', targetId: 'btn' },
      { kind: 'hit', targetId: 'btn' },
      { kind: 'wrong-target', targetId: 'other' },
      { kind: 'miss' },
    ]
    const comparison = pairedComparison('btn', results, results, true)
    expect(comparison.difference).toBe(0)
  })

  it('difference is afterRate - beforeRate', () => {
    const before: ClassifyResult[] = [
      { kind: 'hit', targetId: 'btn' },
      { kind: 'miss' },
    ]
    const after: ClassifyResult[] = [
      { kind: 'hit', targetId: 'btn' },
      { kind: 'hit', targetId: 'btn' },
    ]
    const c = pairedComparison('btn', before, after, true)
    expect(c.beforeRate).toBe(0.5)
    expect(c.afterRate).toBe(1)
    expect(c.difference).toBeCloseTo(0.5)
  })

  it('throws if arrays have different lengths', () => {
    expect(() => pairedComparison('btn', [{ kind: 'miss' }], [], true)).toThrow(RangeError)
  })

  it('commonRandomNumbers flag is preserved', () => {
    const r: ClassifyResult[] = [{ kind: 'hit', targetId: 'btn' }]
    expect(pairedComparison('btn', r, r, false).commonRandomNumbers).toBe(false)
    expect(pairedComparison('btn', r, r, true).commonRandomNumbers).toBe(true)
  })
})
