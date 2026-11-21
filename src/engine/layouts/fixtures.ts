/**
 * Pure geometric layout fixtures (Opus) used by the kill-test runner, the
 * cross-browser determinism check and the Analysis sweeps. They mirror the
 * built-in specimens' sizes but do not depend on the DOM.
 */

import type { ConsequenceTag, Target } from '../geometry/types.js'
import { buildSnapshot } from '../geometry/snapshotHash.js'
import type { LayoutSnapshot } from '../geometry/types.js'

export function rectTarget(
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  consequenceTag: ConsequenceTag = 'neutral',
  r = 0,
  zIndex = 0,
): Target {
  return {
    id,
    label,
    shape: r > 0 ? { kind: 'rounded', rect: { x, y, w, h, r } } : { kind: 'rect', rect: { x, y, w, h } },
    zIndex,
    consequenceTag,
    occluded: false,
  }
}

/**
 * Mobile action sheet: "Delete account" stacked above "Cancel", full width,
 * 44 px tall, configurable vertical gap. Mirrors the built-in dialog specimen.
 */
export function dialogPair(gap: number, height = 44, width = 278): LayoutSnapshot {
  const x0 = 21
  const y0 = 133
  return buildSnapshot(
    [
      rectTarget('delete', 'Delete account', x0, y0, width, height, 'destructive', 12, 0),
      rectTarget('cancel', 'Cancel', x0, y0 + height + gap, width, height, 'safe', 12, 1),
    ],
    320,
    320,
  )
}

/** Two equal square targets side by side. */
export function twoSquares(size: number, gap: number): LayoutSnapshot {
  return buildSnapshot(
    [
      rectTarget('a', 'A', 100, 100, size, size, 'safe', 0, 0),
      rectTarget('b', 'B', 100 + size + gap, 100, size, size, 'destructive', 0, 1),
    ],
    400,
    300,
  )
}

export function isolatedCircle(diameter: number): LayoutSnapshot {
  return buildSnapshot(
    [{ id: 'c', label: 'Target', shape: { kind: 'circle', circle: { cx: 200, cy: 200, radius: diameter / 2 } }, zIndex: 0, consequenceTag: 'neutral', occluded: false }],
    400,
    400,
  )
}

/** Fixed fixture for the cross-engine determinism test (K2). */
export const K2_FIXTURE = (): LayoutSnapshot => dialogPair(8)
