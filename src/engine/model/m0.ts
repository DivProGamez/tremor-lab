/**
 * M0 — Zero-noise reference model.
 *
 * The endpoint equals the aim point exactly. No randomness is drawn.
 * One RNG value is consumed per call to maintain stream position for K2 prefix tests.
 *
 * Uses:
 * - K3 invariant: interior aim always hits (zero-noise model)
 * - Test fixture for classification tests
 * - Baseline to verify that classification is correct before adding noise
 */

import type { Model, ModelMeta, SampleInput } from './interface.js'
import { SUPPORTED_WIDTH_RANGE_CSS_PX } from '../geometry/snapshot.js'

const META: ModelMeta = {
  id: 'm0-zero-noise',
  description:
    'Zero-noise reference model. Endpoint equals aim point exactly. ' +
    'Used for invariant tests only — not a realistic tremor model.',
  supportedWidthRangeCssPx: SUPPORTED_WIDTH_RANGE_CSS_PX,
  requiresCalibration: false,
  calibrationHash: null,
}

export const M0: Model = {
  meta: META,
  sample(input: SampleInput) {
    // Consume one RNG value to maintain stream position (K2 prefix property).
    input.rng.nextUint32()
    return { x: input.aimPoint.x, y: input.aimPoint.y }
  },
}
