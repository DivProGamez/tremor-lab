/**
 * DOM-free engine test — REQ-10.
 *
 * This test runs in Vitest's node environment (no jsdom, no browser globals).
 * It imports the entire engine public API and verifies that:
 * 1. The imports succeed without errors.
 * 2. No DOM globals are referenced at module load time.
 * 3. Core functions execute without throwing.
 *
 * If this test fails with "window is not defined" or similar, the engine
 * has acquired a DOM dependency that must be removed.
 */
import { describe, it, expect } from 'vitest'

// Import the full public API — if any module imports from DOM, this will throw
import {
  makeStream,
  makeSnapshot,
  containsPoint,
  classifyEndpoint,
  M0,
  wilsonInterval,
  pairedComparison,
  STIMULATION_LEVELS,
  SUPPORTED_WIDTH_RANGE_CSS_PX,
} from '../../src/engine/index.js'

import type { Target } from '../../src/engine/geometry/types.js'

// Opus: reference the import so tsc's noUnusedLocals passes (it was imported but unused).
void pairedComparison

describe('Engine is DOM-free (REQ-10)', () => {
  it('engine index imports succeed in node environment', () => {
    // If we get here, all imports loaded without DOM errors
    expect(typeof makeStream).toBe('function')
    expect(typeof classifyEndpoint).toBe('function')
    expect(typeof wilsonInterval).toBe('function')
  })

  it('makeStream works without browser globals', () => {
    const stream = makeStream(42, 'dom-free-test')
    expect(typeof stream.nextUint32()).toBe('number')
  })

  it('containsPoint works without browser globals', () => {
    const result = containsPoint(
      { kind: 'rect', rect: { x: 0, y: 0, w: 100, h: 50 } },
      50, 25,
    )
    expect(result).toBe(true)
  })

  it('classifyEndpoint works without browser globals', () => {
    const target: Target = {
      id: 'btn',
      label: 'Button',
      shape: { kind: 'rect', rect: { x: 0, y: 0, w: 100, h: 50 } },
      zIndex: 0,
      consequenceTag: 'neutral',
      occluded: false,
    }
    const snapshot = makeSnapshot([target])
    const result = classifyEndpoint({ x: 50, y: 25 }, 'btn', snapshot)
    expect(result.kind).toBe('hit')
  })

  it('M0 model works without browser globals', () => {
    const rng = makeStream(1, 'dom-free-m0')
    const target: Target = {
      id: 'btn',
      label: 'Button',
      shape: { kind: 'rect', rect: { x: 0, y: 0, w: 100, h: 50 } },
      zIndex: 0,
      consequenceTag: 'neutral',
      occluded: false,
    }
    const endpoint = M0.sample({
      intendedTarget: target,
      level: 'none',
      aimPoint: { x: 50, y: 25 },
      rng,
    })
    expect(endpoint.x).toBe(50)
    expect(endpoint.y).toBe(25)
  })

  it('wilsonInterval works without browser globals', () => {
    const r = wilsonInterval(5, 10)
    expect(r.lower).toBeGreaterThanOrEqual(0)
    expect(r.upper).toBeLessThanOrEqual(1)
  })

  it('STIMULATION_LEVELS and SUPPORTED_WIDTH_RANGE_CSS_PX are accessible', () => {
    expect(STIMULATION_LEVELS.none.mA).toBe(0)
    expect(STIMULATION_LEVELS.strong.mA).toBe(23)
    expect(SUPPORTED_WIDTH_RANGE_CSS_PX[0]).toBe(34)
    expect(SUPPORTED_WIDTH_RANGE_CSS_PX[1]).toBe(82)
  })
})
