/**
 * Core geometry types for the layout snapshot.
 *
 * All coordinates are in CSS px, relative to the specimen container.
 * Positive x is right, positive y is down.
 */

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Rect {
  /** Left edge (inclusive in containment checks) */
  readonly x: number
  /** Top edge (inclusive) */
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface RoundedRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  /** Corner radius in CSS px. Clamped to min(w, h) / 2 at runtime. */
  readonly r: number
}

export interface Circle {
  readonly cx: number
  readonly cy: number
  readonly radius: number
}

export type Shape =
  | { readonly kind: 'rect'; readonly rect: Rect }
  | { readonly kind: 'rounded'; readonly rect: RoundedRect }
  | { readonly kind: 'circle'; readonly circle: Circle }

export type ConsequenceTag = 'safe' | 'destructive' | 'neutral' | 'unknown'

export interface Target {
  readonly id: string
  readonly label: string
  readonly shape: Shape
  /**
   * Higher z-index = on top. When two targets overlap, the one with the higher
   * z-index is the one whose containment is checked first.
   */
  readonly zIndex: number
  readonly consequenceTag: ConsequenceTag
  /**
   * True if this target is fully covered by another element and therefore
   * unreachable by touch. Occluded targets are excluded from experiments.
   */
  readonly occluded: boolean
}

export type StimulationLevel = 'none' | 'light' | 'medium' | 'strong'

export interface LayoutSnapshot {
  /** Stable hash of the target list, computed by hashSnapshot(). */
  readonly id: string
  /**
   * Targets in ascending z-order (last element is topmost).
   * Classification iterates in reverse (topmost first).
   */
  readonly targets: readonly Target[]
  readonly viewportWidth: number
  readonly viewportHeight: number
  readonly createdAt: number
}
