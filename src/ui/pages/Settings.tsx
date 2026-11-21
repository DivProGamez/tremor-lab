/**
 * Settings & lab preferences (AM-8) — Opus. Every control edits a draft that
 * is applied on "Save changes" and persisted to localStorage. Removed from the
 * reference: usage analytics, crash reports, cloud sync and "AES-256" labels —
 * this app has none of those.
 */

import { useEffect, useMemo, useState } from 'react'
import { SlidersHorizontal, Palette, FlaskConical, ListChecks, AlertTriangle, Accessibility, Upload, HardDrive, Beaker, Info, RotateCcw, Save, Sun, Moon, Monitor, Check } from 'lucide-react'
import { useLab } from '../state/LabContext.js'
import { SPECIMENS } from '../specimens/registry.js'
import { Card, CardHead, ConfirmDialog, Segmented, Switch } from '../components/ui.js'
import { ASSUMPTIONS } from '../../engine/index.js'
import { DEFAULT_PREFS, storageBytes, type Prefs } from '../state/storage.js'
import { HeroArt, LogoMark, Waveform } from '../brand/Brand.js'
import { downloadText } from '../state/storage.js'

const ACCENTS: { id: Prefs['accent']; color: string; label: string }[] = [
  { id: 'teal', color: '#16e0dd', label: 'Teal' },
  { id: 'cyan', color: '#29d9f7', label: 'Cyan' },
  { id: 'blue', color: '#4aa6ff', label: 'Blue' },
  { id: 'violet', color: '#b48bff', label: 'Violet' },
  { id: 'green', color: '#49e6b7', label: 'Green' },
]

export default function SettingsPage() {
  const lab = useLab()
  const [d, setD] = useState<Prefs>(lab.prefs)
  const [confirm, setConfirm] = useState<'sessions' | 'all' | null>(null)
  useEffect(() => setD(lab.prefs), [lab.prefs])
  const dirty = useMemo(() => JSON.stringify(d) !== JSON.stringify(lab.prefs), [d, lab.prefs])
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setD(p => ({ ...p, [k]: v }))
  const seedOk = Number.isInteger(d.defaultSeed) && d.defaultSeed >= 0 && d.defaultSeed <= 0xffffffff

  return (
    <div className="page settings-page">
      <div className="page-hero">
        <div className="page-hero-text">
          <h1>
            Tremor <span className="hl">Lab</span> <Waveform />
          </h1>
          <p className="sub" style={{ fontSize: '1.4rem', color: 'var(--text)', fontWeight: 650 }}>Settings & Lab Preferences</p>
          <p className="sub">Appearance, accessibility, simulation defaults and the data kept in this browser.</p>
        </div>
        <HeroArt className="hero-art" />
      </div>

      <div className="settings-grid">
        <Card>
          <CardHead icon={<SlidersHorizontal size={18} />} title="Appearance" sub="Interface scale and density" />
          <div className="field">
            <label htmlFor="scale">Interface scale</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="scale" className="slider" type="range" min={80} max={120} step={5} value={d.scale} onChange={e => set('scale', Number(e.target.value))} />
              <span className="num" style={{ minWidth: 48, textAlign: 'right' }}>{d.scale}%</span>
            </div>
            <div className="field-help">Scales the lab interface. Specimens keep their exact CSS px geometry.</div>
          </div>
          <div className="field">
            <span className="label">UI density</span>
            <Segmented label="UI density" value={d.density} onChange={v => set('density', v)} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
          </div>
          <Switch label="Open control tables by default" hint="Show table equivalents under the bench" checked={d.tablesOpen} onChange={v => set('tablesOpen', v)} />
        </Card>

        <Card>
          <CardHead icon={<Palette size={18} />} title="Theme mode" sub="Theme and accent colour" />
          <Segmented
            label="Theme"
            value={d.theme}
            onChange={v => set('theme', v)}
            options={[
              { value: 'light', label: 'Light', icon: <Sun size={14} /> },
              { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
              { value: 'system', label: 'System', icon: <Monitor size={14} /> },
            ]}
          />
          <div className="label text-2" style={{ margin: '12px 0 6px', fontWeight: 600, fontSize: '0.8125rem' }}>Accent colour</div>
          <div className="swatches" role="radiogroup" aria-label="Accent colour">
            {ACCENTS.map(a => (
              <button key={a.id} type="button" role="radio" aria-checked={d.accent === a.id} aria-label={a.label} className="swatch" style={{ background: a.color }} onClick={() => set('accent', a.id)}>
                {d.accent === a.id && <Check size={16} color="#03201e" />}
              </button>
            ))}
          </div>
          <div className="theme-preview" data-preview-theme={d.theme} aria-label="Theme preview">
            <LogoMark size={30} />
            <span className="wordmark" style={{ fontSize: 15 }}>
              <span className="w1">Tremor</span> <span className="w2" style={{ color: ACCENTS.find(a => a.id === d.accent)?.color }}>Lab</span>
            </span>
            <Waveform width={70} height={20} />
          </div>
          <p className="muted" style={{ fontSize: '0.72rem', marginTop: 6 }}>Outcome colours (hit cyan, wrong orange, miss grey) never change, and always come with shapes.</p>
        </Card>

        <Card>
          <CardHead icon={<FlaskConical size={18} />} title="Simulation defaults" sub="Used when the lab opens" />
          <div className="field">
            <label htmlFor="dspec">Default layout</label>
            <select id="dspec" className="select" value={d.defaultSpecimen} onChange={e => set('defaultSpecimen', e.target.value)}>
              {SPECIMENS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dmodel">Default model</label>
            <select id="dmodel" className="select" value={d.defaultModel} onChange={e => set('defaultModel', e.target.value as Prefs['defaultModel'])}>
              <option value="m1">Dataset (M1) — exploratory</option>
              <option value="w1">What-if spread</option>
              <option value="m0">Zero-noise reference</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="dlevel">Default level</label>
            <select id="dlevel" className="select" value={d.defaultLevel} onChange={e => set('defaultLevel', e.target.value as Prefs['defaultLevel'])}>
              <option value="none">None (0 mA)</option>
              <option value="light">Light (15 mA)</option>
              <option value="medium">Medium (19 mA)</option>
              <option value="strong">Strong (23 mA)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="dsig">What-if σ</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="dsig" className="slider" type="range" min={1} max={30} step={0.5} value={d.defaultSigma} onChange={e => set('defaultSigma', Number(e.target.value))} />
              <span className="num" style={{ minWidth: 56, textAlign: 'right' }}>{d.defaultSigma} px</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="dtr">Trials</label>
            <select id="dtr" className="select" value={d.defaultTrials} onChange={e => set('defaultTrials', Number(e.target.value))}>
              {[500, 1000, 2000, 5000, 10000, 20000].map(n => <option key={n} value={n}>{n.toLocaleString('en-US')}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dseed">Default seed</label>
            <input id="dseed" className="input mono" inputMode="numeric" value={Number.isFinite(d.defaultSeed) ? d.defaultSeed : ''} aria-invalid={!seedOk} onChange={e => set('defaultSeed', e.target.value === '' ? NaN : Number(e.target.value))} />
            {!seedOk && <div className="field-error">Whole number from 0 to 4294967295.</div>}
          </div>
          <div className="field">
            <span className="label">Seed policy</span>
            <Segmented label="Seed policy" value={d.seedPolicy} onChange={v => set('seedPolicy', v)} options={[{ value: 'fixed', label: 'Keep seed' }, { value: 'new', label: 'New each run' }]} />
          </div>
        </Card>

        <Card>
          <CardHead icon={<ListChecks size={18} />} title="Model assumptions" sub="Shown with every result" />
          <ul className="plain-list compact">
            {ASSUMPTIONS.map(a => (
              <li key={a.id}>
                <strong>{a.id}</strong> {a.text}
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHead icon={<Accessibility size={18} />} title="Accessibility" sub="Motion, contrast, focus and target size" />
          <Switch label="High contrast" checked={d.highContrast} onChange={v => set('highContrast', v)} />
          <div className="setting-row">
            <span className="label">Motion</span>
            <Segmented label="Motion" value={d.motion} onChange={v => set('motion', v)} options={[{ value: 'system', label: 'System' }, { value: 'reduce', label: 'Reduce' }, { value: 'full', label: 'Full' }]} />
          </div>
          <Switch label="Larger touch targets" hint="Lab controls at least 48 px" checked={d.largerTargets} onChange={v => set('largerTargets', v)} />
          <div className="setting-row">
            <span className="label">Focus outline</span>
            <Segmented label="Focus outline style" value={d.focusStyle} onChange={v => set('focusStyle', v)} options={[{ value: 'neon', label: 'Neon' }, { value: 'solid', label: 'Solid' }]} />
          </div>
        </Card>

        <Card>
          <CardHead icon={<Upload size={18} />} title="Data export" sub="Evidence JSON and per-trial CSV" />
          <Switch label="Include endpoint coordinates in CSV" checked={d.exportEndpoints} onChange={v => set('exportEndpoints', v)} />
          <p className="muted" style={{ fontSize: '0.75rem', marginTop: 8 }}>
            Evidence JSON always contains the geometry snapshot, configuration and result hash, so it can be replayed. Files download through your browser; nothing is uploaded.
          </p>
          <button type="button" className="btn small" style={{ marginTop: 10 }} disabled={!lab.sessions.length} onClick={() => downloadText('tremor-lab-sessions.json', JSON.stringify(lab.sessions, null, 2))}>
            Export all sessions (JSON)
          </button>
        </Card>

        <Card>
          <CardHead icon={<HardDrive size={18} />} title="Local data" sub="Plain localStorage in this browser" />
          <div className="field">
            <label htmlFor="ret">Keep newest</label>
            <select id="ret" className="select" value={d.retention} onChange={e => set('retention', Number(e.target.value) as Prefs['retention'])}>
              {[50, 100, 250].map(n => <option key={n} value={n}>{n} sessions</option>)}
            </select>
          </div>
          <Switch label="Auto-save completed runs" checked={d.autoSave} onChange={v => set('autoSave', v)} />
          <p className="muted" style={{ fontSize: '0.75rem' }}>
            Using {(storageBytes() / 1024).toFixed(1)} KiB. No account, no cloud sync, no telemetry, no crash reports. Data is not encrypted by Tremor Lab; it is protected only as your browser profile is.
          </p>
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" className="btn small danger" disabled={!lab.sessions.length} onClick={() => setConfirm('sessions')}>Delete sessions</button>
            <button type="button" className="btn small danger" onClick={() => setConfirm('all')}>Delete all local data</button>
          </div>
        </Card>

        <Card>
          <CardHead icon={<Beaker size={18} />} title="Lab preferences" sub="Start-up and exploratory rules" />
          <div className="field">
            <label htmlFor="start">Start screen</label>
            <select id="start" className="select" value={d.startScreen} onChange={e => set('startScreen', e.target.value as Prefs['startScreen'])}>
              <option value="experiment">Experiment workspace</option>
              <option value="home">Home</option>
              <option value="workspaces">Choose a workspace</option>
            </select>
          </div>
          <Switch label="Show start-up screen" hint="Real self-test steps; skippable" checked={d.showSplash} onChange={v => set('showSplash', v)} />
          <div className="field">
            <label htmlFor="flag">Flag pairs at ≥</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="flag" className="slider" type="range" min={0.5} max={10} step={0.5} value={d.flagThresholdPct} onChange={e => set('flagThresholdPct', Number(e.target.value))} />
              <span className="num" style={{ minWidth: 48, textAlign: 'right' }}>{d.flagThresholdPct}%</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="rth">Repair target ≤</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="rth" className="slider" type="range" min={0.1} max={5} step={0.1} value={d.repairThresholdPct} onChange={e => set('repairThresholdPct', Number(Number(e.target.value).toFixed(1)))} />
              <span className="num" style={{ minWidth: 48, textAlign: 'right' }}>{d.repairThresholdPct}%</span>
            </div>
            <div className="field-help">Your own exploratory rules for highlighting and ranking — not standards, not pass/fail thresholds.</div>
          </div>
        </Card>
      </div>

      <Card tint="coral" className="disclaimer">
        <CardHead icon={<AlertTriangle size={18} />} iconTone="coral" title="Disclaimers" level={3} />
        <ul className="plain-list">
          <li>Exploratory research tool. Not a diagnostic, clinical or medical device and not a compliance check.</li>
          <li>The dataset model reflects 24 adults without a tremor condition under electrically induced tremor, one phone and isolated circular targets; the level coding is inferred.</li>
          <li>Be careful generalising any result to people, products or accessibility decisions.</li>
        </ul>
      </Card>

      <div className="settings-bar" role="region" aria-label="Save settings">
        <Info size={16} aria-hidden="true" />
        <span>Settings apply to this browser only.</span>
        <span className="spacer" />
        {dirty && (
          <span className="unsaved">
            <span className="dot warn" /> Unsaved changes
          </span>
        )}
        <button type="button" className="btn" onClick={() => setD(DEFAULT_PREFS)}>
          <RotateCcw size={15} /> Reset to defaults
        </button>
        <button type="button" className="btn" disabled={!dirty} onClick={() => setD(lab.prefs)}>
          Cancel
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={!dirty || !seedOk}
          onClick={() => {
            lab.savePrefs(d)
            lab.toast('ok', 'Settings saved.')
          }}
        >
          <Save size={15} /> Save changes
        </button>
      </div>
      {confirm && (
        <ConfirmDialog
          open
          title={confirm === 'all' ? 'Delete all local data?' : 'Delete all sessions?'}
          body={confirm === 'all' ? 'Sessions, saved protocols and preferences are removed from this browser. This cannot be undone.' : `All ${lab.sessions.length} saved sessions are removed. This cannot be undone.`}
          confirmLabel={confirm === 'all' ? 'Delete everything' : 'Delete sessions'}
          onConfirm={() => (confirm === 'all' ? lab.resetAllData() : lab.clearSessions())}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
