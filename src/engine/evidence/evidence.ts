/**
 * Evidence export / import / replay (Opus).
 *
 * An evidence file holds everything needed to recompute a run: the layout
 * snapshot, the configuration and the sampler spec. Replay reruns the engine
 * on the stored snapshot and compares the recomputed result hash with the
 * stored one. Imported files are treated strictly as data and schema-checked.
 */

import type { LayoutSnapshot, Shape, Target } from '../geometry/types.js'
import type { ExperimentConfig, ExperimentResult } from '../experiment/experiment.js'
import { runExperiment, validateConfig, MAX_TRIALS } from '../experiment/experiment.js'
import { snapshotHash } from '../geometry/snapshotHash.js'
import type { EndpointSampler, SamplerSpec } from '../model/sampler.js'
import { makeWhatIfSpread, ZERO_NOISE } from '../model/sampler.js'
import { makeEmpiricalResampler } from '../model/m1.js'
import { getCalibration } from '../model/calibrationRegistry.js'
import { APP_VERSION, ENGINE_VERSION } from '../version.js'
import { canonicalJson } from '../hash/sha256.js'

export const EVIDENCE_FORMAT = 'tremor-lab-evidence'
export const EVIDENCE_VERSION = 1
export const DATASET_DOI = '10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679'
export const PAPER_DOI = '10.3390/s26185981'

export interface EvidenceSummaryRow {
  readonly intended: string
  readonly activated: string
  readonly k: number
  readonly n: number
}

export interface EvidenceFile {
  readonly format: typeof EVIDENCE_FORMAT
  readonly version: typeof EVIDENCE_VERSION
  readonly appVersion: string
  readonly engineVersion: string
  readonly createdAt: string
  readonly mode: 'what-if' | 'reference' | 'empirical'
  readonly specimen: { readonly id: string; readonly label: string }
  readonly snapshot: LayoutSnapshot
  readonly snapshotHash: string
  readonly config: ExperimentConfig
  readonly resultHash: string
  readonly headline: string
  readonly pairs: readonly EvidenceSummaryRow[]
  readonly assumptions: readonly string[]
  readonly dataset: { readonly doi: string; readonly licence: string; readonly usedInThisRun: boolean; readonly k1Status: string }
  readonly comparison?: {
    readonly patchCss: string
    readonly afterSnapshot: LayoutSnapshot
    readonly afterSnapshotHash: string
    readonly afterResultHash: string
    readonly summary: string
  }
}

export function samplerFromSpec(spec: SamplerSpec): EndpointSampler {
  switch (spec.id) {
    case 'm0-zero-noise':
      return ZERO_NOISE
    case 'w1-whatif-isotropic':
      return makeWhatIfSpread(spec.sigmaCssPx)
    case 'm1-empirical': {
      const cal = getCalibration(spec.calibrationHash)
      if (!cal) throw new Error(`M1 calibration ${spec.calibrationHash.slice(0, 12)}… is not loaded; replay needs the same calibration file.`)
      return makeEmpiricalResampler(cal, spec.level, spec.calibrationHash)
    }
  }
}

// ---------------------------------------------------------------------------
// Strict structural validation of untrusted JSON
// ---------------------------------------------------------------------------

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }

function isObj(v: unknown): v is Record<string, Json> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown, max = 2000): v is string => typeof v === 'string' && v.length <= max

function checkShape(s: unknown, path: string, errors: string[]): s is Shape {
  if (!isObj(s)) return errors.push(`${path}: shape must be an object`), false
  if (s.kind === 'rect' || s.kind === 'rounded') {
    const r = s.rect
    if (!isObj(r) || !isNum(r.x) || !isNum(r.y) || !isNum(r.w) || !isNum(r.h) || r.w < 0 || r.h < 0) {
      return errors.push(`${path}: invalid rect`), false
    }
    if (s.kind === 'rounded' && (!isNum(r.r) || r.r < 0)) return errors.push(`${path}: invalid radius`), false
    return true
  }
  if (s.kind === 'circle') {
    const c = s.circle
    if (!isObj(c) || !isNum(c.cx) || !isNum(c.cy) || !isNum(c.radius) || c.radius < 0) {
      return errors.push(`${path}: invalid circle`), false
    }
    return true
  }
  errors.push(`${path}: unknown shape kind`)
  return false
}

function checkSnapshot(s: unknown, path: string, errors: string[]): s is LayoutSnapshot {
  if (!isObj(s)) return errors.push(`${path}: missing`), false
  if (!Array.isArray(s.targets) || s.targets.length > 200) return errors.push(`${path}.targets: must be an array (≤200)`), false
  s.targets.forEach((t, i) => {
    const p = `${path}.targets[${i}]`
    if (!isObj(t)) return errors.push(`${p}: not an object`)
    if (!isStr(t.id, 80) || !isStr(t.label, 200)) errors.push(`${p}: id/label`)
    if (!isNum(t.zIndex)) errors.push(`${p}.zIndex`)
    if (!['safe', 'destructive', 'neutral', 'unknown'].includes(t.consequenceTag as string)) errors.push(`${p}.consequenceTag`)
    if (typeof t.occluded !== 'boolean') errors.push(`${p}.occluded`)
    checkShape(t.shape, `${p}.shape`, errors)
  })
  if (!isNum(s.viewportWidth) || !isNum(s.viewportHeight)) errors.push(`${path}: viewport`)
  return true
}

function checkConfig(c: unknown, errors: string[]): c is ExperimentConfig {
  if (!isObj(c)) return errors.push('config: missing'), false
  if (!isNum(c.seed) || !Number.isInteger(c.seed)) errors.push('config.seed')
  if (!isNum(c.trials) || !Number.isInteger(c.trials) || c.trials < 1 || c.trials > MAX_TRIALS) errors.push('config.trials')
  if (c.activation !== 'lift') errors.push('config.activation')
  const s = c.sampler
  if (!isObj(s)) errors.push('config.sampler')
  else if (s.id === 'w1-whatif-isotropic') {
    if (!isNum(s.sigmaCssPx)) errors.push('config.sampler.sigmaCssPx')
  } else if (s.id === 'm1-empirical') {
    if (!['none', 'light', 'medium', 'strong'].includes(s.level as string)) errors.push('config.sampler.level')
    if (!isStr(s.calibrationHash, 64) || !/^[0-9a-f]{64}$/.test(s.calibrationHash)) errors.push('config.sampler.calibrationHash')
  } else if (s.id !== 'm0-zero-noise') errors.push('config.sampler.id')
  if (!isObj(c.intentWeights)) errors.push('config.intentWeights')
  else for (const [k, v] of Object.entries(c.intentWeights)) if (!isNum(v) || k.length > 80) errors.push(`config.intentWeights.${k}`)
  return true
}

export type ParseResult = { ok: true; file: EvidenceFile } | { ok: false; errors: string[] }

export function parseEvidence(text: string): ParseResult {
  if (text.length > 5_000_000) return { ok: false, errors: ['File is larger than 5 MB.'] }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['Not valid JSON.'] }
  }
  const errors: string[] = []
  if (!isObj(raw)) return { ok: false, errors: ['Top level must be an object.'] }
  if (raw.format !== EVIDENCE_FORMAT) errors.push(`format must be "${EVIDENCE_FORMAT}"`)
  if (raw.version !== EVIDENCE_VERSION) errors.push(`version must be ${EVIDENCE_VERSION}`)
  if (!isStr(raw.resultHash, 64) || !/^[0-9a-f]{64}$/.test(raw.resultHash)) errors.push('resultHash must be 64 hex chars')
  if (!isStr(raw.snapshotHash, 64)) errors.push('snapshotHash')
  if (!isObj(raw.specimen) || !isStr(raw.specimen.id, 80)) errors.push('specimen')
  checkSnapshot(raw.snapshot, 'snapshot', errors)
  checkConfig(raw.config, errors)
  if (errors.length) return { ok: false, errors }
  return { ok: true, file: raw as unknown as EvidenceFile }
}

export interface ReplayReport {
  readonly match: boolean
  readonly expectedResultHash: string
  readonly recomputedResultHash: string | null
  readonly snapshotHashMatches: boolean
  readonly versionNote: string | null
  readonly differences: readonly string[]
  readonly result: ExperimentResult | null
}

export function replayEvidence(file: EvidenceFile): ReplayReport {
  const differences: string[] = []
  const sh = snapshotHash(file.snapshot)
  const snapshotHashMatches = sh === file.snapshotHash
  if (!snapshotHashMatches) differences.push('snapshotHash: stored snapshot does not hash to the stored value')
  const versionNote =
    file.engineVersion !== ENGINE_VERSION || file.appVersion !== APP_VERSION
      ? `File was produced by app ${file.appVersion} / engine ${file.engineVersion}; this is app ${APP_VERSION} / engine ${ENGINE_VERSION}.`
      : null
  const cfgErrors = validateConfig(file.config, file.snapshot)
  if (cfgErrors.length) {
    return {
      match: false, expectedResultHash: file.resultHash, recomputedResultHash: null, snapshotHashMatches,
      versionNote, differences: [...differences, ...cfgErrors.map(e => 'config: ' + e)], result: null,
    }
  }
  let result: ExperimentResult
  try {
    result = runExperiment(file.config, file.snapshot, samplerFromSpec(file.config.sampler))
  } catch (e) {
    return {
      match: false, expectedResultHash: file.resultHash, recomputedResultHash: null, snapshotHashMatches,
      versionNote, differences: [...differences, String((e as Error).message)], result: null,
    }
  }
  if (result.resultHash !== file.resultHash) {
    differences.push('resultHash: recomputed outcomes differ from the stored hash')
    if (versionNote) differences.push('version: ' + versionNote)
  }
  return {
    match: result.resultHash === file.resultHash && snapshotHashMatches,
    expectedResultHash: file.resultHash,
    recomputedResultHash: result.resultHash,
    snapshotHashMatches,
    versionNote,
    differences,
    result,
  }
}

export const ASSUMPTIONS: readonly { id: string; text: string; status: string }[] = [
  { id: 'A1', text: 'One CSS px on the specimen equals one dp on the study phone.', status: 'Untested' },
  { id: 'A2', text: 'Users aim at the visual centre of the intended control.', status: 'Untested' },
  { id: 'A3', text: "A rectangular control's scatter is governed by its smaller dimension.", status: 'Untested (weakest)' },
  { id: 'A4', text: 'Scatter measured on an isolated target is unchanged by nearby controls.', status: 'Untested (weakest)' },
  { id: 'A5', text: 'Lift position decides activation; finger-down is a sensitivity analysis.', status: 'Assumption' },
  { id: 'A6', text: 'Intended-target mix is chosen by the user (default equal).', status: 'Design choice' },
  { id: 'A7', text: 'Scatter at untested widths is interpolated between measured widths.', status: 'Untested (K6 blocked)' },
]

export function buildEvidence(args: {
  specimen: { id: string; label: string }
  snapshot: LayoutSnapshot
  result: ExperimentResult
  headline: string
  pairs: readonly EvidenceSummaryRow[]
  createdAt: string
  comparison?: EvidenceFile['comparison']
}): EvidenceFile {
  const kind = args.result.sampler.kind
  return {
    format: EVIDENCE_FORMAT,
    version: EVIDENCE_VERSION,
    appVersion: args.result.appVersion,
    engineVersion: args.result.engineVersion,
    createdAt: args.createdAt,
    mode: kind,
    specimen: args.specimen,
    snapshot: { ...args.snapshot, targets: args.snapshot.targets.map(t => ({ ...t }) as Target) },
    snapshotHash: args.result.snapshotHash,
    config: args.result.config,
    resultHash: args.result.resultHash,
    headline: args.headline,
    pairs: args.pairs,
    assumptions: ASSUMPTIONS.map(a => `${a.id} ${a.text} [${a.status}]`),
    dataset: {
      doi: DATASET_DOI,
      licence: 'CC BY 4.0',
      usedInThisRun: args.result.sampler.dataDerived,
      k1Status: args.result.sampler.dataDerived
        ? 'PASS under an owner-approved deviation: stimulation-level coding inferred, not documented'
        : 'Dataset not used by this run (what-if or reference model)',
    },
    ...(args.comparison ? { comparison: args.comparison } : {}),
  }
}

/** Serialise deterministically (sorted keys) with indentation for humans. */
export function serializeEvidence(file: EvidenceFile): string {
  return JSON.stringify(JSON.parse(canonicalJson(file)), null, 2)
}
