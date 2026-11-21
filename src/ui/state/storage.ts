/**
 * Local persistence (Opus). Everything stays in this browser's localStorage;
 * there is no account, sync, telemetry or server. Every read/write is guarded.
 */

import type { ExperimentConfig } from '../../engine/experiment/experiment.js'
import type { LayoutSnapshot } from '../../engine/geometry/types.js'

export interface Prefs {
  theme: 'dark' | 'light' | 'system'
  accent: 'teal' | 'cyan' | 'blue' | 'violet' | 'green'
  scale: number // 80–120 (%)
  density: 'comfortable' | 'compact'
  motion: 'system' | 'reduce' | 'full'
  highContrast: boolean
  largerTargets: boolean
  focusStyle: 'neon' | 'solid'
  tablesOpen: boolean
  showSplash: boolean
  startScreen: 'experiment' | 'home' | 'workspaces'
  defaultSpecimen: string
  defaultModel: 'm1' | 'w1' | 'm0'
  defaultLevel: 'none' | 'light' | 'medium' | 'strong'
  defaultSigma: number
  defaultTrials: number
  defaultSeed: number
  seedPolicy: 'fixed' | 'new'
  autoSave: boolean
  retention: 50 | 100 | 250
  exportEndpoints: boolean
  flagThresholdPct: number // exploratory highlighting rule, user-chosen
  repairThresholdPct: number // exploratory repair target, user-chosen
}

export const DEFAULT_PREFS: Prefs = {
  theme: 'dark',
  accent: 'teal',
  scale: 100,
  density: 'comfortable',
  motion: 'system',
  highContrast: false,
  largerTargets: false,
  focusStyle: 'neon',
  tablesOpen: false,
  showSplash: true,
  startScreen: 'experiment',
  defaultSpecimen: 'dialog',
  defaultModel: 'm1',
  defaultLevel: 'strong',
  defaultSigma: 16,
  defaultTrials: 2000,
  defaultSeed: 20261204,
  seedPolicy: 'fixed',
  autoSave: true,
  retention: 100,
  exportEndpoints: true,
  flagThresholdPct: 2,
  repairThresholdPct: 1,
}

export interface SessionRecord {
  id: string
  createdAt: string
  specimenId: string
  specimenName: string
  modelLabel: string
  config: ExperimentConfig
  snapshot: LayoutSnapshot
  snapshotHash: string
  resultHash: string
  headline: string
  focus: { intendedLabel: string; activatedLabel: string; k: number; n: number; rate: number; lower: number; upper: number; pLower?: number; pUpper?: number }
  totals: { hit: number; wrong: number; miss: number }
  status: 'completed' | 'replay-verified' | 'replay-mismatch'
  verifiedAt?: string
  notes: string
  protocolId?: string
}

export interface ProtocolRecord {
  id: string
  name: string
  version: number
  specimenId: string
  sigma: number
  trials: number
  seed: number
  notes: string
  createdAt: string
  builtIn: boolean
}

const K_PREFS = 'tremorlab.prefs.v1'
const K_SESSIONS = 'tremorlab.sessions.v1'
const K_PROTOCOLS = 'tremorlab.protocols.v1'
const K_COUNTER = 'tremorlab.sessionCounter.v1'

function read<T>(key: string): T | null {
  try {
    const s = localStorage.getItem(key)
    return s ? (JSON.parse(s) as T) : null
  } catch {
    return null
  }
}
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadPrefs(): Prefs {
  const p = read<Partial<Prefs>>(K_PREFS)
  return { ...DEFAULT_PREFS, ...(p ?? {}) }
}
export const savePrefs = (p: Prefs) => write(K_PREFS, p)

export function loadSessions(): SessionRecord[] {
  const s = read<SessionRecord[]>(K_SESSIONS)
  return Array.isArray(s) ? s : []
}
export const saveSessions = (s: SessionRecord[]) => write(K_SESSIONS, s)

export function nextSessionId(): string {
  const n = (read<number>(K_COUNTER) ?? 0) + 1
  write(K_COUNTER, n)
  return `S-${String(n).padStart(4, '0')}`
}

export const BUILT_IN_PROTOCOLS: ProtocolRecord[] = [
  { id: 'P-001', name: 'Delete sheet · very wide spread', version: 1, specimenId: 'dialog', sigma: 16, trials: 2000, seed: 20261204, notes: 'Demo protocol: Cancel → Delete account under a what-if σ of 16 px.', createdAt: '2026-11-21', builtIn: true },
  { id: 'P-002', name: 'Delete sheet · wide spread', version: 1, specimenId: 'dialog', sigma: 12, trials: 2000, seed: 20261204, notes: 'Same geometry with σ = 12 px.', createdAt: '2026-11-21', builtIn: true },
  { id: 'P-003', name: 'Toolbar · moderate spread', version: 1, specimenId: 'toolbar', sigma: 8, trials: 3000, seed: 7, notes: '32 px icons — outside the dataset’s measured width range.', createdAt: '2026-11-21', builtIn: true },
  { id: 'P-004', name: 'List row · wide spread', version: 1, specimenId: 'list', sigma: 12, trials: 3000, seed: 11, notes: 'Open vs trailing Delete.', createdAt: '2026-11-21', builtIn: true },
  { id: 'P-005', name: 'Settings panel · wide spread', version: 1, specimenId: 'settings', sigma: 12, trials: 4000, seed: 5, notes: 'Switch rows above destructive rows.', createdAt: '2026-11-21', builtIn: true },
]

export function loadProtocols(): ProtocolRecord[] {
  const user = read<ProtocolRecord[]>(K_PROTOCOLS)
  return [...BUILT_IN_PROTOCOLS, ...(Array.isArray(user) ? user.filter(p => !p.builtIn) : [])]
}
export const saveUserProtocols = (all: ProtocolRecord[]) => write(K_PROTOCOLS, all.filter(p => !p.builtIn))

export function storageBytes(): number {
  let n = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('tremorlab.')) n += (k.length + (localStorage.getItem(k)?.length ?? 0)) * 2
    }
  } catch {
    return 0
  }
  return n
}

export function clearAllLocalData(): void {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('tremorlab.')) keys.push(k)
    }
    keys.forEach(k => localStorage.removeItem(k))
  } catch {
    /* storage unavailable */
  }
}

export function applyPrefsToDocument(p: Prefs): void {
  const root = document.documentElement
  const dark = p.theme === 'dark' || (p.theme === 'system' && !matchMedia('(prefers-color-scheme: light)').matches)
  root.dataset['theme'] = dark ? 'dark' : 'light'
  root.dataset['accent'] = p.accent
  root.dataset['contrast'] = p.highContrast ? 'high' : 'normal'
  root.dataset['targets'] = p.largerTargets ? 'large' : 'normal'
  root.dataset['focus'] = p.focusStyle
  root.dataset['density'] = p.density
  root.dataset['motion'] = p.motion
  root.style.fontSize = `${p.scale}%`
}

export function prefersReducedMotion(p: Prefs): boolean {
  if (p.motion === 'reduce') return true
  if (p.motion === 'full') return false
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function downloadText(filename: string, text: string, type = 'application/json'): void {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click() // the app's own download link, not a specimen control
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
