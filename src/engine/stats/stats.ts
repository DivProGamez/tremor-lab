/**
 * Core statistical functions for the experiment results.
 *
 * Implements:
 * - TrialCounts / rates
 * - Wilson score interval (shrinks with N)
 * - Confusion matrix construction
 * - Paired comparison (identical layouts → difference = 0)
 *
 * NOT implemented here (requires calibration data):
 * - Participant bootstrap interval
 *
 * Uncertainty policy (from KILL-TEST.md):
 * "Report two intervals and never merge them silently:
 * Monte Carlo (shrinks with N) and participant bootstrap (does not).
 * The UI leads with the participant interval."
 */

import type { ClassifyResult } from '../classify/classify.js'

// ---------------------------------------------------------------------------
// Core counts
// ---------------------------------------------------------------------------

export interface TrialCounts {
  readonly hits: number
  readonly wrongTarget: number
  readonly miss: number
  readonly total: number
}

/** Verify partition invariant: hits + wrongTarget + miss === total */
export function countsAreValid(c: TrialCounts): boolean {
  return c.hits + c.wrongTarget + c.miss === c.total &&
    c.hits >= 0 && c.wrongTarget >= 0 && c.miss >= 0
}

// ---------------------------------------------------------------------------
// Wilson score interval
// Reference: Wilson (1927), verified against Agresti & Coull (1998).
// ---------------------------------------------------------------------------

export interface WilsonInterval {
  readonly lower: number
  readonly upper: number
  readonly pointEstimate: number
  readonly n: number
  readonly confidence: number
}

/**
 * Compute the Wilson score interval for k successes in n trials.
 * confidence defaults to 0.95 (z = 1.96).
 *
 * Returns [0, 1] when n === 0.
 */
export function wilsonInterval(k: number, n: number, confidence = 0.95): WilsonInterval {
  const pointEstimate = n === 0 ? 0 : k / n

  if (n === 0) {
    return { lower: 0, upper: 1, pointEstimate: 0, n: 0, confidence }
  }

  // z-scores for common confidence levels
  const z = zScore(confidence)
  const z2 = z * z
  const pHat = k / n

  const centre = (pHat + z2 / (2 * n)) / (1 + z2 / n)
  const margin = (z / (1 + z2 / n)) * Math.sqrt(pHat * (1 - pHat) / n + z2 / (4 * n * n))

  return {
    lower: Math.max(0, centre - margin),
    upper: Math.min(1, centre + margin),
    pointEstimate,
    n,
    confidence,
  }
}

/** z-score for one-sided tail → two-sided interval */
function zScore(confidence: number): number {
  // Common values; use a polynomial approximation for others
  if (confidence === 0.95) return 1.959964
  if (confidence === 0.99) return 2.575829
  if (confidence === 0.90) return 1.644854
  // Rational approximation for other values (Abramowitz & Stegun 26.2.17)
  const p = (1 + confidence) / 2
  return rationalApproxNormInv(p)
}

function rationalApproxNormInv(p: number): number {
  const t = Math.sqrt(-2 * Math.log(1 - p))
  const c = [2.515517, 0.802853, 0.010328]
  const d = [1.432788, 0.189269, 0.001308]
  return t - (c[0] + c[1] * t + c[2] * t * t) / (1 + d[0] * t + d[1] * t * t + d[2] * t * t * t)
}

// ---------------------------------------------------------------------------
// Confusion matrix
// ---------------------------------------------------------------------------

export interface ConfusionCell {
  readonly intendedId: string
  readonly activatedId: string
  readonly count: number
  readonly rate: number
  readonly interval: WilsonInterval
}

export interface ConfusionMatrix {
  /** All (intended, activated) pairs with count > 0, plus intended → miss pairs */
  readonly cells: readonly ConfusionCell[]
  /** Miss rate per intended target */
  readonly missRates: Readonly<Record<string, WilsonInterval>>
  /** Total trials per intended target */
  readonly totalPerIntended: Readonly<Record<string, number>>
}

/**
 * Build a confusion matrix from an array of classification results.
 * Each entry pairs the intended target id with the ClassifyResult.
 */
export function buildConfusionMatrix(
  results: ReadonlyArray<{ intendedId: string; result: ClassifyResult }>,
): ConfusionMatrix {
  // Count (intended, activated) pairs
  const countMap = new Map<string, Map<string, number>>()
  const totalMap = new Map<string, number>()
  const missMap = new Map<string, number>()

  for (const { intendedId, result } of results) {
    totalMap.set(intendedId, (totalMap.get(intendedId) ?? 0) + 1)

    if (result.kind === 'hit' || result.kind === 'wrong-target') {
      const activatedId = result.targetId
      if (!countMap.has(intendedId)) countMap.set(intendedId, new Map())
      const inner = countMap.get(intendedId)!
      inner.set(activatedId, (inner.get(activatedId) ?? 0) + 1)
    } else {
      // miss
      missMap.set(intendedId, (missMap.get(intendedId) ?? 0) + 1)
    }
  }

  // Build cells
  const cells: ConfusionCell[] = []
  for (const [intendedId, inner] of countMap) {
    const total = totalMap.get(intendedId) ?? 0
    for (const [activatedId, count] of inner) {
      cells.push({
        intendedId,
        activatedId,
        count,
        rate: total > 0 ? count / total : 0,
        interval: wilsonInterval(count, total),
      })
    }
  }

  // Miss rates
  const missRates: Record<string, WilsonInterval> = {}
  for (const [intendedId, misses] of missMap) {
    const total = totalMap.get(intendedId) ?? 0
    missRates[intendedId] = wilsonInterval(misses, total)
  }
  // Ensure all intended targets appear in missRates even with 0 misses
  for (const intendedId of totalMap.keys()) {
    if (!(intendedId in missRates)) {
      missRates[intendedId] = wilsonInterval(0, totalMap.get(intendedId) ?? 0)
    }
  }

  return {
    cells: cells.sort((a, b) => b.count - a.count),
    missRates,
    totalPerIntended: Object.fromEntries(totalMap),
  }
}

// ---------------------------------------------------------------------------
// Paired comparison
// ---------------------------------------------------------------------------

export interface PairedComparison {
  readonly beforeRate: number
  readonly afterRate: number
  /**
   * Exact difference: afterRate - beforeRate.
   * When before and after are identical, this is exactly 0 (K8 invariant).
   */
  readonly difference: number
  readonly beforeInterval: WilsonInterval
  readonly afterInterval: WilsonInterval
  readonly n: number
  /**
   * True when the same seed, participant indices, and standardised draws
   * were used for both runs. If the control set changed, this is false
   * and the comparison is labelled "not paired".
   */
  readonly commonRandomNumbers: boolean
}

/**
 * Compute a paired comparison from two arrays of ClassifyResult.
 * The arrays must have the same length and use common random numbers.
 */
export function pairedComparison(
  _intendedId: string, // unused by Kiro's implementation; underscore added by Opus to satisfy noUnusedParameters
  before: ReadonlyArray<ClassifyResult>,
  after: ReadonlyArray<ClassifyResult>,
  commonRandomNumbers: boolean,
): PairedComparison {
  if (before.length !== after.length) {
    throw new RangeError(
      `Paired comparison requires equal-length arrays; got ${before.length} vs ${after.length}`,
    )
  }
  const n = before.length
  const beforeHits = before.filter(r => r.kind === 'hit').length
  const afterHits = after.filter(r => r.kind === 'hit').length

  const beforeRate = n > 0 ? beforeHits / n : 0
  const afterRate = n > 0 ? afterHits / n : 0

  return {
    beforeRate,
    afterRate,
    difference: afterRate - beforeRate,
    beforeInterval: wilsonInterval(beforeHits, n),
    afterInterval: wilsonInterval(afterHits, n),
    n,
    commonRandomNumbers,
  }
}
