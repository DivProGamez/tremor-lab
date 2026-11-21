/**
 * Philox4x32-10 counter-based random number generator (Salmon et al., SC'11,
 * "Parallel random numbers: as easy as 1, 2, 3"; Random123 reference).
 *
 * Added by Opus (2026-11-21). Why a second generator next to Kiro's rng.ts:
 * the `mul64` helper in rng.ts does not compute the low 64 bits of a 64×64
 * product (checked against BigInt), so that stream is deterministic but is not
 * reference xoshiro256** and has no external known-answer vectors. Philox is a
 * true counter-mode generator: output = f(counter, key), so trial i is
 * addressable in O(1) and the prefix property holds by construction.
 *
 * Determinism: only 32-bit integer operations and exact double arithmetic on
 * values < 2^53 are used. No Math.random, no transcendental functions.
 * Verified against Random123 known-answer vectors in philox.test.ts.
 */

const M0 = 0xd2511f53
const M1 = 0xcd9e8d57
const W0 = 0x9e3779b9
const W1 = 0xbb67ae85

/** Exact high 32 bits of the 64-bit product of two uint32 values. */
export function mulhi32(a: number, b: number): number {
  const aL = a & 0xffff
  const aH = a >>> 16
  const bL = b & 0xffff
  const bH = b >>> 16
  const ll = aL * bL
  const lh = aL * bH
  const hl = aH * bL
  const hh = aH * bH
  const mid = (ll >>> 16) + (lh & 0xffff) + (hl & 0xffff)
  return (hh + (lh >>> 16) + (hl >>> 16) + Math.floor(mid / 0x10000)) >>> 0
}

export type Block4 = [number, number, number, number]

/** One Philox4x32-10 block: 128-bit counter + 64-bit key → 128 random bits. */
export function philox4x32(counter: Readonly<Block4>, key: readonly [number, number]): Block4 {
  let c0 = counter[0] >>> 0
  let c1 = counter[1] >>> 0
  let c2 = counter[2] >>> 0
  let c3 = counter[3] >>> 0
  let k0 = key[0] >>> 0
  let k1 = key[1] >>> 0
  for (let round = 0; round < 10; round++) {
    if (round > 0) {
      k0 = (k0 + W0) >>> 0
      k1 = (k1 + W1) >>> 0
    }
    const hi0 = mulhi32(M0, c0)
    const lo0 = Math.imul(M0, c0) >>> 0
    const hi1 = mulhi32(M1, c2)
    const lo1 = Math.imul(M1, c2) >>> 0
    const n0 = (hi1 ^ c1 ^ k0) >>> 0
    const n2 = (hi0 ^ c3 ^ k1) >>> 0
    c0 = n0
    c1 = lo1
    c2 = n2
    c3 = lo0
  }
  return [c0, c1, c2, c3]
}

/** FNV-1a 32-bit over UTF-16 code units; used to derive stream ids from names. */
export function streamId(name: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < name.length; i++) {
    h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0
  }
  return h >>> 0
}

/**
 * A finite sequence of uint32 draws for one (seed, stream, index) triple.
 * Draw j is word (j mod 4) of block floor(j / 4). Pure function of its inputs.
 */
export class CounterDraws {
  private block = -1
  private words: Block4 = [0, 0, 0, 0]
  private next = 0

  constructor(
    private readonly seed: number,
    private readonly stream: number,
    private readonly index: number,
  ) {}

  /** The j-th uint32 for this triple (random access, no state change). */
  static at(seed: number, stream: number, index: number, j: number): number {
    const blk = Math.floor(j / 4)
    return philox4x32([index >>> 0, blk >>> 0, stream >>> 0, Math.floor(index / 0x100000000) >>> 0], [
      seed >>> 0,
      0x544c4142, // 'TLAB'
    ])[j % 4]!
  }

  uint32(): number {
    const blk = Math.floor(this.next / 4)
    if (blk !== this.block) {
      this.words = philox4x32(
        [this.index >>> 0, blk >>> 0, this.stream >>> 0, Math.floor(this.index / 0x100000000) >>> 0],
        [this.seed >>> 0, 0x544c4142],
      )
      this.block = blk
    }
    const w = this.words[this.next % 4]!
    this.next++
    return w
  }

  /** Number of draws consumed. */
  get consumed(): number {
    return this.next
  }

  /**
   * Integer in [0, count) by exact scaling: floor(u * count / 2^32).
   * Exact in doubles while count < 2^21. Slight non-uniformity ≤ count / 2^32.
   */
  intBelow(count: number): number {
    if (!Number.isInteger(count) || count <= 0 || count >= 0x200000) {
      throw new RangeError(`intBelow count must be an integer in [1, 2^21), got ${count}`)
    }
    return Math.floor((this.uint32() * count) / 0x100000000)
  }

  /**
   * Approximately standard-normal deviate via Irwin–Hall with 12 uniforms:
   * (sum of 12 U(0,1)) − 6. Mean 0, variance 1, support [−6, 6].
   * Every operation is exact (integer sum < 2^36, one power-of-two division),
   * so the value is bit-identical in every JavaScript engine.
   */
  approxNormal(): number {
    let sum = 0
    for (let i = 0; i < 12; i++) sum += this.uint32()
    return sum / 0x100000000 - 6
  }
}
