import { describe, it, expect } from 'vitest'
import {
  validateDecl,
  patchToCss,
  generateCandidates,
  geometricChange,
  rankCandidates,
  type Patch,
  type PatchSurface,
  type CandidateEvaluation,
} from './repair.js'
import { dialogPair } from '../layouts/fixtures.js'

const ok = (property: string, to: string, selector = '.tl-actions') => validateDecl({ selector, property, from: '8px', to })

describe('allow-list enforcement', () => {
  it('accepts allow-listed properties with valid values', () => {
    expect(ok('gap', '24px')).toBeNull()
    expect(ok('padding', '4px 8px')).toBeNull()
    expect(ok('flex-direction', 'column')).toBeNull()
    expect(ok('order', '-1')).toBeNull()
    expect(ok('min-height', '48px', '.tl-actions .tl-btn')).toBeNull()
  })
  it('rejects other properties', () => {
    for (const p of ['color', 'position', 'transform', 'display', 'background', 'z-index', 'pointer-events']) {
      expect(ok(p, '1px')).toMatch(/allow-list/)
    }
  })
  it('rejects url(), @import, injections and bad units', () => {
    expect(ok('gap', 'url(x)')).not.toBeNull()
    expect(ok('gap', '8px; color: red')).not.toBeNull()
    expect(ok('gap', '8px } body {')).not.toBeNull()
    expect(ok('gap', '2em')).not.toBeNull()
    expect(ok('gap', '-8px')).not.toBeNull()
    expect(ok('order', '1.5')).not.toBeNull()
    expect(ok('flex-direction', 'grid')).not.toBeNull()
  })
  it('rejects non-class selectors', () => {
    expect(ok('gap', '8px', 'body')).not.toBeNull()
    expect(ok('gap', '8px', '.a > .b')).not.toBeNull()
    expect(ok('gap', '8px', '#id')).not.toBeNull()
  })
  it('patchToCss scopes rules and throws on invalid patches', () => {
    const p: Patch = { id: 'x', title: '', rationale: '', decls: [{ selector: '.tl-actions', property: 'gap', from: '8px', to: '24px' }] }
    expect(patchToCss('[data-specimen-instance="after"]', p)).toBe('[data-specimen-instance="after"] .tl-actions { gap: 24px !important; }')
    expect(() => patchToCss('body', p)).toThrow()
    expect(() => patchToCss('[data-specimen-instance="after"]', { ...p, decls: [{ ...p.decls[0]!, property: 'color' }] })).toThrow()
  })
})

describe('candidate generation and ranking', () => {
  const surfaces: PatchSurface[] = [
    { selector: '.tl-actions', label: 'button gap', property: 'gap', current: '8px', options: ['16px', '24px', '32px'], kind: 'spacing' },
    { selector: '.tl-actions .tl-btn', label: 'button height', property: 'min-height', current: '44px', options: ['48px', '56px'], kind: 'size' },
  ]
  it('is deterministic and only uses allow-listed declarations', () => {
    const a = generateCandidates(surfaces)
    expect(a).toEqual(generateCandidates(surfaces))
    for (const p of a) for (const d of p.decls) expect(validateDecl(d)).toBeNull()
  })
  it('geometricChange detects no effect and movement', () => {
    expect(geometricChange(dialogPair(8), dialogPair(8)).noEffect).toBe(true)
    const g = geometricChange(dialogPair(8), dialogPair(24))
    expect(g.noEffect).toBe(false)
    expect(g.movedPx).toBe(16)
    expect(g.controlSetChanged).toBe(false)
  })
  it('ranks sufficient candidates by smallest geometric change', () => {
    const mk = (id: string, total: number, afterUpper: number, pairedUpper = -0.01): CandidateEvaluation => ({
      patch: { id, title: id, rationale: '', decls: [] },
      change: { controlSetChanged: false, noEffect: false, movedPx: total, resizedPx: 0, total, reordered: false },
      rateBefore: 0.1, rateAfter: afterUpper / 2, afterUpper, pairedUpper, pairedLower: -0.05, paired: true,
    })
    const { ranked, sufficient } = rankCandidates([mk('big', 30, 0.005), mk('small', 10, 0.009), mk('weak', 5, 0.2)], 0.01)
    expect(ranked.map(r => r.patch.id)).toEqual(['small', 'big', 'weak'])
    expect(sufficient.has('weak')).toBe(false)
  })
})
