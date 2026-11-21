/**
 * Repair comparison (reference AM-6). Before / after are two REAL specimen
 * instances; the after instance carries the scoped preview stylesheet. All
 * comparison numbers come from the same seed and trial indices.
 */

import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Copy, Download, GitCompareArrows, Maximize2, MoveHorizontal, RotateCcw, Sparkles, Wrench, ShieldCheck, Play, Code2, SlidersHorizontal } from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { specimenById } from '../specimens/registry.js'
import { Badge, Card, CardHead, Empty, Notice, OutcomeLegend, Progress } from '../components/ui.js'
import { PairedReadout, fmtPP, fmtPct, fmtInt } from '../components/science.js'
import { SpecimenStage, type OverlayMode } from '../bench/SpecimenStage.js'
import { HeroArt, Waveform } from '../brand/Brand.js'
import { ALLOWED_PROPERTIES, copyableCss, cssDiff, shapeBounds, validateDecl, verdictText, type LayoutSnapshot, type Patch } from '../../engine/index.js'
import { applyPatch, flushLayout, rollbackPatch } from '../../dom/patch.js'
import { extractSnapshot } from '../../dom/extract.js'
import { navigate } from '../router.js'

function gapBetween(s: LayoutSnapshot | null | undefined, a: string, b: string): number | null {
  if (!s) return null
  const A = s.targets.find(t => t.id === a)
  const B = s.targets.find(t => t.id === b)
  if (!A || !B) return null
  const p = shapeBounds(A.shape)
  const q = shapeBounds(B.shape)
  const dx = Math.max(0, Math.max(p.x, q.x) - Math.min(p.x + p.w, q.x + q.w))
  const dy = Math.max(0, Math.max(p.y, q.y) - Math.min(p.y + p.h, q.y + q.h))
  return Math.hypot(dx, dy)
}

function sizeOf(s: LayoutSnapshot | null | undefined, id: string): { w: number; h: number } | null {
  const t = s?.targets.find(x => x.id === id)
  if (!t) return null
  const b = shapeBounds(t.shape)
  return { w: b.w, h: b.h }
}

function CssDiffView({ patch }: { patch: Patch }) {
  return (
    <pre className="code" aria-label="CSS diff">
      {cssDiff(patch).map((l, i) => (
        <span key={i} className={l.startsWith('+') ? 'add' : l.startsWith('-') ? 'del' : undefined}>
          {l}
          {'\n'}
        </span>
      ))}
    </pre>
  )
}

function ManualPatch({ onApply }: { onApply: (p: Patch) => void }) {
  const lab = useLab()
  const spec = specimenById(lab.specimenId)
  const [surface, setSurface] = useState(0)
  const s = spec.surfaces[surface]!
  const [prop, setProp] = useState<string>(s.property)
  const [value, setValue] = useState(s.options[0] ?? s.current)
  useEffect(() => {
    setProp(s.property)
    setValue(s.options[0] ?? s.current)
  }, [surface, s])
  const decl = { selector: s.selector, property: prop, from: s.property === prop ? s.current : '(specimen default)', to: value }
  const err = validateDecl(decl)
  return (
    <div>
      <div className="field">
        <label htmlFor="mp-sel">Element</label>
        <select id="mp-sel" className="select" value={surface} onChange={e => setSurface(Number(e.target.value))}>
          {spec.surfaces.map((x, i) => (
            <option key={i} value={i}>
              {x.selector} ({x.label})
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="mp-prop">Property</label>
        <select id="mp-prop" className="select" value={prop} onChange={e => setProp(e.target.value)}>
          {ALLOWED_PROPERTIES.map(p => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="mp-val">Value</label>
        <input id="mp-val" className="input mono" value={value} aria-invalid={!!err} onChange={e => setValue(e.target.value)} />
        {err ? <div className="field-error">{err}</div> : <div className="field-help">Allow-list: {ALLOWED_PROPERTIES.join(', ')}. px lengths only; no url(), @import or other properties.</div>}
      </div>
      <button
        type="button"
        className="btn"
        style={{ marginTop: 10 }}
        disabled={!!err || !lab.run.result}
        onClick={() => {
          const extra = s.alsoProperty && prop === s.property ? [{ ...decl, property: s.alsoProperty }] : []
          onApply({ id: `manual|${s.selector}|${prop}|${value}`, title: `Custom: ${s.selector} ${prop} ${value}`, rationale: 'User-specified allow-listed change.', decls: [decl, ...extra] })
        }}
      >
        <Play size={15} /> Apply in preview
      </button>
    </div>
  )
}

export default function RepairPage() {
  const lab = useLab()
  const { run, repair, preview } = lab
  const spec = specimenById(lab.specimenId)
  const [mode, setMode] = useState<OverlayMode>('endpoints')
  const [afterVisHash, setAfterVisHash] = useState<string | null>(null)
  const done = run.status === 'completed' && !!run.result

  // Mirror the preview patch onto the visible "after" instance and verify its geometry.
  useLayoutEffect(() => {
    const root = lab.getRoot('after')
    if (!root) return
    if (preview) {
      try {
        applyPatch('after', preview.patch)
      } catch {
        rollbackPatch('after')
      }
    } else rollbackPatch('after')
    flushLayout(root)
    setAfterVisHash(extractSnapshot(root, { checkOcclusion: false }).snapshot.id)
  }, [preview, lab.getRoot, spec.id])

  const beforeData = { arrays: run.arrays, count: run.done, targetIds: run.result?.targetIds ?? [], snapshot: run.snapshot }
  const afterData = preview
    ? { arrays: preview.afterResult.arrays, count: preview.afterResult.arrays.ex.length, targetIds: preview.afterResult.targetIds, snapshot: preview.afterSnapshot }
    : { arrays: null, count: 0, targetIds: [], snapshot: run.snapshot }

  const f = lab.focus
  const cmp = preview?.comparison
  const g0 = gapBetween(run.snapshot, f.intendedId, f.activatedId)
  const g1 = gapBetween(preview?.afterSnapshot, f.intendedId, f.activatedId)
  const s0 = sizeOf(run.snapshot, f.intendedId)
  const s1 = sizeOf(preview?.afterSnapshot, f.intendedId)
  const labels = useMemo(() => new Map((run.snapshot?.targets ?? []).map(t => [t.id, t.label])), [run.snapshot])
  const pairName = `${labels.get(f.intendedId) ?? f.intendedId} → ${labels.get(f.activatedId) ?? f.activatedId}`

  const copy = async () => {
    if (!preview) return
    const text = copyableCss(preview.patch)
    try {
      await navigator.clipboard.writeText(text)
      lab.toast('ok', 'CSS copied to the clipboard.')
    } catch {
      lab.toast('warn', 'Clipboard unavailable. Select the CSS in the diff panel and copy it manually.')
    }
  }

  if (!done) {
    return (
      <div className="page">
        <div className="page-hero">
          <div className="page-hero-text">
            <h1>
              Repair <span className="hl">Comparison</span> <Waveform />
            </h1>
            <p className="sub">Compare the same seeded experiment before and after an allow-listed CSS change.</p>
          </div>
          <HeroArt className="hero-art" />
        </div>
        <Card>
          <Empty icon={<Wrench size={34} />} title="Run an experiment first" action={<button type="button" className="btn primary" onClick={() => navigate('experiment')}><Play size={16} /> Go to the Experiment workspace</button>}>
            A repair is only measured against a completed baseline run, rerun with the exact same seed and trial indices.
          </Empty>
        </Card>
      </div>
    )
  }

  const verdict = cmp?.verdict
  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            Repair <span className="hl">Comparison</span> <Waveform />
          </h1>
          <p className="sub">Same seed · same trial indices · same assumptions — only the geometry changes.</p>
          <div className="hero-meta">
            <a className="chip accent" href="#compare">
              <GitCompareArrows size={14} /> Comparison
            </a>
            <a className="chip" href="#candidates">
              <Sparkles size={14} /> Candidates
            </a>
            <a className="chip" href="#css">
              <Code2 size={14} /> CSS diff
            </a>
            <a className="chip" href="#manual">
              <SlidersHorizontal size={14} /> Custom patch
            </a>
          </div>
        </div>
        <HeroArt className="hero-art" />
      </div>

      <div className="ba-grid" id="compare">
        <Card tint="coral" className="ba-card">
          <CardHead
            icon={<AlertTriangle size={20} />}
            iconTone="coral"
            title="Before repair"
            sub="Baseline layout as rendered"
            actions={<Badge tone="danger">{pairName}: {cmp ? fmtPct(cmp.rateBefore, 2) : '—'}</Badge>}
          />
          <div className="ba-body">
            <div className="bench-stage measurement-grid">
              <SpecimenStage instance="before" mode={mode} data={beforeData} focus={f} sigma={null} showBounds={mode === 'targets'} />
            </div>
          </div>
        </Card>
        <Card tint="teal" className="ba-card">
          <CardHead
            icon={<CheckCircle2 size={20} />}
            title="After repair (preview)"
            sub={preview ? preview.patch.title : 'No patch applied — identical to baseline'}
            actions={<Badge tone={verdict === 'reduced' ? 'ok' : verdict === 'increased' ? 'danger' : 'muted'}>{pairName}: {cmp ? fmtPct(cmp.rateAfter, 2) : '—'}</Badge>}
          />
          <div className="ba-body">
            <div className="bench-stage measurement-grid">
              <SpecimenStage instance="after" mode={mode} data={afterData} focus={f} sigma={null} showBounds={mode === 'targets'} />
            </div>
          </div>
          {preview && afterVisHash && (
            <p className="integrity">
              {afterVisHash === preview.afterSnapshot.id ? <Badge tone="ok">geometry match</Badge> : <Badge tone="warn">geometry differs</Badge>} Visible preview = evaluated snapshot <span className="hash">{afterVisHash.slice(0, 14)}…</span>
            </p>
          )}
        </Card>
      </div>
      <div className="row">
        <div className="segmented" role="group" aria-label="Overlay">
          {(['endpoints', 'density', 'confusion', 'targets'] as const).map(m => (
            <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'endpoints' ? 'Endpoint cloud' : m === 'density' ? 'Density' : m === 'confusion' ? 'Confusion arrows' : 'Target bounds'}
            </button>
          ))}
        </div>
        <OutcomeLegend />
      </div>

      <div className="grid-4 metric-row">
        <Card className="metric">
          <span className="card-icon">
            <ShieldCheck size={20} />
          </span>
          <div className="stat">
            <span className="label">Wrong-activation change</span>
            <span className="value num" style={{ color: verdict === 'reduced' ? 'var(--success)' : verdict === 'increased' ? 'var(--danger)' : undefined }}>{cmp ? fmtPP(cmp.difference, 2) : '—'}</span>
            <span className="ci">{cmp ? `95% ${fmtPP(cmp.interval.lower, 2)} to ${fmtPP(cmp.interval.upper, 2)}` : 'apply a preview'}</span>
          </div>
        </Card>
        <Card className="metric">
          <span className="card-icon violet">
            <GitCompareArrows size={20} />
          </span>
          <div className="stat">
            <span className="label">Before → after ({pairName})</span>
            <span className="value num">{cmp ? `${fmtPct(cmp.rateBefore, 2)} → ${fmtPct(cmp.rateAfter, 2)}` : '—'}</span>
            <span className="ci">{cmp ? `${fmtInt(cmp.kBefore)} → ${fmtInt(cmp.kAfter)} of ${fmtInt(cmp.nBefore)} paired attempts` : 'same seed and trials'}</span>
          </div>
        </Card>
        <Card className="metric">
          <span className="card-icon violet">
            <Maximize2 size={20} />
          </span>
          <div className="stat">
            <span className="label">Intended control size</span>
            <span className="value num">{s0 && s1 ? `${s0.w.toFixed(0)}×${s0.h.toFixed(0)} → ${s1.w.toFixed(0)}×${s1.h.toFixed(0)}` : s0 ? `${s0.w.toFixed(0)}×${s0.h.toFixed(0)}` : '—'}</span>
            <span className="ci">CSS px, measured from the DOM</span>
          </div>
        </Card>
        <Card className="metric">
          <span className="card-icon blue">
            <MoveHorizontal size={20} />
          </span>
          <div className="stat">
            <span className="label">Gap to neighbour</span>
            <span className="value num">{g0 !== null && g1 !== null ? `${g0.toFixed(0)} → ${g1.toFixed(0)} px` : g0 !== null ? `${g0.toFixed(0)} px` : '—'}</span>
            <span className="ci">{preview ? `total geometric change ${preview.change.total.toFixed(0)} px` : 'edge to edge'}</span>
          </div>
        </Card>
      </div>

      <Card className="summary-bar">
        <span className="card-icon">
          <CheckCircle2 size={22} />
        </span>
        <h2 className="summary-title">Summary</h2>
        <div className="summary-text" role="status">
          {cmp ? (
            <>
              <p>
                <strong>{verdictText(cmp)}</strong> {pairName}: {fmtPct(cmp.rateBefore, 2)} → {fmtPct(cmp.rateAfter, 2)} under {lab.modelPhrase}; paired difference {fmtPP(cmp.difference, 2)} (95% {fmtPP(cmp.interval.lower, 2)} to {fmtPP(cmp.interval.upper, 2)}).
              </p>
              <p className="muted">This is a what-if comparison of geometry, not evidence about any real person’s taps.</p>
            </>
          ) : lab.rollbackInfo ? (
            <p>
              {lab.rollbackInfo.verified ? <Badge tone="ok">rollback verified</Badge> : <Badge tone="danger">rollback mismatch</Badge>} Restored geometry hash <span className="hash">{lab.rollbackInfo.restoredHash.slice(0, 16)}…</span> {lab.rollbackInfo.verified ? 'equals' : 'differs from'} the baseline <span className="hash">{lab.rollbackInfo.baselineHash.slice(0, 16)}…</span>
            </p>
          ) : (
            <p className="muted">Choose a candidate below and apply it in preview. The comparison reruns seed {run.result!.config.seed} with the same {fmtInt(run.result!.config.trials)} trial indices.</p>
          )}
        </div>
        <div className="summary-actions">
          <button type="button" className="btn" onClick={lab.rollback} disabled={!preview}>
            <RotateCcw size={16} /> Roll back
          </button>
          <button type="button" className="btn" onClick={copy} disabled={!preview}>
            <Copy size={16} /> Copy CSS
          </button>
          <button type="button" className="btn primary" onClick={lab.exportEvidence}>
            <Download size={16} /> Export evidence
          </button>
        </div>
      </Card>

      {cmp && (
        <Card>
          <CardHead icon={<GitCompareArrows size={18} />} title="Paired comparison" sub="Common random numbers · paired bootstrap" />
          <PairedReadout c={cmp} />
        </Card>
      )}

      <div className="candidates" id="candidates">
        <div className="candidates-label">
          <Wrench size={22} aria-hidden="true" />
          <h2>Actionable candidates</h2>
          <p className="muted">Allow-listed CSS only. Ranked by the smallest geometric change that brings the after-rate’s upper bound to ≤ {lab.prefs.repairThresholdPct}% (your exploratory target) with a paired interval below zero.</p>
          <button type="button" className="btn" onClick={() => void lab.proposeRepairs()} disabled={repair.status === 'searching'}>
            <Sparkles size={16} /> {repair.status === 'idle' ? 'Propose a repair' : 'Search again'}
          </button>
        </div>
        <div className="candidate-list">
          {repair.status === 'searching' && (
            <Card>
              <p className="text-2">
                Evaluating candidate {repair.progress} of {repair.total} on the hidden probe specimen…
              </p>
              <Progress value={repair.progress} max={repair.total} label="Candidates evaluated" />
            </Card>
          )}
          {repair.status === 'idle' && (
            <Card>
              <Empty title="No candidates yet">Press “Propose a repair” to test the specimen’s allow-listed gap, size and arrangement changes with the same seed.</Empty>
            </Card>
          )}
          {repair.status === 'ready' && repair.candidates.length === 0 && <Notice tone="warn">{repair.message}</Notice>}
          {repair.candidates.map((c, i) => {
            const active = preview?.patch.id === c.patch.id
            return (
              <Card key={c.patch.id} className={`candidate${active ? ' active' : ''}`} tint={i === 0 ? 'teal' : i === 1 ? 'violet' : 'coral'}>
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3>{c.patch.title}</h3>
                    <p className="muted" style={{ fontSize: '0.78rem' }}>
                      {c.patch.rationale}
                    </p>
                  </div>
                  {repair.sufficient.has(c.patch.id) ? <Badge tone="ok">meets your target</Badge> : <Badge tone="muted">improves, above target</Badge>}
                </div>
                <dl className="kv" style={{ margin: '8px 0' }}>
                  <dt>Simulated</dt>
                  <dd>
                    {fmtPct(c.rateBefore, 2)} → {fmtPct(c.rateAfter, 2)} (paired {fmtPP(c.comparison.difference, 2)}, 95% {fmtPP(c.pairedLower, 2)} to {fmtPP(c.pairedUpper, 2)}, 400 resamples)
                  </dd>
                  <dt>Geometry</dt>
                  <dd>
                    moved {c.change.movedPx.toFixed(0)} px · resized {c.change.resizedPx.toFixed(0)} px{c.change.reordered ? ' · controls reordered' : ''}
                  </dd>
                </dl>
                <CssDiffView patch={c.patch} />
                <button type="button" className="btn primary" style={{ marginTop: 10 }} onClick={() => void lab.applyPreview(c.patch)} disabled={active}>
                  {active ? 'Applied in preview' : 'Apply in preview'}
                </button>
              </Card>
            )
          })}
          {repair.status === 'ready' && repair.skipped.length > 0 && (
            <details>
              <summary className="muted">{repair.skipped.length} candidate(s) skipped</summary>
              <ul className="plain-list">
                {repair.skipped.map(s => (
                  <li key={s.title}>
                    {s.title}: {s.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>

      <div className="grid-2">
        <Card id="css">
          <CardHead icon={<Code2 size={18} />} title="CSS diff of the preview" sub="Scoped to the preview specimen only" />
          {preview ? (
            <>
              <CssDiffView patch={preview.patch} />
              <p className="muted" style={{ fontSize: '0.75rem', marginTop: 8 }}>
                Applied as: <span className="mono">{preview.css}</span>
              </p>
            </>
          ) : (
            <Empty title="No preview applied" />
          )}
        </Card>
        <Card id="manual">
          <CardHead icon={<SlidersHorizontal size={18} />} title="Custom allow-listed patch" sub="Checked against the allow-list before it touches the DOM" />
          <ManualPatch onApply={p => void lab.applyPreview(p)} />
        </Card>
      </div>
    </div>
  )
}
