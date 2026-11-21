/**
 * Empirical kill-test items K4-levels, K5, K6, K7 on the real calibration (Opus, 2026-11-21).
 *
 * Pre-registered thresholds come from planning/KILL-TEST.md. One criterion the plan
 * leaves open — what counts as failing interval coverage in K6 — was fixed by Opus
 * BEFORE any K6 result was computed: coverage of the nominal 90 % participant-bootstrap
 * interval below 80 % counts as a partial failure. Logged in docs/BUILD_LOG.md.
 *
 * All rates here are miss rates of isolated circular targets (the study's own geometry)
 * unless stated otherwise. Widths are the measured study widths in CSS px.
 */

import {
  runExperiment,
  equalIntentWeights,
  summarize,
  sc258Geometry,
  makeEmpiricalResampler,
  isolatedCircle,
  twoSquares,
  dialogPair,
  participantBootstrap,
  CounterDraws,
  streamId,
  comparePair,
  newcombeDifference,
  type ExperimentConfig,
  type LayoutSnapshot,
  type LoadedCalibration,
} from '../../src/engine/index.js'

type Level = 'none' | 'light' | 'medium' | 'strong'
const LEVELS: Level[] = ['none', 'light', 'medium', 'strong']

export const COVERAGE_FAIL_BELOW = 0.8 // Opus-set before results; see header.

function m1Config(seed: number, trials: number, level: Level, hash: string, s: LayoutSnapshot): ExperimentConfig {
  return { seed, trials, sampler: { id: 'm1-empirical', level, calibrationHash: hash }, intentWeights: equalIntentWeights(s), activation: 'lift' }
}

/** Calibration restricted to a set of participant indices (re-indexed); widths optionally dropped. */
export function restrict(cal: LoadedCalibration, keep: ReadonlySet<number>, dropWidth?: number): LoadedCalibration {
  const kept = cal.participants.map((p, i) => ({ p, i })).filter(x => keep.has(x.i))
  const remap = new Map(kept.map((x, j) => [x.i, j]))
  return {
    ...cal,
    participants: kept.map(x => x.p),
    offsetTables: cal.offsetTables
      .filter(t => dropWidth === undefined || Math.abs(t.targetWidthCssPx - dropWidth) > 0.01)
      .map(t => {
        const idx = t.participantIndices.map((p, k) => (remap.has(p) ? k : -1)).filter(k => k >= 0)
        return {
          ...t,
          dxValues: idx.map(k => t.dxValues[k]!),
          dyValues: idx.map(k => t.dyValues[k]!),
          participantIndices: idx.map(k => remap.get(t.participantIndices[k]!)!),
        }
      }),
  }
}

function table(cal: LoadedCalibration, level: Level, w: number) {
  return cal.offsetTables.find(t => t.level === level && Math.abs(t.targetWidthCssPx - w) < 0.01)!
}

/** Per-participant fraction of offsets with |o| >= r (miss of an isolated circle of radius r). */
function perParticipantOutside(cal: LoadedCalibration, level: Level, w: number, r: number): Map<number, number> {
  const t = table(cal, level, w)
  const tot = new Map<number, number>()
  const out = new Map<number, number>()
  t.dxValues.forEach((dx, k) => {
    const p = t.participantIndices[k]!
    tot.set(p, (tot.get(p) ?? 0) + 1)
    if (Math.hypot(dx, t.dyValues[k]!) >= r) out.set(p, (out.get(p) ?? 0) + 1)
  })
  const m = new Map<number, number>()
  for (const [p, n] of tot) m.set(p, (out.get(p) ?? 0) / n)
  return m
}

function meanOver(m: Map<number, number>, subset: readonly number[]): number {
  const vals = subset.filter(p => m.has(p)).map(p => m.get(p)!)
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN
}

function simulatedMiss(cal: LoadedCalibration, hash: string, level: Level, diameter: number, trials: number, seed: number): number {
  const s = isolatedCircle(diameter)
  const r = runExperiment(m1Config(seed, trials, level, hash, s), s, makeEmpiricalResampler(cal, level, hash))
  return summarize(r, s).totals.miss / trials
}

export function runEmpirical(cal: LoadedCalibration, hash: string) {
  const widths = [...new Set(cal.offsetTables.map(t => t.targetWidthCssPx))].sort((a, b) => a - b)
  const nP = cal.participants.length
  const all = Array.from({ length: nP }, (_, i) => i)
  const items: { id: string; kind: string; description: string; status: string; evidence: unknown }[] = []

  // ---------------- K4 with real levels (expectation)
  const k4 = widths.map(w => ({ widthCssPx: w, missByLevel: LEVELS.map(l => ({ level: l, miss: simulatedMiss(cal, hash, l, w, 8000, 11) })) }))
  const ordered = k4.every(r => r.missByLevel.every((x, i, a) => i === 0 || x.miss >= a[i - 1]!.miss))
  items.push({
    id: 'K4-levels',
    kind: 'expectation',
    description: 'M1 miss rate ordered none ≤ light ≤ medium ≤ strong on isolated circles at each measured width.',
    status: ordered ? 'PASS' : 'PARTIAL',
    evidence: { k4, ordered, trialsPerCell: 8000 },
  })

  // ---------------- K5 in-sample consistency (fit check, not validation)
  const k5cells = LEVELS.flatMap(l =>
    widths.map(w => {
      const observed = meanOver(perParticipantOutside(cal, l, w, w / 2), all)
      const simulated = simulatedMiss(cal, hash, l, w, 20000, 5)
      return { level: l, widthCssPx: w, observed, simulated, diffPp: (simulated - observed) * 100 }
    }),
  )
  const bias = LEVELS.map(l => {
    const ts = cal.offsetTables.filter(t => t.level === l)
    const dx = ts.flatMap(t => t.dxValues)
    const dy = ts.flatMap(t => t.dyValues)
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
    const sd = (a: number[]) => Math.sqrt(mean(a.map(v => v * v)) - mean(a) ** 2)
    return { level: l, meanAlongCssPx: mean(dx), meanAcrossCssPx: mean(dy), sdAlong: sd(dx), sdAcross: sd(dy), anisotropy: sd(dx) / sd(dy) }
  })
  const k5mae = k5cells.reduce((s, c) => s + Math.abs(c.diffPp), 0) / k5cells.length
  items.push({
    id: 'K5',
    kind: 'empirical (in-sample)',
    description: 'Simulated vs observed miss rate in the 12 level × width cells with M1 built on all participants. A fit check, not independent validation.',
    status: 'REPORTED',
    evidence: { cells: k5cells, meanAbsDiffPp: k5mae, offsetBiasAndAnisotropy: bias, amplitude: 'not evaluated: amplitude is not retained in the calibration (tables pool the three amplitudes)' },
  })

  // ---------------- K6 participant-held-out validation
  const folds = Array.from({ length: 6 }, (_, f) => all.filter(i => i % 6 === f))
  type Row = { fold: number; level: Level; widthCssPx: number; observed: number; m1: number; b0: number; b1: number; covered90: boolean; coveredPredictive90: boolean; distErr: number[] }
  const rows: Row[] = []
  const lowo: { fold: number; level: Level; observed: number; predicted: number }[] = []
  folds.forEach((heldOut, f) => {
    const train = all.filter(i => !heldOut.includes(i))
    const trainCal = restrict(cal, new Set(train))
    const trainIdx = Array.from({ length: train.length }, (_, j) => j)
    // B0: pooled training miss rate over every level and width.
    let missAll = 0
    let nAll = 0
    for (const t of trainCal.offsetTables) {
      t.dxValues.forEach((dx, k) => {
        nAll++
        if (Math.hypot(dx, t.dyValues[k]!) >= t.targetWidthCssPx / 2) missAll++
      })
    }
    const b0 = missAll / nAll
    for (const l of LEVELS) {
      for (const w of widths) {
        const obsMap = perParticipantOutside(cal, l, w, w / 2)
        const observed = meanOver(obsMap, heldOut)
        const trMap = perParticipantOutside(trainCal, l, w, w / 2)
        const b1 = (() => {
          const t = table(trainCal, l, w)
          let m = 0
          t.dxValues.forEach((dx, k) => { if (Math.hypot(dx, t.dyValues[k]!) >= w / 2) m++ })
          return m / t.dxValues.length
        })()
        const m1 = simulatedMiss(trainCal, `k6-fold-${f}`.padEnd(64, '0').replace(/[^0-9a-f]/g, '0'), l, w, 20000, 100 + f)
        // 90 % participant bootstrap of the training mean (as pre-registered) and a predictive variant (4 participants).
        const boot = new Float64Array(1000)
        const pred = new Float64Array(1000)
        for (let b = 0; b < 1000; b++) {
          const d = new CounterDraws(7 + f, streamId('k6-boot'), b)
          boot[b] = meanOver(trMap, trainIdx.map(() => trainIdx[d.intBelow(trainIdx.length)]!))
          pred[b] = meanOver(trMap, heldOut.map(() => trainIdx[d.intBelow(trainIdx.length)]!))
        }
        boot.sort()
        pred.sort()
        const q = (a: Float64Array, p: number) => a[Math.min(a.length - 1, Math.round(p * (a.length - 1)))]!
        const distErr = [0.25, 0.5, 0.75].map(k => {
          const o = 1 - meanOver(perParticipantOutside(cal, l, w, k * w), heldOut)
          const p = 1 - meanOver(perParticipantOutside(trainCal, l, w, k * w), trainIdx)
          return Math.abs(o - p) * 100
        })
        rows.push({
          fold: f, level: l, widthCssPx: w, observed, m1, b0, b1,
          covered90: observed >= q(boot, 0.05) && observed <= q(boot, 0.95),
          coveredPredictive90: observed >= q(pred, 0.05) && observed <= q(pred, 0.95),
          distErr,
        })
      }
      // Leave-one-width-out: train on the two outer widths, predict the middle one.
      const mid = widths[1]!
      const lowoCal = restrict(cal, new Set(train), mid)
      const predicted = simulatedMiss(lowoCal, 'f'.repeat(64), l, mid, 20000, 300 + f)
      lowo.push({ fold: f, level: l, observed: meanOver(perParticipantOutside(cal, l, mid, mid / 2), heldOut), predicted })
    }
  })
  const mae = (k: 'm1' | 'b0' | 'b1') => (rows.reduce((s, r) => s + Math.abs(r[k] - r.observed), 0) / rows.length) * 100
  const maeM1 = mae('m1')
  const maeB0 = mae('b0')
  const maeB1 = mae('b1')
  const lowoMae = (lowo.reduce((s, r) => s + Math.abs(r.predicted - r.observed), 0) / lowo.length) * 100
  const coverage = rows.filter(r => r.covered90).length / rows.length
  const predictiveCoverage = rows.filter(r => r.coveredPredictive90).length / rows.length
  const distMae = [0, 1, 2].map(i => rows.reduce((s, r) => s + r.distErr[i]!, 0) / rows.length)
  const errPass = maeM1 <= maeB0 && maeM1 <= maeB1 + 1.5
  const lowoPass = lowoMae <= 5
  const covPass = coverage >= COVERAGE_FAIL_BELOW
  items.push({
    id: 'K6',
    kind: 'empirical (held-out)',
    description: 'Grouped 6-fold by participant (4 per fold): M1 vs B0 (pooled training rate) and B1 (training cell rate); leave-one-width-out; distribution radii; 90 % participant-bootstrap coverage.',
    status: errPass && lowoPass && covPass ? 'PASS' : errPass && lowoPass ? 'PARTIAL (coverage)' : errPass ? 'PARTIAL' : 'FAIL',
    evidence: {
      maePp: { m1: maeM1, b0: maeB0, b1: maeB1 },
      criterionErrorVsBaselines: { rule: 'M1 ≤ B0 and M1 ≤ B1 + 1.5 pp', pass: errPass },
      leaveOneWidthOut: { predictWidthCssPx: widths[1], trainWidthsCssPx: [widths[0], widths[2]], maePp: lowoMae, rule: '≤ 5 pp', pass: lowoPass, cells: lowo },
      distributionCheckMaePp: { r025W: distMae[0], r05W: distMae[1], r075W: distMae[2] },
      coverage90: { participantBootstrapOfTrainingMean: coverage, predictiveFourParticipant: predictiveCoverage, failBelow: COVERAGE_FAIL_BELOW, pass: covPass },
      note: 'At measured widths M1 resamples the training offsets with scale 1, so its expected miss rate equals the participant-weighted training cell rate; with equal trials per participant this is B1. Agreement with B1 is therefore expected, not evidence. The interpolation test is the leave-one-width-out row.',
      cells: rows.length,
    },
  })

  // ---------------- K7 information beyond SC 2.5.8 geometry (participant bootstrap)
  const battery: { name: string; a: LayoutSnapshot; b: LayoutSnapshot }[] = [
    { name: 'stacked 44px, gap 8 vs 24', a: dialogPair(8), b: dialogPair(24) },
    { name: 'stacked 44px vs 56px tall, gap 8', a: dialogPair(8), b: dialogPair(8, 56) },
    { name: 'stacked gap 4 vs 16', a: dialogPair(4), b: dialogPair(16) },
    { name: 'squares 44, gap 0 vs 8', a: twoSquares(44, 0), b: twoSquares(44, 8) },
    { name: 'squares 44, gap 8 vs 24', a: twoSquares(44, 8), b: twoSquares(44, 24) },
    { name: 'squares 32 vs 48, gap 4', a: twoSquares(32, 4), b: twoSquares(48, 4) },
    { name: 'squares 24, gap 0 vs 12', a: twoSquares(24, 0), b: twoSquares(24, 12) },
    { name: 'squares 36, gap 2 vs 10', a: twoSquares(36, 2), b: twoSquares(36, 10) },
    { name: 'squares 40, gap 4 vs 6', a: twoSquares(40, 4), b: twoSquares(40, 6) },
    { name: 'squares 56, gap 0 vs 4', a: twoSquares(56, 0), b: twoSquares(56, 4) },
    { name: 'stacked 44 vs 48 tall, gap 12', a: dialogPair(12), b: dialogPair(12, 48) },
    { name: 'squares 28, gap 4 vs 20', a: twoSquares(28, 4), b: twoSquares(28, 20) },
  ]
  const level: Level = 'strong'
  const k7rows = battery.map(({ name, a, b }) => {
    const one = (s: LayoutSnapshot) => {
      const ids = s.targets.map(t => t.id)
      const safe = ids.includes('cancel') ? 'cancel' : 'a'
      const bad = ids.includes('delete') ? 'delete' : 'b'
      const cfg = m1Config(77, 2000, level, hash, s)
      const sum = summarize(runExperiment(cfg, s, makeEmpiricalResampler(cal, level, hash)), s)
      const p = sum.pairs.find(x => x.intendedId === safe && x.activatedId === bad)!
      const iv = participantBootstrap({ config: cfg, snapshot: s, cal, calHash: hash, level, pairKeys: [`${safe}|${bad}`], replicates: 200 })[`${safe}|${bad}`]!
      return { rate: p.r.rate, k: p.r.k, n: p.r.n, pbLower: iv.lower, pbUpper: iv.upper, geometryAllPass: sc258Geometry(s).every(r => r.outcome !== 'fails-geometry') }
    }
    const A = one(a)
    const B = one(b)
    return { name, a: A, b: B, bothPassGeometry: A.geometryAllPass && B.geometryAllPass, separated: A.pbUpper < B.pbLower || B.pbUpper < A.pbLower }
  })
  const k7count = k7rows.filter(r => r.bothPassGeometry && r.separated).length
  const undersizedIsolated = (() => {
    const s = isolatedCircle(24)
    const sum = summarize(runExperiment(m1Config(3, 4000, level, hash, s), s, makeEmpiricalResampler(cal, level, hash)), s)
    return { diameterCssPx: 24, miss: sum.totals.miss / sum.n, wrong: sum.totals.wrong / sum.n }
  })()
  items.push({
    id: 'K7',
    kind: 'empirical',
    description: '≥ 3 layout pairs where both layouts meet SC 2.5.8 geometry yet wrong-activation rates have non-overlapping 95 % participant-bootstrap intervals (M1, strong).',
    status: k7count >= 3 ? 'PASS' : 'FAIL',
    evidence: {
      level,
      trialsPerLayout: 2000,
      bootstrapReplicates: 200,
      pairsPassing: k7count,
      rows: k7rows,
      undersizedIsolatedTarget: undersizedIsolated,
      caveat: 'Shows additional information, not additional validity: the dataset has no ground truth for wrong-target rates; A3 and A4 are untested, and widths below 34 CSS px are extrapolated.',
    },
  })

  // ---------------- K2 and K8 for M1
  const s = dialogPair(8)
  const c = m1Config(20261204, 3000, 'strong', hash, s)
  const r1 = runExperiment(c, s, makeEmpiricalResampler(cal, 'strong', hash))
  const r2 = runExperiment(c, s, makeEmpiricalResampler(cal, 'strong', hash))
  let excl = 0
  for (let i = 0; i < 200; i++) {
    const x = summarize(runExperiment(m1Config(500000 + 2 * i, 1000, 'strong', hash, s), s, makeEmpiricalResampler(cal, 'strong', hash)), s)
    const y = summarize(runExperiment(m1Config(500001 + 2 * i, 1000, 'strong', hash, s), s, makeEmpiricalResampler(cal, 'strong', hash)), s)
    const px = x.pairs.find(p => p.intendedId === 'cancel' && p.activatedId === 'delete')!
    const py = y.pairs.find(p => p.intendedId === 'cancel' && p.activatedId === 'delete')!
    const iv = newcombeDifference(px.r.k, px.r.n, py.r.k, py.r.n)
    if (iv.lower > 0 || iv.upper < 0) excl++
  }
  const zero = comparePair(r1, r2, 'cancel', 'delete')
  items.push({
    id: 'K2/K8-M1',
    kind: 'invariant + expectation',
    description: 'M1: identical hash on rerun; identical layouts → paired difference 0; A/A over 200 seed pairs excludes 0 in ≤ ~10 %.',
    status: r1.resultHash === r2.resultHash && zero.difference === 0 && excl / 200 <= 0.1 ? 'PASS' : 'FAIL',
    evidence: { resultHash: r1.resultHash, pairedZero: zero.difference, aaExcludesZero: excl, aaFraction: excl / 200 },
  })

  return { items, k6: { errPass, lowoPass, covPass }, k7Pass: k7count >= 3 }
}
