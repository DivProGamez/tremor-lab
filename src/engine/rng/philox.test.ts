import { describe, it, expect } from 'vitest'
import { philox4x32, mulhi32, CounterDraws, streamId } from './philox.js'

const hex = (b: number[]) => b.map(x => x.toString(16).padStart(8, '0')).join(' ')

describe('Philox4x32-10 — Random123 known-answer vectors (K2)', () => {
  it('counter 0, key 0', () => {
    expect(hex(philox4x32([0, 0, 0, 0], [0, 0]))).toBe('6627e8d5 e169c58d bc57ac4c 9b00dbd8')
  })
  it('counter all-ones, key all-ones', () => {
    expect(hex(philox4x32([0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff], [0xffffffff, 0xffffffff]))).toBe(
      '408f276d 41c83b0e a20bc7c6 6d5451fd',
    )
  })
  it('pi-digits counter and key', () => {
    expect(
      hex(philox4x32([0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344], [0xa4093822, 0x299f31d0])),
    ).toBe('d16cfe09 94fdcceb 5001e420 24126ea1')
  })
})

describe('mulhi32 exactness', () => {
  it('matches BigInt on edge and random-looking values', () => {
    const vals = [0, 1, 0xffff, 0x10000, 0xffffffff, 0xd2511f53, 0xcd9e8d57, 0x12345678, 0x9e3779b9]
    for (const a of vals)
      for (const b of vals) {
        const ref = Number((BigInt(a) * BigInt(b)) >> 32n)
        expect(mulhi32(a, b)).toBe(ref)
      }
  })
})

describe('CounterDraws', () => {
  it('random access equals sequential access (prefix property by construction)', () => {
    const d = new CounterDraws(42, streamId('trial'), 7)
    const seq = Array.from({ length: 13 }, () => d.uint32())
    const ra = Array.from({ length: 13 }, (_, j) => CounterDraws.at(42, streamId('trial'), 7, j))
    expect(seq).toEqual(ra)
  })
  it('different seeds, streams and indices give different words', () => {
    const a = CounterDraws.at(1, 1, 0, 0)
    expect(CounterDraws.at(2, 1, 0, 0)).not.toBe(a)
    expect(CounterDraws.at(1, 2, 0, 0)).not.toBe(a)
    expect(CounterDraws.at(1, 1, 1, 0)).not.toBe(a)
  })
  it('approxNormal has mean ≈ 0 and variance ≈ 1 over 20,000 draws (statistical expectation)', () => {
    let s = 0
    let s2 = 0
    const n = 20000
    for (let i = 0; i < n; i++) {
      const z = new CounterDraws(9, 3, i).approxNormal()
      s += z
      s2 += z * z
    }
    const mean = s / n
    const variance = s2 / n - mean * mean
    expect(Math.abs(mean)).toBeLessThan(0.03)
    expect(Math.abs(variance - 1)).toBeLessThan(0.04)
  })
  it('intBelow stays in range and rejects invalid counts', () => {
    const d = new CounterDraws(5, 5, 5)
    for (let i = 0; i < 100; i++) {
      const v = d.intBelow(3)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(3)
    }
    expect(() => d.intBelow(0)).toThrow()
    expect(() => d.intBelow(1.5)).toThrow()
  })
})
