/**
 * Geometry unit tests — K3 shape invariants.
 *
 * Tests verify:
 * - containsPoint for rect, rounded rect, and circle
 * - Edge convention: left/top inclusive, right/bottom exclusive
 * - Rounded corner boundaries
 * - effectiveWidth (assumption A3)
 * - translateSnapshot preserves structure
 * - hashSnapshot stability
 */
import { describe, it, expect } from 'vitest'
import { containsPoint } from './containment.js'
import { effectiveWidth, translateSnapshot, makeSnapshot, hashSnapshot } from './snapshot.js'
import type { Shape, Target } from './types.js'

// ---------------------------------------------------------------------------
// Rect containment
// ---------------------------------------------------------------------------

describe('rect containment (K3)', () => {
  const shape: Shape = { kind: 'rect', rect: { x: 10, y: 20, w: 100, h: 50 } }

  it('interior point is inside', () => {
    expect(containsPoint(shape, 50, 40)).toBe(true)
  })

  it('left edge is inclusive', () => {
    expect(containsPoint(shape, 10, 40)).toBe(true)
  })

  it('top edge is inclusive', () => {
    expect(containsPoint(shape, 50, 20)).toBe(true)
  })

  it('right edge is exclusive', () => {
    expect(containsPoint(shape, 110, 40)).toBe(false)
  })

  it('bottom edge is exclusive', () => {
    expect(containsPoint(shape, 50, 70)).toBe(false)
  })

  it('top-left corner is inside', () => {
    expect(containsPoint(shape, 10, 20)).toBe(true)
  })

  it('one pixel outside left edge is outside', () => {
    expect(containsPoint(shape, 9, 40)).toBe(false)
  })

  it('one pixel outside top edge is outside', () => {
    expect(containsPoint(shape, 50, 19)).toBe(false)
  })

  it('top-right corner (exclusive right) is outside', () => {
    expect(containsPoint(shape, 110, 20)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Rounded rect containment
// ---------------------------------------------------------------------------

describe('rounded rect containment (K3)', () => {
  // 100×100 button with 10px corner radius
  const shape: Shape = { kind: 'rounded', rect: { x: 0, y: 0, w: 100, h: 100, r: 10 } }

  it('centre is inside', () => {
    expect(containsPoint(shape, 50, 50)).toBe(true)
  })

  it('interior non-corner is inside', () => {
    expect(containsPoint(shape, 50, 1)).toBe(true)
  })

  it('top-left corner interior of arc is inside', () => {
    // Arc centre is at (10, 10); point at (5, 5) is 7.07px from centre, inside radius 10
    expect(containsPoint(shape, 5, 5)).toBe(true)
  })

  it('top-left corner at exactly the arc is outside (strict <)', () => {
    // Arc centre (10, 10), radius 10. Point at (1, 1) is ~12.7px away → outside
    expect(containsPoint(shape, 1, 1)).toBe(false)
  })

  it('right edge is exclusive', () => {
    expect(containsPoint(shape, 100, 50)).toBe(false)
  })

  it('bottom edge is exclusive', () => {
    expect(containsPoint(shape, 50, 100)).toBe(false)
  })

  it('left edge is inclusive', () => {
    expect(containsPoint(shape, 0, 50)).toBe(true)
  })

  it('top edge is inclusive', () => {
    expect(containsPoint(shape, 50, 0)).toBe(true)
  })

  it('corner radius clamped to half dimension — pill button', () => {
    // 20×20 button, r=50 (should be clamped to 10)
    const pill: Shape = { kind: 'rounded', rect: { x: 0, y: 0, w: 20, h: 20, r: 50 } }
    expect(containsPoint(pill, 10, 10)).toBe(true)
    // Corners: arc centre at (10, 10), radius 10 → (0,0) is 14.1px away → outside
    expect(containsPoint(pill, 0, 0)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Circle containment
// ---------------------------------------------------------------------------

describe('circle containment (K3)', () => {
  const shape: Shape = { kind: 'circle', circle: { cx: 50, cy: 50, radius: 25 } }

  it('centre is inside', () => {
    expect(containsPoint(shape, 50, 50)).toBe(true)
  })

  it('point inside radius is inside', () => {
    expect(containsPoint(shape, 60, 50)).toBe(true)
  })

  it('point exactly on radius is outside (strict <)', () => {
    expect(containsPoint(shape, 75, 50)).toBe(false)
  })

  it('point outside radius is outside', () => {
    expect(containsPoint(shape, 80, 50)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// effectiveWidth — assumption A3
// ---------------------------------------------------------------------------

describe('effectiveWidth (A3: smaller dimension)', () => {
  const makeTarget = (shape: Shape): Target => ({
    id: 'test',
    label: 'Test',
    shape,
    zIndex: 0,
    consequenceTag: 'neutral',
    occluded: false,
  })

  it('rect: returns smaller dimension (w < h)', () => {
    const t = makeTarget({ kind: 'rect', rect: { x: 0, y: 0, w: 44, h: 100 } })
    expect(effectiveWidth(t)).toBe(44)
  })

  it('rect: returns smaller dimension (h < w)', () => {
    const t = makeTarget({ kind: 'rect', rect: { x: 0, y: 0, w: 100, h: 44 } })
    expect(effectiveWidth(t)).toBe(44)
  })

  it('circle: diameter × 2 for each dimension — returns diameter', () => {
    // Circle with radius 25 has bounding box 50×50
    const t = makeTarget({ kind: 'circle', circle: { cx: 50, cy: 50, radius: 25 } })
    expect(effectiveWidth(t)).toBe(50)
  })

  it('square: returns the single dimension', () => {
    const t = makeTarget({ kind: 'rect', rect: { x: 0, y: 0, w: 48, h: 48 } })
    expect(effectiveWidth(t)).toBe(48)
  })
})

// ---------------------------------------------------------------------------
// translateSnapshot — translation invariance
// ---------------------------------------------------------------------------

describe('translateSnapshot', () => {
  const baseTarget: Target = {
    id: 'btn-ok',
    label: 'OK',
    shape: { kind: 'rect', rect: { x: 10, y: 10, w: 80, h: 44 } },
    zIndex: 0,
    consequenceTag: 'safe',
    occluded: false,
  }
  const snapshot = makeSnapshot([baseTarget])

  it('translates target bounds by (dx, dy)', () => {
    const translated = translateSnapshot(snapshot, 50, 100)
    const t = translated.targets[0]
    if (t.shape.kind !== 'rect') throw new Error('expected rect')
    expect(t.shape.rect.x).toBe(60)
    expect(t.shape.rect.y).toBe(110)
  })

  it('translation by (0, 0) produces equivalent snapshot', () => {
    const translated = translateSnapshot(snapshot, 0, 0)
    expect(translated.targets[0].shape).toEqual(snapshot.targets[0].shape)
  })
})

// ---------------------------------------------------------------------------
// hashSnapshot — stability
// ---------------------------------------------------------------------------

describe('hashSnapshot stability', () => {
  it('same target list → same hash on two calls', () => {
    const target: Target = {
      id: 'btn-delete',
      label: 'Delete',
      shape: { kind: 'rect', rect: { x: 100, y: 50, w: 80, h: 44 } },
      zIndex: 1,
      consequenceTag: 'destructive',
      occluded: false,
    }
    const s1 = makeSnapshot([target])
    const s2 = makeSnapshot([target])
    expect(hashSnapshot(s1)).toBe(hashSnapshot(s2))
  })

  it('different target lists → different hashes', () => {
    const a: Target = {
      id: 'a',
      label: 'A',
      shape: { kind: 'rect', rect: { x: 0, y: 0, w: 80, h: 44 } },
      zIndex: 0,
      consequenceTag: 'neutral',
      occluded: false,
    }
    const b: Target = { ...a, id: 'b', label: 'B' }
    const s1 = makeSnapshot([a])
    const s2 = makeSnapshot([b])
    expect(hashSnapshot(s1)).not.toBe(hashSnapshot(s2))
  })
})
