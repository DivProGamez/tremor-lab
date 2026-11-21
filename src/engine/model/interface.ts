/**
 * Model interface for endpoint samplers.
 *
 * All models implement this interface. The UI selects a model by id.
 * M0 is always available. M1 requires calibration.json (K1).
 */

import type { Target, StimulationLevel } from '../geometry/types.js'
import type { RngStream } from '../rng/rng.js'

export interface ModelMeta {
  /** Machine-readable identifier, e.g. 'm0-zero-noise' */
  readonly id: string
  /** Human-readable description shown in the Evidence drawer */
  readonly description: string
  /** [min, max] CSS px — range from the dataset */
  readonly supportedWidthRangeCssPx: readonly [number, number]
  /** True if calibration.json must be loaded before use */
  readonly requiresCalibration: boolean
  /** Hash of the calibration file used, or null for calibration-free models */
  readonly calibrationHash: string | null
}

export interface SampleInput {
  readonly intendedTarget: Target
  readonly level: StimulationLevel
  /** Aim point in specimen-local CSS px */
  readonly aimPoint: { readonly x: number; readonly y: number }
  /** RNG stream for this trial. Must advance state to maintain prefix property. */
  readonly rng: RngStream
}

export interface Model {
  readonly meta: ModelMeta
  /**
   * Sample one endpoint for this trial.
   * Must consume at least one value from rng to maintain stream position.
   * Returns endpoint in specimen-local CSS px.
   */
  sample(input: SampleInput): { readonly x: number; readonly y: number }
}

/** Stimulation level metadata */
export const STIMULATION_LEVELS: Record<StimulationLevel, { label: string; mA: number }> = {
  none: { label: 'None', mA: 0 },
  light: { label: 'Light', mA: 15 },
  medium: { label: 'Medium', mA: 19 },
  strong: { label: 'Strong', mA: 23 },
}
