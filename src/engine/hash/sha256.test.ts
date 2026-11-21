import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { sha256, canonicalJson, hashValue } from './sha256.js'

describe('SHA-256 — FIPS 180-4 vectors', () => {
  it('empty string', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })
  it('"abc"', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
  it('448-bit message', () => {
    expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    )
  })
  it('agrees with node:crypto on multi-block and non-ASCII input', () => {
    for (const s of ['x'.repeat(1000), 'Délété ✓ 🧪 Tremor Lab', '{"a":1}'.repeat(77)]) {
      expect(sha256(s)).toBe(createHash('sha256').update(s, 'utf8').digest('hex'))
    }
  })
})

describe('canonicalJson', () => {
  it('sorts keys and is insensitive to insertion order', () => {
    expect(canonicalJson({ b: 1, a: [1, { d: 2, c: 3 }] })).toBe('{"a":[1,{"c":3,"d":2}],"b":1}')
    expect(hashValue({ x: 1, y: 2 })).toBe(hashValue({ y: 2, x: 1 }))
  })
  it('rejects NaN and Infinity', () => {
    expect(() => canonicalJson({ a: NaN })).toThrow()
    expect(() => canonicalJson([Infinity])).toThrow()
  })
  it('normalises -0 to 0', () => {
    expect(canonicalJson(-0)).toBe('0')
  })
})
