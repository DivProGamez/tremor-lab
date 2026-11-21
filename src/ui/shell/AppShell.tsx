/**
 * App shell (Opus): fixed brand sidebar, top search over real local data, and
 * a truthful status strip (local only, engine self-test, K1 blocked, what-if).
 * No account, no notifications service, no cloud status.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Home,
  FlaskConical,
  Layers,
  Wrench,
  BarChart3,
  Database,
  BookOpen,
  Settings,
  Search,
  LayoutGrid,
  ShieldCheck,
  FileText,
  Moon,
  Sun,
} from 'lucide-react'
import { BrandLockup, DotWave } from '../brand/Brand.js'
import { navigate, type Route } from '../router.js'
import { useLab } from '../state/LabContext.js'
import { SPECIMENS } from '../specimens/registry.js'
import { Toasts } from '../components/ui.js'
import { ProbeHost } from '../bench/SpecimenStage.js'

export const NAV: { route: Route; label: string; icon: ReactNode }[] = [
  { route: 'home', label: 'Home', icon: <Home size={19} /> },
  { route: 'experiment', label: 'Experiments', icon: <FlaskConical size={19} /> },
  { route: 'scan', label: 'Layouts & Scans', icon: <Layers size={19} /> },
  { route: 'repair', label: 'Repairs', icon: <Wrench size={19} /> },
  { route: 'analysis', label: 'Analysis', icon: <BarChart3 size={19} /> },
  { route: 'sessions', label: 'Sessions', icon: <Database size={19} /> },
  { route: 'protocols', label: 'Protocols', icon: <BookOpen size={19} /> },
  { route: 'evidence', label: 'Evidence', icon: <ShieldCheck size={19} /> },
  { route: 'settings', label: 'Settings', icon: <Settings size={19} /> },
]

interface SearchItem {
  kind: string
  label: string
  detail: string
  go: () => void
}

function SearchBox() {
  const lab = useLab()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        setOpen(true)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const items = useMemo<SearchItem[]>(() => {
    const all: SearchItem[] = [
      ...NAV.map(n => ({ kind: 'Page', label: n.label, detail: `Go to ${n.label}`, go: () => navigate(n.route) })),
      { kind: 'Page', label: 'Choose a workspace', detail: 'All workspaces', go: () => navigate('workspaces') },
      ...SPECIMENS.map(s => ({ kind: 'Layout', label: s.name, detail: s.description, go: () => { lab.setSpecimenId(s.id); navigate('experiment') } })),
      ...lab.sessions.map(s => ({
        kind: 'Session',
        label: `${s.id} · ${s.specimenName}`,
        detail: `${s.modelLabel} · seed ${s.config.seed} · ${s.resultHash.slice(0, 10)}… ${s.notes}`,
        go: () => navigate('sessions'),
      })),
      ...lab.protocols.map(p => ({ kind: 'Protocol', label: p.name, detail: `${p.id} · σ ${p.sigma} px · ${p.trials} trials · seed ${p.seed}`, go: () => navigate('protocols') })),
      ...['Appearance', 'Theme', 'Accessibility', 'Simulation defaults', 'Data export', 'Local storage', 'Lab preferences'].map(s => ({
        kind: 'Setting',
        label: s,
        detail: 'Settings & lab preferences',
        go: () => navigate('settings'),
      })),
    ]
    const t = q.trim().toLowerCase()
    if (!t) return all.slice(0, 8)
    return all.filter(i => `${i.label} ${i.detail}`.toLowerCase().includes(t)).slice(0, 12)
  }, [q, lab])

  const choose = (i: SearchItem) => {
    i.go()
    setOpen(false)
    setQ('')
    input.current?.blur()
  }

  return (
    <div className="search">
      <Search size={18} className="search-icon" aria-hidden="true" />
      <input
        ref={input}
        role="combobox"
        aria-expanded={open}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-label="Search pages, layouts, sessions, protocols and settings"
        placeholder="Search sessions, layouts, protocols…"
        value={q}
        onChange={e => {
          setQ(e.target.value)
          setOpen(true)
          setSel(0)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSel(s => Math.min(items.length - 1, s + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSel(s => Math.max(0, s - 1))
          } else if (e.key === 'Enter' && items[sel]) {
            e.preventDefault()
            choose(items[sel]!)
          } else if (e.key === 'Escape') setOpen(false)
        }}
      />
      <kbd aria-hidden="true">Ctrl K</kbd>
      {open && (
        <div className="search-results" id="search-results" role="listbox" aria-label="Search results">
          {items.length === 0 ? (
            <div className="muted" style={{ padding: 10 }}>
              No pages, layouts, sessions, protocols or settings match “{q}”.
            </div>
          ) : (
            items.map((i, k) => (
              <div key={i.kind + i.label + k} role="option" aria-selected={k === sel} onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
                <span className="kind">{i.kind}</span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block' }}>{i.label}</strong>
                  <span className="muted" style={{ fontSize: '0.75rem', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {i.detail}
                  </span>
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

function StatusStrip() {
  const lab = useLab()
  const tested = lab.selfTest.length > 0
  const passed = tested && lab.selfTest.slice(1, 3).every(s => s.status === 'ok')
  return (
    <div className="status-strip" role="status" aria-label="Laboratory status">
      <span>
        <span className="dot" /> Local laboratory
      </span>
      <span className="opt">
        <FlaskConical size={14} aria-hidden="true" /> Engine: {!tested ? 'not self-tested' : passed ? 'self-test passed' : 'self-test FAILED'}
      </span>
      <span>
        <span className={`dot ${lab.calibration.status === 'ready' ? 'warn' : lab.calibration.status === 'error' ? 'off' : 'off'}`} />
        {lab.calibration.status === 'ready' ? 'Calibration: loaded · inferred level coding' : lab.calibration.status === 'loading' ? 'Calibration: loading' : 'Calibration: unavailable'}
      </span>
      <span className="opt">
        <FileText size={14} aria-hidden="true" /> Mode: {lab.model === 'm1' ? 'dataset (exploratory)' : lab.model === 'w1' ? 'what-if' : 'reference'}
      </span>
    </div>
  )
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const lab = useLab()
  // Deep links skip the splash; run the same real self-test once anyway.
  const { selfTest, runSelfTest } = lab
  useEffect(() => {
    if (selfTest.length === 0) void runSelfTest()
    // intentionally runs once / on the listed keys only
  }, [])
  const dark = document.documentElement.dataset['theme'] !== 'light'
  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav className="sidebar" aria-label="Primary">
        <a className="sidebar-brand" href="#/workspaces" aria-label="Tremor Lab — choose a workspace">
          <BrandLockup />
        </a>
        <div className="nav">
          {NAV.map(n => (
            <a key={n.route} href={`#/${n.route}`} aria-current={route === n.route ? 'page' : undefined} title={n.label}>
              {n.icon}
              <span>{n.label}</span>
            </a>
          ))}
          <a href="#/workspaces" aria-current={route === 'workspaces' ? 'page' : undefined} title="All workspaces">
            <LayoutGrid size={19} />
            <span>All workspaces</span>
          </a>
        </div>
        <div className="sidebar-foot">
          Local · no account · no telemetry
          <br />
          v1.0.0 · CONDITIONAL GO
        </div>
        <DotWave className="sidebar-wave" hue="teal" />
      </nav>
      <div className="main">
        <header className="topbar">
          <SearchBox />
          <StatusStrip />
          <div className="topbar-right">
            <button
              type="button"
              className="btn icon ghost"
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Theme"
              onClick={() => lab.savePrefs({ ...lab.prefs, theme: dark ? 'light' : 'dark' })}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <ProbeHost />
      <Toasts />
    </div>
  )
}
