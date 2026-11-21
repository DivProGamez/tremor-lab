/**
 * dom/extract — read a REAL rendered specimen into an engine LayoutSnapshot (Opus).
 *
 * Read-only: uses getBoundingClientRect, getComputedStyle and
 * document.elementFromPoint. It never focuses, clicks or dispatches events.
 *
 * Coordinates: CSS px relative to the specimen root's border box, rounded to
 * 1/64 px (Chromium's layout unit) so the snapshot hash is stable.
 * Controls: elements marked [data-tl-target] inside the root, plus any
 * unmarked button / a[href] / input / [role=button] (reported as "unlabelled").
 */

import type { ConsequenceTag, LayoutSnapshot, Shape, Target } from '../engine/geometry/types.js'
import { buildSnapshot } from '../engine/geometry/snapshotHash.js'

export interface ExtractNote {
  readonly id: string
  readonly kind: 'occluded' | 'approximate-bounds' | 'zero-size' | 'hidden' | 'unlabelled'
  readonly message: string
}

export interface Extraction {
  readonly snapshot: LayoutSnapshot
  readonly notes: readonly ExtractNote[]
  readonly rootWidth: number
  readonly rootHeight: number
}

const q = (v: number) => Math.round(v * 64) / 64

const INTERACTIVE = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=checkbox], [role=link]'

function parsePx(s: string): number {
  const v = parseFloat(s)
  return Number.isFinite(v) ? v : 0
}

function isRotatedOrSkewed(el: Element): boolean {
  let node: Element | null = el
  while (node && !(node as HTMLElement).dataset?.['specimenRoot']) {
    const t = getComputedStyle(node).transform
    if (t && t !== 'none') {
      const m = /matrix\(([^)]+)\)/.exec(t)
      if (!m) return true // matrix3d or other
      const [a, b, c, d] = m[1]!.split(',').map(Number)
      if (Math.abs(b!) > 1e-6 || Math.abs(c!) > 1e-6 || Math.abs(a! - 1) > 1e-6 || Math.abs(d! - 1) > 1e-6) return true
    }
    node = node.parentElement
  }
  return false
}

function occlusionCheck(el: Element, r: DOMRect): boolean | null {
  // Only meaningful when the element is inside the viewport and visible.
  if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return null
  const inset = Math.min(4, r.width / 4, r.height / 4)
  const pts = [
    [r.left + r.width / 2, r.top + r.height / 2],
    [r.left + inset, r.top + inset],
    [r.right - inset, r.top + inset],
    [r.left + inset, r.bottom - inset],
    [r.right - inset, r.bottom - inset],
  ]
  let covered = 0
  let tested = 0
  for (const [x, y] of pts) {
    if (x! < 0 || y! < 0 || x! >= innerWidth || y! >= innerHeight) continue
    tested++
    const top = document.elementFromPoint(x!, y!)
    if (!top) continue
    // Overlay canvases / annotations above the specimen are pointer-events:none and ignored by hit testing.
    if (top !== el && !el.contains(top)) covered++
  }
  if (tested === 0) return null
  return covered === tested
}

export function extractSnapshot(root: HTMLElement, opts: { checkOcclusion?: boolean } = {}): Extraction {
  const rootRect = root.getBoundingClientRect()
  const notes: ExtractNote[] = []
  const all = Array.from(root.querySelectorAll<HTMLElement>(`[data-tl-target], ${INTERACTIVE}`))
  // Keep marked targets; drop interactive descendants of a marked target (nested controls count once).
  const marked = all.filter(el => el.hasAttribute('data-tl-target'))
  const unmarked = all.filter(el => !el.hasAttribute('data-tl-target') && !marked.some(m => m.contains(el)))
  const targets: Target[] = []
  let auto = 0
  ;[...marked, ...unmarked].forEach((el, domIndex) => {
    const isMarked = el.hasAttribute('data-tl-target')
    const id = isMarked ? el.getAttribute('data-tl-target')! : `unlabelled-${++auto}`
    const label = el.getAttribute('data-tl-label') ?? el.getAttribute('aria-label') ?? (el.textContent ?? '').trim().slice(0, 60) ?? id
    const consequence = (el.getAttribute('data-tl-consequence') as ConsequenceTag | null) ?? 'unknown'
    if (!isMarked) notes.push({ id, kind: 'unlabelled', message: `Unmarked interactive element (${el.tagName.toLowerCase()}) included with consequence "unknown".` })
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' && !root.closest('[data-probe-host]')) {
      notes.push({ id, kind: 'hidden', message: 'Hidden control; excluded.' })
      return
    }
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) {
      notes.push({ id, kind: 'zero-size', message: 'Zero-size control; excluded.' })
      return
    }
    const x = q(r.left - rootRect.left)
    const y = q(r.top - rootRect.top)
    const w = q(r.width)
    const h = q(r.height)
    const radius = Math.min(parsePx(cs.borderTopLeftRadius), w / 2, h / 2)
    let shape: Shape
    if (cs.borderTopLeftRadius.endsWith('%') && parseFloat(cs.borderTopLeftRadius) >= 50 && Math.abs(w - h) < 0.5) {
      shape = { kind: 'circle', circle: { cx: q(x + w / 2), cy: q(y + h / 2), radius: q(w / 2) } }
    } else if (radius >= w / 2 - 0.01 && radius >= h / 2 - 0.01 && Math.abs(w - h) < 0.5) {
      shape = { kind: 'circle', circle: { cx: q(x + w / 2), cy: q(y + h / 2), radius: q(w / 2) } }
    } else if (radius > 0) {
      shape = { kind: 'rounded', rect: { x, y, w, h, r: q(radius) } }
    } else {
      shape = { kind: 'rect', rect: { x, y, w, h } }
    }
    if (isRotatedOrSkewed(el)) notes.push({ id, kind: 'approximate-bounds', message: 'Rotated or skewed; bounds approximated.' })
    const zCss = parseInt(cs.zIndex, 10)
    const zIndex = (Number.isFinite(zCss) ? zCss : 0) * 1000 + domIndex
    let occluded = false
    if (opts.checkOcclusion !== false) {
      const o = occlusionCheck(el, r)
      if (o === true) {
        occluded = true
        notes.push({ id, kind: 'occluded', message: 'Covered by another element; excluded from the experiment.' })
      }
    }
    targets.push({ id, label, shape, zIndex, consequenceTag: consequence, occluded })
  })
  return {
    snapshot: buildSnapshot(targets, q(rootRect.width), q(rootRect.height)),
    notes,
    rootWidth: q(rootRect.width),
    rootHeight: q(rootRect.height),
  }
}
