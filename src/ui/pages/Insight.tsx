/**
 * Analysis (sensitivity sweeps) and Evidence (dataset / kill test / replay /
 * DOM oracle) — Opus. The Evidence page replaces the reference's
 * "Participants" destination: this build has no participants of any kind.
 */

import { useState } from 'react'
import { BarChart3, Play, Ruler, ShieldCheck, Database, Upload, Crosshair, BookOpen, ListChecks, AlertTriangle, Scale } from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { specimenById } from '../specimens/registry.js'
import { Badge, Card, CardHead, Empty, Notice, Progress, useFilePicker } from '../components/ui.js'
import { LineChart, type ChartPoint } from '../components/charts.js'
import { KillTestList, KILL_GATE, fmtInt, fmtPct } from '../components/science.js'
import { HeroArt, Waveform } from '../brand/Brand.js'
import { SpecimenStage } from '../bench/SpecimenStage.js'
import { oracleAgreement, type OracleReport } from '../../dom/hittest.js'
import { extractSnapshot } from '../../dom/extract.js'
import {
  runExperiment,
  summarize,
  makeWhatIfSpread,
  twoSquares,
  equalIntentWeights,
  ASSUMPTIONS,
  DATASET_DOI,
  PAPER_DOI,
  type ExperimentConfig,
  type LayoutSnapshot,
} from '../../engine/index.js'
import killTest from '../data/kill-test-results.json'

const tick = () => new Promise<void>(r => setTimeout(r, 0))

function pairRate(s: LayoutSnapshot, a: string, b: string, sigma: number, seed: number, trials: number) {
  const cfg: ExperimentConfig = { seed, trials, sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: sigma }, intentWeights: equalIntentWeights(s), activation: 'lift' }
  const sum = summarize(runExperiment(cfg, s, makeWhatIfSpread(sigma)), s)
  const p = sum.pairs.find(x => x.intendedId === a && x.activatedId === b)
  return p ? p.r : { k: 0, n: 0, rate: 0, interval: { lower: 0, upper: 0, pointEstimate: 0, n: 0, confidence: 0.95 } }
}

export function AnalysisPage() {
  const lab = useLab()
  const spec = specimenById(lab.specimenId)
  const [sigmaPts, setSigmaPts] = useState<ChartPoint[] | null>(null)
  const [gapPts, setGapPts] = useState<ChartPoint[] | null>(null)
  const [busy, setBusy] = useState(0)
  const [total, setTotal] = useState(0)
  const trials = 2000
  const sigmas = [2, 4, 6, 8, 10, 12, 14, 16, 20, 24]
  const gaps = [0, 2, 4, 8, 12, 16, 24, 32]
  const run = async () => {
    const base = lab.refreshBase()
    if (!base) return
    setTotal(sigmas.length + gaps.length)
    setBusy(0)
    const sp: ChartPoint[] = []
    for (const s of sigmas) {
      await tick()
      const r = pairRate(base.snapshot, lab.focus.intendedId, lab.focus.activatedId, s, lab.seed, trials)
      sp.push({ x: s, y: r.rate, lo: r.interval.lower, hi: r.interval.upper })
      setBusy(b => b + 1)
    }
    setSigmaPts(sp)
    const gp: ChartPoint[] = []
    for (const g of gaps) {
      await tick()
      const r = pairRate(twoSquares(44, g), 'a', 'b', lab.sigma, lab.seed, trials)
      gp.push({ x: g, y: r.rate, lo: r.interval.lower, hi: r.interval.upper })
      setBusy(b => b + 1)
    }
    setGapPts(gp)
  }
  const labels = new Map((lab.base?.snapshot.targets ?? []).map(t => [t.id, t.label]))
  type K7Side = { rate: number; pbLower: number; pbUpper: number }
  const k7 = (killTest as { items: { id: string; evidence: unknown }[] }).items.find(i => i.id === 'K7')?.evidence as
    | { rows?: { name: string; a: K7Side; b: K7Side; bothPassGeometry: boolean; separated: boolean }[]; pairsPassing?: number }
    | undefined
  const running = total > 0 && busy < total
  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            <span className="hl">Analysis</span> <Waveform />
          </h1>
          <p className="sub">Sensitivity sweeps: how the estimate moves with the what-if spread and with spacing.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <Card>
        <div className="row">
          <p className="text-2" style={{ flex: 1, minWidth: 240 }}>
            Sweeps rerun the engine at each point with seed <span className="num">{lab.seed}</span> and {fmtInt(trials)} trials per point. Bands are 95% Monte Carlo intervals. Spread values are what-if parameters, not tremor levels.
          </p>
          <button type="button" className="btn primary" onClick={() => void run()} disabled={running || !lab.base}>
            <Play size={16} /> {sigmaPts ? 'Recompute sweeps' : 'Run sweeps'}
          </button>
        </div>
        {running && <Progress value={busy} max={total} label="Sweep points computed" />}
      </Card>
      <div className="grid-2">
        <Card>
          <CardHead icon={<BarChart3 size={18} />} title="Spread sweep" sub={`${spec.name}: ${labels.get(lab.focus.intendedId) ?? lab.focus.intendedId} → ${labels.get(lab.focus.activatedId) ?? lab.focus.activatedId}`} />
          {sigmaPts ? (
            <LineChart points={sigmaPts} xLabel="What-if spread σ (CSS px)" yLabel="Wrong-activation rate" ariaLabel="Wrong activation rate versus what-if spread with 95% Monte Carlo band" />
          ) : (
            <Empty title="No sweep yet">Press “Run sweeps”.</Empty>
          )}
        </Card>
        <Card>
          <CardHead icon={<Ruler size={18} />} title="Gap sweep" sub={`Two 44 × 44 px controls, σ = ${lab.sigma} px`} />
          {gapPts ? (
            <LineChart points={gapPts} xLabel="Edge-to-edge gap (CSS px)" yLabel="Wrong-activation rate" ariaLabel="Wrong activation rate versus gap with 95% Monte Carlo band" color="var(--violet)" />
          ) : (
            <Empty title="No sweep yet">Press “Run sweeps”.</Empty>
          )}
        </Card>
      </div>
      {sigmaPts && (
        <Card>
          <CardHead icon={<ListChecks size={18} />} title="Sweep table" sub="Table equivalent of both charts" />
          <div className="grid-2">
            <table className="data">
              <thead><tr><th className="num">σ px</th><th className="num">Rate</th><th className="num">95% MC</th></tr></thead>
              <tbody>{sigmaPts.map(p => <tr key={p.x}><td className="num">{p.x}</td><td className="num">{fmtPct(p.y, 2)}</td><td className="num">{fmtPct(p.lo, 2)}–{fmtPct(p.hi, 2)}</td></tr>)}</tbody>
            </table>
            <table className="data">
              <thead><tr><th className="num">Gap px</th><th className="num">Rate</th><th className="num">95% MC</th></tr></thead>
              <tbody>{gapPts?.map(p => <tr key={p.x}><td className="num">{p.x}</td><td className="num">{fmtPct(p.y, 2)}</td><td className="num">{fmtPct(p.lo, 2)}–{fmtPct(p.hi, 2)}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}
      <Card>
        <CardHead icon={<Scale size={18} />} title="SC 2.5.8 geometry vs dataset model (K7)" sub="From docs/kill-test-results.json — M1 strong (23 mA), 2,000 trials per layout, 200 participant-bootstrap replicates" />
        <Notice tone="warn">
          K7 {k7?.pairsPassing !== undefined ? `found ${k7.pairsPassing} layout pairs` : 'rows'} where every control meets the SC 2.5.8 geometry yet the wrong-activation estimates have non-overlapping participant intervals. This shows information beyond the geometry check, not validity: the dataset never measured wrong-neighbour activation (A4 untested), and controls under 34 px are extrapolated.
        </Notice>
        {k7?.rows ? (
          <div className="table-wrap" style={{ marginTop: 10 }}>
            <table className="data">
              <thead><tr><th>Layout pair</th><th className="num">A rate [participant 95%]</th><th className="num">B rate [participant 95%]</th><th>Both meet geometry</th><th>Intervals separate</th></tr></thead>
              <tbody>
                {k7.rows.map(r => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td className="num">{fmtPct(r.a.rate, 2)} <span className="muted">[{fmtPct(r.a.pbLower, 2)}–{fmtPct(r.a.pbUpper, 2)}]</span></td>
                    <td className="num">{fmtPct(r.b.rate, 2)} <span className="muted">[{fmtPct(r.b.pbLower, 2)}–{fmtPct(r.b.pbUpper, 2)}]</span></td>
                    <td>{r.bothPassGeometry ? <Badge tone="ok">yes</Badge> : <Badge tone="warn">no</Badge>}</td>
                    <td>{r.separated ? <Badge tone="accent">yes</Badge> : <Badge tone="muted">no</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="K7 results not bundled" />
        )}
      </Card>
    </div>
  )
}

export function EvidencePage() {
  const lab = useLab()
  const [oracle, setOracle] = useState<OracleReport | null>(null)
  const [replayMsg, setReplayMsg] = useState<{ ok: boolean; text: string; name?: string } | null>(null)
  const pick = useFilePicker((text, name) => {
    if (!text) return setReplayMsg({ ok: false, text: 'File is larger than 5 MB.', name })
    const r = lab.importEvidence(text)
    if ('error' in r) setReplayMsg({ ok: false, text: 'Rejected: ' + r.error.slice(0, 6).join('; '), name })
    else setReplayMsg({ ok: r.match, text: r.match ? `Replay hash matches: ${r.recomputedResultHash}` : `Replay hash differs. ${r.differences.join('; ')}`, name })
  })
  const runOracle = () => {
    const root = lab.getRoot('oracle')
    if (!root) return
    // elementFromPoint only sees the viewport: bring the specimen into view first.
    root.scrollIntoView({ block: 'center', inline: 'center' })
    requestAnimationFrame(() =>
      setTimeout(() => {
        const snap = extractSnapshot(root, { checkOcclusion: true }).snapshot
        setOracle(oracleAgreement(root, snap, 2))
      }, 30),
    )
  }
  const ingestion = 'npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip'
  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            Evidence & <span className="hl">Sources</span> <Waveform />
          </h1>
          <p className="sub">What the numbers rest on, what is blocked, and how to check any result yourself.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <Notice tone="info" title="Virtual participants, not user profiles">
        The reference design had a “Participants” area. Here the only participants are the 24 anonymised adults (P01–P24) of the CC BY 4.0 study, represented solely by their recorded touch offsets inside the calibration. There are no profiles, enrolment or personal data. This page shows the evidence behind them.
      </Notice>
      <div className="grid-2">
        <Card tint="coral">
          <CardHead icon={<Database size={18} />} iconTone="coral" title="Dataset gate K1" sub="Induced-tremor touchscreen data" actions={<Badge tone="warn">PASS · deviation</Badge>} />
          <ul className="plain-list">
            <li>Archive ingested locally (SHA-256 <span className="mono">b80a0857…eaf7</span>, not shipped). Checks passed: 96 sd1 files, 24 participants, 14,688 rows (published 14,688), Miss recomputed from geometry agrees on 100.00 % of trials; three columns carry unit suffixes (MT(ms) etc.).</li>
            <li><strong>Logged deviation:</strong> conditions are coded C01, C02, C03, C10 and neither the files nor the paper say which is 0 / 15 / 19 / 23 mA. The project owner approved using the only assignment that reproduces the published error rates (C10 none, C01 light, C02 medium, C03 strong; within 0.04 pp). That inference reuses the K1 check itself, so the coding is labelled inferred everywhere.</li>
            <li>Source: University of Strathclyde data record, doi:{DATASET_DOI}, CC BY 4.0 (download it manually; keep it out of Git).</li>
            <li>Then run <code className="mono">{ingestion}</code>; it hashes the archive, checks the sd1 schema, decodes levels only if unambiguous, reconciles the 14,688-row count, recomputes Miss and writes <span className="mono">data/ingestion-report.json</span>.</li>
          </ul>
        </Card>
        <Card>
          <CardHead icon={<ShieldCheck size={18} />} title="Kill test K1–K8" sub="docs/kill-test-results.json · thresholds from planning/KILL-TEST.md" />
          <p className="text-2" style={{ fontSize: '0.8125rem', marginBottom: 8 }}>
            Gate: <strong>{KILL_GATE}</strong>
          </p>
          <KillTestList />
        </Card>
      </div>
      <div className="grid-3">
        <Card>
          <CardHead icon={<ListChecks size={18} />} title="Assumptions" />
          <ul className="plain-list">
            {ASSUMPTIONS.map(a => (
              <li key={a.id}>
                <strong>{a.id}</strong> {a.text} <Badge tone={a.status.startsWith('Untested') ? 'warn' : 'muted'}>{a.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHead icon={<Upload size={18} />} title="Import & replay" sub="Evidence files are treated as data only" />
          <p className="text-2" style={{ fontSize: '0.8125rem' }}>
            Load a <span className="mono">tremor-lab-evidence</span> JSON file. It is schema-checked, rerun on its stored geometry, and its result hash compared.
          </p>
          <button type="button" className="btn primary" style={{ marginTop: 10 }} onClick={pick}>
            <Upload size={16} /> Choose evidence file
          </button>
          {replayMsg && (
            <Notice tone={replayMsg.ok ? 'ok' : 'danger'} title={replayMsg.name}>
              <span className="hash">{replayMsg.text}</span>
            </Notice>
          )}
        </Card>
        <Card>
          <CardHead icon={<BookOpen size={18} />} title="Sources & licence" />
          <ul className="plain-list">
            <li>Dunlop &amp; MacKenzie (2026), Sensors 26(18) 5981, doi:{PAPER_DOI}, CC BY 4.0 — 24 adults without a tremor condition, induced tremor, one phone, isolated circular targets.</li>
            <li>WCAG 2.2 SC 2.5.8 — geometry check only.</li>
            <li>Philox4x32-10 (Salmon et al., 2011) and SHA-256 (FIPS 180-4), checked against published vectors at startup.</li>
          </ul>
        </Card>
      </div>
      <Card>
        <CardHead icon={<Crosshair size={18} />} title="DOM hit-test oracle" sub="Geometric classifier vs the browser’s own elementFromPoint, 2 px grid" actions={<button type="button" className="btn" onClick={runOracle}><Play size={15} /> Measure agreement</button>} />
        <div className="oracle-grid">
          <div className="bench-stage measurement-grid">
            <SpecimenStage instance="oracle" mode="targets" data={{ arrays: null, count: 0, targetIds: [], snapshot: null }} showBounds />
          </div>
          <div>
            {oracle ? (
              <>
                <div className="stat">
                  <span className="label">Agreement</span>
                  <span className="value big num">{fmtPct(oracle.agreement, 2)}</span>
                  <span className="ci">
                    {fmtInt(oracle.agree)} of {fmtInt(oracle.points)} grid points{oracle.untested ? ` · ${fmtInt(oracle.untested)} outside the viewport, not tested` : ''}
                  </span>
                </div>
                {oracle.disagreements.length > 0 && (
                  <>
                    <p className="text-2" style={{ marginTop: 8, fontSize: '0.8125rem' }}>
                      <AlertTriangle size={14} aria-hidden="true" /> First disagreements (rounded corners and sub-pixel edges are the usual cause):
                    </p>
                    <ul className="plain-list mono" style={{ fontSize: '0.72rem' }}>
                      {oracle.disagreements.slice(0, 6).map((d, i) => (
                        <li key={i}>
                          ({d.x}, {d.y}) geometric={d.geometric ?? 'none'} dom={d.dom ?? 'none'}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            ) : (
              <Empty title="Not measured yet">Runs read-only hit testing on the visible specimen. No events are dispatched.</Empty>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}
