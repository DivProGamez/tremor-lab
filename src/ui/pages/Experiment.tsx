/**
 * Experiment Workspace (reference AM-4): Protocol rail · Bench · Readout,
 * plus the run bar. Numbers appear only after the engine finishes a run.
 */

import { useMemo, useState } from 'react'
import {
  FlaskConical,
  Layers,
  Settings2,
  Play,
  Pause,
  Square,
  Download,
  Wrench,
  RefreshCw,
  Activity,
  Crosshair,
  ScatterChart,
  Flame,
  GitCompareArrows,
  Info,
  Hash,
  Save,
  Dices,
} from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { SPECIMENS, specimenById } from '../specimens/registry.js'
import { Badge, Card, CardHead, Chip, Modal, Notice, OutcomeLegend, Progress, Segmented } from '../components/ui.js'
import { ConfusionMatrix, ControlTable, EvidenceDrawer, GeometryTable, IntervalBar, ModelChip, RangeChip, fmtInt, fmtPct, niceMax } from '../components/science.js'
import { SpecimenStage, type OverlayMode } from '../bench/SpecimenStage.js'
import { WHATIF_PRESETS, headlinePair, sc258Geometry, shapeBounds, intervalTooWide, MAX_TRIALS } from '../../engine/index.js'
import { navigate } from '../router.js'
import { Waveform } from '../brand/Brand.js'

const TRIAL_OPTIONS = [500, 1000, 2000, 5000, 10000, 20000]

export function ProtocolRail() {
  const lab = useLab()
  const spec = specimenById(lab.specimenId)
  const busy = lab.run.status === 'running' || lab.run.status === 'paused'
  const [saveOpen, setSaveOpen] = useState(false)
  const [pname, setPname] = useState('')
  const controls = lab.base?.snapshot.targets ?? []
  const pairs = useMemo(() => {
    const out: { a: string; b: string; la: string; lb: string }[] = []
    for (const a of controls) for (const b of controls) if (a.id !== b.id) out.push({ a: a.id, b: b.id, la: a.label, lb: b.label })
    return out
  }, [controls])
  const preset = WHATIF_PRESETS.find(p => p.sigma === lab.sigma)?.id ?? 'custom'
  const seedValid = Number.isInteger(lab.seed) && lab.seed >= 0 && lab.seed <= 0xffffffff
  return (
    <div className="rail">
      <Card>
        <CardHead icon={<Layers size={18} />} title="Protocol setup" />
        <div className="field">
          <label htmlFor="specimen">Layout</label>
          <select id="specimen" className="select" value={lab.specimenId} disabled={busy} onChange={e => lab.setSpecimenId(e.target.value)}>
            {SPECIMENS.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="field-help">{spec.description}</div>
        </div>
        <div className="field">
          <span className="label">Model</span>
          <Segmented
            label="Endpoint model"
            value={lab.model}
            onChange={v => lab.setModel(v)}
            options={[
              { value: 'm1', label: 'Dataset (M1)', disabled: lab.calibration.status !== 'ready', title: lab.calibration.status === 'ready' ? 'Recorded induced-tremor offsets' : 'Calibration not loaded' },
              { value: 'w1', label: 'What-if spread' },
              { value: 'm0', label: 'Zero-noise' },
            ]}
          />
        </div>
        {lab.model === 'm1' && (
          <>
            <div className="field">
              <span className="label">Stimulation</span>
              <Segmented
                label="Induced-tremor stimulation level"
                value={lab.level}
                onChange={v => lab.setLevel(v)}
                options={[
                  { value: 'none', label: 'None', title: '0 mA' },
                  { value: 'light', label: 'Light', title: '15 mA' },
                  { value: 'medium', label: 'Medium', title: '19 mA' },
                  { value: 'strong', label: 'Strong', title: '23 mA' },
                ]}
              />
              <div className="field-help">
                {({ none: 0, light: 15, medium: 19, strong: 23 } as const)[lab.level]} mA, 4 Hz, non-dominant hand · 24 adults without a tremor condition. Level coding <strong>inferred</strong> (logged deviation). Measured widths {lab.calibration.widths.map(w => w.toFixed(0)).join(' / ')} CSS px.
              </div>
            </div>
          </>
        )}
        {lab.model === 'w1' && (
          <>
            <div className="field">
              <span className="label">Spread preset</span>
              <Segmented
                label="What-if spread preset"
                value={preset}
                onChange={v => {
                  const p = WHATIF_PRESETS.find(x => x.id === v)
                  if (p) lab.setSigma(p.sigma)
                }}
                options={WHATIF_PRESETS.map(p => ({ value: p.id, label: `${p.sigma}` , title: `${p.label}: σ = ${p.sigma} CSS px` }))}
              />
            </div>
            <div className="field">
              <label htmlFor="sigma">σ (CSS px)</label>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input id="sigma" className="slider" type="range" min={1} max={30} step={0.5} value={lab.sigma} disabled={busy} onChange={e => lab.setSigma(Number(e.target.value))} />
                <span className="num" style={{ minWidth: 44, textAlign: 'right' }}>
                  {lab.sigma}
                </span>
              </div>
              <div className="field-help">A what-if parameter you choose — not a measured tremor level.</div>
            </div>
          </>
        )}
      </Card>
      <Card>
        <CardHead icon={<Settings2 size={18} />} title="Experiment parameters" />
        <div className="field">
          <label htmlFor="seed">Seed</label>
          <div className="input-group">
            <input
              id="seed"
              className="input mono"
              inputMode="numeric"
              value={Number.isFinite(lab.seed) ? String(lab.seed) : ''}
              aria-invalid={!seedValid}
              disabled={busy}
              onChange={e => lab.setSeed(e.target.value === '' ? NaN : Number(e.target.value))}
            />
            <button
              type="button"
              className="btn icon"
              aria-label="Draw a new random seed"
              title="New seed"
              disabled={busy}
              onClick={() => {
                const a = new Uint32Array(1)
                crypto.getRandomValues(a)
                lab.setSeed(a[0]!)
              }}
            >
              <Dices size={17} />
            </button>
            <button type="button" className="btn icon" aria-label="Reset seed to default" title="Default seed" disabled={busy} onClick={() => lab.setSeed(lab.prefs.defaultSeed)}>
              <RefreshCw size={16} />
            </button>
          </div>
          {!seedValid && <div className="field-error">Whole number from 0 to 4294967295.</div>}
        </div>
        <div className="field">
          <label htmlFor="trials">Trials</label>
          <select id="trials" className="select" value={lab.trials} disabled={busy} onChange={e => lab.setTrials(Number(e.target.value))}>
            {TRIAL_OPTIONS.filter(n => n <= MAX_TRIALS).map(n => (
              <option key={n} value={n}>
                {fmtInt(n)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="focus">Headline pair</label>
          <select
            id="focus"
            className="select"
            value={`${lab.focus.intendedId}|${lab.focus.activatedId}`}
            onChange={e => {
              const [a, b] = e.target.value.split('|')
              lab.setFocus(a === spec.focus.intendedId && b === spec.focus.activatedId ? null : { intendedId: a!, activatedId: b! })
            }}
          >
            {pairs.map(p => (
              <option key={p.a + p.b} value={`${p.a}|${p.b}`}>
                {p.la} → {p.lb}
              </option>
            ))}
          </select>
        </div>
        <details className="intent">
          <summary>Intent mix (A6) · {Object.values(lab.intentWeights).every(v => v === 1) ? 'equal' : 'custom'}</summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {controls.map(t => (
              <div className="field" key={t.id}>
                <label htmlFor={`w-${t.id}`}>{t.label}</label>
                <input
                  id={`w-${t.id}`}
                  className="input mono"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={lab.intentWeights[t.id] ?? 0}
                  disabled={busy}
                  onChange={e => lab.setIntentWeight(t.id, Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))))}
                />
              </div>
            ))}
            <button type="button" className="btn small" onClick={lab.resetIntent} disabled={busy}>
              Reset to equal weights
            </button>
          </div>
        </details>
        {lab.configErrors.length > 0 && (
          <Notice tone="danger" title="Invalid configuration">
            {lab.configErrors.join(' ')}
          </Notice>
        )}
        <button type="button" className="btn small" style={{ marginTop: 12 }} onClick={() => setSaveOpen(true)}>
          <Save size={15} /> Save as protocol
        </button>
      </Card>
      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save protocol"
        actions={
          <>
            <button type="button" className="btn" onClick={() => setSaveOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                lab.saveProtocol(pname.trim() || `${spec.short} · σ ${lab.sigma}`, '')
                setSaveOpen(false)
                setPname('')
              }}
            >
              Save
            </button>
          </>
        }
      >
        <label htmlFor="pname" className="text-2">
          Name
        </label>
        <input id="pname" className="input" value={pname} placeholder={`${spec.short} · σ ${lab.sigma}`} onChange={e => setPname(e.target.value)} />
        <p className="muted" style={{ fontSize: '0.75rem' }}>
          Stores layout, σ = {lab.sigma} px, {fmtInt(lab.trials)} trials and seed {lab.seed} in this browser.
        </p>
      </Modal>
    </div>
  )
}

export function Readout({ onOpenEvidence }: { onOpenEvidence: () => void }) {
  const lab = useLab()
  const { run } = lab
  const done = run.status === 'completed' && run.summary && run.result
  const hp = done ? headlinePair(run.summary!, lab.focus) : null
  const tot = run.summary?.totals
  const n = run.summary?.n ?? 0
  const intended = done ? run.summary!.controls.find(c => c.id === lab.focus.intendedId) : null
  const pIv = hp ? run.participant?.intervals[`${hp.intendedId}|${hp.activatedId}`] : undefined
  return (
    <div className="rail">
      <Card label="Results readout">
        <CardHead
          icon={<Activity size={18} />}
          title="Results readout"
          sub={done ? `Run ${run.sessionId ?? '(not saved)'} · ${fmtInt(n)} trials` : 'Not run'}
          actions={
            <button type="button" className="chip accent" onClick={onOpenEvidence}>
              <Info size={14} /> Assumptions (7)
            </button>
          }
        />
        {!done && (
          <>
            <p className="headline muted">
              {run.status === 'running' || run.status === 'paused'
                ? `Computing… ${fmtInt(run.done)} of ${fmtInt(run.total)} trials. Rates appear when the run completes.`
                : run.status === 'cancelled'
                  ? `Cancelled at ${fmtInt(run.done)} of ${fmtInt(run.total)} trials. No results were reported.`
                  : 'Run the experiment to compute results. No numbers are shown before a run.'}
            </p>
            {run.status === 'error' && <Notice tone="danger">{run.error}</Notice>}
            <div className="grid-3" style={{ gap: 10, marginTop: 12 }}>
              {['Hit', 'Wrong target', 'Miss'].map(l => (
                <div className="stat" key={l}>
                  <span className="label">{l}</span>
                  <span className="value dash">—</span>
                  <span className="ci">interval —</span>
                </div>
              ))}
            </div>
          </>
        )}
        {done && hp && (
          <>
            <p className="headline" data-testid="headline">
              {run.headline}
            </p>
            <div className="row" style={{ gap: 6, margin: '8px 0 4px' }}>
              <ModelChip sigma={lab.sigma} model={lab.model} level={lab.level} />
              {intended && <RangeChip inRange={intended.inMeasuredRange} ew={intended.effectiveWidth} />}
              {hp.destructive && <Chip tone="danger">safe → destructive</Chip>}
            </div>
            <div className="focus-stat">
              <div className="stat">
                <span className="label">
                  {hp.intendedLabel} → {hp.activatedLabel}
                </span>
                <span className="value big" data-testid="focus-rate">
                  {fmtPct(hp.r.rate, 2)}
                </span>
                {pIv ? (
                  <span className="ci" data-testid="participant-interval">
                    95% participant interval {fmtPct(pIv.lower, 2)}–{fmtPct(pIv.upper, 2)} · {fmtInt(hp.r.k)} / {fmtInt(hp.r.n)}
                  </span>
                ) : run.participant?.status === 'computing' ? (
                  <span className="ci">participant interval: computing {run.participant.done} / {run.participant.total} replicates…</span>
                ) : null}
                <span className="ci">
                  95% MC interval {fmtPct(hp.r.interval.lower, 2)}–{fmtPct(hp.r.interval.upper, 2)}{pIv ? '' : ` · ${fmtInt(hp.r.k)} / ${fmtInt(hp.r.n)}`}
                </span>
              </div>
              <IntervalBar
                lower={pIv ? pIv.lower : hp.r.interval.lower}
                upper={pIv ? pIv.upper : hp.r.interval.upper}
                point={hp.r.rate}
                max={niceMax(Math.max(hp.r.interval.upper, pIv?.upper ?? 0))}
                tone="wrong"
                label={`${pIv ? 'Participant' : 'Monte Carlo'} interval ${fmtPct(pIv ? pIv.lower : hp.r.interval.lower, 2)} to ${fmtPct(pIv ? pIv.upper : hp.r.interval.upper, 2)}`}
              />
              {intervalTooWide(hp.r) && <Notice tone="warn">Interval is wide; increase trials.</Notice>}
            </div>
            <div className="grid-3" style={{ gap: 10, marginTop: 12 }}>
              {(
                [
                  ['Hit', tot!.hit, 'hit'],
                  ['Wrong target', tot!.wrong, 'wrong'],
                  ['Miss', tot!.miss, 'miss'],
                ] as const
              ).map(([l, k]) => (
                <div className="stat" key={l}>
                  <span className="label">{l} (all trials)</span>
                  <span className="value num">{fmtPct(k / n, 1)}</span>
                  <span className="ci">{fmtInt(k)} / {fmtInt(n)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
      {done && (
        <Card>
          <CardHead icon={<GitCompareArrows size={18} />} title="Confusion matrix" sub="Rows: aimed at · columns: activated" level={3} />
          <ConfusionMatrix summary={run.summary!} compact highlight={lab.focus} />
        </Card>
      )}
      <Card>
        <CardHead icon={<Hash size={18} />} title="Uncertainty & reproducibility" level={3} />
        <ul className="plain-list">
          <li>
            <Badge tone="accent">shown</Badge> 95% Monte Carlo (Wilson) intervals — simulation error only; they shrink with N.
          </li>
          <li>
            {run.result?.sampler.dataDerived ? <Badge tone="accent">shown first</Badge> : <Badge tone="muted">n/a</Badge>} Participant-bootstrap interval (M1 only, 200 replicates). Held-out coverage was 43% for nominal 90%: read it as too narrow.
          </li>
        </ul>
        {done ? (
          <dl className="kv" style={{ marginTop: 10 }}>
            <dt>Result hash</dt>
            <dd data-testid="result-hash">{run.result!.resultHash}</dd>
            <dt>Snapshot hash</dt>
            <dd>{run.result!.snapshotHash}</dd>
            <dt>Seed · trials</dt>
            <dd>
              {run.result!.config.seed} · {fmtInt(run.result!.config.trials)}
            </dd>
            <dt>Model</dt>
            <dd>{run.result!.sampler.label}</dd>
            <dt>Engine</dt>
            <dd>
              {run.result!.engineVersion} · Philox4x32-10 · SHA-256
            </dd>
            <dt>Input events to specimen</dt>
            <dd data-testid="input-events">{run.inputEvents ?? '—'} during the run</dd>
            <dt>Compute time</dt>
            <dd>{run.durationMs !== null ? `${run.durationMs.toFixed(0)} ms` : '—'}</dd>
          </dl>
        ) : (
          <p className="muted" style={{ marginTop: 8 }}>
            Hashes appear after a completed run.
          </p>
        )}
      </Card>
    </div>
  )
}

export function RunBar() {
  const lab = useLab()
  const { run } = lab
  const busy = run.status === 'running' || run.status === 'paused'
  const done = run.status === 'completed'
  return (
    <div className="runbar" role="group" aria-label="Run controls">
      <Waveform className="runbar-wave" width={120} />
      <button type="button" className="btn primary xl" onClick={lab.startRun} disabled={busy || lab.configErrors.length > 0 || !lab.base} data-testid="run">
        <Play size={22} />
        <span>
          <span className="t">{done ? 'Run again' : 'Run experiment'}</span>
          <span className="s">Seed {Number.isFinite(lab.seed) ? lab.seed : '—'} · {fmtInt(lab.trials)} trials</span>
        </span>
      </button>
      {run.status === 'paused' ? (
        <button type="button" className="btn xl" onClick={lab.resumeRun}>
          <Play size={20} />
          <span>
            <span className="t">Resume</span>
            <span className="s">Continue from trial {fmtInt(run.done)}</span>
          </span>
        </button>
      ) : (
        <button type="button" className="btn xl" onClick={lab.pauseRun} disabled={run.status !== 'running'}>
          <Pause size={20} />
          <span>
            <span className="t">Pause</span>
            <span className="s">Halt and keep state</span>
          </span>
        </button>
      )}
      <button type="button" className="btn xl" onClick={lab.cancelRun} disabled={!busy}>
        <Square size={18} />
        <span>
          <span className="t">Cancel</span>
          <span className="s">Discard this run</span>
        </span>
      </button>
      <button type="button" className="btn xl" onClick={lab.exportEvidence} disabled={!done}>
        <Download size={20} />
        <span>
          <span className="t">Export evidence</span>
          <span className="s">JSON · replayable</span>
        </span>
      </button>
      <button type="button" className="btn small" onClick={lab.exportCsv} disabled={!done} title="Per-trial CSV">
        CSV
      </button>
      <button
        type="button"
        className="btn xl"
        disabled={!done}
        onClick={() => {
          navigate('repair')
          void lab.proposeRepairs()
        }}
      >
        <Wrench size={20} />
        <span>
          <span className="t">Propose a repair</span>
          <span className="s">Allow-listed CSS · same seed</span>
        </span>
      </button>
    </div>
  )
}

export function Bench() {
  const lab = useLab()
  const [mode, setMode] = useState<OverlayMode>('endpoints')
  const [showSigma, setShowSigma] = useState(true)
  const [hl, setHl] = useState<string | null>(null)
  const [visHash, setVisHash] = useState<string | null>(null)
  const { run } = lab
  const data = { arrays: run.arrays, count: run.done, targetIds: run.result?.targetIds ?? (run.snapshot ? [...run.snapshot.targets.filter(t => !t.occluded).map(t => t.id)].sort() : []), snapshot: run.snapshot ?? lab.base?.snapshot ?? null }
  const snap = data.snapshot
  const geom = useMemo(() => (snap ? sc258Geometry(snap) : []), [snap])
  const summary = run.status === 'completed' ? run.summary : null
  return (
    <Card className="bench" label="Experiment bench">
      <div className="row bench-tabs">
        <Segmented
          label="Overlay mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'targets', label: 'Targets', icon: <Crosshair size={15} /> },
            { value: 'endpoints', label: 'Endpoint dots', icon: <ScatterChart size={15} /> },
            { value: 'density', label: 'Density', icon: <Flame size={15} /> },
            { value: 'confusion', label: 'Confusion', icon: <GitCompareArrows size={15} /> },
          ]}
        />
        <span className="spacer" />
        {lab.model === 'w1' && (
          <label className="switch" style={{ minHeight: 34 }}>
            <input type="checkbox" checked={showSigma} onChange={e => setShowSigma(e.target.checked)} />
            <span className="track" aria-hidden="true" />
            <span className="text-2" style={{ fontSize: '0.8125rem' }}>
              σ rings
            </span>
          </label>
        )}
      </div>
      {(run.status === 'running' || run.status === 'paused') && (
        <div style={{ margin: '10px 0 4px' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.8125rem' }}>
            <span className="text-2">{run.status === 'paused' ? 'Paused' : 'Running'} · endpoints appear in trial order</span>
            <span className="num">
              {fmtInt(run.done)} / {fmtInt(run.total)}
            </span>
          </div>
          <Progress value={run.done} max={run.total} label="Trials computed" />
        </div>
      )}
      <div className="bench-stage measurement-grid">
        <SpecimenStage
          instance="bench"
          mode={mode}
          data={data}
          sigma={lab.model === 'w1' ? lab.sigma : null}
          showSigma={showSigma}
          highlightId={hl}
          focus={lab.focus}
          showBounds={mode === 'confusion'}
          onSnapshot={s => setVisHash(s.id)}
        />
      </div>
      <div className="row" style={{ justifyContent: 'space-between', gap: 10, marginTop: 6 }}>
        <OutcomeLegend />
        {mode === 'density' && <span className="legend"><span className="density-ramp" aria-hidden="true" /> Endpoint density, binned (4 px) from the same computed endpoints</span>}
        {lab.model === 'w1' && showSigma && mode !== 'confusion' && <span className="legend"><span className="sigma-key" aria-hidden="true" /> 1σ / 2σ rings = your what-if parameter, not results</span>}
      </div>
      <div className="integrity">
        {visHash && lab.base ? (
          visHash === lab.base.snapshot.id ? (
            <span>
              <Badge tone="ok">geometry match</Badge> Visible specimen = measured snapshot <span className="hash">{visHash.slice(0, 16)}…</span>
            </span>
          ) : (
            <span>
              <Badge tone="warn">geometry differs</Badge> Visible specimen hash {visHash.slice(0, 12)}… ≠ measured {lab.base.snapshot.id.slice(0, 12)}…
            </span>
          )
        ) : (
          <span className="muted">Measuring…</span>
        )}
      </div>
      <details className="inspector" open={lab.prefs.tablesOpen}>
        <summary>Controls on the bench ({snap?.targets.length ?? 0}) — measured geometry and table equivalents</summary>
        <div className="control-list" role="list">
          {snap?.targets.map(t => {
            const b = shapeBounds(t.shape)
            const g = geom.find(x => x.id === t.id)
            const s = summary?.controls.find(c => c.id === t.id)
            return (
              <button
                type="button"
                role="listitem"
                key={t.id}
                className={`control-item${hl === t.id ? ' active' : ''}`}
                onFocus={() => setHl(t.id)}
                onMouseEnter={() => setHl(t.id)}
                onMouseLeave={() => setHl(null)}
                onBlur={() => setHl(null)}
                onClick={() => setHl(t.id)}
                aria-label={`${t.label}: ${b.w.toFixed(0)} by ${b.h.toFixed(0)} px, nearest gap ${g?.nearestGap?.toFixed(1) ?? 'none'} px${s ? `, hit ${fmtPct(s.hit.rate)}` : ''}`}
              >
                <strong>{t.label}</strong>
                <span className="num">
                  {b.w.toFixed(0)}×{b.h.toFixed(0)} · ew {Math.min(b.w, b.h).toFixed(0)} · gap {g?.nearestGap?.toFixed(0) ?? '—'}
                </span>
                {t.consequenceTag === 'destructive' && <Badge tone="danger">destructive</Badge>}
              </button>
            )
          })}
        </div>
        {summary && <ControlTable summary={summary} />}
        <div style={{ marginTop: 10 }}>
          <GeometryTable rows={geom} />
        </div>
      </details>
    </Card>
  )
}

export default function ExperimentPage() {
  const lab = useLab()
  const [ev, setEv] = useState(false)
  const spec = specimenById(lab.specimenId)
  return (
    <div className="page experiment-page">
      <div className="page-head-compact">
        <span className="head-icon">
          <FlaskConical size={30} />
        </span>
        <div>
          <h1>Experiment Workspace</h1>
          <p className="sub">Estimate how often an aimed touch lands on the wrong control of a real rendered layout — exploratory, not a clinical or compliance tool.</p>
        </div>
        <span className="spacer" />
        <div className="row">
          <Chip icon={<Layers size={14} />}>
            Layout: <b>{spec.short}</b>
          </Chip>
          <ModelChip sigma={lab.sigma} model={lab.model} level={lab.level} />
        </div>
      </div>
      <div className="experiment-grid">
        <div className="col-bench">
          <Bench />
        </div>
        <div className="col-run">
          <RunBar />
        </div>
        <div className="col-readout">
          <Readout onOpenEvidence={() => setEv(true)} />
        </div>
        <div className="col-protocol">
          <ProtocolRail />
        </div>
      </div>
      <EvidenceDrawer open={ev} onClose={() => setEv(false)} />
    </div>
  )
}
