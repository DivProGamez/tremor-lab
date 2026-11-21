/**
 * M1 — empirical resampler (Opus, 2026-11-21). Implements the algorithm in
 * planning/ARCHITECTURE.md against Kiro's CalibrationData contract.
 *
 * STATUS IN THIS BUILD: the code path exists and is unit-tested against a
 * clearly labelled synthetic fixture, but the app ships NO calibration file
 * because K1 is blocked (data/raw/phone_data.zip absent). The UI therefore
 * never constructs this sampler.
 *
 * Per trial: pick a virtual participant (uniform over participants present in
 * the cell) → pick one of that participant's recorded offsets for the nearest
 * measured width → scale by the interpolated spread ratio (A7) → rotate into
 * one of four approach directions (exact 90° rotations, no trig) → add to aim.
 * Offsets are expected in the movement frame (dx along From→Target, dy across).
 */

import type { CalibrationData, OffsetTable } from './m1-interface.js'
import type { EndpointSampler, Offset, OffsetContext } from './sampler.js'
import type { CounterDraws } from '../rng/philox.js'
import type { StimulationLevel } from '../geometry/types.js'

export interface EmpiricalOptions {
  /** Restrict to these participant indices (used by participant bootstrap). */
  readonly participantSubset?: readonly number[]
}

function rms(values: readonly number[]): number {
  if (values.length === 0) return 0
  let s = 0
  for (const v of values) s += v * v
  return Math.sqrt(s / values.length)
}

/** Radial spread of a table: sqrt(mean(dx² + dy²)). Calibration-time only (not in the draw path). */
export function tableSpread(t: OffsetTable): number {
  return Math.sqrt(rms(t.dxValues) ** 2 + rms(t.dyValues) ** 2)
}

export function validateCalibration(cal: CalibrationData): string[] {
  const errors: string[] = []
  if (!cal.sourceDoi) errors.push('sourceDoi missing')
  if (!/^[0-9a-f]{64}$/.test(cal.archiveHash)) errors.push('archiveHash must be a SHA-256 hex digest')
  if (!(cal.devicePxPerCssPx > 0)) errors.push('devicePxPerCssPx must be positive')
  for (const t of cal.offsetTables) {
    const n = t.dxValues.length
    if (t.dyValues.length !== n || t.participantIndices.length !== n) {
      errors.push(`table ${t.level}/${t.targetWidthCssPx}: column lengths differ`)
    }
    if (t.participantIndices.some(p => p < 0 || p >= cal.participants.length)) {
      errors.push(`table ${t.level}/${t.targetWidthCssPx}: participant index out of range`)
    }
  }
  return errors
}

export function makeEmpiricalResampler(
  cal: CalibrationData,
  level: StimulationLevel,
  calibrationHash: string,
  opts: EmpiricalOptions = {},
): EndpointSampler {
  const errors = validateCalibration(cal)
  if (errors.length) throw new Error('Calibration rejected: ' + errors.join('; '))
  const tables = cal.offsetTables
    .filter(t => t.level === level)
    .slice()
    .sort((a, b) => a.targetWidthCssPx - b.targetWidthCssPx)
  if (tables.length === 0) throw new Error(`No offset tables for level ${level}`)
  const spreads = tables.map(tableSpread)
  const widths = tables.map(t => t.targetWidthCssPx)
  const subset = opts.participantSubset

  // Per table: participant → list of record indices (respecting the subset multiset).
  const byParticipant = tables.map(t => {
    const map = new Map<number, number[]>()
    t.participantIndices.forEach((p, i) => {
      const list = map.get(p) ?? []
      list.push(i)
      map.set(p, list)
    })
    const order = subset ? subset.filter(p => map.has(p)) : [...map.keys()].sort((a, b) => a - b)
    return { map, order }
  })

  function spreadAt(w: number): number {
    if (w <= widths[0]!) return spreads[0]!
    if (w >= widths[widths.length - 1]!) return spreads[spreads.length - 1]!
    for (let i = 0; i < widths.length - 1; i++) {
      const a = widths[i]!
      const b = widths[i + 1]!
      if (w >= a && w <= b) return spreads[i]! + ((w - a) / (b - a)) * (spreads[i + 1]! - spreads[i]!)
    }
    return spreads[spreads.length - 1]!
  }

  function nearestTable(w: number): number {
    let best = 0
    for (let i = 1; i < widths.length; i++) {
      if (Math.abs(widths[i]! - w) < Math.abs(widths[best]! - w)) best = i
    }
    return best
  }

  return {
    meta: {
      id: 'm1-empirical',
      kind: 'empirical',
      label: `M1 · empirical resampler (${level})`,
      description:
        'Resamples recorded touch offsets from the calibration file for the nearest measured width, ' +
        'scaled by interpolated spread (A7) and rotated into one of four approach directions.',
      params: { level },
      calibrationHash,
      dataDerived: true,
    },
    offset(draws: CounterDraws, ctx: OffsetContext): Offset {
      const ti = nearestTable(ctx.effectiveWidth)
      const t = tables[ti]!
      const { map, order } = byParticipant[ti]!
      if (order.length === 0) {
        draws.uint32(); draws.uint32(); draws.uint32()
        return { dx: 0, dy: 0 }
      }
      const p = order[draws.intBelow(order.length)]!
      const recs = map.get(p)!
      const r = recs[draws.intBelow(recs.length)]!
      const dir = draws.intBelow(4)
      const base = spreads[ti]!
      const scale = base > 0 ? spreadAt(ctx.effectiveWidth) / base : 1
      const a = t.dxValues[r]! * scale
      const c = t.dyValues[r]! * scale
      // Exact quarter-turn rotations: 0°, 90°, 180°, 270°.
      switch (dir) {
        case 0: return { dx: a, dy: c }
        case 1: return { dx: -c, dy: a }
        case 2: return { dx: -a, dy: -c }
        default: return { dx: c, dy: -a }
      }
    },
  }
}
