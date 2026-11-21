/**
 * Endpoint classification — pure function.
 *
 * Given a layout snapshot and an endpoint, returns whether the endpoint
 * represents a hit (on the intended target), wrong-target (on a different
 * non-occluded target), or miss (on no target).
 *
 * Z-order rule: iterate targets in descending z-order (topmost first).
 * The first target that contains the endpoint determines the outcome.
 * Occluded targets are skipped entirely.
 *
 * This module has no side effects and no imports from the DOM.
 */

import type { LayoutSnapshot } from '../geometry/types.js'
import { containsPoint } from '../geometry/containment.js'

export type ClassifyResult =
  | { readonly kind: 'hit'; readonly targetId: string }
  | { readonly kind: 'wrong-target'; readonly targetId: string }
  | { readonly kind: 'miss' }

/**
 * Classify a single endpoint (px, py) against a layout snapshot.
 *
 * @param endpoint - The touch/click endpoint in specimen-local CSS px.
 * @param intendedTargetId - The id of the target the user was aiming at.
 * @param snapshot - The layout snapshot with all targets in ascending z-order.
 * @returns hit, wrong-target, or miss.
 */
export function classifyEndpoint(
  endpoint: { readonly x: number; readonly y: number },
  intendedTargetId: string,
  snapshot: LayoutSnapshot,
): ClassifyResult {
  // Iterate targets in descending z-order (topmost first)
  const targets = [...snapshot.targets].reverse()

  for (const target of targets) {
    if (target.occluded) continue
    if (containsPoint(target.shape, endpoint.x, endpoint.y)) {
      if (target.id === intendedTargetId) {
        return { kind: 'hit', targetId: target.id }
      } else {
        return { kind: 'wrong-target', targetId: target.id }
      }
    }
  }

  return { kind: 'miss' }
}

/**
 * Classify a batch of endpoints, all intending the same target.
 * Returns an array of ClassifyResult in the same order as endpoints.
 */
export function classifyBatch(
  endpoints: ReadonlyArray<{ readonly x: number; readonly y: number }>,
  intendedTargetId: string,
  snapshot: LayoutSnapshot,
): ClassifyResult[] {
  return endpoints.map(ep => classifyEndpoint(ep, intendedTargetId, snapshot))
}
