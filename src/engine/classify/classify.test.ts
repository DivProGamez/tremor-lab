/**
 * Classification unit tests — K3 invariants.
 *
 * Tests verify:
 * - Interior endpoint on intended target → hit
 * - Interior endpoint on other target → wrong-target
 * - Endpoint in gap → miss
 * - Z-order: topmost target wins
 * - Occluded targets are skipped
 * - Isolated target never produces wrong-target
 * - M0 interior aim always hits
 */
import { describe, it, expect } from 'vitest'
import { classifyEndpoint } from './classify.js'
import { makeSnapshot } from '../geometry/snapshot.js'
import type { Target } from '../geometry/types.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeTarget(id: string, x: number, y: number, w: number, h: number, z = 0): Target {
  return {
    id,
    label: id,
    shape: { kind: 'rect', rect: { x, y, w, h } },
    zIndex: z,
    consequenceTag: 'neutral',
    occluded: false,
  }
}

// Two side-by-side buttons with a 4px gap
const cancel = makeTarget('cancel', 10, 10, 80, 44, 0)
const deleteBtn = makeTarget('delete', 98, 10, 80, 44, 0)
const twoButtonSnapshot = makeSnapshot([cancel, deleteBtn])

// ---------------------------------------------------------------------------
// Basic classification
// ---------------------------------------------------------------------------

describe('classifyEndpoint — basic cases (K3)', () => {
  it('endpoint inside intended target → hit', () => {
    const result = classifyEndpoint({ x: 50, y: 32 }, 'cancel', twoButtonSnapshot)
    expect(result.kind).toBe('hit')
    if (result.kind === 'hit') expect(result.targetId).toBe('cancel')
  })

  it('endpoint inside a different target → wrong-target', () => {
    const result = classifyEndpoint({ x: 138, y: 32 }, 'cancel', twoButtonSnapshot)
    expect(result.kind).toBe('wrong-target')
    if (result.kind === 'wrong-target') expect(result.targetId).toBe('delete')
  })

  it('endpoint in the gap between targets → miss', () => {
    // Gap is x = 90..97 (cancel ends at 90, delete starts at 98)
    const result = classifyEndpoint({ x: 94, y: 32 }, 'cancel', twoButtonSnapshot)
    expect(result.kind).toBe('miss')
  })

  it('endpoint outside all targets → miss', () => {
    const result = classifyEndpoint({ x: 500, y: 500 }, 'cancel', twoButtonSnapshot)
    expect(result.kind).toBe('miss')
  })
})

// ---------------------------------------------------------------------------
// Z-order: topmost target wins
// ---------------------------------------------------------------------------

describe('classifyEndpoint — z-order (K3)', () => {
  it('endpoint in overlapping region activates topmost target', () => {
    // Two overlapping buttons; z=1 is on top
    const bottom = makeTarget('bottom', 0, 0, 80, 44, 0)
    const top = makeTarget('top', 20, 0, 80, 44, 1)  // overlaps with bottom at x=20..79
    const snapshot = makeSnapshot([bottom, top])

    // Point at x=40, y=20 is in both; top should win
    const result = classifyEndpoint({ x: 40, y: 20 }, 'bottom', snapshot)
    expect(result.kind).toBe('wrong-target')
    if (result.kind === 'wrong-target') expect(result.targetId).toBe('top')
  })

  it('endpoint in non-overlapping part of bottom target → activates bottom', () => {
    const bottom = makeTarget('bottom', 0, 0, 80, 44, 0)
    const top = makeTarget('top', 20, 0, 80, 44, 1)
    const snapshot = makeSnapshot([bottom, top])

    // x=10 is only in bottom
    const result = classifyEndpoint({ x: 10, y: 20 }, 'bottom', snapshot)
    expect(result.kind).toBe('hit')
  })
})

// ---------------------------------------------------------------------------
// Occluded targets are excluded
// ---------------------------------------------------------------------------

describe('classifyEndpoint — occluded targets (K3)', () => {
  it('occluded target is never activated', () => {
    const occluded: Target = {
      ...makeTarget('occluded', 10, 10, 80, 44, 0),
      occluded: true,
    }
    const snapshot = makeSnapshot([occluded])

    // Even though the endpoint is inside the shape, occluded means excluded
    const result = classifyEndpoint({ x: 50, y: 32 }, 'occluded', snapshot)
    expect(result.kind).toBe('miss')
  })
})

// ---------------------------------------------------------------------------
// Isolated target — no wrong-target possible (K3 invariant)
// ---------------------------------------------------------------------------

describe('classifyEndpoint — isolated target invariant (K3)', () => {
  const single = makeTarget('only', 10, 10, 80, 44, 0)
  const snapshot = makeSnapshot([single])

  it('endpoint inside isolated target → hit', () => {
    expect(classifyEndpoint({ x: 50, y: 32 }, 'only', snapshot).kind).toBe('hit')
  })

  it('endpoint outside isolated target → miss (never wrong-target)', () => {
    const result = classifyEndpoint({ x: 500, y: 500 }, 'only', snapshot)
    expect(result.kind).toBe('miss')
    expect(result.kind).not.toBe('wrong-target')
  })

  it('endpoints around isolated target are only hit or miss', () => {
    const testPoints = [
      { x: 50, y: 32 },   // inside
      { x: 9, y: 32 },    // left of target
      { x: 91, y: 32 },   // right of target (10 + 80 = 90, exclusive)
      { x: 50, y: 9 },    // above
      { x: 50, y: 55 },   // below (10 + 44 = 54, exclusive)
      { x: 0, y: 0 },     // top-left corner of viewport
    ]
    for (const pt of testPoints) {
      const result = classifyEndpoint(pt, 'only', snapshot)
      expect(result.kind).not.toBe('wrong-target')
    }
  })
})

// ---------------------------------------------------------------------------
// Edge cases — rounded corners
// ---------------------------------------------------------------------------

describe('classifyEndpoint — rounded corners (K3)', () => {
  const roundedTarget: Target = {
    id: 'rounded',
    label: 'Rounded',
    shape: { kind: 'rounded', rect: { x: 0, y: 0, w: 100, h: 100, r: 20 } },
    zIndex: 0,
    consequenceTag: 'neutral',
    occluded: false,
  }
  const snapshot = makeSnapshot([roundedTarget])

  it('corner that is outside the arc → miss', () => {
    // Arc centre at (20, 20), radius 20. Point (0, 0) is 28.3px away → outside
    const result = classifyEndpoint({ x: 0, y: 0 }, 'rounded', snapshot)
    expect(result.kind).toBe('miss')
  })

  it('interior point → hit', () => {
    const result = classifyEndpoint({ x: 50, y: 50 }, 'rounded', snapshot)
    expect(result.kind).toBe('hit')
  })

  it('corner interior to the arc → hit', () => {
    // Arc centre (20, 20), radius 20. Point (10, 10) is 14.1px away → inside arc
    const result = classifyEndpoint({ x: 10, y: 10 }, 'rounded', snapshot)
    expect(result.kind).toBe('hit')
  })
})

// ---------------------------------------------------------------------------
// M0 invariant: interior aim always hits
// ---------------------------------------------------------------------------

describe('M0 invariant — interior aim always hits (K3)', () => {
  it('aim at exact centre of button → hit', () => {
    // Button: x=10..89, y=10..53. Centre: (49, 31).
    const result = classifyEndpoint({ x: 49, y: 31 }, 'cancel', twoButtonSnapshot)
    expect(result.kind).toBe('hit')
  })

  it('aim at any interior point of target → hit (12 samples)', () => {
    const btn = makeTarget('btn', 20, 20, 60, 40, 0)
    const snap = makeSnapshot([btn])
    const interiorPoints = [
      { x: 30, y: 30 }, { x: 40, y: 30 }, { x: 50, y: 30 }, { x: 70, y: 30 },
      { x: 30, y: 40 }, { x: 40, y: 40 }, { x: 50, y: 40 }, { x: 70, y: 40 },
      { x: 30, y: 50 }, { x: 40, y: 50 }, { x: 50, y: 50 }, { x: 70, y: 50 },
    ]
    for (const pt of interiorPoints) {
      expect(classifyEndpoint(pt, 'btn', snap).kind).toBe('hit')
    }
  })
})
