/**
 * dom/hittest — read-only DOM oracle (Opus). Compares the engine's geometric
 * classifier with the browser's own hit testing (document.elementFromPoint)
 * on a point grid. The geometric classifier remains the source of truth; this
 * measures agreement and lists disagreements.
 */

import type { LayoutSnapshot } from '../engine/geometry/types.js'
import { containsPoint } from '../engine/geometry/containment.js'

export function geometricTargetAt(snapshot: LayoutSnapshot, x: number, y: number): string | null {
  for (let i = snapshot.targets.length - 1; i >= 0; i--) {
    const t = snapshot.targets[i]!
    if (t.occluded) continue
    if (containsPoint(t.shape, x, y)) return t.id
  }
  return null
}

export function domTargetAt(root: HTMLElement, x: number, y: number): string | null {
  const rr = root.getBoundingClientRect()
  const el = document.elementFromPoint(rr.left + x, rr.top + y)
  if (!el || !root.contains(el)) return null
  const t = el.closest('[data-tl-target]')
  return t && root.contains(t) ? t.getAttribute('data-tl-target') : null
}

export interface OracleReport {
  readonly points: number
  readonly agree: number
  readonly agreement: number
  /** Grid points outside the viewport: elementFromPoint cannot test them, so they are not counted. */
  readonly untested: number
  readonly disagreements: readonly { x: number; y: number; geometric: string | null; dom: string | null }[]
}

export function oracleAgreement(root: HTMLElement, snapshot: LayoutSnapshot, step = 2): OracleReport {
  const rr = root.getBoundingClientRect()
  let points = 0
  let agree = 0
  let untested = 0
  const disagreements: { x: number; y: number; geometric: string | null; dom: string | null }[] = []
  for (let y = 0.5; y < rr.height; y += step) {
    for (let x = 0.5; x < rr.width; x += step) {
      const cx = rr.left + x
      const cy = rr.top + y
      if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) {
        untested++
        continue
      }
      points++
      const g = geometricTargetAt(snapshot, x, y)
      const d = domTargetAt(root, x, y)
      if (g === d) agree++
      else if (disagreements.length < 200) disagreements.push({ x, y, geometric: g, dom: d })
    }
  }
  return { points, agree, agreement: points ? agree / points : 1, untested, disagreements }
}
