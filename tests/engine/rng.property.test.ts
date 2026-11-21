/**
 * RNG property tests — K2 invariants via fast-check.
 */
import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { makeStream, captureAnswers } from '../../src/engine/rng/rng.js'

const seedArb = fc.integer({ min: -2147483648, max: 2147483647 })
const keyArb = fc.string({ minLength: 1, maxLength: 32 })

describe('RNG determinism property (K2 invariant)', () => {
  it('same seed + key produces identical first 50 draws', () => {
    fc.assert(fc.property(seedArb, keyArb, (seed, key) => {
      const run1 = captureAnswers(seed, key, 50)
      const run2 = captureAnswers(seed, key, 50)
      return JSON.stringify(run1) === JSON.stringify(run2)
    }))
  })

  it('prefix property: first 20 draws of a 100-draw run match a 20-draw run', () => {
    fc.assert(fc.property(seedArb, keyArb, (seed, key) => {
      const short = captureAnswers(seed, key, 20)
      const long = captureAnswers(seed, key, 100)
      return JSON.stringify(short) === JSON.stringify(long.slice(0, 20))
    }))
  })
})

describe('RNG range properties', () => {
  it('nextFloat always in [0, 1)', () => {
    fc.assert(fc.property(seedArb, keyArb, fc.integer({ min: 1, max: 100 }), (seed, key, count) => {
      const stream = makeStream(seed, key)
      for (let i = 0; i < count; i++) {
        const v = stream.nextFloat()
        if (v < 0 || v >= 1) return false
      }
      return true
    }))
  })

  it('nextInt(count) always in [0, count)', () => {
    fc.assert(fc.property(
      seedArb, keyArb,
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 50 }),
      (seed, key, draws, count) => {
        const stream = makeStream(seed, key)
        for (let i = 0; i < draws; i++) {
          const v = stream.nextInt(count)
          if (v < 0 || v >= count) return false
        }
        return true
      }
    ))
  })
})

describe('RNG stream independence property', () => {
  it('different stream keys produce different sequences (almost always)', () => {
    fc.assert(fc.property(
      seedArb,
      fc.string({ minLength: 1, maxLength: 20 }),
      fc.string({ minLength: 1, maxLength: 20 }),
      (seed, key1, key2) => {
        fc.pre(key1 !== key2)
        const a = captureAnswers(seed, key1, 10)
        const b = captureAnswers(seed, key2, 10)
        const matches = a.filter((v, i) => v === b[i]).length
        return matches < 10
      }
    ))
  })

  it('placeholder', () => { expect(true).toBe(true) })
})
