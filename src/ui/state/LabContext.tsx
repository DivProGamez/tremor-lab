/**
 * Central lab state (Opus). Owns: preferences, local sessions and protocols,
 * the current experiment configuration, the chunked run loop (pause / resume /
 * cancel), the repair search, preview / rollback, and evidence export / replay.
 *
 * Geometry is always read from REAL rendered specimen instances:
 *   base  — hidden, never patched: the canonical baseline snapshot
 *   probe — hidden, mirrors the current preview patch; used to evaluate candidates
 *   bench / before / after — visible instances on pages
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  allocateArrays,
  comparePair,
  equalIntentWeights,
  finalizeResult,
  generateCandidates,
  geometricChange,
  headlinePair,
  headlineSentence,
  patchToCss,
  prepareExperiment,
  rankCandidates,
  runExperiment,
  runTrialRange,
  samplerFromSpec,
  summarize,
  validateConfig,
  wilsonInterval,
  buildEvidence,
  serializeEvidence,
  parseEvidence,
  replayEvidence,
  philox4x32,
  sha256,
  registerCalibration,
  getCalibration,
  bootstrapReplicate,
  resampleParticipants,
  STIMULATION_LEVELS,
  type BootstrapInterval,
  type LoadedCalibration,
  OUTCOME_HIT,
  OUTCOME_WRONG,
  type CandidateEvaluation,
  type ExperimentConfig,
  type ExperimentResult,
  type LayoutSnapshot,
  type PairComparison,
  type Patch,
  type PreparedExperiment,
  type ReplayReport,
  type ResultSummary,
  type TrialArrays,
  type GeometricChange,
} from '../../engine/index.js'
import { extractSnapshot, type Extraction } from '../../dom/extract.js'
import { applyPatch, flushLayout, rollbackPatch } from '../../dom/patch.js'
import { attachInputMonitor } from '../../dom/inputMonitor.js'
import { specimenById } from '../specimens/registry.js'
import {
  applyPrefsToDocument,
  clearAllLocalData,
  DEFAULT_PREFS,
  downloadText,
  loadPrefs,
  loadProtocols,
  loadSessions,
  nextSessionId,
  prefersReducedMotion,
  savePrefs,
  saveSessions,
  saveUserProtocols,
  type Prefs,
  type ProtocolRecord,
  type SessionRecord,
} from './storage.js'
import { navigate } from '../router.js'

export type RunStatus = 'idle' | 'running' | 'paused' | 'completed' | 'cancelled' | 'error'

export interface RunView {
  status: RunStatus
  done: number
  total: number
  arrays: TrialArrays | null
  result: ExperimentResult | null
  summary: ResultSummary | null
  snapshot: LayoutSnapshot | null
  specimenId: string
  error: string | null
  inputEvents: number | null
  durationMs: number | null
  sessionId: string | null
  headline: string | null
  /** Participant-bootstrap intervals (M1 only), keyed "intended|activated". */
  participant: { status: 'computing' | 'done' | 'error'; done: number; total: number; intervals: Record<string, BootstrapInterval> } | null
}

export type Level = 'none' | 'light' | 'medium' | 'strong'

export interface CalibrationState {
  status: 'loading' | 'ready' | 'error'
  hash: string | null
  participants: number
  widths: number[]
  levelMappingSource: string
  error?: string
}

export interface CandidateView extends CandidateEvaluation {
  afterSnapshot: LayoutSnapshot
  comparison: PairComparison
}

export interface RepairView {
  status: 'idle' | 'searching' | 'ready' | 'error'
  progress: number
  total: number
  candidates: CandidateView[]
  sufficient: Set<string>
  evaluated: number
  skipped: { title: string; reason: string }[]
  message: string | null
}

export interface PreviewView {
  patch: Patch
  css: string
  afterSnapshot: LayoutSnapshot
  afterResult: ExperimentResult
  afterSummary: ResultSummary
  comparison: PairComparison
  change: GeometricChange
}

export interface RollbackView {
  verified: boolean
  baselineHash: string
  restoredHash: string
  at: string
}

export interface Toast {
  id: number
  kind: 'ok' | 'warn' | 'danger' | 'info'
  text: string
}

export interface SelfTest {
  step: string
  status: 'pending' | 'ok' | 'warn' | 'fail'
  detail: string
}

export type ModelChoice = 'w1' | 'm0' | 'm1'

interface LabApi {
  prefs: Prefs
  savePrefs: (p: Prefs) => void
  reducedMotion: boolean
  // config
  specimenId: string
  setSpecimenId: (id: string) => void
  model: ModelChoice
  setModel: (m: ModelChoice) => void
  level: Level
  setLevel: (l: Level) => void
  calibration: CalibrationState
  sigma: number
  setSigma: (s: number) => void
  trials: number
  setTrials: (n: number) => void
  seed: number
  setSeed: (n: number) => void
  intentWeights: Record<string, number>
  setIntentWeight: (id: string, w: number) => void
  resetIntent: () => void
  config: ExperimentConfig
  configErrors: string[]
  focus: { intendedId: string; activatedId: string }
  setFocus: (f: { intendedId: string; activatedId: string } | null) => void
  // geometry
  base: Extraction | null
  refreshBase: () => Extraction | null
  registerRoot: (instance: string, el: HTMLElement | null) => void
  getRoot: (instance: string) => HTMLElement | null
  // run
  run: RunView
  runVersion: number
  startRun: () => void
  pauseRun: () => void
  resumeRun: () => void
  cancelRun: () => void
  // repair
  repair: RepairView
  proposeRepairs: () => Promise<void>
  preview: PreviewView | null
  applyPreview: (patch: Patch) => Promise<void>
  rollback: () => void
  rollbackInfo: RollbackView | null
  // evidence
  exportEvidence: () => void
  exportCsv: () => void
  importEvidence: (text: string) => ReplayReport | { error: string[] }
  lastReplay: (ReplayReport & { fileName?: string }) | null
  clearReplay: () => void
  // sessions & protocols
  sessions: SessionRecord[]
  deleteSession: (id: string) => void
  replaySession: (id: string) => ReplayReport | null
  openSession: (id: string) => void
  exportSession: (id: string) => void
  updateSessionNotes: (id: string, notes: string) => void
  clearSessions: () => void
  protocols: ProtocolRecord[]
  loadProtocol: (id: string) => void
  saveProtocol: (name: string, notes: string) => void
  duplicateProtocol: (id: string) => void
  deleteProtocol: (id: string) => void
  renameProtocol: (id: string, name: string) => void
  // misc
  toasts: Toast[]
  toast: (kind: Toast['kind'], text: string) => void
  dismissToast: (id: number) => void
  announce: string
  selfTest: SelfTest[]
  runSelfTest: () => Promise<boolean>
  resetAllData: () => void
  inertPress: (label: string) => void
  modelPhrase: string
}

const Ctx = createContext<LabApi | null>(null)

export function useLab(): LabApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useLab outside LabProvider')
  return v
}

const tick = () => new Promise<void>(r => setTimeout(r, 0))

function randomSeed(): number {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  return a[0]!
}

const EMPTY_RUN = (specimenId: string): RunView => ({
  status: 'idle',
  done: 0,
  total: 0,
  arrays: null,
  result: null,
  summary: null,
  snapshot: null,
  specimenId,
  error: null,
  inputEvents: null,
  durationMs: null,
  sessionId: null,
  headline: null,
  participant: null,
})

const EMPTY_REPAIR: RepairView = { status: 'idle', progress: 0, total: 0, candidates: [], sufficient: new Set(), evaluated: 0, skipped: [], message: null }

export function LabProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefsState] = useState<Prefs>(() => loadPrefs())
  const [systemReduce, setSystemReduce] = useState(false)
  useEffect(() => {
    applyPrefsToDocument(prefs)
    setSystemReduce(prefersReducedMotion(prefs))
  }, [prefs])
  useEffect(() => {
    try {
      const mq = matchMedia('(prefers-reduced-motion: reduce)')
      const on = () => setSystemReduce(prefersReducedMotion(prefs))
      mq.addEventListener('change', on)
      return () => mq.removeEventListener('change', on)
    } catch {
      return undefined
    }
  }, [prefs])

  const [specimenId, setSpecimenIdState] = useState(prefs.defaultSpecimen)
  const [model, setModel] = useState<ModelChoice>(prefs.defaultModel ?? 'm1')
  const [level, setLevel] = useState<Level>(prefs.defaultLevel ?? 'strong')
  const [calibration, setCalibration] = useState<CalibrationState>({ status: 'loading', hash: null, participants: 0, widths: [], levelMappingSource: '' })
  const calLoad = useRef<Promise<CalibrationState> | null>(null)
  if (!calLoad.current) {
    // Code-split: the derived calibration (CC BY 4.0) loads after first paint.
    calLoad.current = import('../../../data/calibration.json')
      .then(m => {
        const cal = (m as unknown as { default: LoadedCalibration }).default
        const hash = registerCalibration(cal)
        return {
          status: 'ready' as const,
          hash,
          participants: cal.participants.length,
          widths: [...new Set(cal.offsetTables.map(t => t.targetWidthCssPx))].sort((a, b) => a - b),
          levelMappingSource: cal.levelMappingSource ?? '',
        }
      })
      .catch((e: unknown) => ({ status: 'error' as const, hash: null, participants: 0, widths: [], levelMappingSource: '', error: String(e) }))
  }
  useEffect(() => {
    let alive = true
    void calLoad.current!.then(c => alive && setCalibration(c))
    return () => {
      alive = false
    }
  }, [])
  const [sigma, setSigma] = useState(prefs.defaultSigma)
  const [trials, setTrials] = useState(prefs.defaultTrials)
  const [seed, setSeed] = useState(prefs.defaultSeed)
  const [weightsBySpecimen, setWeightsBySpecimen] = useState<Record<string, Record<string, number>>>({})
  const [focusOverride, setFocusOverride] = useState<Record<string, { intendedId: string; activatedId: string }>>({})
  const [base, setBase] = useState<Extraction | null>(null)
  const roots = useRef(new Map<string, HTMLElement>())

  const [run, setRun] = useState<RunView>(() => EMPTY_RUN(prefs.defaultSpecimen))
  const [runVersion, setRunVersion] = useState(0)
  const loop = useRef<{ prepared: PreparedExperiment; arrays: TrialArrays; done: number; paused: boolean; cancelled: boolean; t0: number; monitors: { detach: () => void; count: () => number }[] } | null>(null)

  const [repair, setRepair] = useState<RepairView>(EMPTY_REPAIR)
  const [preview, setPreview] = useState<PreviewView | null>(null)
  const [rollbackInfo, setRollbackInfo] = useState<RollbackView | null>(null)
  const [lastReplay, setLastReplay] = useState<(ReplayReport & { fileName?: string }) | null>(null)

  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions())
  const [protocols, setProtocols] = useState<ProtocolRecord[]>(() => loadProtocols())
  const [toasts, setToasts] = useState<Toast[]>([])
  const [announce, setAnnounce] = useState('')
  const [selfTest, setSelfTest] = useState<SelfTest[]>([])
  const toastId = useRef(0)

  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = ++toastId.current
    setToasts(t => [...t.slice(-3), { id, kind, text }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), kind === 'danger' ? 9000 : 5200)
  }, [])
  const dismissToast = useCallback((id: number) => setToasts(t => t.filter(x => x.id !== id)), [])

  const reducedMotion = systemReduce

  // ------------------------------------------------------------ geometry
  const registerRoot = useCallback((instance: string, el: HTMLElement | null) => {
    if (el) roots.current.set(instance, el)
    else roots.current.delete(instance)
  }, [])
  const getRoot = useCallback((instance: string) => roots.current.get(instance) ?? null, [])

  const refreshBase = useCallback((): Extraction | null => {
    const el = roots.current.get('base')
    if (!el) return null
    flushLayout(el)
    const ex = extractSnapshot(el, { checkOcclusion: false })
    setBase(prev => (prev && prev.snapshot.id === ex.snapshot.id ? prev : ex))
    return ex
  }, [])

  const spec = specimenById(specimenId)
  const intentWeights = useMemo(() => {
    const stored = weightsBySpecimen[specimenId]
    if (stored) return stored
    return base ? equalIntentWeights(base.snapshot) : {}
  }, [weightsBySpecimen, specimenId, base])

  const focus = focusOverride[specimenId] ?? spec.focus

  const config: ExperimentConfig = useMemo(
    () => ({
      seed,
      trials,
      sampler:
        model === 'm0'
          ? { id: 'm0-zero-noise' }
          : model === 'm1'
            ? { id: 'm1-empirical', level, calibrationHash: calibration.hash ?? '' }
            : { id: 'w1-whatif-isotropic', sigmaCssPx: sigma },
      intentWeights,
      activation: 'lift',
    }),
    [seed, trials, model, sigma, intentWeights, level, calibration.hash],
  )
  const configErrors = useMemo(() => {
    const e = base ? validateConfig(config, base.snapshot) : []
    if (model === 'm1' && calibration.status === 'loading') e.push('The dataset calibration is still loading.')
    if (model === 'm1' && calibration.status === 'error') e.push('The dataset calibration failed to load; choose another model.')
    return e
  }, [config, base, model, calibration.status])
  const modelPhrase =
    model === 'm0'
      ? 'the zero-noise reference model (M0)'
      : model === 'm1'
        ? `the exploratory dataset model M1 (${level}, ${STIMULATION_LEVELS[level].mA} mA; inferred level coding)`
        : `the selected exploratory what-if spread (σ = ${sigma} px)`

  const clearRepairState = useCallback(() => {
    setRepair(EMPTY_REPAIR)
    setPreview(null)
    rollbackPatch('probe')
    rollbackPatch('after')
  }, [])

  const setSpecimenId = useCallback(
    (id: string) => {
      if (loop.current) return
      setSpecimenIdState(id)
      setRun(EMPTY_RUN(id))
      setRollbackInfo(null)
      clearRepairState()
    },
    [clearRepairState],
  )

  const setIntentWeight = useCallback(
    (id: string, w: number) => {
      setWeightsBySpecimen(m => ({ ...m, [specimenId]: { ...intentWeights, [id]: w } }))
    },
    [specimenId, intentWeights],
  )
  const resetIntent = useCallback(() => setWeightsBySpecimen(m => {
    const n = { ...m }
    delete n[specimenId]
    return n
  }), [specimenId])
  const setFocus = useCallback(
    (f: { intendedId: string; activatedId: string } | null) =>
      setFocusOverride(m => {
        const n = { ...m }
        if (f) n[specimenId] = f
        else delete n[specimenId]
        return n
      }),
    [specimenId],
  )

  // ------------------------------------------------------------ persistence
  const persistSessions = useCallback(
    (next: SessionRecord[]) => {
      const trimmed = next.slice(0, prefs.retention)
      setSessions(trimmed)
      if (!saveSessions(trimmed)) toast('warn', 'Browser storage is unavailable or full; the session list was not saved.')
    },
    [prefs.retention, toast],
  )

  const savePrefsApi = useCallback(
    (p: Prefs) => {
      setPrefsState(p)
      if (!savePrefs(p)) toast('warn', 'Browser storage is unavailable; preferences apply to this tab only.')
    },
    [toast],
  )

  // ------------------------------------------------------------ run loop
  const finishRun = useCallback(() => {
    const l = loop.current
    if (!l) return
    const result = finalizeResult(l.prepared, l.arrays)
    const summary = summarize(result, l.prepared.snapshot)
    const events = l.monitors.reduce((s, m) => s + m.count(), 0)
    l.monitors.forEach(m => m.detach())
    const durationMs = performance.now() - l.t0
    loop.current = null
    const sp = specimenById(specimenId)
    const hp = headlinePair(summary, focusOverride[specimenId] ?? sp.focus)
    const headline = hp ? headlineSentence(hp, modelPhrase) : null
    let sessionId: string | null = null
    if (prefs.autoSave && hp) {
      sessionId = nextSessionId()
      const rec: SessionRecord = {
        id: sessionId,
        createdAt: new Date().toISOString(),
        specimenId,
        specimenName: sp.name,
        modelLabel: result.sampler.label,
        config: result.config,
        snapshot: l.prepared.snapshot,
        snapshotHash: result.snapshotHash,
        resultHash: result.resultHash,
        headline: headline ?? '',
        focus: {
          intendedLabel: hp.intendedLabel,
          activatedLabel: hp.activatedLabel,
          k: hp.r.k,
          n: hp.r.n,
          rate: hp.r.rate,
          lower: hp.r.interval.lower,
          upper: hp.r.interval.upper,
        },
        totals: summary.totals,
        status: 'completed',
        notes: '',
        protocolId: protocols.find(
          p => p.specimenId === specimenId && p.seed === result.config.seed && p.trials === result.config.trials &&
            result.config.sampler.id === 'w1-whatif-isotropic' && p.sigma === result.config.sampler.sigmaCssPx,
        )?.id,
      }
      persistSessions([rec, ...sessions])
    }
    setRun({
      status: 'completed',
      done: l.prepared.config.trials,
      total: l.prepared.config.trials,
      arrays: l.arrays,
      result,
      summary,
      snapshot: l.prepared.snapshot,
      specimenId,
      error: null,
      inputEvents: events,
      durationMs,
      sessionId,
      headline,
      participant: null,
    })
    setRunVersion(v => v + 1)
    setAnnounce(`Run complete. ${headline ?? ''}`)
    if (result.config.sampler.id === 'm1-empirical' && hp) {
      void bootstrapRef.current(result, l.prepared.snapshot, summary, hp, sessionId)
    }
  }, [specimenId, focusOverride, modelPhrase, prefs.autoSave, persistSessions, sessions, protocols])

  // Participant bootstrap (M1): 200 replicates, same seed and trial indices, chunked so the UI stays live.
  const runParticipantBootstrap = useCallback(
    async (result: ExperimentResult, snap: LayoutSnapshot, summary: ResultSummary, hp: ReturnType<typeof headlinePair> & object, sessionId: string | null) => {
      const spec = result.config.sampler
      if (spec.id !== 'm1-empirical') return
      const cal = getCalibration(spec.calibrationHash)
      if (!cal) return
      const keys = [`${hp.intendedId}|${hp.activatedId}`, ...summary.pairs.filter(p => p.r.k > 0).slice(0, 8).map(p => `${p.intendedId}|${p.activatedId}`)]
      const pairKeys = [...new Set(keys)]
      const B = 200
      const samples = pairKeys.map(() => new Float64Array(B))
      const resultHash = result.resultHash
      setRun(r => (r.result?.resultHash === resultHash ? { ...r, participant: { status: 'computing', done: 0, total: B, intervals: {} } } : r))
      try {
        for (let b = 0; b < B; b++) {
          const subset = resampleParticipants(cal.participants.length, result.config.seed, b)
          const vals = bootstrapReplicate(result.config, snap, cal, spec.calibrationHash, spec.level, subset, pairKeys)
          vals.forEach((v, i) => (samples[i]![b] = v))
          if (b % 5 === 4) {
            setRun(r => (r.result?.resultHash === resultHash && r.participant ? { ...r, participant: { ...r.participant, done: b + 1 } } : r))
            await tick()
          }
        }
      } catch {
        setRun(r => (r.result?.resultHash === resultHash ? { ...r, participant: { status: 'error', done: 0, total: B, intervals: {} } } : r))
        return
      }
      const intervals: Record<string, BootstrapInterval> = {}
      pairKeys.forEach((k, i) => {
        const srt = samples[i]!.slice().sort()
        const q = (p: number) => srt[Math.min(B - 1, Math.max(0, Math.round(p * (B - 1))))]!
        intervals[k] = { lower: q(0.025), upper: q(0.975), confidence: 0.95, replicates: B, method: 'participant-bootstrap-percentile' }
      })
      const iv = intervals[`${hp.intendedId}|${hp.activatedId}`]!
      const phrase = `the exploratory dataset model M1 (${spec.level}, ${STIMULATION_LEVELS[spec.level].mA} mA; inferred level coding)`
      const headline = headlineSentence(hp, phrase, { lower: iv.lower, upper: iv.upper, label: 'participant interval' })
      setRun(r => (r.result?.resultHash === resultHash ? { ...r, headline, participant: { status: 'done', done: B, total: B, intervals } } : r))
      setAnnounce(headline)
      if (sessionId) {
        setSessions(prev => {
          const next = prev.map(x => (x.id === sessionId ? { ...x, headline, focus: { ...x.focus, pLower: iv.lower, pUpper: iv.upper } } : x))
          saveSessions(next)
          return next
        })
      }
    },
    [],
  )
  const bootstrapRef = useRef(runParticipantBootstrap)
  bootstrapRef.current = runParticipantBootstrap

  const finishRef = useRef(finishRun)
  finishRef.current = finishRun

  const step = useCallback(() => {
    const l = loop.current
    if (!l || l.paused || l.cancelled) return
    const N = l.prepared.config.trials
    const chunk = reducedMotion ? N : Math.max(50, Math.ceil(N / 40))
    const end = Math.min(N, l.done + chunk)
    runTrialRange(l.prepared, l.done, end, l.arrays)
    l.done = end
    setRun(r => ({ ...r, done: end }))
    setRunVersion(v => v + 1)
    if (end < N) {
      // Timers, not requestAnimationFrame: rAF stops in hidden tabs and the run must still finish.
      setTimeout(() => stepRef.current(), reducedMotion ? 0 : 16)
    } else finishRef.current()
  }, [reducedMotion])
  const stepRef = useRef(step)
  stepRef.current = step

  const startRun = useCallback(() => {
    if (loop.current) return
    const ex = refreshBase()
    if (!ex) {
      setRun(r => ({ ...r, status: 'error', error: 'The specimen is not rendered yet. Try again in a moment.' }))
      return
    }
    let cfg = config
    if (prefs.seedPolicy === 'new') {
      const s = randomSeed()
      setSeed(s)
      cfg = { ...config, seed: s }
    }
    const errs = validateConfig(cfg, ex.snapshot)
    if (errs.length) {
      setRun({ ...EMPTY_RUN(specimenId), status: 'error', error: 'Invalid configuration: ' + errs.join(' ') })
      return
    }
    let prepared: PreparedExperiment
    try {
      prepared = prepareExperiment(cfg, ex.snapshot, samplerFromSpec(cfg.sampler))
    } catch (e) {
      setRun({ ...EMPTY_RUN(specimenId), status: 'error', error: String((e as Error).message) })
      return
    }
    clearRepairState()
    setRollbackInfo(null)
    // Monitor every mounted specimen instance (visible and hidden) for the whole run.
    const monitors = [...roots.current.values()].map(attachInputMonitor)
    const arrays = allocateArrays(cfg.trials)
    loop.current = { prepared, arrays, done: 0, paused: false, cancelled: false, t0: performance.now(), monitors }
    setRun({ ...EMPTY_RUN(specimenId), status: 'running', total: cfg.trials, arrays, snapshot: ex.snapshot })
    setAnnounce('Run started.')
    setTimeout(() => stepRef.current(), 0)
  }, [refreshBase, config, prefs.seedPolicy, specimenId, clearRepairState, reducedMotion])

  const pauseRun = useCallback(() => {
    if (!loop.current) return
    loop.current.paused = true
    setRun(r => ({ ...r, status: 'paused' }))
    setAnnounce('Run paused.')
  }, [])
  const resumeRun = useCallback(() => {
    if (!loop.current) return
    loop.current.paused = false
    setRun(r => ({ ...r, status: 'running' }))
    setTimeout(() => stepRef.current(), 0)
  }, [])
  const cancelRun = useCallback(() => {
    const l = loop.current
    if (!l) return
    l.cancelled = true
    l.monitors.forEach(m => m.detach())
    loop.current = null
    setRun(r => ({ ...EMPTY_RUN(specimenId), status: 'cancelled', done: r.done, total: r.total }))
    setRunVersion(v => v + 1)
    setAnnounce('Run cancelled. No results were reported.')
  }, [specimenId])

  // ------------------------------------------------------------ repair
  const proposeRepairs = useCallback(async () => {
    if (!run.result || !run.snapshot) return
    const probe = roots.current.get('probe')
    if (!probe) {
      setRepair({ ...EMPTY_REPAIR, status: 'error', message: 'Probe specimen not mounted.' })
      return
    }
    const sp = specimenById(specimenId)
    const before = run.result
    const baseSnap = run.snapshot
    const sampler = samplerFromSpec(before.config.sampler)
    const cands = generateCandidates(sp.surfaces)
    const evals: CandidateView[] = []
    const skipped: { title: string; reason: string }[] = []
    setRepair({ ...EMPTY_REPAIR, status: 'searching', total: cands.length })
    for (let i = 0; i < cands.length; i++) {
      await tick()
      const c = cands[i]!
      try {
        applyPatch('probe', c)
      } catch (e) {
        skipped.push({ title: c.title, reason: String((e as Error).message) })
        continue
      }
      flushLayout(probe)
      const ex = extractSnapshot(probe, { checkOcclusion: false })
      const change = geometricChange(baseSnap, ex.snapshot)
      if (change.noEffect) {
        skipped.push({ title: c.title, reason: 'This change did not move any control.' })
      } else if (change.controlSetChanged) {
        skipped.push({ title: c.title, reason: 'Controls were added or removed; comparison is not paired.' })
      } else {
        const after = runExperiment(before.config, ex.snapshot, sampler)
        const cmp = comparePair(before, after, focus.intendedId, focus.activatedId, { resamples: 400 })
        const w = wilsonInterval(cmp.kAfter, cmp.nAfter)
        evals.push({
          patch: c,
          change,
          rateBefore: cmp.rateBefore,
          rateAfter: cmp.rateAfter,
          afterUpper: w.upper,
          pairedUpper: cmp.interval.upper,
          pairedLower: cmp.interval.lower,
          paired: cmp.paired,
          afterSnapshot: ex.snapshot,
          comparison: cmp,
        })
      }
      setRepair(r => ({ ...r, progress: i + 1 }))
    }
    // Restore the probe to the current preview state.
    if (preview) applyPatch('probe', preview.patch)
    else rollbackPatch('probe')
    const { ranked, sufficient } = rankCandidates(evals, prefs.repairThresholdPct / 100)
    setRepair({
      status: 'ready',
      progress: cands.length,
      total: cands.length,
      candidates: ranked as CandidateView[],
      sufficient,
      evaluated: evals.length,
      skipped,
      message: ranked.length === 0 ? 'No allow-listed candidate reduced this pair with an interval excluding zero.' : null,
    })
  }, [run.result, run.snapshot, specimenId, focus, preview, prefs.repairThresholdPct])

  const applyPreview = useCallback(
    async (patch: Patch) => {
      if (!run.result || !run.snapshot) return
      const probe = roots.current.get('probe')
      if (!probe) return
      let css: string
      try {
        css = applyPatch('probe', patch)
      } catch (e) {
        toast('danger', 'Patch rejected: ' + String((e as Error).message))
        return
      }
      flushLayout(probe)
      await tick()
      const ex = extractSnapshot(probe, { checkOcclusion: false })
      const change = geometricChange(run.snapshot, ex.snapshot)
      const after = runExperiment(run.result.config, ex.snapshot, samplerFromSpec(run.result.config.sampler))
      const cmp = comparePair(run.result, after, focus.intendedId, focus.activatedId, { resamples: 2000 })
      setPreview({ patch, css, afterSnapshot: ex.snapshot, afterResult: after, afterSummary: summarize(after, ex.snapshot), comparison: cmp, change })
      setRollbackInfo(null)
      if (change.noEffect) toast('warn', 'This change did not move any control.')
      if (!cmp.paired) toast('warn', cmp.notPairedReason ?? 'Comparison is not paired.')
    },
    [run.result, run.snapshot, focus, toast],
  )

  const rollback = useCallback(() => {
    rollbackPatch('after')
    rollbackPatch('probe')
    const probe = roots.current.get('probe')
    const baselineHash = run.snapshot?.id ?? base?.snapshot.id ?? ''
    let restoredHash = ''
    const after = roots.current.get('after') ?? probe
    if (after) {
      flushLayout(after)
      restoredHash = extractSnapshot(after, { checkOcclusion: false }).snapshot.id
    }
    const verified = restoredHash === baselineHash && baselineHash !== ''
    setPreview(null)
    setRollbackInfo({ verified, baselineHash, restoredHash, at: new Date().toISOString() })
    toast(verified ? 'ok' : 'danger', verified ? 'Rolled back. Geometry hash matches the baseline.' : 'Rollback check failed: geometry hash differs from the baseline.')
  }, [run.snapshot, base, toast])

  // ------------------------------------------------------------ evidence
  const exportEvidence = useCallback(() => {
    if (!run.result || !run.snapshot || !run.summary) return
    const sp = specimenById(specimenId)
    const file = buildEvidence({
      specimen: { id: sp.id, label: sp.name },
      snapshot: run.snapshot,
      result: run.result,
      headline: run.headline ?? '',
      pairs: run.summary.pairs.filter(p => p.r.k > 0).map(p => ({ intended: p.intendedId, activated: p.activatedId, k: p.r.k, n: p.r.n })),
      createdAt: new Date().toISOString(),
      comparison: preview
        ? {
            patchCss: preview.css,
            afterSnapshot: preview.afterSnapshot,
            afterSnapshotHash: preview.afterSnapshot.id,
            afterResultHash: preview.afterResult.resultHash,
            summary:
              `${preview.comparison.paired ? 'Paired' : 'NOT paired'}: ${(preview.comparison.rateBefore * 100).toFixed(2)}% → ${(preview.comparison.rateAfter * 100).toFixed(2)}%, ` +
              `difference ${(preview.comparison.difference * 100).toFixed(2)} pp (95% ${(preview.comparison.interval.lower * 100).toFixed(2)} to ${(preview.comparison.interval.upper * 100).toFixed(2)} pp, ${preview.comparison.interval.method}).`,
          }
        : undefined,
    })
    const text = serializeEvidence(file)
    downloadText(`tremor-lab-evidence-${run.sessionId ?? run.result.resultHash.slice(0, 8)}.json`, text)
    toast('ok', `Evidence exported (result hash ${run.result.resultHash.slice(0, 12)}…).`)
  }, [run, specimenId, preview, toast])

  const exportCsv = useCallback(() => {
    if (!run.result || !run.arrays) return
    const ids = run.result.targetIds
    const lines = ['trial,intended,activated,outcome' + (prefs.exportEndpoints ? ',endpoint_x_css_px,endpoint_y_css_px' : '')]
    const a = run.arrays
    for (let i = 0; i < a.intended.length; i++) {
      const o = a.outcome[i] === OUTCOME_HIT ? 'hit' : a.outcome[i] === OUTCOME_WRONG ? 'wrong-target' : 'miss'
      lines.push(`${i},${ids[a.intended[i]!]},${a.activated[i]! >= 0 ? ids[a.activated[i]!] : ''},${o}` + (prefs.exportEndpoints ? `,${a.ex[i]},${a.ey[i]}` : ''))
    }
    downloadText(`tremor-lab-trials-${run.sessionId ?? run.result.resultHash.slice(0, 8)}.csv`, lines.join('\n'), 'text/csv')
  }, [run, prefs.exportEndpoints])

  const importEvidence = useCallback((text: string) => {
    const p = parseEvidence(text)
    if (!p.ok) return { error: p.errors }
    const rep = replayEvidence(p.file)
    setLastReplay(rep)
    return rep
  }, [])

  // ------------------------------------------------------------ sessions
  const deleteSession = useCallback((id: string) => persistSessions(sessions.filter(s => s.id !== id)), [sessions, persistSessions])
  const clearSessions = useCallback(() => persistSessions([]), [persistSessions])
  const updateSessionNotes = useCallback(
    (id: string, notes: string) => persistSessions(sessions.map(s => (s.id === id ? { ...s, notes: notes.slice(0, 500) } : s))),
    [sessions, persistSessions],
  )
  const replaySession = useCallback(
    (id: string): ReplayReport | null => {
      const s = sessions.find(x => x.id === id)
      if (!s) return null
      let match = false
      let recomputed: string | null = null
      const differences: string[] = []
      try {
        const r = runExperiment(s.config, s.snapshot, samplerFromSpec(s.config.sampler))
        recomputed = r.resultHash
        match = r.resultHash === s.resultHash
        if (!match) differences.push('resultHash differs')
      } catch (e) {
        differences.push(String((e as Error).message))
      }
      const rep: ReplayReport = { match, expectedResultHash: s.resultHash, recomputedResultHash: recomputed, snapshotHashMatches: s.snapshot.id === s.snapshotHash, versionNote: null, differences, result: null }
      persistSessions(sessions.map(x => (x.id === id ? { ...x, status: match ? 'replay-verified' : 'replay-mismatch', verifiedAt: new Date().toISOString() } : x)))
      return rep
    },
    [sessions, persistSessions],
  )
  const openSession = useCallback(
    (id: string) => {
      const s = sessions.find(x => x.id === id)
      if (!s || loop.current) return
      setSpecimenIdState(s.specimenId)
      setRun(EMPTY_RUN(s.specimenId))
      clearRepairState()
      setSeed(s.config.seed)
      setTrials(s.config.trials)
      if (s.config.sampler.id === 'm1-empirical') {
        setModel('m1')
        setLevel(s.config.sampler.level)
      } else if (s.config.sampler.id === 'w1-whatif-isotropic') {
        setModel('w1')
        setSigma(s.config.sampler.sigmaCssPx)
      } else setModel('m0')
      setWeightsBySpecimen(m => ({ ...m, [s.specimenId]: { ...s.config.intentWeights } }))
      navigate('experiment')
      setTimeout(() => {
        const ex = refreshBase()
        if (ex && ex.snapshot.id !== s.snapshotHash) toast('warn', 'The live specimen geometry differs from this session’s stored snapshot; a rerun will not reproduce its hash. Use Replay for an exact check.')
        else toast('info', `Loaded ${s.id} into the bench. Press Run to recompute it.`)
      }, 60)
    },
    [sessions, clearRepairState, refreshBase, toast],
  )
  const exportSession = useCallback(
    (id: string) => {
      const s = sessions.find(x => x.id === id)
      if (!s) return
      const r = runExperiment(s.config, s.snapshot, samplerFromSpec(s.config.sampler))
      const file = buildEvidence({ specimen: { id: s.specimenId, label: s.specimenName }, snapshot: s.snapshot, result: r, headline: s.headline, pairs: [], createdAt: s.createdAt })
      downloadText(`tremor-lab-evidence-${s.id}.json`, serializeEvidence(file))
    },
    [sessions],
  )

  // ------------------------------------------------------------ protocols
  const persistProtocols = useCallback((next: ProtocolRecord[]) => {
    setProtocols(next)
    saveUserProtocols(next)
  }, [])
  const loadProtocol = useCallback(
    (id: string) => {
      const p = protocols.find(x => x.id === id)
      if (!p || loop.current) return
      setSpecimenIdState(p.specimenId)
      setRun(EMPTY_RUN(p.specimenId))
      clearRepairState()
      setModel('w1')
      setSigma(p.sigma)
      setTrials(p.trials)
      setSeed(p.seed)
      navigate('experiment')
      toast('info', `Protocol “${p.name}” loaded. Press Run experiment.`)
    },
    [protocols, clearRepairState, toast],
  )
  const saveProtocol = useCallback(
    (name: string, notes: string) => {
      const n = protocols.filter(p => !p.builtIn).length + 1
      const rec: ProtocolRecord = {
        id: `U-${String(n).padStart(3, '0')}-${Date.now().toString(36)}`,
        name: name.slice(0, 80) || 'Untitled protocol',
        version: 1,
        specimenId,
        sigma,
        trials,
        seed,
        notes: notes.slice(0, 300),
        createdAt: new Date().toISOString(),
        builtIn: false,
      }
      persistProtocols([...protocols, rec])
      toast('ok', `Saved protocol “${rec.name}”.`)
    },
    [protocols, specimenId, sigma, trials, seed, persistProtocols, toast],
  )
  const duplicateProtocol = useCallback(
    (id: string) => {
      const p = protocols.find(x => x.id === id)
      if (!p) return
      persistProtocols([...protocols, { ...p, id: `U-${Date.now().toString(36)}`, name: `${p.name} (copy)`, builtIn: false, version: 1, createdAt: new Date().toISOString() }])
    },
    [protocols, persistProtocols],
  )
  const deleteProtocol = useCallback((id: string) => persistProtocols(protocols.filter(p => p.id !== id || p.builtIn)), [protocols, persistProtocols])
  const renameProtocol = useCallback(
    (id: string, name: string) => persistProtocols(protocols.map(p => (p.id === id && !p.builtIn ? { ...p, name: name.slice(0, 80), version: p.version + 1 } : p))),
    [protocols, persistProtocols],
  )

  // ------------------------------------------------------------ self-test
  const runSelfTest = useCallback(async () => {
    const steps: SelfTest[] = [
      { step: 'Loading bundled fonts', status: 'pending', detail: '' },
      { step: 'Philox4x32-10 known-answer test', status: 'pending', detail: '' },
      { step: 'SHA-256 known-answer test', status: 'pending', detail: '' },
      { step: 'Reading local preferences and sessions', status: 'pending', detail: '' },
      { step: 'Measuring specimen geometry', status: 'pending', detail: '' },
      { step: 'Checking calibration data', status: 'pending', detail: '' },
    ]
    const set = (i: number, status: SelfTest['status'], detail: string) => {
      steps[i] = { ...steps[i]!, status, detail }
      setSelfTest([...steps])
    }
    setSelfTest([...steps])
    try {
      await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))])
      set(0, 'ok', `${document.fonts ? document.fonts.size : 0} font faces registered`)
    } catch {
      set(0, 'warn', 'Font loading API unavailable')
    }
    await tick()
    const kat = philox4x32([0, 0, 0, 0], [0, 0]).map(x => x.toString(16).padStart(8, '0')).join(' ')
    const philoxOk = kat === '6627e8d5 e169c58d bc57ac4c 9b00dbd8'
    set(1, philoxOk ? 'ok' : 'fail', philoxOk ? 'matches Random123 vector' : `unexpected ${kat}`)
    await tick()
    const shaOk = sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    set(2, shaOk ? 'ok' : 'fail', shaOk ? 'matches FIPS 180-4 vector' : 'mismatch')
    await tick()
    let storageOk = true
    try {
      localStorage.setItem('tremorlab.probe', '1')
      localStorage.removeItem('tremorlab.probe')
    } catch {
      storageOk = false
    }
    set(3, storageOk ? 'ok' : 'warn', storageOk ? `${loadSessions().length} saved sessions` : 'storage unavailable — nothing will persist')
    await tick()
    const ex = refreshBase()
    set(4, ex ? 'ok' : 'warn', ex ? `${ex.snapshot.targets.length} controls · ${ex.snapshot.id.slice(0, 10)}…` : 'specimen not mounted')
    await tick()
    const c = await calLoad.current!
    if (c.status === 'ready') set(5, 'warn', `Calibration ${c.hash!.slice(0, 10)}… loaded (${c.participants} participants). Level coding inferred: logged deviation.`)
    else set(5, 'fail', 'Calibration failed to load: dataset model unavailable; what-if mode only.')
    return philoxOk && shaOk
  }, [refreshBase])

  const resetAllData = useCallback(() => {
    clearAllLocalData()
    setSessions([])
    setProtocols(loadProtocols())
    setPrefsState(DEFAULT_PREFS)
    toast('ok', 'All local Tremor Lab data was deleted from this browser.')
  }, [toast])

  const inertPress = useCallback((label: string) => toast('info', `You pressed “${label}”. Specimen controls are inert: nothing happened.`), [toast])

  const api: LabApi = {
    prefs,
    savePrefs: savePrefsApi,
    reducedMotion,
    specimenId,
    setSpecimenId,
    model,
    setModel: m => {
      setModel(m)
    },
    level,
    setLevel,
    calibration,
    sigma,
    setSigma,
    trials,
    setTrials,
    seed,
    setSeed,
    intentWeights,
    setIntentWeight,
    resetIntent,
    config,
    configErrors,
    focus,
    setFocus,
    base,
    refreshBase,
    registerRoot,
    getRoot,
    run,
    runVersion,
    startRun,
    pauseRun,
    resumeRun,
    cancelRun,
    repair,
    proposeRepairs,
    preview,
    applyPreview,
    rollback,
    rollbackInfo,
    exportEvidence,
    exportCsv,
    importEvidence,
    lastReplay,
    clearReplay: () => setLastReplay(null),
    sessions,
    deleteSession,
    replaySession,
    openSession,
    exportSession,
    updateSessionNotes,
    clearSessions,
    protocols,
    loadProtocol,
    saveProtocol,
    duplicateProtocol,
    deleteProtocol,
    renameProtocol,
    toasts,
    toast,
    dismissToast,
    announce,
    selfTest,
    runSelfTest,
    resetAllData,
    inertPress,
    modelPhrase,
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export { patchToCss }
