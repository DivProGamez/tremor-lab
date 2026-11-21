/**
 * Layout scan results (reference AM-5). The reference's "FAILS safety
 * threshold" banner and probability gauge are replaced by an experimental
 * estimate banner, per-pair wrong-activation rates with intervals, and the
 * user's own exploratory flag rule (never a standard).
 */

import { useMemo } from 'react'
import { Layers, ScanLine, Download, GitCompareArrows, Wrench, AlertTriangle, Flame, ListOrdered, Ruler, NotebookText, Play, Sigma } from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { SPECIMENS, specimenById } from '../specimens/registry.js'
import { Badge, Card, CardHead, Chip, Empty, OutcomeLegend, Notice } from '../components/ui.js'
import { ConfusionMatrix, GeometryTable, IntervalBar, PairTable, fmtInt, fmtPct, niceMax, ModelChip } from '../components/science.js'
import { SpecimenStage } from '../bench/SpecimenStage.js'
import { HeroArt, Waveform } from '../brand/Brand.js'
import { headlinePair, sc258Geometry } from '../../engine/index.js'
import { navigate } from '../router.js'

export default function ScanPage() {
  const lab = useLab()
  const { run } = lab
  const spec = specimenById(lab.specimenId)
  const done = run.status === 'completed' && run.summary && run.result
  const hp = done ? headlinePair(run.summary!, lab.focus) : null
  const flag = lab.prefs.flagThresholdPct
  const flagged = done ? run.summary!.pairs.filter(p => p.r.k > 0 && p.r.rate * 100 >= flag) : []
  const geom = useMemo(() => (lab.base ? sc258Geometry(lab.base.snapshot) : []), [lab.base])
  const geomPass = geom.filter(g => g.outcome !== 'fails-geometry').length
  const data = { arrays: run.arrays, count: run.done, targetIds: run.result?.targetIds ?? [], snapshot: run.snapshot ?? lab.base?.snapshot ?? null }
  const topDestructive = done ? run.summary!.pairs.filter(p => p.destructive && p.r.k > 0).slice(0, 4) : []
  const finishedAt = run.sessionId ? lab.sessions.find(s => s.id === run.sessionId)?.createdAt : null

  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <div className="eyebrow">Tremor Lab</div>
          <h1>
            Layout Scan <span className="hl">Results</span> <Waveform />
          </h1>
          <p className="sub">Wrong-neighbour analysis of the rendered layout under the selected exploratory model.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <div className="row meta-row">
        <label className="chip" htmlFor="scan-specimen">
          <Layers size={14} aria-hidden="true" /> Layout:
          <select id="scan-specimen" className="chip-select" value={lab.specimenId} onChange={e => lab.setSpecimenId(e.target.value)} disabled={run.status === 'running' || run.status === 'paused'}>
            {SPECIMENS.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <ModelChip sigma={lab.sigma} model={lab.model} level={lab.level} />
        <Chip>
          Seed <b className="num">{lab.seed}</b>
        </Chip>
        <Chip>
          Trials <b className="num">{fmtInt(lab.trials)}</b>
        </Chip>
        <Chip>Scanned: {finishedAt ? new Date(finishedAt).toLocaleString() : done ? 'this tab (not saved)' : 'not yet'}</Chip>
        <span className="spacer" />
        <button type="button" className="btn" onClick={lab.exportEvidence} disabled={!done}>
          <Download size={16} /> Export evidence
        </button>
        <button type="button" className="btn" onClick={() => navigate('repair')} disabled={!done}>
          <GitCompareArrows size={16} /> Compare
        </button>
      </div>

      <div className={`scan-banner${done ? '' : ' idle'}`} role="status">
        <AlertTriangle size={30} aria-hidden="true" />
        <div className="scan-banner-title">
          <strong>Experimental estimate</strong>
          <span>not a safety certification</span>
        </div>
        <div className="scan-banner-body">
          {done ? (
            <>
              <p>{run.headline}</p>
              <p className="muted">
                {flagged.length} wrong-neighbour pair{flagged.length === 1 ? '' : 's'} at or above your exploratory flag rule (≥ {flag}%, set in Settings). {geomPass} of {geom.length} controls meet the SC 2.5.8 geometry check — geometry alone does not show these differences.
              </p>
            </>
          ) : (
            <p>No scan yet for “{spec.name}”. Run the seeded experiment to compute per-pair wrong-activation estimates.</p>
          )}
        </div>
        {done ? (
          <button type="button" className="btn primary" onClick={() => { navigate('repair'); void lab.proposeRepairs() }}>
            <Wrench size={16} /> Propose repairs
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={lab.startRun} disabled={run.status === 'running' || lab.configErrors.length > 0}>
            <Play size={16} /> Run scan
          </button>
        )}
      </div>

      <div className="scan-grid">
        <Card className="scan-layout">
          <CardHead icon={<ScanLine size={18} />} title="Scanned layout" sub="Real rendered specimen · coral = destructive neighbours" />
          <div className="scan-layout-body">
            <div className="bench-stage measurement-grid">
              <SpecimenStage instance="scan" mode="endpoints" data={data} focus={lab.focus} showBounds sigma={null} highlightId={hp?.activatedId ?? null} />
            </div>
            <div className="callouts" aria-label="Destructive neighbour findings">
              {topDestructive.length === 0 && <p className="muted">{done ? 'No safe → destructive activations in this run.' : 'Findings appear after a run.'}</p>}
              {topDestructive.map(p => (
                <div className="callout" key={p.intendedId + p.activatedId}>
                  <div className="callout-title">
                    <AlertTriangle size={14} aria-hidden="true" /> {p.activatedLabel}
                  </div>
                  <div className="num callout-rate">{fmtPct(p.r.rate, 2)}</div>
                  <div className="muted" style={{ fontSize: '0.72rem' }}>
                    when aiming at {p.intendedLabel} · [{fmtPct(p.r.interval.lower, 2)}–{fmtPct(p.r.interval.upper, 2)}]
                  </div>
                </div>
              ))}
            </div>
          </div>
          <OutcomeLegend />
        </Card>

        <div className="scan-mid">
          <Card>
            <CardHead icon={<Sigma size={18} />} title="Wrong-activation estimate" sub={hp ? `${hp.intendedLabel} → ${hp.activatedLabel}` : 'Headline pair'} />
            {hp ? (
              <>
                <div className="stat">
                  <span className="value big num">{fmtPct(hp.r.rate, 2)}</span>
                  <span className="ci">
                    {fmtInt(hp.r.k)} of {fmtInt(hp.r.n)} attempts · 95% MC {fmtPct(hp.r.interval.lower, 2)}–{fmtPct(hp.r.interval.upper, 2)}
                  </span>
                </div>
                <IntervalBar lower={hp.r.interval.lower} upper={hp.r.interval.upper} point={hp.r.rate} max={niceMax(hp.r.interval.upper)} tone="wrong" label="Monte Carlo interval" />
                <table className="data" style={{ marginTop: 10 }}>
                  <tbody>
                    <tr>
                      <td>Monte Carlo interval</td>
                      <td className="num">
                        {fmtPct(hp.r.interval.lower, 2)}–{fmtPct(hp.r.interval.upper, 2)}
                      </td>
                    </tr>
                    <tr>
                      <td>Participant-bootstrap interval</td>
                      <td className="num">
                        {run.participant?.intervals[`${hp.intendedId}|${hp.activatedId}`] ? (
                          `${fmtPct(run.participant.intervals[`${hp.intendedId}|${hp.activatedId}`]!.lower, 2)}–${fmtPct(run.participant.intervals[`${hp.intendedId}|${hp.activatedId}`]!.upper, 2)}`
                        ) : run.participant?.status === 'computing' ? (
                          <Badge tone="muted">computing…</Badge>
                        ) : (
                          <Badge tone="muted">n/a for this model</Badge>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td>Your exploratory flag rule</td>
                      <td className="num">≥ {flag}% {hp.r.rate * 100 >= flag ? <Badge tone="warn">at/above</Badge> : <Badge tone="ok">below</Badge>}</td>
                    </tr>
                  </tbody>
                </table>
              </>
            ) : (
              <Empty title="No estimate yet">Run the experiment to compute this pair.</Empty>
            )}
          </Card>
          <Card>
            <CardHead icon={<GitCompareArrows size={18} />} title="Confusion matrix" sub="Tap outcome by intended control" />
            {done ? <ConfusionMatrix summary={run.summary!} compact highlight={lab.focus} /> : <Empty title="Matrix appears after a run" />}
          </Card>
        </div>

        <div className="scan-right">
          <Card>
            <CardHead
              icon={<ListOrdered size={18} />}
              title="Top wrong-neighbour pairs"
              sub="k of n attempts, 95% Monte Carlo interval"
            />
            {done ? (
              <PairTable
                pairs={run.summary!.pairs}
                limit={6}
                flagPct={flag}
                onPick={p => {
                  lab.setFocus({ intendedId: p.intendedId, activatedId: p.activatedId })
                  navigate('repair')
                }}
              />
            ) : (
              <Empty title="No pairs yet" />
            )}
          </Card>
          <Card>
            <CardHead icon={<Flame size={18} />} title="Endpoint density" sub="Binned from the same computed endpoints" />
            {done ? (
              <div className="bench-stage mini">
                <SpecimenStage instance="scan-density" mode="density" data={data} sigma={null} />
              </div>
            ) : (
              <Empty title="Density appears after a run" />
            )}
          </Card>
        </div>
      </div>

      <div className="grid-2">
        <Card>
          <CardHead icon={<Ruler size={18} />} title="Geometry comparison" sub="SC 2.5.8 size/spacing geometry next to the what-if estimate" />
          <GeometryTable rows={geom} />
        </Card>
        <Card>
          <CardHead icon={<NotebookText size={18} />} title="Explanatory notes" />
          {done ? (
            <ul className="plain-list">
              <li>{run.headline}</li>
              <li>
                Wrong-target rates are geometric inferences: an endpoint from the what-if spread that lands on a neighbouring control. No dataset measured wrong-neighbour activation.
              </li>
              <li>
                {geomPass} of {geom.length} controls meet SC 2.5.8 geometry, yet {run.summary!.pairs.filter(p => p.r.k > 0).length} pairs show wrong activations under σ = {lab.sigma} px.
              </li>
              <li>Controls narrower than 34 CSS px are outside the dataset’s measured range and carry an “extrapolated” flag.</li>
              <li>Next step: propose allow-listed CSS repairs and re-run the same seed and trial indices to measure the paired difference.</li>
            </ul>
          ) : (
            <Notice>Notes are written from the computed run; there is nothing to say before one exists.</Notice>
          )}
        </Card>
      </div>
    </div>
  )
}
