/**
 * Model unit tests.
 *
 * Tests verify:
 * - M0 always returns the aim point
 * - M0 consumes one RNG value per call (stream position advances)
 * - loadM1 throws when calibration is missing
 */
import { describe, it, expect } from 'vitest'
import { M0 } from './m0.js'
import { loadM1 } from './m1-interface.js'
import { makeStream } from '../rng/rng.js'
import type { Target } from '../geometry/types.js'
import type { SampleInput } from './interface.js'

function makeTarget(id: string): Target {
  return {
    id,
    label: id,
    shape: { kind: 'rect', rect: { x: 0, y: 0, w: 80, h: 44 } },
    zIndex: 0,
    consequenceTag: 'neutral',
    occluded: false,
  }
}

describe('M0 zero-noise model', () => {
  it('endpoint equals aim point exactly', () => {
    const rng = makeStream(1, 'm0-test')
    const input: SampleInput = {
      intendedTarget: makeTarget('btn'),
      level: 'strong',
      aimPoint: { x: 40, y: 22 },
      rng,
    }
    const result = M0.sample(input)
    expect(result.x).toBe(40)
    expect(result.y).toBe(22)
  })

  it('consumes exactly one RNG value per call (stream position advances)', () => {
    const rng = makeStream(2, 'm0-advance')
    const before = rng.position
    M0.sample({
      intendedTarget: makeTarget('btn'),
      level: 'none',
      aimPoint: { x: 10, y: 10 },
      rng,
    })
    expect(rng.position).toBe(before + 1)
  })

  it('meta.requiresCalibration is false', () => {
    expect(M0.meta.requiresCalibration).toBe(false)
  })

  it('meta.calibrationHash is null', () => {
    expect(M0.meta.calibrationHash).toBeNull()
  })
})

describe('M1 blocked stub', () => {
  it('loadM1 throws with a clear error message', () => {
    expect(() => loadM1({} as never)).toThrow(/K1/)
  })
})
