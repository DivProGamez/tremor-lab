/**
 * Splash (AM-1), Choose a workspace (AM-2) and Home (AM-3) — Opus.
 * The splash shows the real startup steps; nothing here displays invented
 * counts, participants, scores or timestamps.
 */

import { useEffect, useState, type ReactNode } from 'react'
import {
  FlaskConical,
  Layers,
  Wrench,
  BarChart3,
  Database,
  BookOpen,
  ShieldCheck,
  Settings,
  ArrowRight,
  ScanLine,
  GitCompareArrows,
  Sigma,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  XCircle,
  History,
  Activity,
  Info,
  Crosshair,
} from 'lucide-react'
import { HeroArt, LogoMark, Wordmark, Waveform, DotWave } from '../brand/Brand.js'
import { navigate, type Route } from '../router.js'
import { useLab } from '../state/LabContext.js'
import { Badge, Card, CardHead, Chip, Empty, Progress } from '../components/ui.js'
import { KILL_GATE, fmtInt, fmtPct } from '../components/science.js'
import { specimenById } from '../specimens/registry.js'

export function SplashPage({ onDone }: { onDone: () => void }) {
  const lab = useLab()
  const [finished, setFinished] = useState(false)
  useEffect(() => {
    let alive = true
    const t0 = performance.now()
    void lab.runSelfTest().then(() => {
      if (!alive) return
      setFinished(true)
      const minDwell = lab.reducedMotion ? 0 : 1100 // brief, documented dwell so the screen is readable
      const wait = Math.max(0, minDwell - (performance.now() - t0))
      setTimeout(() => alive && onDone(), wait + 400)
    })
    return () => {
      alive = false
    }
    // intentionally runs once / on the listed keys only
  }, [])
  const steps = lab.selfTest
  const done = steps.filter(s => s.status !== 'pending').length
  const current = steps.find(s => s.status === 'pending')
  return (
    <div className="splash">
      <HeroArt variant="splash" className="splash-art" />
      <DotWave className="splash-wave left" hue="violet" />
      <DotWave className="splash-wave right" hue="teal" />
      <div className="splash-center">
        <LogoMark size={150} animated />
        <h1 className="splash-title">
          <Wordmark size={96} />
        </h1>
        <p className="splash-sub">Touch-error simulation and layout geometry analysis</p>
        <div className="splash-rule" aria-hidden="true" />
        <div className="splash-progress" role="status" aria-live="polite">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>{finished ? 'Ready.' : current ? `${current.step}…` : 'Starting…'}</span>
            <span className="num">
              {done} / {steps.length || 6} steps
            </span>
          </div>
          <Progress value={done} max={steps.length || 6} label="Startup steps completed" />
          <ul className="splash-steps">
            {steps.map(s => (
              <li key={s.step}>
                {s.status === 'ok' ? <CheckCircle2 size={14} color="var(--success)" /> : s.status === 'warn' ? <AlertTriangle size={14} color="var(--wrong)" /> : s.status === 'fail' ? <XCircle size={14} color="var(--danger)" /> : <Loader2 size={14} className="spin" />}
                <span>{s.step}</span>
                <span className="muted">{s.detail}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn small" onClick={onDone}>
            {finished ? 'Enter the lab' : 'Skip'}
          </button>
        </div>
      </div>
      <div className="splash-features">
        <div className="sfeat violet">
          <ScanLine size={34} aria-hidden="true" />
          <div>
            <strong>Wrong-neighbour scan</strong>
            <span>Which control an aimed touch actually lands on</span>
          </div>
        </div>
        <div className="sfeat coral">
          <Wrench size={34} aria-hidden="true" />
          <div>
            <strong>Repair previews</strong>
            <span>Allow-listed CSS, rerun on the same seed</span>
          </div>
        </div>
        <div className="sfeat teal">
          <Sigma size={34} aria-hidden="true" />
          <div>
            <strong>Uncertainty intervals</strong>
            <span>Every rate with its interval, never alone</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const WORKSPACES: { route: Route; title: string; text: string; icon: ReactNode; tint: string }[] = [
  { route: 'experiment', title: 'Experiments', text: 'Run seeded touch-endpoint experiments on a real rendered layout.', icon: <FlaskConical />, tint: 'teal' },
  { route: 'scan', title: 'Layouts & Scans', text: 'Inspect built-in layouts and their wrong-neighbour pairs.', icon: <Layers />, tint: 'violet' },
  { route: 'repair', title: 'Repairs', text: 'Preview allow-listed CSS changes and measure the paired difference.', icon: <Wrench />, tint: 'coral' },
  { route: 'analysis', title: 'Analysis', text: 'Sensitivity sweeps over spread and gap, with intervals.', icon: <BarChart3 />, tint: 'blue' },
  { route: 'sessions', title: 'Sessions', text: 'Saved local runs: search, replay, export, delete.', icon: <Database />, tint: 'blue2' },
  { route: 'protocols', title: 'Protocols', text: 'Reusable layout + spread + seed + trial presets.', icon: <BookOpen />, tint: 'violet2' },
  { route: 'evidence', title: 'Evidence', text: 'Dataset status, kill-test gates, assumptions and replay.', icon: <ShieldCheck />, tint: 'green' },
  { route: 'settings', title: 'Settings', text: 'Appearance, accessibility, defaults and local data.', icon: <Settings />, tint: 'indigo' },
]

export function WorkspacesPage() {
  const lab = useLab()
  const counts: Partial<Record<Route, string>> = {
    sessions: `${lab.sessions.length} saved in this browser`,
    protocols: `${lab.protocols.length} available`,
    experiment: lab.run.status === 'completed' ? 'Last run complete' : 'Ready to run',
    evidence: 'CONDITIONAL GO · logged K1 deviation',
  }
  return (
    <div className="page">
      <div className="page-hero tall">
        <div className="page-hero-text">
          <h1>
            Choose a <span className="hl">workspace</span> <Waveform />
          </h1>
          <p className="sub">The core tools of Tremor Lab for exploratory touch-error analysis.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <div className="workspace-grid">
        {WORKSPACES.map(w => (
          <a key={w.route} href={`#/${w.route}`} className={`feature-card fc-${w.tint}`}>
            <DotWave className="fc-wave" hue={w.tint.startsWith('violet') || w.tint === 'indigo' ? 'violet' : w.tint === 'coral' ? 'coral' : w.tint === 'green' ? 'green' : w.tint.startsWith('blue') ? 'blue' : 'teal'} />
            <span className="fc-icon" aria-hidden="true">
              {w.icon}
            </span>
            <span className="fc-title">{w.title}</span>
            <span className="fc-text">{w.text}</span>
            {counts[w.route] && <span className="fc-count">{counts[w.route]}</span>}
            <span className="fc-arrow" aria-hidden="true">
              <ArrowRight size={18} />
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}

export function HomePage() {
  const lab = useLab()
  const { run } = lab
  const recent = lab.sessions.slice(0, 4)
  const spec = specimenById(lab.specimenId)
  const actions: { route: Route; title: string; text: string; icon: ReactNode; tint: string; go?: () => void }[] = [
    { route: 'experiment', title: 'New Experiment', text: 'Seeded run on a real layout', icon: <FlaskConical size={30} />, tint: 'teal' },
    { route: 'scan', title: 'Layout Scan', text: 'Wrong-neighbour pairs with intervals', icon: <ScanLine size={30} />, tint: 'violet' },
    { route: 'repair', title: 'Repair Suggestions', text: 'Allow-listed CSS candidates', icon: <Wrench size={30} />, tint: 'coral', go: () => { navigate('repair'); if (run.status === 'completed') void lab.proposeRepairs() } },
    { route: 'repair', title: 'Compare Before / After', text: 'Same seed, paired difference', icon: <GitCompareArrows size={30} />, tint: 'blue' },
  ]
  return (
    <div className="page">
      <div className="page-hero tall">
        <div className="page-hero-text">
          <h1>
            Tremor <span className="hl">Lab</span> <Waveform />
          </h1>
          <p className="sub">Touch-error simulation and layout geometry analysis — exploratory, local, reproducible.</p>
          <div className="hero-meta">
            <Chip icon={<Crosshair size={14} />}>Simulate endpoint spread</Chip>
            <Chip icon={<Layers size={14} />}>Inspect wrong-neighbour pairs</Chip>
            <Chip icon={<GitCompareArrows size={14} />}>Compare before / after</Chip>
            <Chip icon={<Sigma size={14} />}>Read every interval</Chip>
          </div>
        </div>
        <HeroArt className="hero-art" />
      </div>
      <div className="grid-4">
        {actions.map(a => (
          <a
            key={a.title}
            href={`#/${a.route}`}
            className={`action-card fc-${a.tint}`}
            onClick={e => {
              if (a.go) {
                e.preventDefault()
                a.go()
              }
            }}
          >
            <span className="ac-icon" aria-hidden="true">
              {a.icon}
            </span>
            <span>
              <span className="ac-title">{a.title}</span>
              <span className="ac-text">{a.text}</span>
            </span>
            <span className="fc-arrow" aria-hidden="true">
              <ArrowRight size={18} />
            </span>
          </a>
        ))}
      </div>
      <div className="home-grid">
        <Card>
          <CardHead icon={<BookOpen size={18} />} title="Experiment presets" sub="Built-in and saved protocols" actions={<a className="btn small ghost" href="#/protocols">View all <ArrowRight size={14} /></a>} />
          <div className="preset-list">
            {lab.protocols.slice(0, 3).map((p, i) => (
              <button type="button" key={p.id} className={`preset${i === 0 ? ' first' : ''}`} onClick={() => lab.loadProtocol(p.id)}>
                <Waveform width={44} height={22} />
                <span>
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {specimenById(p.specimenId).short} · σ {p.sigma} px · {fmtInt(p.trials)} trials
                  </span>
                </span>
                {p.builtIn && <Badge tone="accent">built-in</Badge>}
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <CardHead icon={<Activity size={18} />} title="Current run" sub={spec.name} actions={<a className="btn small ghost" href="#/experiment">Open bench <ArrowRight size={14} /></a>} />
          {run.status === 'completed' && run.summary ? (
            <>
              <p className="headline">{run.headline}</p>
              <div className="grid-3" style={{ gap: 10, marginTop: 10 }}>
                <div className="stat">
                  <span className="label">Hit</span>
                  <span className="value num">{fmtPct(run.summary.totals.hit / run.summary.n)}</span>
                </div>
                <div className="stat">
                  <span className="label">Wrong target</span>
                  <span className="value num">{fmtPct(run.summary.totals.wrong / run.summary.n, 2)}</span>
                </div>
                <div className="stat">
                  <span className="label">Miss</span>
                  <span className="value num">{fmtPct(run.summary.totals.miss / run.summary.n, 2)}</span>
                </div>
              </div>
              <p className="hash" style={{ marginTop: 8 }}>
                result {run.result?.resultHash.slice(0, 24)}…
              </p>
            </>
          ) : (
            <Empty icon={<FlaskConical size={30} />} title="No run in this tab yet" action={<button type="button" className="btn primary" onClick={() => navigate('experiment')}>Open the Experiment workspace</button>}>
              Results appear only after the engine computes them.
            </Empty>
          )}
        </Card>
        <Card>
          <CardHead icon={<ShieldCheck size={18} />} title="Evidence status" actions={<a className="btn small ghost" href="#/evidence">Details <ArrowRight size={14} /></a>} />
          <ul className="plain-list">
            <li>
              <Badge tone="warn">deviation</Badge> Stimulation-level coding inferred, not documented.
            </li>
            <li>
              <Badge tone="violet">M1</Badge> Recorded offsets from 24 adults under induced tremor.
            </li>
            <li>
              <Badge tone="accent">K6</Badge> Participant intervals proved too narrow on held-out people.
            </li>
            <li className="muted" style={{ fontSize: '0.75rem' }}>
              Gate: {KILL_GATE}
            </li>
          </ul>
        </Card>
        <Card className="span-2">
          <CardHead icon={<History size={18} />} title="Recent sessions" sub="Saved locally in this browser" actions={<a className="btn small ghost" href="#/sessions">View all <ArrowRight size={14} /></a>} />
          {recent.length === 0 ? (
            <Empty title="No saved sessions">Completed runs are saved here automatically (Settings → Lab preferences).</Empty>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Layout</th>
                  <th className="num">Headline pair</th>
                  <th>Model</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(s => (
                  <tr key={s.id}>
                    <td className="mono">
                      <a href="#/sessions">{s.id}</a>
                    </td>
                    <td>{s.specimenName}</td>
                    <td className="num">
                      {fmtPct(s.focus.rate, 2)} <span className="muted">[{fmtPct(s.focus.lower, 2)}–{fmtPct(s.focus.upper, 2)}]</span>
                    </td>
                    <td>{s.modelLabel}</td>
                    <td>{new Date(s.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card>
          <CardHead icon={<Info size={18} />} title="Safety notes" />
          <ul className="plain-list">
            <li>Exploratory. Not a clinical, diagnostic or compliance tool.</li>
            <li>The simulation never presses a control: it is geometric only.</li>
            <li>SC 2.5.8 results are geometry checks, not WCAG conformance.</li>
            <li>All data stays in this browser. No account, no telemetry.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
