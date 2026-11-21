/**
 * Paired before/after comparison with common random numbers (K8), Opus.
 *
 * For one (intended → activated) pair, d_i = after_i − before_i over the trials
 * that intended the same control in both runs (identical by construction when
 * the comparison is paired). Interval: paired bootstrap percentile over trial
 * indices, resampled with Philox draws so it is itself reproducible.
 * When pairing is impossible (control set changed, different seed, sampler or
 * intent set) the comparison is labelled "not paired" and an independent
 * Newcombe hybrid-score interval is used instead.
 */

import type { ExperimentResult } from '../experiment/experiment.js'
import { CounterDraws, streamId } from '../rng/philox.js'
import { canonicalJson } from '../hash/sha256.js'
import { wilsonInterval } from './stats.js'

export type PairedVerdict = 'identical' | 'reduced' | 'increased' | 'no-reliable-change'

export interface DiffInterval {
  readonly lower: number
  readonly upper: number
  readonly confidence: number
  readonly method: 'paired-bootstrap-percentile' | 'newcombe-hybrid-score' | 'exact-zero'
  readonly resamples?: number
}

export interface PairComparison {
  readonly intendedId: string
  readonly activatedId: string
  readonly paired: boolean
  readonly notPairedReason: string | null
  readonly nBefore: number
  readonly nAfter: number
  readonly kBefore: number
  readonly kAfter: number
  readonly rateBefore: number
  readonly rateAfter: number
  readonly difference: number
  readonly interval: DiffInterval
  /** Trials that activated the pair before but not after, and vice versa. */
  readonly fixedTrials: number
  readonly newTrials: number
  readonly verdict: PairedVerdict
}

export const BOOTSTRAP_STREAM = streamId('tremor-lab/paired-bootstrap')

export function pairingProblem(before: ExperimentResult, after: ExperimentResult): string | null {
  if (before.config.seed !== after.config.seed) return 'Different seeds.'
  if (before.config.trials !== after.config.trials) return 'Different trial counts.'
  if (canonicalJson(before.config.sampler) !== canonicalJson(after.config.sampler)) return 'Different models.'
  if (canonicalJson(before.targetIds) !== canonicalJson(after.targetIds)) {
    return 'Controls were added or removed; comparison is not paired.'
  }
  if (canonicalJson(before.config.intentWeights) !== canonicalJson(after.config.intentWeights)) return 'Different intent mix.'
  return null
}

/** Newcombe (1998) method 10: difference of independent proportions p2 − p1. */
export function newcombeDifference(k1: number, n1: number, k2: number, n2: number, confidence = 0.95): DiffInterval {
  const a = wilsonInterval(k1, n1, confidence)
  const b = wilsonInterval(k2, n2, confidence)
  const p1 = n1 ? k1 / n1 : 0
  const p2 = n2 ? k2 / n2 : 0
  const d = p2 - p1
  const lower = d - Math.sqrt((p2 - b.lower) ** 2 + (a.upper - p1) ** 2)
  const upper = d + Math.sqrt((b.upper - p2) ** 2 + (p1 - a.lower) ** 2)
  return { lower: Math.max(-1, lower), upper: Math.min(1, upper), confidence, method: 'newcombe-hybrid-score' }
}

function verdictOf(iv: DiffInterval, allZero: boolean): PairedVerdict {
  if (allZero) return 'identical'
  if (iv.upper < 0) return 'reduced'
  if (iv.lower > 0) return 'increased'
  return 'no-reliable-change'
}

export function comparePair(
  before: ExperimentResult,
  after: ExperimentResult,
  intendedId: string,
  activatedId: string,
  opts: { resamples?: number; confidence?: number } = {},
): PairComparison {
  const B = opts.resamples ?? 2000
  const conf = opts.confidence ?? 0.95
  const problem = pairingProblem(before, after)
  const bi = before.targetIds.indexOf(intendedId)
  const ba = before.targetIds.indexOf(activatedId)
  const ai = after.targetIds.indexOf(intendedId)
  const aa = after.targetIds.indexOf(activatedId)

  const countPair = (r: ExperimentResult, ii: number, ia: number) => {
    let n = 0, k = 0
    for (let t = 0; t < r.arrays.intended.length; t++) {
      if (r.arrays.intended[t] !== ii) continue
      n++
      if (ia >= 0 && r.arrays.activated[t] === ia) k++
    }
    return { n, k }
  }
  const cb = countPair(before, bi, ba)
  const ca = countPair(after, ai, aa)
  const rateBefore = cb.n ? cb.k / cb.n : 0
  const rateAfter = ca.n ? ca.k / ca.n : 0

  if (problem) {
    const iv = newcombeDifference(cb.k, cb.n, ca.k, ca.n, conf)
    return {
      intendedId, activatedId, paired: false, notPairedReason: problem,
      nBefore: cb.n, nAfter: ca.n, kBefore: cb.k, kAfter: ca.k, rateBefore, rateAfter,
      difference: rateAfter - rateBefore, interval: iv, fixedTrials: 0, newTrials: 0,
      verdict: verdictOf(iv, false),
    }
  }

  // Paired: same trial indices intend the same control (common random numbers).
  const diffs: number[] = []
  let fixed = 0, added = 0
  for (let t = 0; t < before.arrays.intended.length; t++) {
    if (before.arrays.intended[t] !== bi) continue
    const x = before.arrays.activated[t] === ba ? 1 : 0
    const y = after.arrays.activated[t] === aa ? 1 : 0
    diffs.push(y - x)
    if (x === 1 && y === 0) fixed++
    if (x === 0 && y === 1) added++
  }
  const m = diffs.length
  const difference = rateAfter - rateBefore
  if (fixed === 0 && added === 0) {
    const iv: DiffInterval = { lower: 0, upper: 0, confidence: conf, method: 'exact-zero' }
    return {
      intendedId, activatedId, paired: true, notPairedReason: null,
      nBefore: cb.n, nAfter: ca.n, kBefore: cb.k, kAfter: ca.k, rateBefore, rateAfter,
      difference: 0, interval: iv, fixedTrials: 0, newTrials: 0, verdict: 'identical',
    }
  }
  const means = new Float64Array(B)
  for (let b = 0; b < B; b++) {
    const d = new CounterDraws(before.config.seed, BOOTSTRAP_STREAM, b)
    let s = 0
    for (let j = 0; j < m; j++) s += diffs[d.intBelow(m)]!
    means[b] = s / m
  }
  means.sort()
  const lo = means[Math.min(B - 1, Math.max(0, Math.floor((B * (1 - conf)) / 2 + 1e-9)))]!
  const hi = means[Math.min(B - 1, Math.max(0, Math.ceil((B * (1 + conf)) / 2 - 1e-9) - 1))]!
  const iv: DiffInterval = { lower: lo, upper: hi, confidence: conf, method: 'paired-bootstrap-percentile', resamples: B }
  return {
    intendedId, activatedId, paired: true, notPairedReason: null,
    nBefore: cb.n, nAfter: ca.n, kBefore: cb.k, kAfter: ca.k, rateBefore, rateAfter,
    difference, interval: iv, fixedTrials: fixed, newTrials: added, verdict: verdictOf(iv, false),
  }
}

export function verdictText(c: PairComparison): string {
  switch (c.verdict) {
    case 'identical':
      return 'Identical outcomes on every paired trial (difference exactly 0).'
    case 'reduced':
      return 'Fewer wrong activations in the preview; the interval excludes zero.'
    case 'increased':
      return 'More wrong activations in the preview; the interval excludes zero.'
    default:
      return 'No reliable change at this trial count.'
  }
}

export { wilsonInterval }
