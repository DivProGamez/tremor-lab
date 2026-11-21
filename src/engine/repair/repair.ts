/**
 * Rule-based, allow-listed CSS repair candidates (Opus).
 *
 * The engine only generates and ranks declarations; applying them to a real
 * rendered specimen and re-extracting geometry happens in src/dom/patch.ts.
 * No arbitrary redesign: every declaration must use an allow-listed property,
 * a specimen-declared selector and a strictly validated value.
 */

import type { LayoutSnapshot } from '../geometry/types.js'
import { shapeBounds } from '../geometry/containment.js'
import { canonicalJson } from '../hash/sha256.js'

export const ALLOWED_PROPERTIES = [
  'gap',
  'margin',
  'padding',
  'min-width',
  'min-height',
  'width',
  'height',
  'flex-direction',
  'order',
] as const
export type AllowedProperty = (typeof ALLOWED_PROPERTIES)[number]

export interface PatchDecl {
  readonly selector: string
  readonly property: string
  readonly from: string
  readonly to: string
}

export interface Patch {
  readonly id: string
  readonly title: string
  readonly rationale: string
  readonly decls: readonly PatchDecl[]
}

/** A property of a specimen element that the repair search may change. */
export interface PatchSurface {
  readonly selector: string
  readonly label: string
  readonly property: AllowedProperty
  readonly current: string
  /** Candidate values in order of increasing change. */
  readonly options: readonly string[]
  readonly kind: 'spacing' | 'size' | 'arrangement'
  /** Optional second property set to the same value (e.g. min-height with min-width). */
  readonly alsoProperty?: AllowedProperty
}

const SELECTOR_RE = /^\.[a-z][a-z0-9-]*(?: \.[a-z][a-z0-9-]*){0,2}$/
const LENGTH = '(?:0|[0-9]{1,3}(?:\\.[0-9]{1,2})?px)'
const LENGTHS_RE = new RegExp(`^${LENGTH}(?: ${LENGTH}){0,3}$`)
const SINGLE_LENGTH_RE = new RegExp(`^${LENGTH}$`)
const FLEX_DIRECTIONS = ['row', 'row-reverse', 'column', 'column-reverse']

export function isAllowedProperty(p: string): p is AllowedProperty {
  return (ALLOWED_PROPERTIES as readonly string[]).includes(p)
}

/** Returns an error message, or null when the declaration is acceptable. */
export function validateDecl(d: PatchDecl): string | null {
  if (!isAllowedProperty(d.property)) return `Property "${d.property}" is not on the allow-list.`
  if (!SELECTOR_RE.test(d.selector)) return `Selector "${d.selector}" is not a plain specimen class selector.`
  const v = d.to.trim()
  if (/url\(|@import|[;{}<>\\"'`]|expression|javascript:/i.test(v)) return 'Value contains a forbidden construct.'
  switch (d.property) {
    case 'flex-direction':
      return FLEX_DIRECTIONS.includes(v) ? null : 'flex-direction must be row, row-reverse, column or column-reverse.'
    case 'order':
      return /^-?[0-9]{1,2}$/.test(v) ? null : 'order must be an integer between -99 and 99.'
    case 'margin':
    case 'padding':
      return LENGTHS_RE.test(v) ? null : `${d.property} must be one to four px lengths (max 999px).`
    default:
      return SINGLE_LENGTH_RE.test(v) ? null : `${d.property} must be a single px length (max 999px).`
  }
}

export function validatePatch(p: Patch): string[] {
  const errors: string[] = []
  if (p.decls.length === 0) errors.push('Patch has no declarations.')
  p.decls.forEach((d, i) => {
    const e = validateDecl(d)
    if (e) errors.push(`#${i + 1}: ${e}`)
  })
  return errors
}

/** CSS text scoped under `scope` (e.g. [data-specimen-instance="after"]). Throws on invalid patches. */
export function patchToCss(scope: string, p: Patch): string {
  const errors = validatePatch(p)
  if (errors.length) throw new Error('Rejected patch: ' + errors.join(' '))
  if (!/^\[data-specimen-instance="[a-z0-9-]+"\]$/.test(scope)) throw new Error('Invalid scope selector.')
  return p.decls.map(d => `${scope} ${d.selector} { ${d.property}: ${d.to.trim()} !important; }`).join('\n')
}

export function cssDiff(p: Patch): string[] {
  const lines: string[] = []
  for (const d of p.decls) {
    lines.push(`  ${d.selector} {`)
    lines.push(`-   ${d.property}: ${d.from};`)
    lines.push(`+   ${d.property}: ${d.to};`)
    lines.push('  }')
  }
  return lines
}

export function copyableCss(p: Patch): string {
  return p.decls.map(d => `${d.selector} {\n  ${d.property}: ${d.to};\n}`).join('\n')
}

function pxValue(s: string): number {
  const m = /^(-?[0-9.]+)px$/.exec(s.trim())
  return m ? parseFloat(m[1]!) : 0
}

/**
 * Deterministic small grid: one declaration per candidate, in surface order,
 * each option in increasing magnitude. Plus combined spacing+size candidates
 * for the two smallest options of the first spacing and size surfaces.
 */
export function generateCandidates(surfaces: readonly PatchSurface[]): Patch[] {
  const out: Patch[] = []
  for (const s of surfaces) {
    for (const v of s.options) {
      if (v === s.current) continue
      const delta = s.property === 'flex-direction' || s.property === 'order' ? '' : ` (${pxValue(v) - pxValue(s.current) >= 0 ? '+' : ''}${pxValue(v) - pxValue(s.current)} px)`
      out.push({
        id: `${s.selector}|${s.property}|${v}`,
        title:
          s.kind === 'spacing'
            ? `Increase ${s.label} to ${v}${delta}`
            : s.kind === 'size'
              ? `Set ${s.label} to ${v}${delta}`
              : `Change ${s.label} to ${v}`,
        rationale:
          s.kind === 'spacing'
            ? 'Moves neighbouring controls apart so endpoints aimed at one land less often on the other.'
            : s.kind === 'size'
              ? 'Enlarges the hit region of the intended control; may also shrink the gap to neighbours.'
              : 'Rearranges controls so the destructive one is no longer the nearest neighbour.',
        decls: [
          { selector: s.selector, property: s.property, from: s.current, to: v },
          ...(s.alsoProperty ? [{ selector: s.selector, property: s.alsoProperty, from: s.current, to: v }] : []),
        ],
      })
    }
  }
  const sp = surfaces.find(s => s.kind === 'spacing')
  const sz = surfaces.find(s => s.kind === 'size')
  if (sp && sz) {
    for (let i = 0; i < Math.min(2, sp.options.length, sz.options.length); i++) {
      const a = sp.options[i]!
      const b = sz.options[i]!
      if (a === sp.current || b === sz.current) continue
      out.push({
        id: `combo|${a}|${b}`,
        title: `${sp.label} ${a} + ${sz.label} ${b}`,
        rationale: 'Combines a larger gap with a larger control.',
        decls: [
          { selector: sp.selector, property: sp.property, from: sp.current, to: a },
          { selector: sz.selector, property: sz.property, from: sz.current, to: b },
          ...(sz.alsoProperty ? [{ selector: sz.selector, property: sz.alsoProperty, from: sz.current, to: b }] : []),
        ],
      })
    }
  }
  return out
}

export interface GeometricChange {
  readonly controlSetChanged: boolean
  readonly noEffect: boolean
  /** Sum over controls of |Δx|+|Δy| of the bounding-box centre (CSS px). */
  readonly movedPx: number
  /** Sum over controls of |Δw|+|Δh| (CSS px). */
  readonly resizedPx: number
  readonly total: number
  /** Order of controls (by x then y) changed. */
  readonly reordered: boolean
}

export function geometricChange(before: LayoutSnapshot, after: LayoutSnapshot): GeometricChange {
  const ids = (s: LayoutSnapshot) => s.targets.filter(t => !t.occluded).map(t => t.id).sort()
  const controlSetChanged = canonicalJson(ids(before)) !== canonicalJson(ids(after))
  const aMap = new Map(after.targets.map(t => [t.id, shapeBounds(t.shape)]))
  let moved = 0
  let resized = 0
  for (const t of before.targets) {
    const b = shapeBounds(t.shape)
    const a = aMap.get(t.id)
    if (!a) continue
    moved += Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)) + Math.abs(a.y + a.h / 2 - (b.y + b.h / 2))
    resized += Math.abs(a.w - b.w) + Math.abs(a.h - b.h)
  }
  const order = (s: LayoutSnapshot) =>
    s.targets
      .map(t => ({ id: t.id, b: shapeBounds(t.shape) }))
      .sort((p, q) => p.b.y - q.b.y || p.b.x - q.b.x)
      .map(p => p.id)
      .join('|')
  const noEffect = !controlSetChanged && canonicalJson(before.targets) === canonicalJson(after.targets)
  return {
    controlSetChanged,
    noEffect,
    movedPx: moved,
    resizedPx: resized,
    total: moved + resized,
    reordered: !controlSetChanged && order(before) !== order(after),
  }
}

export interface CandidateEvaluation {
  readonly patch: Patch
  readonly change: GeometricChange
  readonly rateBefore: number
  readonly rateAfter: number
  /** Upper bound of the after-rate Wilson interval. */
  readonly afterUpper: number
  readonly pairedUpper: number
  readonly pairedLower: number
  readonly paired: boolean
}

/**
 * Rank: candidates whose after-rate upper bound is at or below the user's
 * exploratory threshold AND whose paired interval lies below zero come first,
 * ordered by smallest geometric change. Then the rest by after-rate.
 * Candidates with no effect or a changed control set are dropped.
 */
export function rankCandidates(evals: readonly CandidateEvaluation[], threshold: number, max = 3): {
  ranked: CandidateEvaluation[]
  sufficient: Set<string>
} {
  const usable = evals.filter(e => !e.change.noEffect && !e.change.controlSetChanged && e.paired)
  const ok = usable.filter(e => e.afterUpper <= threshold && e.pairedUpper < 0)
  const rest = usable.filter(e => !ok.includes(e) && e.pairedUpper < 0)
  ok.sort((a, b) => a.change.total - b.change.total || a.rateAfter - b.rateAfter || (a.patch.id < b.patch.id ? -1 : 1))
  rest.sort((a, b) => a.rateAfter - b.rateAfter || a.change.total - b.change.total || (a.patch.id < b.patch.id ? -1 : 1))
  const ranked = [...ok, ...rest].slice(0, max)
  return { ranked, sufficient: new Set(ok.map(e => e.patch.id)) }
}
