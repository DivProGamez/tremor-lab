/**
 * Stats property tests — K8 invariants via fast-check.
 */
import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { wilsonInterval, pairedComparison } from '../../src/engine/stats/stats.js'
import type { ClassifyResult } from '../../src/engine/classify/classify.js'

const nArb = fc.integer({ min: 1, max: 10000 })

describe('Wilson interval invariants', () => {
  it('interval contains point estimate', () => {
    fc.assert(fc.property(
      nArb.chain(n => fc.integer({ min: 0, max: n }).map(k => ({ k, n }))),
      ({ k, n }) => {
        const r = wilsonInterval(k, n)
        return r.lower <= r.pointEstimate + 1e-10 && r.upper >= r.pointEstimate - 1e-10
      }
    ))
  })

  it('lower <= upper', () => {
    fc.assert(fc.property(
      nArb.chain(n => fc.integer({ min: 0, max: n }).map(k => ({ k, n }))),
      ({ k, n }) => {
        const r = wilsonInterval(k, n)
        return r.lower <= r.upper
      }
    ))
  })

  it('bounds are in [0, 1]', () => {
    fc.assert(fc.property(
      nArb.chain(n => fc.integer({ min: 0, max: n }).map(k => ({ k, n }))),
      ({ k, n }) => {
        const r = wilsonInterval(k, n)
        return r.lower >= 0 && r.upper <= 1
      }
    ))
  })
})

const classifyResultArb: fc.Arbitrary<ClassifyResult> = fc.oneof(
  fc.constant<ClassifyResult>({ kind: 'hit', targetId: 'btn' }),
  fc.constant<ClassifyResult>({ kind: 'wrong-target', targetId: 'other' }),
  fc.constant<ClassifyResult>({ kind: 'miss' }),
)

const resultsArb = fc.array(classifyResultArb, { minLength: 1, maxLength: 500 })

describe('Paired comparison K8 invariants', () => {
  it('identical before and after → difference exactly 0 (K8 invariant)', () => {
    fc.assert(fc.property(resultsArb, results => {
      const c = pairedComparison('btn', results, results, true)
      return c.difference === 0
    }))
  })

  it('difference = afterRate - beforeRate', () => {
    fc.assert(fc.property(resultsArb, results => {
      const after: ClassifyResult[] = results.map(() => ({ kind: 'hit', targetId: 'btn' } as ClassifyResult))
      const c = pairedComparison('btn', results, after, true)
      return Math.abs(c.difference - (c.afterRate - c.beforeRate)) < 1e-12
    }))
  })

  it('beforeRate and afterRate are in [0, 1]', () => {
    fc.assert(fc.property(resultsArb, results => {
      const c = pairedComparison('btn', results, results, true)
      return c.beforeRate >= 0 && c.beforeRate <= 1 && c.afterRate >= 0 && c.afterRate <= 1
    }))
  })
})
