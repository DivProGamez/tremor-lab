/**
 * Pure containment tests for all shape types.
 *
 * Edge convention (half-open intervals, documented here and enforced uniformly):
 * - Left edge: INCLUSIVE  (x >= shape.left)
 * - Top edge:  INCLUSIVE  (y >= shape.top)
 * - Right edge: EXCLUSIVE (x < shape.right)
 * - Bottom edge: EXCLUSIVE (y < shape.bottom)
 *
 * This convention matches browser layout (integer pixels, left-to-right,
 * top-to-bottom) and prevents double-counting at shared borders.
 *
 * Rounded rectangles: the rectangular part uses the same half-open convention;
 * corner arcs use strict < for the arc distance.
 *
 * Circles: strict < for radius (a point exactly on the circumference is outside).
 */

import type { Shape, Rect, RoundedRect, Circle } from './types.js'

/**
 * Returns true if point (px, py) is inside the shape, using the half-open
 * convention described above.
 */
export function containsPoint(shape: Shape, px: number, py: number): boolean {
  switch (shape.kind) {
    case 'rect':
      return rectContains(shape.rect, px, py)
    case 'rounded':
      return roundedRectContains(shape.rect, px, py)
    case 'circle':
      return circleContains(shape.circle, px, py)
  }
}

function rectContains(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h
}

function roundedRectContains(rr: RoundedRect, px: number, py: number): boolean {
  const { x, y, w, h, r } = rr
  // Clamp corner radius to half the smaller dimension
  const radius = Math.min(r, w / 2, h / 2)

  // First check if the point is within the outer bounding box (half-open)
  if (px < x || px >= x + w || py < y || py >= y + h) return false

  // The four corner zones are squares of side `radius`.
  // If the point is NOT in a corner zone, it's inside.
  const inCornerX = px < x + radius || px >= x + w - radius
  const inCornerY = py < y + radius || py >= y + h - radius

  if (!inCornerX || !inCornerY) return true

  // The point is in one of the four corner squares.
  // Check whether it's inside the rounded arc.
  // Centre of the arc for each corner:
  let arcCx: number
  let arcCy: number

  if (px < x + radius) {
    arcCx = x + radius
  } else {
    arcCx = x + w - radius
  }

  if (py < y + radius) {
    arcCy = y + radius
  } else {
    arcCy = y + h - radius
  }

  const dx = px - arcCx
  const dy = py - arcCy
  // Strictly inside the arc (< radius²)
  return dx * dx + dy * dy < radius * radius
}

function circleContains(c: Circle, px: number, py: number): boolean {
  const dx = px - c.cx
  const dy = py - c.cy
  return dx * dx + dy * dy < c.radius * c.radius
}

/**
 * Returns the axis-aligned bounding box of a shape.
 */
export function shapeBounds(shape: Shape): Rect {
  switch (shape.kind) {
    case 'rect':
      return shape.rect
    case 'rounded':
      return { x: shape.rect.x, y: shape.rect.y, w: shape.rect.w, h: shape.rect.h }
    case 'circle':
      return {
        x: shape.circle.cx - shape.circle.radius,
        y: shape.circle.cy - shape.circle.radius,
        w: shape.circle.radius * 2,
        h: shape.circle.radius * 2,
      }
  }
}
