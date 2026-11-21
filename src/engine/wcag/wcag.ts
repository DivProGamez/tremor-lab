/**
 * WCAG 2.2 SC 2.5.8 Target Size (Minimum) — GEOMETRY ONLY (Opus).
 *
 * This is not a conformance verdict. It evaluates only:
 *  - size: bounding box at least 24 × 24 CSS px, or
 *  - spacing: a 24 CSS px diameter circle centred on the undersized target's
 *    bounding box intersects no other target and no other undersized
 *    target's circle.
 * The inline, equivalent, user-agent-control and essential exceptions are NOT
 * evaluated and are reported as "not assessed".
 * Touching (distance exactly equal to the limit) is treated as not intersecting.
 */

import type { LayoutSnapshot, Rect } from '../geometry/types.js'
import { shapeBounds } from '../geometry/containment.js'

export const SC258_MIN = 24

export type GeometryOutcome = 'size-ok' | 'spacing-ok' | 'fails-geometry'

export interface Sc258Row {
  readonly id: string
  readonly label: string
  readonly width: number
  readonly height: number
  readonly undersized: boolean
  readonly outcome: GeometryOutcome
  /** Ids whose rect or circle the 24 px circle intersects. */
  readonly conflicts: readonly string[]
  /** Smallest edge-to-edge gap to any other target (CSS px), or null if alone. */
  readonly nearestGap: number | null
}

export const SC258_LABEL = 'SC 2.5.8 geometry only — not a WCAG conformance verdict'
export const SC258_NOT_ASSESSED = ['inline exception', 'equivalent control', 'user-agent control', 'essential presentation']

function circleIntersectsRect(cx: number, cy: number, r: number, b: Rect): boolean {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w))
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h))
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy < r * r
}

export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w))
  const dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h))
  return Math.sqrt(dx * dx + dy * dy)
}

export function sc258Geometry(snapshot: LayoutSnapshot): Sc258Row[] {
  const live = snapshot.targets.filter(t => !t.occluded)
  const boxes = live.map(t => ({ t, b: shapeBounds(t.shape) }))
  const r = SC258_MIN / 2
  return boxes.map(({ t, b }) => {
    const undersized = b.w < SC258_MIN || b.h < SC258_MIN
    const cx = b.x + b.w / 2
    const cy = b.y + b.h / 2
    const conflicts: string[] = []
    let nearestGap: number | null = null
    for (const o of boxes) {
      if (o.t.id === t.id) continue
      const g = rectGap(b, o.b)
      nearestGap = nearestGap === null ? g : Math.min(nearestGap, g)
      if (!undersized) continue
      let hit = circleIntersectsRect(cx, cy, r, o.b)
      const oUnder = o.b.w < SC258_MIN || o.b.h < SC258_MIN
      if (!hit && oUnder) {
        const ox = o.b.x + o.b.w / 2
        const oy = o.b.y + o.b.h / 2
        const dx = cx - ox
        const dy = cy - oy
        hit = dx * dx + dy * dy < (2 * r) * (2 * r)
      }
      if (hit) conflicts.push(o.t.id)
    }
    const outcome: GeometryOutcome = !undersized ? 'size-ok' : conflicts.length === 0 ? 'spacing-ok' : 'fails-geometry'
    return { id: t.id, label: t.label, width: b.w, height: b.h, undersized, outcome, conflicts, nearestGap }
  })
}

export function outcomeText(o: GeometryOutcome): string {
  return o === 'size-ok' ? 'Size ≥ 24 px' : o === 'spacing-ok' ? 'Undersized, spacing geometry met' : 'Geometry not met'
}
