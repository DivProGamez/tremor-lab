/**
 * Public API of the Tremor Lab engine.
 *
 * This module exports all types and functions that ui/ and dom/ need.
 * Nothing in here imports from the DOM, Node built-ins, or React.
 */

// RNG
export type { RngStream, KnownAnswer } from './rng/rng.js'
export { makeStream, captureAnswers } from './rng/rng.js'

// Geometry types
export type {
  Point,
  Rect,
  RoundedRect,
  Circle,
  Shape,
  ConsequenceTag,
  Target,
  StimulationLevel,
  LayoutSnapshot,
} from './geometry/types.js'

// Geometry utilities
export { containsPoint, shapeBounds } from './geometry/containment.js'
export {
  hashSnapshot,
  translateSnapshot,
  effectiveWidth,
  makeSnapshot,
  isWidthSupported,
  SUPPORTED_WIDTH_RANGE_CSS_PX,
} from './geometry/snapshot.js'

// Classification
export type { ClassifyResult } from './classify/classify.js'
export { classifyEndpoint, classifyBatch } from './classify/classify.js'

// Model
export type { ModelMeta, SampleInput, Model } from './model/interface.js'
export { STIMULATION_LEVELS } from './model/interface.js'
export { M0 } from './model/m0.js'
export type { CalibrationData, OffsetTable } from './model/m1-interface.js'
export { loadM1 } from './model/m1-interface.js'

// Stats
export type {
  TrialCounts,
  WilsonInterval,
  ConfusionCell,
  ConfusionMatrix,
  PairedComparison,
} from './stats/stats.js'
export {
  countsAreValid,
  wilsonInterval,
  buildConfusionMatrix,
  pairedComparison,
} from './stats/stats.js'

// ---------------------------------------------------------------------------
// Added by Opus (2026-11-21): counter RNG, hashing, samplers, experiment,
// summaries, paired comparison, SC 2.5.8 geometry, repair, evidence.
// ---------------------------------------------------------------------------
export { ENGINE_VERSION, APP_VERSION } from './version.js'
export { philox4x32, CounterDraws, streamId } from './rng/philox.js'
export { sha256, canonicalJson, hashValue } from './hash/sha256.js'
export { snapshotHash, buildSnapshot } from './geometry/snapshotHash.js'
export type { SamplerMeta, SamplerSpec, EndpointSampler, ModelKind } from './model/sampler.js'
export { ZERO_NOISE, makeWhatIfSpread, WHATIF_PRESETS, WHATIF_SIGMA_LIMITS } from './model/sampler.js'
export { makeEmpiricalResampler, validateCalibration } from './model/m1.js'
export type { ExperimentConfig, ExperimentResult, PreparedExperiment, TrialArrays } from './experiment/experiment.js'
export {
  runExperiment,
  prepareExperiment,
  runTrialRange,
  finalizeResult,
  allocateArrays,
  validateConfig,
  equalIntentWeights,
  MAX_TRIALS,
  OUTCOME_HIT,
  OUTCOME_WRONG,
  OUTCOME_MISS,
} from './experiment/experiment.js'
export type { ResultSummary, ControlSummary, PairFinding, RateWithInterval } from './stats/summary.js'
export { summarize, headlinePair, headlineSentence, pct, intervalTooWide } from './stats/summary.js'
export type { PairComparison, DiffInterval, PairedVerdict } from './stats/paired.js'
export { comparePair, newcombeDifference, pairingProblem, verdictText } from './stats/paired.js'
export type { Sc258Row, GeometryOutcome } from './wcag/wcag.js'
export { sc258Geometry, SC258_LABEL, SC258_NOT_ASSESSED, outcomeText, rectGap } from './wcag/wcag.js'
export type { Patch, PatchDecl, PatchSurface, CandidateEvaluation, GeometricChange, AllowedProperty } from './repair/repair.js'
export {
  ALLOWED_PROPERTIES,
  validateDecl,
  validatePatch,
  patchToCss,
  cssDiff,
  copyableCss,
  generateCandidates,
  geometricChange,
  rankCandidates,
} from './repair/repair.js'
export type { EvidenceFile, ReplayReport } from './evidence/evidence.js'
export {
  buildEvidence,
  parseEvidence,
  replayEvidence,
  serializeEvidence,
  samplerFromSpec,
  ASSUMPTIONS,
  DATASET_DOI,
  PAPER_DOI,
} from './evidence/evidence.js'
export { dialogPair, twoSquares, isolatedCircle, rectTarget, K2_FIXTURE } from './layouts/fixtures.js'

// Opus (K1 deviation follow-up): calibration registry and participant bootstrap.
export type { LoadedCalibration } from './model/calibrationRegistry.js'
export { registerCalibration, getCalibration, calibrationHash } from './model/calibrationRegistry.js'
export type { BootstrapInterval } from './stats/bootstrap.js'
export { participantBootstrap, bootstrapReplicate, resampleParticipants } from './stats/bootstrap.js'
