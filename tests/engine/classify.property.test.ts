/**
 * Classification property tests — K3 invariants via fast-check.
 */
import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { classifyEndpoint } from '../../src/engine/classify/classify.js'
import { makeSnapshot, translateSnapshot } from '../../src/engine/geometry/snapshot.js'
import { containsPoint } from '../../src/engine/geometry/containment.js'
import type { Target, Shape } from '../../src/engine/geometry/types.js'

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const rectArb = fc.record({
  x: fc.float({ min: 0, max: 400, noNaN: true }),
  y: fc.float({ min: 0, max: 400, noNaN: true }),
  w: fc.float({ min: 10, max: 200, noNaN: true }),
  h: fc.float({ min: 10, max: 200, noNaN: true }),
})

const shapeArb: fc.Arbitrary<Shape> = fc.oneof(
  rectArb.map(rect => ({ kind: 'rect' as const, rect })),
  rectArb.chain(rect =>
    fc.float({ min: 0, max: Math.min(rect.w, rect.h) / 2, noNaN: true }).map(r => ({
      kind: 'rounded' as const,
      rect: { ...rect, r },
    })),
  ),
)

function makeArbitraryTarget(id: string): fc.Arbitrary<Target> {
  return shapeArb.map(shape => ({
    id,
    label: id,
    shape,
    zIndex: 0,
    consequenceTag: 'neutral' as const,
    occluded: false,
  }))
}

// Use integer-range coordinates to avoid subnormal float edge cases in containment checks
const pointArb = fc.record({
  x: fc.integer({ min: -50, max: 650 }).map(n => n + 0.5), // half-pixel offsets stay away from edges
  y: fc.integer({ min: -50, max: 650 }).map(n => n + 0.5),
})

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

describe('classify partition property (K3 invariant)', () => {
  it('every endpoint classifies as exactly one of hit, wrong-target, or miss', () => {
    fc.assert(fc.property(makeArbitraryTarget('a'), makeArbitraryTarget('b'), pointArb, (targetA, targetB, point) => {
      const snapshot = makeSnapshot([targetA, { ...targetB, zIndex: 1 }])
      const result = classifyEndpoint(point, 'a', snapshot)
      const validKinds = ['hit', 'wrong-target', 'miss']
      return validKinds.includes(result.kind)
    }))
  })
})

describe('isolated target property (K3 invariant)', () => {
  it('isolated target never produces wrong-target', () => {
    fc.assert(fc.property(makeArbitraryTarget('only'), pointArb, (target, point) => {
      const snapshot = makeSnapshot([target])
      const result = classifyEndpoint(point, 'only', snapshot)
      return result.kind !== 'wrong-target'
    }))
  })

  it('isolated target endpoint is hit or miss only', () => {
    fc.assert(fc.property(makeArbitraryTarget('only'), pointArb, (target, point) => {
      const snapshot = makeSnapshot([target])
      const result = classifyEndpoint(point, 'only', snapshot)
      return result.kind === 'hit' || result.kind === 'miss'
    }))
  })
})

describe('M0 interior aim property (K3 invariant)', () => {
  it('point strictly inside target classifies as hit when intended', () => {
    fc.assert(fc.property(makeArbitraryTarget('btn'), target => {
      // Use the centre of the bounding box as the aim point
      const shape = target.shape
      let centreX: number
      let centreY: number

      if (shape.kind === 'rect') {
        centreX = shape.rect.x + shape.rect.w / 2
        centreY = shape.rect.y + shape.rect.h / 2
      } else if (shape.kind === 'rounded') {
        centreX = shape.rect.x + shape.rect.w / 2
        centreY = shape.rect.y + shape.rect.h / 2
      } else {
        centreX = shape.circle.cx
        centreY = shape.circle.cy
      }

      const point = { x: centreX, y: centreY }
      if (!containsPoint(target.shape, point.x, point.y)) return true

      const snapshot = makeSnapshot([target])
      const result = classifyEndpoint(point, 'btn', snapshot)
      return result.kind === 'hit'
    }))
  })
})

describe('translation invariance property (K3 invariant)', () => {
  it('translating layout and point by same (dx, dy) preserves classification kind', () => {
    fc.assert(fc.property(
      makeArbitraryTarget('a'),
      makeArbitraryTarget('b').map(t => ({ ...t, zIndex: 1 })),
      pointArb,
      fc.integer({ min: -100, max: 100 }),
      fc.integer({ min: -100, max: 100 }),
      (targetA, targetB, point, dx, dy) => {
        const snapshot = makeSnapshot([targetA, targetB])
        const translated = translateSnapshot(snapshot, dx, dy)
        const translatedPoint = { x: point.x + dx, y: point.y + dy }

        const original = classifyEndpoint(point, 'a', snapshot)
        const translatedResult = classifyEndpoint(translatedPoint, 'a', translated)

        return original.kind === translatedResult.kind
      }
    ))
  })
})
