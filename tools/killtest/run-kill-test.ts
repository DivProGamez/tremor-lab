/**
 * Kill-test runner (Opus, 2026-11-21). Executes every K1–K8 item that can be
 * executed honestly in this environment and records the rest as BLOCKED.
 *
 *   npx tsx tools/killtest/run-kill-test.ts
 *
 * Writes docs/kill-test-results.json and src/ui/data/kill-test-results.json.
 * Thresholds come from planning/KILL-TEST.md and are not modified here.
 * Cross-browser K2 is executed separately by tests/playwright/determinism.spec.ts.
 */

import * as fs from 'node:fs'
import * as path from 'node:path'
import { execSync } from 'node:child_process'
import {
  runExperiment,
  equalIntentWeights,
  makeWhatIfSpread,
  ZERO_NOISE,
  summarize,
  comparePair,
  newcombeDifference,
  sc258Geometry,
  dialogPair,
  twoSquares,
  isolatedCircle,
  buildSnapshot,
  rectTarget,
  translateSnapshot,
  OUTCOME_HIT,
  K2_FIXTURE,
  type ExperimentConfig,
  type LayoutSnapshot,
  registerCalibration,
  type LoadedCalibration,
} from '../../src/engine/index.js'
import { runEmpirical } from './empirical.js'

type Status = 'PASS' | 'FAIL' | 'PARTIAL' | 'BLOCKED' | 'NOT EVALUABLE'

interface Item {
  id: string
  kind: 'invariant' | 'expectation' | 'empirical' | 'ingestion'
  description: string
  status: Status
  evidence: unknown
}

const items: Item[] = []
const add = (i: Item) => items.push(i)

const cfg = (s: LayoutSnapshot, seed: number, trials: number, sigma: number): ExperimentConfig => ({
  seed,
  trials,
  sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: sigma },
  intentWeights: equalIntentWeights(s),
  activation: 'lift',
})

// ---------------------------------------------------------------- K1
const archive = path.resolve('data/raw/phone_data.zip')
const ingestionReport = path.resolve('data/ingestion-report.json')
if (!fs.existsSync(archive)) {
  add({ id: 'K1', kind: 'ingestion', description: 'Dataset ingestion.', status: 'BLOCKED', evidence: 'data/raw/phone_data.zip is absent.' })
} else if (!fs.existsSync(ingestionReport)) {
  add({ id: 'K1', kind: 'ingestion', description: 'Dataset ingestion.', status: 'NOT EVALUABLE', evidence: 'Run npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip first.' })
} else {
  const r = JSON.parse(fs.readFileSync(ingestionReport, 'utf8'))
  add({
    id: 'K1',
    kind: 'ingestion',
    description: 'Dataset ingestion: SHA-256, inventory, schema, level encoding, row count, Miss recomputation, per-level check.',
    status: r.passed ? 'PASS' : 'BLOCKED',
    evidence: {
      sha256: r.sha256,
      files: r.fileInventory.length,
      sd1Files: r.sd1Files?.length,
      participants: r.participants?.length,
      rows: r.rowCount,
      rowCountMatchesPublished: r.rowCountMatch,
      missAgreementRate: r.missAgreementRate,
      conditionValues: r.conditionValues,
      levelMapping: r.stimulationLevelMapping,
      levelMappingSource: r.levelMappingSource ?? null,
      conditionSummaries: r.conditionSummaries,
      consistentPermutationsInformationalOnly: r.consistentPermutations,
      perLevelErrorRates: r.perLevelErrorRates,
      blockers: r.blockers,
      warnings: r.warnings,
    },
  })
}

// ---------------------------------------------------------------- K2 (Node)
{
  const s = K2_FIXTURE()
  const c = cfg(s, 20261204, 5000, 12)
  const a = runExperiment(c, s, makeWhatIfSpread(12))
  const b = runExperiment(c, s, makeWhatIfSpread(12))
  const small = runExperiment({ ...c, trials: 1000 }, s, makeWhatIfSpread(12))
  let prefixOk = true
  for (let i = 0; i < 1000; i++) {
    if (small.arrays.ex[i] !== a.arrays.ex[i] || small.arrays.ey[i] !== a.arrays.ey[i] || small.arrays.activated[i] !== a.arrays.activated[i]) prefixOk = false
  }
  const other = runExperiment({ ...c, seed: 20261205 }, s, makeWhatIfSpread(12))
  const pass = a.resultHash === b.resultHash && prefixOk && other.resultHash !== a.resultHash
  add({
    id: 'K2-node',
    kind: 'invariant',
    description: 'Same seed/config → identical result hash (Node); prefix N=1000 vs N=5000; different seed differs.',
    status: pass ? 'PASS' : 'FAIL',
    evidence: { fixtureSnapshotHash: a.snapshotHash, seed: c.seed, trials: c.trials, sigma: 12, resultHash: a.resultHash, prefixOk, differentSeedDiffers: other.resultHash !== a.resultHash },
  })
}

// ---------------------------------------------------------------- K3
{
  const s = dialogPair(8)
  const r = runExperiment(cfg(s, 3, 4000, 16), s, makeWhatIfSpread(16))
  const sum = summarize(r, s)
  const partition = sum.totals.hit + sum.totals.wrong + sum.totals.miss === 4000
  const iso = isolatedCircle(40)
  const isoR = summarize(runExperiment(cfg(iso, 3, 4000, 25), iso, makeWhatIfSpread(25)), iso)
  const m0 = runExperiment({ ...cfg(s, 3, 2000, 12), sampler: { id: 'm0-zero-noise' } }, s, ZERO_NOISE)
  const m0All = Array.from(m0.arrays.outcome).every(o => o === OUTCOME_HIT)
  const t = translateSnapshot(s, 53, 17)
  const ts = buildSnapshot(t.targets, 400, 400)
  const rt = runExperiment(cfg(ts, 3, 4000, 16), ts, makeWhatIfSpread(16))
  const translationOk = Array.from(rt.arrays.activated).every((v, i) => v === r.arrays.activated[i])
  add({
    id: 'K3',
    kind: 'invariant',
    description: 'Partition; isolated target → 0 wrong; M0 interior aim → 100% hits; translation invariance. Hand fixtures in src/engine/**/classify.test.ts.',
    status: partition && isoR.totals.wrong === 0 && m0All && translationOk ? 'PASS' : 'FAIL',
    evidence: { partition, isolatedWrong: isoR.totals.wrong, m0AllHits: m0All, translationOk },
  })
}

// ---------------------------------------------------------------- K4
{
  // Spread ordering stands in for "none ≤ light ≤ medium ≤ strong": in what-if mode levels are σ values.
  const sigmas = [4, 8, 12, 16]
  const widths = [34, 51, 82]
  const missTable = widths.map(w => {
    const s = isolatedCircle(w)
    return {
      diameterCssPx: w,
      missRateBySigma: sigmas.map(sg => {
        const sum = summarize(runExperiment(cfg(s, 11, 4000, sg), s, makeWhatIfSpread(sg)), s)
        return { sigma: sg, miss: sum.totals.miss / 4000 }
      }),
    }
  })
  const ordered = missTable.every(row => row.missRateBySigma.every((x, i, arr) => i === 0 || x.miss >= arr[i - 1]!.miss))
  const gaps = [0, 4, 8, 16, 24, 32]
  const gapSweep = gaps.map(g => {
    const s = twoSquares(44, g)
    const sum = summarize(runExperiment(cfg(s, 11, 4000, 12), s, makeWhatIfSpread(12)), s)
    const p = sum.pairs.find(p => p.intendedId === 'a' && p.activatedId === 'b')!
    return { gapCssPx: g, wrongRate: p.r.rate, lower: p.r.interval.lower, upper: p.r.interval.upper }
  })
  const falls = gapSweep.every((x, i, arr) => i === 0 || x.wrongRate <= arr[i - 1]!.wrongRate)
  // Invariant: superset region with fixed draws never lowers hits.
  let supersetOk = true
  for (let grow = 0; grow <= 12; grow += 3) {
    const sm = buildSnapshot([rectTarget('a', 'A', 100, 100, 40, 40), rectTarget('b', 'B', 300, 100, 40, 40)], 500, 300)
    const bg = buildSnapshot([rectTarget('a', 'A', 100 - grow, 100 - grow, 40 + 2 * grow, 40 + 2 * grow), rectTarget('b', 'B', 300, 100, 40, 40)], 500, 300)
    const c = cfg(sm, 5, 3000, 12)
    const hs = summarize(runExperiment(c, sm, makeWhatIfSpread(12)), sm).controls.find(x => x.id === 'a')!.hit.k
    const hb = summarize(runExperiment(c, bg, makeWhatIfSpread(12)), bg).controls.find(x => x.id === 'a')!.hit.k
    if (hb < hs) supersetOk = false
  }
  add({
    id: 'K4-invariant',
    kind: 'invariant',
    description: 'Superset hit region, fixed draws and spread, no other change → hits never decrease.',
    status: supersetOk ? 'PASS' : 'FAIL',
    evidence: { supersetOk },
  })
  add({
    id: 'K4-expectation',
    kind: 'expectation',
    description: 'Miss rate rises with spread (what-if σ stands in for levels); wrong-neighbour rate falls as the gap grows.',
    status: ordered && falls ? 'PASS' : 'PARTIAL',
    evidence: { missTable, gapSweep, missOrdered: ordered, wrongFallsWithGap: falls, note: 'Spread is a what-if parameter, not a calibrated stimulation level.' },
  })
}

// ---------------------------------------------------------------- K5, K6
const calPath = path.resolve('data/calibration.json')
const calibration: LoadedCalibration | null = get_k1_pass() && fs.existsSync(calPath) ? JSON.parse(fs.readFileSync(calPath, 'utf8')) : null
function get_k1_pass() { return items.find(i => i.id === 'K1')?.status === 'PASS' }
if (!calibration) {
  add({ id: 'K5', kind: 'empirical', description: 'In-sample consistency with the study geometry (fit check).', status: 'BLOCKED', evidence: 'Requires K1 calibration.' })
  add({ id: 'K6', kind: 'empirical', description: 'Participant-held-out 6-fold comparison vs B0/B1, leave-one-width-out, interval coverage.', status: 'BLOCKED', evidence: 'Requires K1 participant-level data.' })
}

// ---------------------------------------------------------------- K7 (what-if information demo only)
{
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
  const rows = battery.map(({ name, a, b }) => {
    const pairOf = (s: LayoutSnapshot) => {
      const ids = s.targets.map(t => t.id)
      const safe = ids.includes('cancel') ? 'cancel' : 'a'
      const bad = ids.includes('delete') ? 'delete' : 'b'
      const sum = summarize(runExperiment(cfg(s, 77, 4000, 12), s, makeWhatIfSpread(12)), s)
      const p = sum.pairs.find(p => p.intendedId === safe && p.activatedId === bad)!
      return { k: p.r.k, n: p.r.n, rate: p.r.rate, lower: p.r.interval.lower, upper: p.r.interval.upper, geometryAllPass: sc258Geometry(s).every(r => r.outcome !== 'fails-geometry') }
    }
    const A = pairOf(a)
    const B = pairOf(b)
    return { name, a: A, b: B, bothPassGeometry: A.geometryAllPass && B.geometryAllPass, wilsonNonOverlap: A.upper < B.lower || B.upper < A.lower }
  })
  add({
    id: calibration ? 'K7-whatif' : 'K7',
    kind: 'empirical',
    description: '≥3 geometry-passing pairs with non-overlapping 95% PARTICIPANT-BOOTSTRAP intervals.',
    status: 'BLOCKED',
    evidence: {
      reason: 'The pass criterion needs participant-bootstrap intervals, which need K1 data. The rows below use what-if σ = 12 px and Monte Carlo (Wilson) intervals only; they show the geometry check can leave information on the table under a what-if spread, not that any rate is real.',
      whatIfRows: rows,
      whatIfPairsWithBothGeometryPassAndWilsonSeparation: rows.filter(r => r.bothPassGeometry && r.wilsonNonOverlap).length,
    },
  })
}

// ---------------------------------------------------------------- K8
{
  const s = dialogPair(8)
  const a = runExperiment(cfg(s, 9, 3000, 12), s, makeWhatIfSpread(12))
  const b = runExperiment(cfg(s, 9, 3000, 12), s, makeWhatIfSpread(12))
  const z = comparePair(a, b, 'cancel', 'delete')
  add({
    id: 'K8-identical',
    kind: 'invariant',
    description: 'Identical layouts with common random numbers → paired difference exactly 0.',
    status: z.difference === 0 && z.interval.lower === 0 && z.interval.upper === 0 ? 'PASS' : 'FAIL',
    evidence: { difference: z.difference, interval: z.interval, verdict: z.verdict },
  })
  let excludes = 0
  const pairs = 200
  for (let i = 0; i < pairs; i++) {
    const r1 = summarize(runExperiment(cfg(s, 100000 + 2 * i, 1000, 12), s, makeWhatIfSpread(12)), s)
    const r2 = summarize(runExperiment(cfg(s, 100001 + 2 * i, 1000, 12), s, makeWhatIfSpread(12)), s)
    const p1 = r1.pairs.find(p => p.intendedId === 'cancel' && p.activatedId === 'delete')!
    const p2 = r2.pairs.find(p => p.intendedId === 'cancel' && p.activatedId === 'delete')!
    const iv = newcombeDifference(p1.r.k, p1.r.n, p2.r.k, p2.r.n)
    if (iv.lower > 0 || iv.upper < 0) excludes++
  }
  const frac = excludes / pairs
  add({
    id: 'K8-AA',
    kind: 'expectation',
    description: 'A/A over 200 independent seed pairs: 95% interval excludes 0 in no more than ~10%.',
    status: frac <= 0.1 ? 'PASS' : 'FAIL',
    evidence: { seedPairs: pairs, excludesZero: excludes, fraction: frac, interval: 'Newcombe hybrid score (independent runs)', trialsPerRun: 1000, sigma: 12 },
  })
  const before = dialogPair(8)
  const after = dialogPair(24)
  const c = comparePair(
    runExperiment(cfg(before, 9, 3000, 12), before, makeWhatIfSpread(12)),
    runExperiment(cfg(after, 9, 3000, 12), after, makeWhatIfSpread(12)),
    'cancel',
    'delete',
  )
  add({
    id: 'K8-paired',
    kind: 'invariant',
    description: 'Paired comparison reports both absolute rates and the paired difference with a paired-bootstrap interval.',
    status: c.paired && c.interval.method === 'paired-bootstrap-percentile' ? 'PASS' : 'FAIL',
    evidence: c,
  })
}

// ---------------------------------------------------------------- Empirical (real calibration)
let empirical: ReturnType<typeof runEmpirical> | null = null
let calibrationHashValue: string | null = null
if (calibration) {
  calibrationHashValue = registerCalibration(calibration)
  empirical = runEmpirical(calibration, calibrationHashValue)
  for (const it of empirical.items) add(it as Item)
}

// ---------------------------------------------------------------- Gate
const get = (id: string) => items.find(i => i.id === id)!.status
const k238 = ['K2-node', 'K3', 'K8-identical', 'K8-paired'].every(id => get(id) === 'PASS') && get('K8-AA') === 'PASS'
const k1Report = items.find(i => i.id === 'K1')!.evidence as { rows?: number } | string
const archiveIngested = typeof k1Report === 'object' && !!k1Report.rows
const deviation = calibration && /deviation/i.test(String((calibration as { levelMappingSource?: string }).levelMappingSource ?? ''))
  ? ' — K1 passed only under an owner-approved deviation (stimulation-level coding inferred, not documented)'
  : ''
let gate: string
if (!k238) gate = 'NO-GO, concept'
else if (get('K1') === 'BLOCKED' || !empirical) {
  gate = archiveIngested
    ? 'NO-GO, calibration only (stimulation levels undecodable from the files/paper) — concept survives; what-if explorer MVP'
    : 'NO-GO, calibration only (data unobtainable in this environment) — concept survives; what-if explorer MVP'
} else if (!empirical.k7Pass) gate = 'NO-GO, concept (K7: no difference among geometry-passing layouts beyond participant uncertainty)' + deviation
else if (empirical.k6.errPass && empirical.k6.lowoPass && empirical.k6.covPass) gate = 'GO' + deviation
else gate = 'CONDITIONAL GO (K6 partly fails: ' + [!empirical.k6.errPass && 'error vs baselines', !empirical.k6.lowoPass && 'interpolation', !empirical.k6.covPass && 'coverage'].filter(Boolean).join(', ') + ')' + deviation

let commit: string | null = null
try {
  commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
} catch {
  commit = null
}

const out = {
  generatedBy: 'tools/killtest/run-kill-test.ts (Opus)',
  generatedAt: new Date().toISOString(),
  node: process.version,
  commit,
  thresholdsSource: 'planning/KILL-TEST.md (unchanged)',
  crossBrowserK2: 'See tests/playwright/determinism.spec.ts and docs/evidence/playwright-*.txt',
  gate,
  calibrationHash: calibrationHashValue,
  items,
}

const json = JSON.stringify(out, null, 2)
fs.mkdirSync('docs', { recursive: true })
fs.mkdirSync('src/ui/data', { recursive: true })
fs.writeFileSync('docs/kill-test-results.json', json)
fs.writeFileSync('src/ui/data/kill-test-results.json', json)
for (const i of items) console.log(`${i.id.padEnd(16)} ${i.status.padEnd(14)} ${i.description}`)
console.log('\nGate:', gate)
