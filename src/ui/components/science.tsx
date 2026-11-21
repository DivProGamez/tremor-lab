/**
 * Scientific display components (Opus). Every number shown comes from an
 * engine result object passed in; nothing here computes or invents values
 * beyond formatting. Before a run, callers render dashes.
 */

import { useRef, useState, type KeyboardEvent } from 'react'
import { BookOpen, FlaskConical, Ruler, ShieldAlert } from 'lucide-react'
import type { PairFinding, RateWithInterval, ResultSummary, Sc258Row, PairComparison } from '../../engine/index.js'
import { SC258_LABEL, SC258_NOT_ASSESSED, outcomeText, ASSUMPTIONS, DATASET_DOI, PAPER_DOI } from '../../engine/index.js'
import { Badge, Chip, Drawer, Notice } from './ui.js'
import killTest from '../data/kill-test-results.json'

export const fmtPct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`
export const fmtPP = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(d)} pp`
export const fmtInt = (n: number) => n.toLocaleString('en-US')

export function RateText({ r, digits = 1 }: { r: RateWithInterval | null | undefined; digits?: number }) {
  if (!r) return <span className="dash">—</span>
  return (
    <span className="num">
      {fmtPct(r.rate, digits)} <span className="muted">[{fmtPct(r.interval.lower, digits)}–{fmtPct(r.interval.upper, digits)}]</span>
    </span>
  )
}

/** Horizontal interval bar on a 0..max scale. */
export function IntervalBar(props: { lower: number; upper: number; point: number; max: number; tone?: 'hit' | 'wrong' | 'diff'; min?: number; label: string }) {
  const min = props.min ?? 0
  const span = props.max - min || 1
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / span) * 100))}%`
  return (
    <div>
      <div className="interval" role="img" aria-label={props.label}>
        <div className="axis" />
        {min < 0 && <div className="zero" style={{ left: pos(0) }} />}
        <div className={`band ${props.tone ?? ''}`} style={{ left: pos(props.lower), width: `calc(${pos(props.upper)} - ${pos(props.lower)})`, minWidth: 2 }} />
        <div className="pt" style={{ left: pos(props.point) }} />
      </div>
      <div className="interval-scale">
        <span>{props.min !== undefined && props.min < 0 ? fmtPP(min) : fmtPct(min, 0)}</span>
        {min < 0 && <span>0</span>}
        <span>{min < 0 ? fmtPP(props.max) : fmtPct(props.max, props.max < 0.05 ? 1 : 0)}</span>
      </div>
    </div>
  )
}

export function niceMax(x: number): number {
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 1]
  return steps.find(s => s >= x * 1.15) ?? 1
}

export function RangeChip({ inRange, ew }: { inRange: boolean; ew: number }) {
  return inRange ? (
    <Chip tone="ok" title="Effective width (smaller side, A3) lies inside the 34–82 CSS px range measured in the dataset.">
      In measured width range · {ew.toFixed(0)} px
    </Chip>
  ) : (
    <Chip tone="warn" title="Outside the 34–82 CSS px range measured in the dataset. In what-if mode σ does not depend on width, but any future dataset model would be extrapolating here.">
      Extrapolated · {ew.toFixed(0)} px {ew < 34 ? '< 34' : '> 82'}
    </Chip>
  )
}

const MA: Record<string, number> = { none: 0, light: 15, medium: 19, strong: 23 }

export function ModelChip({ sigma, model, level }: { sigma: number; model: 'w1' | 'm0' | 'm1'; level?: string }) {
  if (model === 'm1')
    return (
      <Chip tone="violet" title="Resamples recorded touch offsets from the induced-tremor dataset (24 adults without a tremor condition). The code→level assignment is inferred, not documented (logged deviation). Gate: CONDITIONAL GO.">
        M1 · dataset · {level} {MA[level ?? 'strong']} mA · inferred coding
      </Chip>
    )
  return model === 'm0' ? (
    <Chip tone="violet" title="Zero-noise reference: endpoint equals aim point.">M0 · zero-noise reference</Chip>
  ) : (
    <Chip tone="violet" title="Synthetic what-if spread chosen by you. Not calibrated to any dataset (K1 blocked).">
      What-if σ = {sigma} px · not calibrated
    </Chip>
  )
}

/** Keyboard-navigable confusion matrix (rows intended, columns activated + Miss). */
export function ConfusionMatrix({ summary, compact = false, highlight }: { summary: ResultSummary; compact?: boolean; highlight?: { intendedId: string; activatedId: string } }) {
  const ids = summary.targetIds
  const labels = new Map(summary.controls.map(c => [c.id, c.label]))
  const ref = useRef<HTMLTableElement>(null)
  const [pos, setPos] = useState<[number, number]>([0, 0])
  const cols = ids.length + 1
  const onKey = (e: KeyboardEvent<HTMLTableElement>) => {
    const [r, c] = pos
    let nr = r
    let nc = c
    if (e.key === 'ArrowRight') nc = Math.min(cols - 1, c + 1)
    else if (e.key === 'ArrowLeft') nc = Math.max(0, c - 1)
    else if (e.key === 'ArrowDown') nr = Math.min(ids.length - 1, r + 1)
    else if (e.key === 'ArrowUp') nr = Math.max(0, r - 1)
    else return
    e.preventDefault()
    setPos([nr, nc])
    const cell = ref.current?.querySelector<HTMLTableCellElement>(`td[data-r="${nr}"][data-c="${nc}"]`)
    cell?.focus()
  }
  const short = (s: string) => (compact && s.length > 12 ? s.slice(0, 11) + '…' : s)
  return (
    <div className="table-wrap">
      <table className="matrix" ref={ref} onKeyDown={onKey} aria-label="Confusion matrix: rows are intended controls, columns are activated controls and Miss. Use arrow keys to move between cells.">
        <thead>
          <tr>
            <th scope="col">Intended ↓ / Activated →</th>
            {ids.map(id => (
              <th scope="col" key={id} title={labels.get(id)}>
                {short(labels.get(id) ?? id)}
              </th>
            ))}
            <th scope="col">Miss</th>
          </tr>
        </thead>
        <tbody>
          {ids.map((rid, r) => {
            const row = summary.matrix[r]!
            const n = row.reduce((s, v) => s + v, 0)
            return (
              <tr key={rid}>
                <th scope="row" title={labels.get(rid)}>
                  {short(labels.get(rid) ?? rid)}
                  <div className="muted num" style={{ fontSize: '0.6875rem' }}>n={fmtInt(n)}</div>
                </th>
                {[...ids, '__miss'].map((cid, c) => {
                  const k = row[c]!
                  const kind = c === ids.length ? 'miss' : c === r ? 'hit' : 'wrong'
                  const hl = highlight && rid === highlight.intendedId && cid === highlight.activatedId
                  return (
                    <td
                      key={cid}
                      data-r={r}
                      data-c={c}
                      tabIndex={r === pos[0] && c === pos[1] ? 0 : -1}
                      className={`${kind}${k > 0 ? ' nonzero' : ''}`}
                      style={hl ? { outline: '2px solid var(--wrong)', outlineOffset: 1 } : undefined}
                      aria-label={`Intended ${labels.get(rid)}, ${kind === 'miss' ? 'miss' : `activated ${labels.get(cid)}`}: ${k} of ${n} (${n ? fmtPct(k / n) : '0%'})`}
                    >
                      <span className="r">{n ? fmtPct(k / n) : '—'}</span>
                      <span className="k">{fmtInt(k)}</span>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function PairTable({ pairs, limit = 6, flagPct, onPick }: { pairs: readonly PairFinding[]; limit?: number; flagPct?: number; onPick?: (p: PairFinding) => void }) {
  const rows = pairs.filter(p => p.r.k > 0).slice(0, limit)
  if (rows.length === 0) return <p className="muted">No wrong-neighbour activations in this run.</p>
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>#</th>
            <th>Aimed at → activated</th>
            <th className="num">k / n</th>
            <th className="num">Rate [95% MC]</th>
            <th>Consequence</th>
            {onPick && <th><span className="sr-only">Action</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.intendedId + p.activatedId}>
              <td className="num">{i + 1}</td>
              <td>
                {p.intendedLabel} → <strong style={{ color: p.destructive ? 'var(--danger)' : 'var(--text)' }}>{p.activatedLabel}</strong>
              </td>
              <td className="num">
                {fmtInt(p.r.k)} / {fmtInt(p.r.n)}
              </td>
              <td className="num">
                <RateText r={p.r} digits={2} />
              </td>
              <td>
                {p.destructive ? <Badge tone="danger">destructive</Badge> : <Badge tone="muted">{p.activatedConsequence}</Badge>}
                {flagPct !== undefined && p.r.rate * 100 >= flagPct && (
                  <>
                    {' '}
                    <Badge tone="warn" title="Your exploratory flag rule from Settings — not a standard or a pass/fail threshold.">
                      ≥ {flagPct}% (your rule)
                    </Badge>
                  </>
                )}
              </td>
              {onPick && (
                <td>
                  <button type="button" className="btn small" onClick={() => onPick(p)}>
                    Repair this pair
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ControlTable({ summary }: { summary: ResultSummary }) {
  return (
    <div className="table-wrap">
      <table className="data">
        <caption className="sr-only">Per-control outcome rates with 95% Monte Carlo (Wilson) intervals</caption>
        <thead>
          <tr>
            <th>Control</th>
            <th className="num">Size (px)</th>
            <th className="num">n</th>
            <th className="num">Hit</th>
            <th className="num">Wrong target</th>
            <th className="num">Miss</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          {summary.controls.map(c => (
            <tr key={c.id}>
              <td>
                {c.label} {c.consequence === 'destructive' && <Badge tone="danger">destructive</Badge>}
              </td>
              <td className="num">
                {c.widthPx.toFixed(0)}×{c.heightPx.toFixed(0)}
              </td>
              <td className="num">{fmtInt(c.n)}</td>
              <td className="num">
                <RateText r={c.hit} />
              </td>
              <td className="num">
                <RateText r={c.wrong} digits={2} />
              </td>
              <td className="num">
                <RateText r={c.miss} digits={2} />
              </td>
              <td>{c.inMeasuredRange ? <Badge tone="ok">34–82 px</Badge> : <Badge tone="warn">extrapolated</Badge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function GeometryTable({ rows }: { rows: readonly Sc258Row[] }) {
  return (
    <div>
      <p className="muted" style={{ fontSize: '0.75rem', marginBottom: 6 }}>
        <Ruler size={12} aria-hidden="true" /> {SC258_LABEL}. Not assessed: {SC258_NOT_ASSESSED.join(', ')}.
      </p>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Control</th>
              <th className="num">W × H</th>
              <th className="num">Nearest gap</th>
              <th>SC 2.5.8 geometry</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td>{r.label}</td>
                <td className="num">
                  {r.width.toFixed(0)}×{r.height.toFixed(0)}
                </td>
                <td className="num">{r.nearestGap === null ? '—' : `${r.nearestGap.toFixed(1)} px`}</td>
                <td>
                  <Badge tone={r.outcome === 'fails-geometry' ? 'warn' : 'ok'}>{outcomeText(r.outcome)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function PairedReadout({ c }: { c: PairComparison }) {
  const max = Math.max(0.005, Math.abs(c.interval.lower), Math.abs(c.interval.upper), Math.abs(c.difference)) * 1.25
  return (
    <div>
      <div className="grid-3" style={{ gap: 10 }}>
        <div className="stat">
          <span className="label">Before</span>
          <span className="value num">{fmtPct(c.rateBefore, 2)}</span>
          <span className="ci">
            {fmtInt(c.kBefore)} / {fmtInt(c.nBefore)}
          </span>
        </div>
        <div className="stat">
          <span className="label">After (preview)</span>
          <span className="value num">{fmtPct(c.rateAfter, 2)}</span>
          <span className="ci">
            {fmtInt(c.kAfter)} / {fmtInt(c.nAfter)}
          </span>
        </div>
        <div className="stat">
          <span className="label">{c.paired ? 'Paired difference' : 'Difference (not paired)'}</span>
          <span className="value num" style={{ color: c.verdict === 'reduced' ? 'var(--success)' : c.verdict === 'increased' ? 'var(--danger)' : 'var(--text)' }}>
            {fmtPP(c.difference, 2)}
          </span>
          <span className="ci">
            95%: {fmtPP(c.interval.lower, 2)} to {fmtPP(c.interval.upper, 2)}
          </span>
        </div>
      </div>
      <IntervalBar lower={c.interval.lower} upper={c.interval.upper} point={c.difference} min={-max} max={max} tone="diff" label={`Paired difference interval from ${fmtPP(c.interval.lower, 2)} to ${fmtPP(c.interval.upper, 2)}`} />
      <p className="muted" style={{ fontSize: '0.75rem', marginTop: 6 }}>
        {c.paired
          ? `Same seed · same trial indices · same assumptions. ${c.fixedTrials} trials stopped activating the pair, ${c.newTrials} started. Interval: ${c.interval.method}${c.interval.resamples ? ` (${c.interval.resamples} resamples)` : ''}.`
          : `${c.notPairedReason ?? ''} Independent Newcombe interval shown instead.`}
      </p>
    </div>
  )
}

type KillItem = { id: string; status: string; description: string; kind: string }

export function KillTestList({ compact = false }: { compact?: boolean }) {
  const items = (killTest as { items: KillItem[] }).items
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map(i => (
        <li key={i.id} className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
          <Badge tone={i.status === 'PASS' ? 'ok' : i.status === 'BLOCKED' ? 'warn' : i.status === 'FAIL' ? 'danger' : 'muted'}>{i.status}</Badge>
          <span className="mono" style={{ minWidth: 104, fontSize: '0.75rem' }}>
            {i.id}
          </span>
          {!compact && <span className="text-2" style={{ fontSize: '0.8125rem' }}>{i.description}</span>}
        </li>
      ))}
    </ul>
  )
}

export const KILL_GATE: string = (killTest as { gate: string }).gate

export function EvidenceDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Drawer open={open} onClose={onClose} title="Assumptions & evidence">
      <Notice tone="warn" title="Exploratory — CONDITIONAL GO, with a logged deviation">
        The dataset model M1 resamples 14,688 recorded touch offsets from 24 adults without a tremor condition, under electrically induced tremor, on one phone and isolated circular targets. Which condition code is which stimulation level is <strong>inferred</strong> (unique match to the published error rates), not documented by the authors. In held-out testing the participant intervals were too narrow (see Uncertainty).
      </Notice>
      <section>
        <h3>
          <FlaskConical size={14} aria-hidden="true" /> Model
        </h3>
        <ul>
          <li>W1 what-if: isotropic, approximately normal endpoint spread (Irwin–Hall, 12 uniforms) with your σ in CSS px, centred on the aim point.</li>
          <li>M0: zero-noise reference (endpoint = aim point). A test fixture, not a tremor model.</li>
          <li>M1 dataset model: per trial picks a study participant, one of their recorded offsets at the nearest measured width (34 / 51 / 82 CSS px), scales it by the interpolated spread (A7) and rotates it into one of four approach directions. Uses lift position (A5).</li>
          <li>Wrong-target rates are geometric inferences (an endpoint landing on a neighbour). The dataset has one active target per trial; it never measured wrong-neighbour activation.</li>
        </ul>
      </section>
      <section>
        <h3>Assumptions</h3>
        <ul>
          {ASSUMPTIONS.map(a => (
            <li key={a.id}>
              <strong>{a.id}</strong> {a.text} <span className="muted">— {a.status}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Uncertainty</h3>
        <ul>
          <li>Shown: 95% Monte Carlo (Wilson) intervals. They describe simulation error only and shrink as trials grow.</li>
          <li>M1 leads with a 95% participant-bootstrap interval (200 replicates, same seed and trials). Held-out test K6: nominal 90% intervals of this kind contained only 43% of held-out cells, so read them as too narrow.</li>
          <li>What-if and zero-noise runs have no participant interval: their spread is not data.</li>
          <li>Paired before/after: common random numbers, paired-bootstrap percentile interval.</li>
        </ul>
      </section>
      <section>
        <h3>Supported range</h3>
        <ul>
          <li>Measured target widths in the study ≈ 34 / 51 / 82 CSS px (89 / 133 / 213 device px at ≈2.6 px per dp, A1). Controls outside 34–82 px are flagged “extrapolated”.</li>
        </ul>
      </section>
      <section>
        <h3>
          <ShieldAlert size={14} aria-hidden="true" /> Kill-test status
        </h3>
        <p className="text-2" style={{ fontSize: '0.8125rem', marginBottom: 8 }}>
          Gate: <strong>{KILL_GATE}</strong>
        </p>
        <KillTestList compact />
      </section>
      <section>
        <h3>
          <BookOpen size={14} aria-hidden="true" /> Sources
        </h3>
        <ul>
          <li>
            Dunlop, M. D. & MacKenzie, I. S. (2026). Modelling and Correcting the Effects of Tremor on Touchscreen Interaction. Sensors 26(18), 5981. doi:{PAPER_DOI} · CC BY 4.0.
          </li>
          <li>Dataset record: University of Strathclyde, doi:{DATASET_DOI} · CC BY 4.0. Derived offsets (rotated, converted to CSS px) power M1; raw files are not shipped.</li>
          <li>WCAG 2.2 SC 2.5.8 Target Size (Minimum): geometry only, not a conformance verdict.</li>
        </ul>
      </section>
      <section>
        <h3>What this cannot tell you</h3>
        <ul>
          <li>How often any real person, with or without a tremor condition, would activate the wrong control.</li>
          <li>Anything clinical, diagnostic, or about a population.</li>
          <li>Whether an interface conforms to WCAG.</li>
          <li>How crowding, rectangles or approach direction change real scatter (A3, A4 untested).</li>
        </ul>
      </section>
    </Drawer>
  )
}
