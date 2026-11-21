/**
 * Result summaries (Opus): per-control rates, wrong-neighbour pairs and the
 * confusion matrix, each count with a Wilson Monte Carlo interval.
 *
 * Interval policy (planning/KILL-TEST.md): Monte Carlo (Wilson) intervals only
 * describe simulation error and shrink with N. Participant-bootstrap model
 * intervals require participant-level calibration data; in what-if mode they
 * are reported as unavailable, never silently replaced.
 */

import type { ConsequenceTag, LayoutSnapshot } from '../geometry/types.js'
import { shapeBounds } from '../geometry/containment.js'
import { SUPPORTED_WIDTH_RANGE_CSS_PX } from '../geometry/snapshot.js'
import type { ExperimentResult } from '../experiment/experiment.js'
import { OUTCOME_HIT, OUTCOME_MISS, OUTCOME_WRONG } from '../experiment/experiment.js'
import { wilsonInterval, type WilsonInterval } from './stats.js'

export interface RateWithInterval {
  readonly k: number
  readonly n: number
  readonly rate: number
  readonly interval: WilsonInterval
}

function rate(k: number, n: number): RateWithInterval {
  return { k, n, rate: n > 0 ? k / n : 0, interval: wilsonInterval(k, n) }
}

export interface ControlSummary {
  readonly id: string
  readonly label: string
  readonly consequence: ConsequenceTag
  readonly widthPx: number
  readonly heightPx: number
  readonly effectiveWidth: number
  readonly inMeasuredRange: boolean
  readonly n: number
  readonly hit: RateWithInterval
  readonly wrong: RateWithInterval
  readonly miss: RateWithInterval
}

export interface PairFinding {
  readonly intendedId: string
  readonly intendedLabel: string
  readonly activatedId: string
  readonly activatedLabel: string
  readonly activatedConsequence: ConsequenceTag
  readonly intendedConsequence: ConsequenceTag
  readonly r: RateWithInterval
  /** True when a non-destructive intent activates a destructive control. */
  readonly destructive: boolean
}

export interface ResultSummary {
  readonly n: number
  readonly controls: readonly ControlSummary[]
  readonly pairs: readonly PairFinding[]
  /** matrix[i][j]: trials intending targetIds[i] that activated targetIds[j]; last column = miss. */
  readonly matrix: readonly (readonly number[])[]
  readonly targetIds: readonly string[]
  readonly totals: { readonly hit: number; readonly wrong: number; readonly miss: number }
}

export function summarize(result: ExperimentResult, snapshot: LayoutSnapshot): ResultSummary {
  const ids = result.targetIds
  const m = ids.length
  const matrix: number[][] = Array.from({ length: m }, () => new Array<number>(m + 1).fill(0))
  const { intended, activated, outcome } = result.arrays
  let hit = 0, wrong = 0, miss = 0
  for (let i = 0; i < intended.length; i++) {
    const a = activated[i]!
    matrix[intended[i]!]![a < 0 ? m : a]! += 1
    const o = outcome[i]
    if (o === OUTCOME_HIT) hit++
    else if (o === OUTCOME_WRONG) wrong++
    else if (o === OUTCOME_MISS) miss++
  }
  const byId = new Map(snapshot.targets.map(t => [t.id, t]))
  const controls: ControlSummary[] = ids.map((id, i) => {
    const t = byId.get(id)!
    const row = matrix[i]!
    const n = row.reduce((s, v) => s + v, 0)
    const h = row[i]!
    const ms = row[m]!
    const b = shapeBounds(t.shape)
    const ew = Math.min(b.w, b.h)
    return {
      id,
      label: t.label,
      consequence: t.consequenceTag,
      widthPx: b.w,
      heightPx: b.h,
      effectiveWidth: ew,
      inMeasuredRange: ew >= SUPPORTED_WIDTH_RANGE_CSS_PX[0] && ew <= SUPPORTED_WIDTH_RANGE_CSS_PX[1],
      n,
      hit: rate(h, n),
      wrong: rate(n - h - ms, n),
      miss: rate(ms, n),
    }
  })
  const pairs: PairFinding[] = []
  ids.forEach((iid, i) => {
    const n = controls[i]!.n
    if (n === 0) return
    ids.forEach((aid, j) => {
      if (i === j) return
      const k = matrix[i]![j]!
      const ti = byId.get(iid)!
      const ta = byId.get(aid)!
      pairs.push({
        intendedId: iid,
        intendedLabel: ti.label,
        activatedId: aid,
        activatedLabel: ta.label,
        intendedConsequence: ti.consequenceTag,
        activatedConsequence: ta.consequenceTag,
        r: rate(k, n),
        destructive: ta.consequenceTag === 'destructive' && ti.consequenceTag !== 'destructive',
      })
    })
  })
  pairs.sort((a, b) => b.r.k - a.r.k || b.r.rate - a.r.rate || (a.intendedId < b.intendedId ? -1 : 1))
  return { n: intended.length, controls, pairs, matrix, targetIds: ids, totals: { hit, wrong, miss } }
}

/**
 * The pair the headline reports. Prefer the specimen's declared focus pair
 * (e.g. Cancel → Delete account) even when its count is zero; otherwise the
 * destructive pair with the most events; otherwise the largest pair.
 */
export function headlinePair(
  summary: ResultSummary,
  focus?: { intendedId: string; activatedId: string },
): PairFinding | null {
  if (focus) {
    const f = summary.pairs.find(p => p.intendedId === focus.intendedId && p.activatedId === focus.activatedId)
    if (f) return f
  }
  const destructive = summary.pairs.filter(p => p.destructive && p.r.k > 0)
  if (destructive.length) return destructive[0]!
  return summary.pairs.find(p => p.r.k > 0) ?? summary.pairs[0] ?? null
}

export function pct(x: number, digits = 1): string {
  return (x * 100).toFixed(digits) + '%'
}

/** The required headline sentence, built only from computed counts. */
export function headlineSentence(p: PairFinding, modelPhrase: string, interval?: { lower: number; upper: number; label: string }): string {
  const lo = interval ? interval.lower : p.r.interval.lower
  const hi = interval ? interval.upper : p.r.interval.upper
  const label = interval ? interval.label : 'interval'
  return (
    `Of ${p.r.n} attempts aimed at ${p.intendedLabel}, ${p.r.k} ${p.r.k === 1 ? 'was' : 'were'} classified as ` +
    `activating ${p.activatedLabel} (${pct(p.r.rate)}, ${label} ${pct(lo)}–${pct(hi)}) ` +
    `under ${modelPhrase}.`
  )
}

/** True when a 95% Wilson interval is wider than `maxWidth` (default 10 pp). */
export function intervalTooWide(r: RateWithInterval, maxWidth = 0.1): boolean {
  return r.interval.upper - r.interval.lower > maxWidth
}
