/**
 * Participant bootstrap for M1 (Opus). Resample the calibration's
 * participants with replacement, rebuild the sampler on that multiset, rerun
 * the same configuration (same seed, same trial indices), and take percentile
 * intervals of each pair's wrong-activation rate.
 *
 * This interval reflects between-participant variability of the source data.
 * Every replicate reuses the same seed and trial indices (common random
 * numbers), so Monte Carlo error is largely held fixed rather than included;
 * the Wilson interval reports that separately. Per planning/KILL-TEST.md the
 * UI leads with the participant interval. K6 found it under-covers held-out
 * people (43 % for nominal 90 %), and the UI says so.
 */

import type { LayoutSnapshot } from '../geometry/types.js'
import type { ExperimentConfig } from '../experiment/experiment.js'
import { allocateArrays, prepareExperiment, runTrialRange } from '../experiment/experiment.js'
import { makeEmpiricalResampler } from '../model/m1.js'
import type { LoadedCalibration } from '../model/calibrationRegistry.js'
import { CounterDraws, streamId } from '../rng/philox.js'
import type { StimulationLevel } from '../geometry/types.js'

export const PARTICIPANT_BOOTSTRAP_STREAM = streamId('tremor-lab/participant-bootstrap')

export interface BootstrapInterval {
  readonly lower: number
  readonly upper: number
  readonly confidence: number
  readonly replicates: number
  readonly method: 'participant-bootstrap-percentile'
}

export function resampleParticipants(nParticipants: number, seed: number, replicate: number): number[] {
  const d = new CounterDraws(seed, PARTICIPANT_BOOTSTRAP_STREAM, replicate)
  return Array.from({ length: nParticipants }, () => d.intBelow(nParticipants))
}

export function percentile(sorted: Float64Array | number[], q: number): number {
  const n = sorted.length
  const i = Math.min(n - 1, Math.max(0, Math.round(q * (n - 1))))
  return sorted[i]!
}

/**
 * One bootstrap replicate: returns, for each requested pair key "intended|activated"
 * (activated may be "miss"), the rate among trials intending `intended`.
 */
export function bootstrapReplicate(
  config: ExperimentConfig,
  snapshot: LayoutSnapshot,
  cal: LoadedCalibration,
  calHash: string,
  level: StimulationLevel,
  subset: readonly number[],
  pairKeys: readonly string[],
): number[] {
  const sampler = makeEmpiricalResampler(cal, level, calHash, { participantSubset: subset })
  const p = prepareExperiment(config, snapshot, sampler)
  const arr = allocateArrays(config.trials)
  runTrialRange(p, 0, config.trials, arr)
  const ids = p.targetIds
  return pairKeys.map(k => {
    const [a, b] = k.split('|')
    const ia = ids.indexOf(a!)
    const ib = b === 'miss' ? -1 : ids.indexOf(b!)
    let n = 0
    let hits = 0
    for (let t = 0; t < arr.intended.length; t++) {
      if (arr.intended[t] !== ia) continue
      n++
      if (arr.activated[t] === ib) hits++
    }
    return n ? hits / n : 0
  })
}

export function participantBootstrap(args: {
  config: ExperimentConfig
  snapshot: LayoutSnapshot
  cal: LoadedCalibration
  calHash: string
  level: StimulationLevel
  pairKeys: readonly string[]
  replicates?: number
  confidence?: number
}): Record<string, BootstrapInterval> {
  const B = args.replicates ?? 200
  const conf = args.confidence ?? 0.95
  const nP = args.cal.participants.length
  const samples = args.pairKeys.map(() => new Float64Array(B))
  for (let b = 0; b < B; b++) {
    const subset = resampleParticipants(nP, args.config.seed, b)
    const r = bootstrapReplicate(args.config, args.snapshot, args.cal, args.calHash, args.level, subset, args.pairKeys)
    r.forEach((v, i) => (samples[i]![b] = v))
  }
  const out: Record<string, BootstrapInterval> = {}
  args.pairKeys.forEach((k, i) => {
    const s = samples[i]!.slice().sort()
    out[k] = { lower: percentile(s, (1 - conf) / 2), upper: percentile(s, 1 - (1 - conf) / 2), confidence: conf, replicates: B, method: 'participant-bootstrap-percentile' }
  })
  return out
}
