/**
 * Endpoint samplers used by the experiment runner (Opus, 2026-11-21).
 *
 * Kiro's `Model` interface (interface.ts) is preserved; it takes Kiro's
 * sequential RngStream. The experiment runner needs counter-addressed draws,
 * so samplers here take a CounterDraws for one trial.
 *
 * Three families, never blended:
 *  - reference  : M0 zero-noise (test fixture, endpoint = aim point)
 *  - what-if    : W1 isotropic spread chosen by the user. NOT derived from any
 *                 dataset. This is the K1-blocked fallback authorised by
 *                 planning/KILL-TEST.md ("NO-GO, calibration only").
 *  - empirical  : M1 resampler of recorded offsets (m1.ts). Only constructible
 *                 from a real CalibrationData; the app ships none (K1 BLOCKED).
 */

import type { Target } from '../geometry/types.js'
import type { CounterDraws } from '../rng/philox.js'

export type ModelKind = 'reference' | 'what-if' | 'empirical'

export interface SamplerMeta {
  readonly id: string
  readonly kind: ModelKind
  readonly label: string
  readonly description: string
  readonly params: Readonly<Record<string, number | string>>
  readonly calibrationHash: string | null
  /** True only for samplers built from a real, hashed calibration file. */
  readonly dataDerived: boolean
}

export interface OffsetContext {
  readonly intended: Target
  /** min(w, h) of the intended control, assumption A3. */
  readonly effectiveWidth: number
}

export interface Offset {
  readonly dx: number
  readonly dy: number
}

export interface EndpointSampler {
  readonly meta: SamplerMeta
  /** Offset from the aim point. Must consume draws in a fixed pattern per trial. */
  offset(draws: CounterDraws, ctx: OffsetContext): Offset
}

/** Serializable description of a sampler; enters the config and result hash. */
export type SamplerSpec =
  | { readonly id: 'm0-zero-noise' }
  | { readonly id: 'w1-whatif-isotropic'; readonly sigmaCssPx: number }
  | { readonly id: 'm1-empirical'; readonly level: 'none' | 'light' | 'medium' | 'strong'; readonly calibrationHash: string }

export const ZERO_NOISE: EndpointSampler = {
  meta: {
    id: 'm0-zero-noise',
    kind: 'reference',
    label: 'M0 · zero noise (reference)',
    description: 'Endpoint equals aim point. A test reference, not a tremor model.',
    params: {},
    calibrationHash: null,
    dataDerived: false,
  },
  offset(draws) {
    draws.uint32() // keep the draw pattern fixed
    return { dx: 0, dy: 0 }
  },
}

export const WHATIF_SIGMA_LIMITS: readonly [number, number] = [0.5, 60]

/**
 * W1 — what-if isotropic spread. Offsets are σ·(z1, z2) with z from the exact
 * Irwin–Hall(12) approximation to a standard normal (support ±6σ).
 * σ is a user choice in CSS px. Nothing about it is calibrated.
 */
export function makeWhatIfSpread(sigmaCssPx: number): EndpointSampler {
  if (!(sigmaCssPx >= WHATIF_SIGMA_LIMITS[0] && sigmaCssPx <= WHATIF_SIGMA_LIMITS[1])) {
    throw new RangeError(`σ must be within ${WHATIF_SIGMA_LIMITS[0]}–${WHATIF_SIGMA_LIMITS[1]} CSS px`)
  }
  return {
    meta: {
      id: 'w1-whatif-isotropic',
      kind: 'what-if',
      label: `W1 · what-if spread σ = ${sigmaCssPx} px`,
      description:
        'Synthetic what-if sensitivity model: isotropic, approximately normal endpoint spread with a ' +
        'user-chosen standard deviation in CSS px, centred on the aim point. Not derived from the ' +
        'induced-tremor dataset (K1 blocked); it explores geometry sensitivity only.',
      params: { sigmaCssPx },
      calibrationHash: null,
      dataDerived: false,
    },
    offset(draws) {
      const z1 = draws.approxNormal()
      const z2 = draws.approxNormal()
      return { dx: sigmaCssPx * z1, dy: sigmaCssPx * z2 }
    },
  }
}

/** What-if presets offered in the UI. Labels are spreads, not tremor levels. */
export const WHATIF_PRESETS: readonly { readonly id: string; readonly label: string; readonly sigma: number }[] = [
  { id: 'tight', label: 'Tight', sigma: 4 },
  { id: 'moderate', label: 'Moderate', sigma: 8 },
  { id: 'wide', label: 'Wide', sigma: 12 },
  { id: 'very-wide', label: 'Very wide', sigma: 16 },
]
