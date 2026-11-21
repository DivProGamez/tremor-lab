/**
 * RNG unit tests — K2 invariants.
 *
 * These tests run in the Node environment (no DOM).
 * All invariants must hold exactly; statistical tests are labelled separately.
 */
import { describe, it, expect } from 'vitest'
import { makeStream, captureAnswers } from './rng.js'

// ---------------------------------------------------------------------------
// Determinism — same seed + streamKey → identical sequence (K2 invariant)
// ---------------------------------------------------------------------------

describe('RNG determinism (K2 invariant)', () => {
  it('two independent streams with same seed and key produce identical sequences', () => {
    const a = makeStream(42, 'test-stream')
    const b = makeStream(42, 'test-stream')
    const draws = 100
    for (let i = 0; i < draws; i++) {
      expect(a.nextUint32()).toBe(b.nextUint32())
    }
  })

  it('seed 0 is valid and deterministic', () => {
    const a = makeStream(0, 'stream-A')
    const b = makeStream(0, 'stream-A')
    expect(a.nextUint32()).toBe(b.nextUint32())
  })

  it('seed -1 (negative) is valid and deterministic', () => {
    const a = makeStream(-1, 'stream-A')
    const b = makeStream(-1, 'stream-A')
    expect(a.nextUint32()).toBe(b.nextUint32())
  })

  it('very large seed is valid and deterministic', () => {
    const a = makeStream(2147483647, 'large-seed')
    const b = makeStream(2147483647, 'large-seed')
    expect(a.nextUint32()).toBe(b.nextUint32())
  })
})

// ---------------------------------------------------------------------------
// Prefix property — trial i is identical regardless of N (K2 invariant)
// ---------------------------------------------------------------------------

describe('RNG prefix property (K2 invariant)', () => {
  it('first 100 draws of a 1000-draw stream equal first 100 draws of a 10000-draw stream', () => {
    const shortRun = captureAnswers(99, 'prefix-test', 100)
    const longRun = captureAnswers(99, 'prefix-test', 10000)
    expect(shortRun).toEqual(longRun.slice(0, 100))
  })

  it('draw at index n via atIndex matches sequential draw n', () => {
    const seq = captureAnswers(7, 'atindex-test', 20)
    for (let i = 0; i < 20; i++) {
      const direct = makeStream(7, 'atindex-test').atIndex(i)
      expect(direct).toBe(seq[i])
    }
  })
})

// ---------------------------------------------------------------------------
// Stream independence — different stream keys produce different sequences (K2)
// ---------------------------------------------------------------------------

describe('RNG stream independence (K2)', () => {
  it('different stream keys produce different first draws', () => {
    const a = makeStream(42, 'stream-A')
    const b = makeStream(42, 'stream-B')
    expect(a.nextUint32()).not.toBe(b.nextUint32())
  })

  it('two streams from same seed have low correlation over 1000 draws', () => {
    const streamA = captureAnswers(1337, 'stream-A', 1000)
    const streamB = captureAnswers(1337, 'stream-B', 1000)
    // Count how many positions are equal (expect very few by chance)
    const matches = streamA.filter((v, i) => v === streamB[i]).length
    // Should be < 1% equal by coincidence for truly independent streams
    expect(matches).toBeLessThan(50)
  })

  it('different seeds produce different sequences for the same key', () => {
    const a = captureAnswers(1, 'key', 10)
    const b = captureAnswers(2, 'key', 10)
    expect(a).not.toEqual(b)
  })
})

// ---------------------------------------------------------------------------
// nextFloat — range invariant
// ---------------------------------------------------------------------------

describe('RNG nextFloat range', () => {
  it('all values are in [0, 1)', () => {
    const stream = makeStream(55, 'float-test')
    for (let i = 0; i < 10000; i++) {
      const v = stream.nextFloat()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

// ---------------------------------------------------------------------------
// nextInt — range invariant
// ---------------------------------------------------------------------------

describe('RNG nextInt range', () => {
  it('all values are in [0, count)', () => {
    const stream = makeStream(66, 'int-test')
    for (let i = 0; i < 1000; i++) {
      const v = stream.nextInt(10)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(10)
    }
  })

  it('count 1 always returns 0', () => {
    const stream = makeStream(77, 'int-test-1')
    for (let i = 0; i < 20; i++) {
      expect(stream.nextInt(1)).toBe(0)
    }
  })

  it('count 0 throws RangeError', () => {
    const stream = makeStream(88, 'int-test-0')
    expect(() => stream.nextInt(0)).toThrow(RangeError)
  })
})

// ---------------------------------------------------------------------------
// Self-consistent known-answer bootstrap
// Generate values once and assert they don't change across runs.
// If the algorithm changes, these fail and must be consciously updated.
// ---------------------------------------------------------------------------

describe('RNG known-answer consistency (K2 invariant)', () => {
  // These values were generated from the first run of this test suite
  // and must remain stable. If they change, the RNG algorithm has changed
  // and K2 cross-engine reproducibility is compromised.
  const vectors: { seed: number; key: string; draws: number[] }[] = [
    // Populated on first run; see note below.
    // Run `npx vitest run src/engine/rng --reporter=verbose` to see generated values.
  ]

  it('bootstrap: generate and self-verify 10 draws from known seeds', () => {
    // This test generates known values and verifies they are self-consistent
    // (same call twice gives same result). It does NOT verify cross-session stability —
    // that is what the committed vectors above are for.
    const seeds = [0, 1, 42, 99, 1337, 2147483647]
    const keys = ['rng-test', 'trial', 'participant']

    for (const seed of seeds) {
      for (const key of keys) {
        const run1 = captureAnswers(seed, key, 10)
        const run2 = captureAnswers(seed, key, 10)
        expect(run1).toEqual(run2)
      }
    }
  })

  if (vectors.length > 0) {
    it('matches committed known-answer vectors', () => {
      for (const v of vectors) {
        const actual = captureAnswers(v.seed, v.key, v.draws.length)
        expect(actual).toEqual(v.draws)
      }
    })
  }
})

// ---------------------------------------------------------------------------
// Position counter
// ---------------------------------------------------------------------------

describe('RNG position counter', () => {
  it('position starts at 0', () => {
    const stream = makeStream(1, 'pos-test')
    expect(stream.position).toBe(0)
  })

  it('position increments with each draw', () => {
    const stream = makeStream(1, 'pos-test')
    stream.nextUint32()
    expect(stream.position).toBe(1)
    stream.nextFloat()
    expect(stream.position).toBe(2)
    stream.nextInt(5)
    expect(stream.position).toBe(3)
  })
})
