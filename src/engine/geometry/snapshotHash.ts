/**
 * SHA-256 snapshot identity (Opus). Same payload as Kiro's hashSnapshot
 * (targets only; createdAt and viewport excluded) but collision-resistant.
 */
import type { LayoutSnapshot, Target } from './types.js'
import { hashValue } from '../hash/sha256.js'

export function snapshotPayload(targets: readonly Target[]): unknown {
  return targets.map(t => ({
    id: t.id,
    label: t.label,
    shape: t.shape,
    zIndex: t.zIndex,
    consequenceTag: t.consequenceTag,
    occluded: t.occluded,
  }))
}

export function snapshotHash(snapshot: LayoutSnapshot): string {
  return hashValue(snapshotPayload(snapshot.targets))
}

/** Build a snapshot whose id is its SHA-256 hash. Targets sorted by z then id. */
export function buildSnapshot(targets: readonly Target[], viewportWidth: number, viewportHeight: number): LayoutSnapshot {
  const sorted = [...targets].sort((a, b) => a.zIndex - b.zIndex || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const partial = { targets: sorted, viewportWidth, viewportHeight, createdAt: 0 }
  return { ...partial, id: hashValue(snapshotPayload(sorted)) }
}
