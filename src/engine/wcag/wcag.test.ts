import { describe, it, expect } from 'vitest'
import { sc258Geometry, SC258_LABEL } from './wcag.js'
import { buildSnapshot } from '../geometry/snapshotHash.js'
import { rectTarget } from '../layouts/fixtures.js'

const row = (size: number, gap: number) =>
  buildSnapshot([rectTarget('a', 'A', 0, 0, size, size), rectTarget('b', 'B', size + gap, 0, size, size)], 200, 100)

describe('SC 2.5.8 geometry (Understanding document examples)', () => {
  it('20 px targets with a 4 px gap meet the spacing geometry', () => {
    const r = sc258Geometry(row(20, 4))
    expect(r.every(x => x.outcome === 'spacing-ok')).toBe(true)
  })
  it('20 px targets with zero gap do not meet the geometry', () => {
    const r = sc258Geometry(row(20, 0))
    expect(r.every(x => x.outcome === 'fails-geometry')).toBe(true)
  })
  it('24 px targets pass on size even when touching', () => {
    expect(sc258Geometry(row(24, 0)).every(x => x.outcome === 'size-ok')).toBe(true)
  })
  it('undersized target beside a large one: circle must clear the large rect', () => {
    const s = buildSnapshot([rectTarget('s', 'S', 0, 0, 16, 16), rectTarget('L', 'L', 18, 0, 48, 48)], 200, 100)
    const small = sc258Geometry(s).find(x => x.id === 's')!
    expect(small.outcome).toBe('fails-geometry')
    expect(small.conflicts).toEqual(['L'])
  })
  it('label states it is not a conformance verdict', () => {
    expect(SC258_LABEL).toMatch(/not a WCAG conformance verdict/)
  })
})
