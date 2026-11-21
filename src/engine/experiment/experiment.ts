/**
 * Experiment runner (Opus, 2026-11-21).
 *
 * seed + intent weights + sampler + layout snapshot → per-trial endpoints,
 * outcomes and a SHA-256 result hash.
 *
 * Common random numbers (K8): trial i always uses CounterDraws(seed, TRIAL_STREAM, i).
 * Draw 0 picks the intended control from the intent weights over target ids
 * sorted by id (never by DOM order, so a patch that reorders controls does not
 * reassign intents). Remaining draws belong to the sampler. Therefore, for the
 * same seed/sampler/intent set, trial i has the same intended control and the
 * same standardised offset in any layout; only the aim point moves.
 */

import type { LayoutSnapshot, Target } from '../geometry/types.js'
import { shapeBounds } from '../geometry/containment.js'
import { classifyEndpoint } from '../classify/classify.js'
import { CounterDraws, streamId } from '../rng/philox.js'
import { hashValue } from '../hash/sha256.js'
import { snapshotHash } from '../geometry/snapshotHash.js'
import type { EndpointSampler, SamplerMeta, SamplerSpec } from '../model/sampler.js'
import { WHATIF_SIGMA_LIMITS } from '../model/sampler.js'
import { APP_VERSION, ENGINE_VERSION } from '../version.js'

export const TRIAL_STREAM = streamId('tremor-lab/trial')
export const MAX_TRIALS = 20000

export interface ExperimentConfig {
  /** Unsigned 32-bit integer. */
  readonly seed: number
  readonly trials: number
  readonly sampler: SamplerSpec
  /** Integer weights per target id (A6). Missing ids weigh 0. */
  readonly intentWeights: Readonly<Record<string, number>>
  /** Assumption A5. Only 'lift' is implemented. */
  readonly activation: 'lift'
}

export const OUTCOME_HIT = 0
export const OUTCOME_WRONG = 1
export const OUTCOME_MISS = 2

export interface TrialArrays {
  readonly intended: Int32Array // index into targetIds
  readonly activated: Int32Array // index into targetIds, -1 for miss
  readonly outcome: Uint8Array
  readonly ex: Float64Array
  readonly ey: Float64Array
}

export interface PreparedExperiment {
  readonly config: ExperimentConfig
  readonly snapshot: LayoutSnapshot
  readonly snapshotHash: string
  readonly sampler: EndpointSampler
  /** All non-occluded target ids, sorted. Index space for intended/activated. */
  readonly targetIds: readonly string[]
  /** Ids with positive weight, sorted, with cumulative integer weights. */
  readonly intentIds: readonly string[]
  readonly intentCumulative: readonly number[]
  readonly intentTotal: number
  readonly targetsById: ReadonlyMap<string, Target>
}

export interface ExperimentResult {
  readonly config: ExperimentConfig
  readonly snapshotHash: string
  readonly sampler: SamplerMeta
  readonly targetIds: readonly string[]
  readonly intentIds: readonly string[]
  readonly arrays: TrialArrays
  readonly resultHash: string
  readonly appVersion: string
  readonly engineVersion: string
}

export function validateConfig(config: ExperimentConfig, snapshot: LayoutSnapshot): string[] {
  const errors: string[] = []
  if (!Number.isInteger(config.seed) || config.seed < 0 || config.seed > 0xffffffff) {
    errors.push('Seed must be a whole number from 0 to 4294967295.')
  }
  if (!Number.isInteger(config.trials) || config.trials < 1 || config.trials > MAX_TRIALS) {
    errors.push(`Trials must be a whole number from 1 to ${MAX_TRIALS}.`)
  }
  if (config.sampler.id === 'w1-whatif-isotropic') {
    const s = config.sampler.sigmaCssPx
    if (!(s >= WHATIF_SIGMA_LIMITS[0] && s <= WHATIF_SIGMA_LIMITS[1])) {
      errors.push(`Spread σ must be between ${WHATIF_SIGMA_LIMITS[0]} and ${WHATIF_SIGMA_LIMITS[1]} CSS px.`)
    }
  }
  const live = snapshot.targets.filter(t => !t.occluded)
  if (live.length === 0) errors.push('No controls detected in this specimen.')
  let total = 0
  for (const [id, w] of Object.entries(config.intentWeights)) {
    if (!Number.isInteger(w) || w < 0 || w > 1000) errors.push(`Intent weight for ${id} must be a whole number 0–1000.`)
    if (live.some(t => t.id === id)) total += w > 0 ? w : 0
  }
  if (live.length > 0 && total === 0) errors.push('At least one control needs a positive intent weight.')
  if (config.activation !== 'lift') errors.push('Only lift activation (A5) is implemented.')
  return errors
}

export function prepareExperiment(
  config: ExperimentConfig,
  snapshot: LayoutSnapshot,
  sampler: EndpointSampler,
): PreparedExperiment {
  const errors = validateConfig(config, snapshot)
  if (errors.length) throw new RangeError(errors.join(' '))
  const live = snapshot.targets.filter(t => !t.occluded)
  const targetIds = live.map(t => t.id).sort()
  const intentIds = targetIds.filter(id => (config.intentWeights[id] ?? 0) > 0)
  const intentCumulative: number[] = []
  let acc = 0
  for (const id of intentIds) {
    acc += config.intentWeights[id]!
    intentCumulative.push(acc)
  }
  return {
    config,
    snapshot,
    snapshotHash: snapshotHash(snapshot),
    sampler,
    targetIds,
    intentIds,
    intentCumulative,
    intentTotal: acc,
    targetsById: new Map(live.map(t => [t.id, t])),
  }
}

export function allocateArrays(n: number): TrialArrays {
  return {
    intended: new Int32Array(n),
    activated: new Int32Array(n),
    outcome: new Uint8Array(n),
    ex: new Float64Array(n),
    ey: new Float64Array(n),
  }
}

/** Run trials [from, to) into `out`. Pure apart from writing to `out`. */
export function runTrialRange(p: PreparedExperiment, from: number, to: number, out: TrialArrays): void {
  const idIndex = new Map(p.targetIds.map((id, i) => [id, i]))
  const seed = p.config.seed
  for (let i = from; i < to; i++) {
    const d = new CounterDraws(seed, TRIAL_STREAM, i)
    const r = d.intBelow(p.intentTotal)
    let k = 0
    while (p.intentCumulative[k]! <= r) k++
    const intendedId = p.intentIds[k]!
    const target = p.targetsById.get(intendedId)!
    const b = shapeBounds(target.shape)
    const aimX = b.x + b.w / 2 // A2: aim at the visual centre
    const aimY = b.y + b.h / 2
    const off = p.sampler.offset(d, { intended: target, effectiveWidth: Math.min(b.w, b.h) })
    const ex = aimX + off.dx
    const ey = aimY + off.dy
    const c = classifyEndpoint({ x: ex, y: ey }, intendedId, p.snapshot)
    out.intended[i] = idIndex.get(intendedId)!
    out.ex[i] = ex
    out.ey[i] = ey
    if (c.kind === 'miss') {
      out.outcome[i] = OUTCOME_MISS
      out.activated[i] = -1
    } else {
      out.outcome[i] = c.kind === 'hit' ? OUTCOME_HIT : OUTCOME_WRONG
      out.activated[i] = idIndex.get(c.targetId)!
    }
  }
}

export function computeResultHash(p: PreparedExperiment, arrays: TrialArrays): string {
  return hashValue({
    app: APP_VERSION,
    engine: ENGINE_VERSION,
    sampler: { id: p.sampler.meta.id, params: p.sampler.meta.params, calibrationHash: p.sampler.meta.calibrationHash },
    snapshotHash: p.snapshotHash,
    config: p.config,
    targetIds: p.targetIds,
    intended: Array.from(arrays.intended),
    activated: Array.from(arrays.activated),
    ex: Array.from(arrays.ex),
    ey: Array.from(arrays.ey),
  })
}

export function finalizeResult(p: PreparedExperiment, arrays: TrialArrays): ExperimentResult {
  return {
    config: p.config,
    snapshotHash: p.snapshotHash,
    sampler: p.sampler.meta,
    targetIds: p.targetIds,
    intentIds: p.intentIds,
    arrays,
    resultHash: computeResultHash(p, arrays),
    appVersion: APP_VERSION,
    engineVersion: ENGINE_VERSION,
  }
}

export function runExperiment(
  config: ExperimentConfig,
  snapshot: LayoutSnapshot,
  sampler: EndpointSampler,
): ExperimentResult {
  const p = prepareExperiment(config, snapshot, sampler)
  const arrays = allocateArrays(config.trials)
  runTrialRange(p, 0, config.trials, arrays)
  return finalizeResult(p, arrays)
}

/** Equal weights (A6 default) for every non-occluded control. */
export function equalIntentWeights(snapshot: LayoutSnapshot): Record<string, number> {
  const w: Record<string, number> = {}
  for (const t of snapshot.targets) if (!t.occluded) w[t.id] = 1
  return w
}
