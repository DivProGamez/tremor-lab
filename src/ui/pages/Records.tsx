/**
 * Sessions & protocol history (AM-7) and Protocols — Opus.
 * Only real, locally saved runs appear. Empty until a run completes.
 */

import { useMemo, useState } from 'react'
import { Database, BookOpen, Upload, Download, RotateCcw, Search, Trash2, Play, Copy, Pencil, FileJson, TrendingUp, HardDrive, ListChecks, ExternalLink, CheckCircle2, XCircle } from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { SPECIMENS, specimenById } from '../specimens/registry.js'
import { Badge, Card, CardHead, ConfirmDialog, Empty, Modal, Notice, useFilePicker } from '../components/ui.js'
import { LineChart } from '../components/charts.js'
import { fmtInt, fmtPct } from '../components/science.js'
import { HeroArt, Waveform } from '../brand/Brand.js'
import { downloadText, storageBytes } from '../state/storage.js'
import { navigate } from '../router.js'
import type { ReplayReport } from '../../engine/index.js'

function ReplayModal({ report, onClose, fileName }: { report: ReplayReport | { error: string[] } | null; onClose: () => void; fileName?: string }) {
  if (!report) return null
  const isErr = 'error' in report
  return (
    <Modal open onClose={onClose} title={isErr ? 'Import failed' : report.match ? 'Replay reproduced the result' : 'Replay hash differs'} actions={<button type="button" className="btn primary" onClick={onClose} autoFocus>Close</button>}>
      {fileName && <p className="muted">{fileName}</p>}
      {isErr ? (
        <Notice tone="danger" title="The file was not accepted">
          <ul className="plain-list">{report.error.slice(0, 12).map(e => <li key={e}>{e}</li>)}</ul>
        </Notice>
      ) : (
        <>
          <p className="row">
            {report.match ? <CheckCircle2 color="var(--success)" /> : <XCircle color="var(--danger)" />}
            {report.match ? 'Recomputed outcomes hash to the stored value.' : 'Recomputed outcomes do not match the stored hash.'}
          </p>
          <dl className="kv">
            <dt>Stored</dt>
            <dd>{report.expectedResultHash}</dd>
            <dt>Recomputed</dt>
            <dd>{report.recomputedResultHash ?? '—'}</dd>
            <dt>Snapshot hash</dt>
            <dd>{report.snapshotHashMatches ? 'matches stored geometry' : 'does NOT match stored geometry'}</dd>
          </dl>
          {report.versionNote && <Notice tone="warn">{report.versionNote}</Notice>}
          {report.differences.length > 0 && (
            <Notice tone="danger" title="Differences">
              <ul className="plain-list">{report.differences.map(d => <li key={d}>{d}</li>)}</ul>
            </Notice>
          )}
        </>
      )}
    </Modal>
  )
}

export function SessionsPage() {
  const lab = useLab()
  const [q, setQ] = useState('')
  const [range, setRange] = useState<'all' | '1' | '7' | '30'>('all')
  const [layout, setLayout] = useState('all')
  const [model, setModel] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState<{ key: 'date' | 'rate' | 'id'; dir: 1 | -1 }>({ key: 'date', dir: -1 })
  const [page, setPage] = useState(0)
  const [per, setPer] = useState(8)
  const [selected, setSelected] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<{ title: string; body: string; label: string; go: () => void } | null>(null)
  const [replay, setReplay] = useState<{ r: ReplayReport | { error: string[] }; name?: string } | null>(null)
  const pick = useFilePicker((text, name) => setReplay({ r: text ? lab.importEvidence(text) : { error: ['File is larger than 5 MB.'] }, name }))

  const models = useMemo(() => [...new Set(lab.sessions.map(s => s.modelLabel))], [lab.sessions])
  const rows = useMemo(() => {
    const now = Date.now()
    const t = q.trim().toLowerCase()
    const out = lab.sessions.filter(s => {
      if (range !== 'all' && now - Date.parse(s.createdAt) > Number(range) * 86400000) return false
      if (layout !== 'all' && s.specimenId !== layout) return false
      if (model !== 'all' && s.modelLabel !== model) return false
      if (status !== 'all' && s.status !== status) return false
      if (t && !`${s.id} ${s.specimenName} ${s.modelLabel} ${s.config.seed} ${s.resultHash} ${s.notes}`.toLowerCase().includes(t)) return false
      return true
    })
    out.sort((a, b) => {
      const v = sort.key === 'date' ? Date.parse(a.createdAt) - Date.parse(b.createdAt) : sort.key === 'rate' ? a.focus.rate - b.focus.rate : a.id < b.id ? -1 : 1
      return v * sort.dir
    })
    return out
  }, [lab.sessions, q, range, layout, model, status, sort])
  const pages = Math.max(1, Math.ceil(rows.length / per))
  const view = rows.slice(page * per, page * per + per)
  const sel = lab.sessions.find(s => s.id === selected) ?? null
  const trend = useMemo(() => {
    if (!sel) return []
    return lab.sessions
      .filter(s => s.specimenId === sel.specimenId && s.focus.intendedLabel === sel.focus.intendedLabel && s.focus.activatedLabel === sel.focus.activatedLabel)
      .slice()
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
      .slice(-12)
  }, [lab.sessions, sel])
  const sortBtn = (key: 'date' | 'rate' | 'id', label: string) => (
    <button type="button" className="sort" onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} aria-label={`Sort by ${label}`}>
      {label} {sort.key === key ? (sort.dir === 1 ? '↑' : '↓') : '↕'}
    </button>
  )
  const counts = { completed: lab.sessions.filter(s => s.status === 'completed').length, verified: lab.sessions.filter(s => s.status === 'replay-verified').length, mismatch: lab.sessions.filter(s => s.status === 'replay-mismatch').length }

  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            Sessions & Protocol <span className="hl">History</span> <Waveform />
          </h1>
          <p className="sub">Search, replay, export and manage runs saved in this browser.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <div className="grid-4 tab-cards">
        <button type="button" className="tab-card fc-teal active" aria-pressed="true">
          <Database size={26} /> <span><strong>All sessions</strong><span>{lab.sessions.length} saved locally</span></span>
        </button>
        <button type="button" className="tab-card fc-violet" onClick={() => navigate('protocols')}>
          <BookOpen size={26} /> <span><strong>All protocols</strong><span>{lab.protocols.length} presets</span></span>
        </button>
        <button type="button" className="tab-card fc-coral" onClick={pick}>
          <Upload size={26} /> <span><strong>Import & replay</strong><span>Verify an evidence file</span></span>
        </button>
        <button type="button" className="tab-card fc-blue" disabled={lab.sessions.length === 0} onClick={() => downloadText('tremor-lab-sessions.json', JSON.stringify(lab.sessions, null, 2))}>
          <Download size={26} /> <span><strong>Export all</strong><span>{lab.sessions.length ? 'JSON of every session' : 'nothing to export'}</span></span>
        </button>
      </div>

      <div className="filter-bar" role="group" aria-label="Filters">
        <label className="chip">Date
          <select className="chip-select" value={range} onChange={e => { setRange(e.target.value as typeof range); setPage(0) }}>
            <option value="all">All time</option>
            <option value="1">Last 24 h</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </label>
        <label className="chip">Layout
          <select className="chip-select" value={layout} onChange={e => { setLayout(e.target.value); setPage(0) }}>
            <option value="all">All layouts</option>
            {SPECIMENS.map(s => <option key={s.id} value={s.id}>{s.short}</option>)}
          </select>
        </label>
        <label className="chip">Model
          <select className="chip-select" value={model} onChange={e => { setModel(e.target.value); setPage(0) }}>
            <option value="all">All models</option>
            {models.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="chip">Status
          <select className="chip-select" value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="replay-verified">Replay verified</option>
            <option value="replay-mismatch">Replay mismatch</option>
          </select>
        </label>
        <button type="button" className="chip" onClick={() => { setRange('all'); setLayout('all'); setModel('all'); setStatus('all'); setQ(''); setPage(0) }}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="sessions-grid">
        <Card>
          <CardHead
            icon={<Database size={18} />}
            title={<>Sessions <span className="muted" style={{ fontWeight: 500, fontSize: '0.875rem' }}>({fmtInt(rows.length)} of {fmtInt(lab.sessions.length)})</span></>}
            actions={
              <div className="search mini">
                <Search size={16} className="search-icon" aria-hidden="true" />
                <input aria-label="Search sessions by id, layout, seed, hash or notes" placeholder="Search id, seed, hash, notes…" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} />
              </div>
            }
          />
          {lab.sessions.length === 0 ? (
            <Empty icon={<Database size={34} />} title="No sessions yet" action={<button type="button" className="btn primary" onClick={() => navigate('experiment')}><Play size={16} /> Run an experiment</button>}>
              Completed runs are saved here automatically with their seed, configuration, geometry snapshot and result hash.
            </Empty>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>{sortBtn('id', 'Session')}</th>
                      <th>Layout</th>
                      <th>Model</th>
                      <th className="num">Seed</th>
                      <th className="num">{sortBtn('rate', 'Headline pair')}</th>
                      <th>{sortBtn('date', 'Date')}</th>
                      <th>Status</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.map(s => (
                      <tr key={s.id} aria-selected={s.id === selected} onClick={() => setSelected(s.id)}>
                        <td className="mono"><button type="button" className="linklike" onClick={() => setSelected(s.id)}>{s.id}</button></td>
                        <td>{s.specimenName}</td>
                        <td>{s.modelLabel}</td>
                        <td className="num">{s.config.seed}</td>
                        <td className="num">
                          {fmtPct(s.focus.rate, 2)} <span className="muted">[{fmtPct(s.focus.lower, 2)}–{fmtPct(s.focus.upper, 2)}]</span>
                        </td>
                        <td>{new Date(s.createdAt).toLocaleString()}</td>
                        <td>
                          {s.status === 'replay-verified' ? <Badge tone="ok">replay verified</Badge> : s.status === 'replay-mismatch' ? <Badge tone="danger">replay mismatch</Badge> : <Badge tone="accent">completed</Badge>}
                        </td>
                        <td>
                          <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                            <button type="button" className="btn small" onClick={e => { e.stopPropagation(); lab.openSession(s.id) }} aria-label={`Open ${s.id} in the bench`}>Open</button>
                            <button type="button" className="btn small" onClick={e => { e.stopPropagation(); const r = lab.replaySession(s.id); if (r) setReplay({ r, name: s.id }) }} aria-label={`Replay ${s.id}`}>Replay</button>
                            <button type="button" className="btn small icon" onClick={e => { e.stopPropagation(); lab.exportSession(s.id) }} aria-label={`Export ${s.id}`}><FileJson size={15} /></button>
                            <button type="button" className="btn small icon danger" onClick={e => { e.stopPropagation(); setConfirm({ title: `Delete ${s.id}?`, body: 'This removes the session from this browser. It cannot be undone; export it first if you need it.', label: 'Delete session', go: () => { lab.deleteSession(s.id); if (selected === s.id) setSelected(null) } }) }} aria-label={`Delete ${s.id}`}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="row pager">
                <span className="muted">Showing {rows.length ? page * per + 1 : 0}–{Math.min(rows.length, page * per + per)} of {rows.length}</span>
                <span className="spacer" />
                <button type="button" className="btn small" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span className="num">{page + 1} / {pages}</span>
                <button type="button" className="btn small" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Next</button>
                <label className="muted" htmlFor="per">Rows</label>
                <select id="per" className="select" style={{ width: 80 }} value={per} onChange={e => { setPer(Number(e.target.value)); setPage(0) }}>
                  {[8, 16, 32].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </>
          )}
        </Card>
        <Card className="detail-panel">
          <CardHead icon={<ListChecks size={18} />} title="Session details" actions={sel ? <Badge tone="accent">{sel.id}</Badge> : undefined} />
          {!sel ? (
            <Empty title="Select a session">Pick a row to see its protocol snapshot, hashes and notes.</Empty>
          ) : (
            <>
              <h3 style={{ fontSize: '1.05rem' }}>{sel.specimenName}</h3>
              <p className="text-2" style={{ fontSize: '0.8125rem', margin: '4px 0 10px' }}>{sel.headline}</p>
              <dl className="kv">
                <dt>Model</dt><dd>{sel.modelLabel}</dd>
                <dt>Seed · trials</dt><dd>{sel.config.seed} · {fmtInt(sel.config.trials)}</dd>
                <dt>Intent mix</dt><dd>{Object.entries(sel.config.intentWeights).map(([k, v]) => `${k}:${v}`).join(' ')}</dd>
                <dt>Totals</dt><dd>hit {sel.totals.hit} · wrong {sel.totals.wrong} · miss {sel.totals.miss}</dd>
                <dt>Snapshot</dt><dd>{sel.snapshotHash}</dd>
                <dt>Result</dt><dd>{sel.resultHash}</dd>
                <dt>Saved</dt><dd>{new Date(sel.createdAt).toLocaleString()}</dd>
                {sel.verifiedAt && (<><dt>Replayed</dt><dd>{new Date(sel.verifiedAt).toLocaleString()}</dd></>)}
              </dl>
              <label htmlFor="notes" className="text-2" style={{ display: 'block', marginTop: 10, fontSize: '0.8125rem', fontWeight: 600 }}>Notes</label>
              <textarea id="notes" className="input" style={{ minHeight: 64, paddingTop: 8 }} defaultValue={sel.notes} key={sel.id} onBlur={e => lab.updateSessionNotes(sel.id, e.target.value)} />
              <div className="row" style={{ marginTop: 10 }}>
                <button type="button" className="btn primary small" onClick={() => lab.openSession(sel.id)}><ExternalLink size={14} /> Open in bench</button>
                <button type="button" className="btn small" onClick={() => { const r = lab.replaySession(sel.id); if (r) setReplay({ r, name: sel.id }) }}><RotateCcw size={14} /> Replay</button>
                <button type="button" className="btn small" onClick={() => lab.exportSession(sel.id)}><FileJson size={14} /> Export</button>
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid-3">
        <Card className="span-2">
          <CardHead icon={<TrendingUp size={18} />} title="Headline-pair trend" sub={sel ? `${sel.focus.intendedLabel} → ${sel.focus.activatedLabel} · ${sel.specimenName}` : 'Select a session'} />
          {sel && trend.length >= 2 ? (
            <LineChart
              points={trend.map((s, i) => ({ x: i, y: s.focus.rate, lo: s.focus.lower, hi: s.focus.upper, label: s.id.replace('S-', '') }))}
              xLabel="Saved sessions (oldest → newest) — differing seeds, spreads and trial counts"
              yLabel="Rate"
              ariaLabel="Headline pair rate across saved sessions with 95% Monte Carlo intervals"
            />
          ) : (
            <Empty title="Not enough sessions for a trend">A trend needs at least two saved sessions of the same layout and pair. Configurations may differ between sessions, so read it as a log, not a time series of one quantity.</Empty>
          )}
        </Card>
        <Card>
          <CardHead icon={<HardDrive size={18} />} title="Storage summary" sub="This browser only" />
          <dl className="kv">
            <dt>Sessions</dt><dd>{lab.sessions.length} (keeping the newest {lab.prefs.retention})</dd>
            <dt>Completed</dt><dd>{counts.completed}</dd>
            <dt>Replay verified</dt><dd>{counts.verified}</dd>
            <dt>Replay mismatch</dt><dd>{counts.mismatch}</dd>
            <dt>Storage used</dt><dd>{(storageBytes() / 1024).toFixed(1)} KiB</dd>
          </dl>
          <button type="button" className="btn small danger" style={{ marginTop: 12 }} disabled={!lab.sessions.length} onClick={() => setConfirm({ title: 'Delete all sessions?', body: `All ${lab.sessions.length} sessions will be removed from this browser. This cannot be undone.`, label: 'Delete all sessions', go: lab.clearSessions })}>
            <Trash2 size={14} /> Delete all sessions
          </button>
        </Card>
      </div>
      {confirm && <ConfirmDialog open title={confirm.title} body={confirm.body} confirmLabel={confirm.label} onConfirm={confirm.go} onCancel={() => setConfirm(null)} />}
      {replay && <ReplayModal report={replay.r} fileName={replay.name} onClose={() => setReplay(null)} />}
    </div>
  )
}

export function ProtocolsPage() {
  const lab = useLab()
  const [sel, setSel] = useState(lab.protocols[0]?.id ?? '')
  const [rename, setRename] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const p = lab.protocols.find(x => x.id === sel)
  const used = (id: string) => lab.sessions.filter(s => s.protocolId === id).length
  return (
    <div className="page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            <span className="hl">Protocols</span> <Waveform />
          </h1>
          <p className="sub">Reusable experiment presets: layout, what-if spread, trials and seed.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <div className="sessions-grid">
        <Card>
          <CardHead icon={<BookOpen size={18} />} title="Protocol library" sub={`${lab.protocols.length} presets · built-in presets are read-only`} actions={<button type="button" className="btn small" onClick={() => navigate('experiment')}>New from the bench</button>} />
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Name</th><th>Layout</th><th className="num">σ</th><th className="num">Trials</th><th className="num">Seed</th><th>Version</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {lab.protocols.map(x => (
                  <tr key={x.id} aria-selected={x.id === sel} onClick={() => setSel(x.id)}>
                    <td><button type="button" className="linklike" onClick={() => setSel(x.id)}>{x.name}</button> {x.builtIn && <Badge tone="accent">built-in</Badge>}</td>
                    <td>{specimenById(x.specimenId).short}</td>
                    <td className="num">{x.sigma} px</td>
                    <td className="num">{fmtInt(x.trials)}</td>
                    <td className="num">{x.seed}</td>
                    <td>v{x.version}</td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                        <button type="button" className="btn small primary" onClick={e => { e.stopPropagation(); lab.loadProtocol(x.id) }}>Load</button>
                        <button type="button" className="btn small icon" aria-label={`Duplicate ${x.name}`} onClick={e => { e.stopPropagation(); lab.duplicateProtocol(x.id) }}><Copy size={14} /></button>
                        <button type="button" className="btn small icon" aria-label={`Rename ${x.name}`} title={x.builtIn ? 'Built-in presets are read-only; duplicate to edit' : 'Rename'} disabled={x.builtIn} onClick={e => { e.stopPropagation(); setRename(x.id); setNewName(x.name) }}><Pencil size={14} /></button>
                        <button type="button" className="btn small icon danger" aria-label={`Delete ${x.name}`} title={x.builtIn ? 'Built-in presets cannot be deleted' : 'Delete'} disabled={x.builtIn} onClick={e => { e.stopPropagation(); setConfirm(x.id) }}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card className="detail-panel">
          <CardHead icon={<ListChecks size={18} />} title="Protocol details" actions={p ? <Badge tone="accent">v{p.version}{p.builtIn ? ' · built-in' : ''}</Badge> : undefined} />
          {p ? (
            <>
              <h3 style={{ fontSize: '1.1rem' }}>{p.name}</h3>
              <p className="text-2" style={{ fontSize: '0.8125rem', margin: '4px 0 10px' }}>{p.notes || 'No notes.'}</p>
              <dl className="kv">
                <dt>Layout</dt><dd>{specimenById(p.specimenId).name}</dd>
                <dt>Model</dt><dd>W1 what-if σ = {p.sigma} px (not calibrated)</dd>
                <dt>Trials</dt><dd>{fmtInt(p.trials)}</dd>
                <dt>Seed</dt><dd>{p.seed}</dd>
                <dt>Intent mix</dt><dd>equal (A6)</dd>
                <dt>Activation</dt><dd>lift position (A5)</dd>
                <dt>Created</dt><dd>{p.createdAt.slice(0, 10)}</dd>
                <dt>Sessions linked</dt><dd>{used(p.id)}</dd>
              </dl>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn primary" onClick={() => lab.loadProtocol(p.id)}><Play size={15} /> Load into bench</button>
                <button type="button" className="btn" onClick={() => downloadText(`tremor-lab-protocol-${p.id}.json`, JSON.stringify(p, null, 2))}><FileJson size={15} /> Export</button>
              </div>
            </>
          ) : (
            <Empty title="Select a protocol" />
          )}
        </Card>
      </div>
      <Modal open={rename !== null} onClose={() => setRename(null)} title="Rename protocol" actions={<><button type="button" className="btn" onClick={() => setRename(null)}>Cancel</button><button type="button" className="btn primary" onClick={() => { if (rename) lab.renameProtocol(rename, newName.trim() || 'Untitled protocol'); setRename(null) }}>Save</button></>}>
        <label htmlFor="rn" className="text-2">Name</label>
        <input id="rn" className="input" value={newName} onChange={e => setNewName(e.target.value)} />
        <p className="muted" style={{ fontSize: '0.75rem' }}>Renaming increments the protocol version.</p>
      </Modal>
      {confirm && <ConfirmDialog open title="Delete protocol?" body="This removes the protocol preset from this browser. Saved sessions are kept." confirmLabel="Delete protocol" onConfirm={() => lab.deleteProtocol(confirm)} onCancel={() => setConfirm(null)} />}
    </div>
  )
}
