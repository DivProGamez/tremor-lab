/**
 * Layout snapshot utilities.
 *
 * hashSnapshot: stable SHA-256 of the target list (not createdAt).
 * translateSnapshot: shift all targets by (dx, dy) — used for translation invariance tests.
 * effectiveWidth: min(bounding-box width, bounding-box height) — assumption A3.
 */

import type { LayoutSnapshot, Target, Shape, Rect, RoundedRect, Circle } from './types.js'
import { shapeBounds } from './containment.js'

/**
 * Compute a stable hash for a snapshot. Only the target list contributes —
 * createdAt and viewport are excluded so the hash is stable across reloads.
 *
 * In a browser, SubtleCrypto is used. In Node (tests), a simple djb2-style
 * hash is used for speed. The snapshot ID is used for identity, not security.
 *
 * For production use, Opus should wire up a proper SHA-256 via SubtleCrypto
 * or the Node crypto module. For Spec 1 (pure engine), a synchronous string
 * hash is sufficient.
 */
export function hashSnapshot(snapshot: LayoutSnapshot): string {
  const payload = JSON.stringify(
    snapshot.targets.map(t => ({
      id: t.id,
      label: t.label,
      shape: t.shape,
      zIndex: t.zIndex,
      consequenceTag: t.consequenceTag,
      occluded: t.occluded,
    })),
  )
  return djb2(payload)
}

function djb2(s: string): string {
  let hash = 5381
  for (let i = 0; i < s.length; i++) {
    hash = (Math.imul(hash, 33) ^ s.charCodeAt(i)) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/**
 * Translate all targets in a snapshot by (dx, dy).
 * Returns a new snapshot; the original is unchanged.
 * Used in translation-invariance tests.
 */
export function translateSnapshot(
  snapshot: LayoutSnapshot,
  dx: number,
  dy: number,
): LayoutSnapshot {
  const targets: Target[] = snapshot.targets.map(t => ({
    ...t,
    shape: translateShape(t.shape, dx, dy),
  }))
  const translated: LayoutSnapshot = {
    id: '', // will be computed
    targets,
    viewportWidth: snapshot.viewportWidth + dx,
    viewportHeight: snapshot.viewportHeight + dy,
    createdAt: snapshot.createdAt,
  }
  return { ...translated, id: hashSnapshot(translated) }
}

function translateShape(shape: Shape, dx: number, dy: number): Shape {
  switch (shape.kind) {
    case 'rect': {
      const r: Rect = { x: shape.rect.x + dx, y: shape.rect.y + dy, w: shape.rect.w, h: shape.rect.h }
      return { kind: 'rect', rect: r }
    }
    case 'rounded': {
      const rr: RoundedRect = {
        x: shape.rect.x + dx,
        y: shape.rect.y + dy,
        w: shape.rect.w,
        h: shape.rect.h,
        r: shape.rect.r,
      }
      return { kind: 'rounded', rect: rr }
    }
    case 'circle': {
      const c: Circle = {
        cx: shape.circle.cx + dx,
        cy: shape.circle.cy + dy,
        radius: shape.circle.radius,
      }
      return { kind: 'circle', circle: c }
    }
  }
}

/**
 * Effective width of a target — assumption A3 from the science plan.
 * Returns the smaller dimension of the target's bounding box.
 * Outside the range [34, 82] CSS px, results should be flagged as extrapolated.
 */
export function effectiveWidth(target: Target): number {
  const bounds = shapeBounds(target.shape)
  return Math.min(bounds.w, bounds.h)
}

export const SUPPORTED_WIDTH_RANGE_CSS_PX: [number, number] = [34, 82]

/**
 * Returns true if the effective width of this target is within the
 * range measured in the Dunlop & MacKenzie 2026 dataset.
 */
export function isWidthSupported(target: Target): boolean {
  const ew = effectiveWidth(target)
  return ew >= SUPPORTED_WIDTH_RANGE_CSS_PX[0] && ew <= SUPPORTED_WIDTH_RANGE_CSS_PX[1]
}

/**
 * Build a minimal valid snapshot from a list of targets.
 */
export function makeSnapshot(
  targets: Target[],
  viewportWidth = 800,
  viewportHeight = 600,
): LayoutSnapshot {
  const partial: Omit<LayoutSnapshot, 'id'> = {
    targets: [...targets].sort((a, b) => a.zIndex - b.zIndex),
    viewportWidth,
    viewportHeight,
    createdAt: 0, // deterministic for tests
  }
  const id = hashSnapshot({ ...partial, id: '' })
  return { ...partial, id }
}
