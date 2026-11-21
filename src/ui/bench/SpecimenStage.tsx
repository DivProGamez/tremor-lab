/**
 * SpecimenStage (Opus): renders a REAL specimen instance and, above it, a
 * pointer-events:none Canvas overlay of computed endpoints. Every mark drawn
 * in "endpoints" / "density" / "confusion" modes comes from engine trial
 * arrays; σ rings are labelled as the what-if model parameter, not results.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { specimenById } from '../specimens/registry.js'
import { useLab } from '../state/LabContext.js'
import { OUTCOME_HIT, OUTCOME_MISS, OUTCOME_WRONG, shapeBounds, type LayoutSnapshot, type TrialArrays } from '../../engine/index.js'
import { extractSnapshot } from '../../dom/extract.js'

export type OverlayMode = 'targets' | 'endpoints' | 'density' | 'confusion'

export const PAD = 56

export interface StageData {
  arrays: TrialArrays | null
  count: number
  targetIds: readonly string[]
  snapshot: LayoutSnapshot | null
}

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

export function SpecimenStage(props: {
  instance: string
  specimenId?: string
  mode: OverlayMode
  data: StageData
  sigma?: number | null
  showSigma?: boolean
  highlightId?: string | null
  focus?: { intendedId: string; activatedId: string }
  showBounds?: boolean
  onSnapshot?: (s: LayoutSnapshot) => void
  ariaLabel?: string
  compact?: boolean
}) {
  const lab = useLab()
  // Smaller margin on phones so the specimen stays in view (the specimen itself is never scaled).
  const pad = typeof window !== 'undefined' && window.innerWidth < 600 ? 14 : PAD
  const spec = specimenById(props.specimenId ?? lab.specimenId)
  const rootHost = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [own, setOwn] = useState<LayoutSnapshot | null>(null)
  const [size, setSize] = useState({ w: 320, h: 300 })
  const { registerRoot, inertPress } = lab

  useLayoutEffect(() => {
    const root = rootHost.current?.querySelector<HTMLElement>('[data-specimen-root]') ?? null
    registerRoot(props.instance, root)
    if (root) {
      const ex = extractSnapshot(root, { checkOcclusion: false })
      setOwn(ex.snapshot)
      setSize({ w: ex.rootWidth, h: ex.rootHeight })
      props.onSnapshot?.(ex.snapshot)
    }
    return () => registerRoot(props.instance, null)
    // intentionally runs once / on the listed keys only
  }, [props.instance, spec.id, registerRoot])

  const snap = props.data.snapshot ?? own
  const W = size.w + pad * 2
  const H = size.h + pad * 2

  // Draw overlay
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(W * dpr)
    c.height = Math.round(H * dpr)
    const g = c.getContext('2d')
    if (!g) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    const hit = cssVar('--hit', '#29d9f7')
    const wrong = cssVar('--wrong', '#ff9060')
    const miss = cssVar('--miss', '#9ca9b9')
    const violet = cssVar('--violet', '#a36cff')
    const accent = cssVar('--accent', '#16e0dd')
    const { arrays, count, targetIds } = props.data
    const ox = pad
    const oy = pad

    if (snap && (props.mode === 'targets' || props.showBounds)) {
      g.save()
      g.setLineDash([4, 4])
      g.lineWidth = 1
      for (const t of snap.targets) {
        const b = shapeBounds(t.shape)
        g.strokeStyle = t.id === props.highlightId ? accent : t.consequenceTag === 'destructive' ? wrong : 'rgba(41,217,247,0.55)'
        g.strokeRect(ox + b.x - 0.5, oy + b.y - 0.5, b.w + 1, b.h + 1)
        // crosshair at the aim point (A2: visual centre)
        const cx = ox + b.x + b.w / 2
        const cy = oy + b.y + b.h / 2
        g.setLineDash([])
        g.strokeStyle = 'rgba(242,248,255,0.55)'
        g.beginPath()
        g.moveTo(cx - 6, cy)
        g.lineTo(cx + 6, cy)
        g.moveTo(cx, cy - 6)
        g.lineTo(cx, cy + 6)
        g.stroke()
        g.setLineDash([4, 4])
      }
      g.restore()
    }

    if (snap && props.showSigma && props.sigma && props.mode !== 'confusion') {
      g.save()
      g.strokeStyle = violet
      g.globalAlpha = 0.5
      g.setLineDash([2, 4])
      const tg = snap.targets.find(t => t.id === (props.highlightId ?? props.focus?.intendedId)) ?? snap.targets[0]
      if (tg) {
        const b = shapeBounds(tg.shape)
        for (const k of [1, 2]) {
          g.beginPath()
          g.arc(ox + b.x + b.w / 2, oy + b.y + b.h / 2, props.sigma * k, 0, Math.PI * 2)
          g.stroke()
        }
      }
      g.restore()
    }

    if (!arrays || count === 0) return

    if (props.mode === 'endpoints' || props.mode === 'targets') {
      const n = Math.min(count, arrays.ex.length)
      const alpha = n > 8000 ? 0.35 : n > 3000 ? 0.5 : 0.7
      g.save()
      g.globalAlpha = alpha
      g.fillStyle = hit
      g.beginPath()
      for (let i = 0; i < n; i++) {
        if (arrays.outcome[i] !== OUTCOME_HIT) continue
        const x = ox + arrays.ex[i]!
        const y = oy + arrays.ey[i]!
        g.moveTo(x + 1.5, y)
        g.arc(x, y, 1.5, 0, Math.PI * 2)
      }
      g.fill()
      g.globalAlpha = Math.min(1, alpha + 0.25)
      g.strokeStyle = miss
      g.lineWidth = 1
      g.beginPath()
      for (let i = 0; i < n; i++) {
        if (arrays.outcome[i] !== OUTCOME_MISS) continue
        const x = ox + arrays.ex[i]!
        const y = oy + arrays.ey[i]!
        g.moveTo(x + 2.3, y)
        g.arc(x, y, 2.3, 0, Math.PI * 2)
      }
      g.stroke()
      g.globalAlpha = 1
      g.strokeStyle = wrong
      g.lineWidth = 1.8
      g.beginPath()
      for (let i = 0; i < n; i++) {
        if (arrays.outcome[i] !== OUTCOME_WRONG) continue
        const x = ox + arrays.ex[i]!
        const y = oy + arrays.ey[i]!
        g.moveTo(x - 3, y - 3)
        g.lineTo(x + 3, y + 3)
        g.moveTo(x + 3, y - 3)
        g.lineTo(x - 3, y + 3)
      }
      g.stroke()
      g.restore()
    } else if (props.mode === 'density') {
      const cell = 4
      const cols = Math.ceil(W / cell)
      const rows = Math.ceil(H / cell)
      const bins = new Uint32Array(cols * rows)
      let max = 0
      const n = Math.min(count, arrays.ex.length)
      for (let i = 0; i < n; i++) {
        const cx = Math.floor((ox + arrays.ex[i]!) / cell)
        const cy = Math.floor((oy + arrays.ey[i]!) / cell)
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue
        const v = ++bins[cy * cols + cx]!
        if (v > max) max = v
      }
      const ramp = (t: number) => {
        // cyan → violet → magenta → orange
        const stops = [
          [41, 217, 247],
          [163, 108, 255],
          [255, 79, 216],
          [255, 144, 96],
        ]
        const p = Math.min(0.999, t) * (stops.length - 1)
        const i = Math.floor(p)
        const f = p - i
        const a = stops[i]!
        const b = stops[i + 1]!
        return `rgb(${Math.round(a[0]! + (b[0]! - a[0]!) * f)},${Math.round(a[1]! + (b[1]! - a[1]!) * f)},${Math.round(a[2]! + (b[2]! - a[2]!) * f)})`
      }
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const v = bins[y * cols + x]!
          if (!v) continue
          const t = Math.sqrt(v / max)
          g.globalAlpha = 0.25 + 0.7 * t
          g.fillStyle = ramp(t)
          g.fillRect(x * cell, y * cell, cell, cell)
        }
      g.globalAlpha = 1
    } else if (props.mode === 'confusion' && snap) {
      const centers = new Map(snap.targets.map(t => {
        const b = shapeBounds(t.shape)
        return [t.id, { x: ox + b.x + b.w / 2, y: oy + b.y + b.h / 2 }]
      }))
      const m = targetIds.length
      const counts = new Map<string, number>()
      const totals = new Array<number>(m).fill(0)
      const n = Math.min(count, arrays.intended.length)
      for (let i = 0; i < n; i++) {
        const a = arrays.intended[i]!
        totals[a]!++
        const b = arrays.activated[i]!
        if (b >= 0 && b !== a) counts.set(`${a}|${b}`, (counts.get(`${a}|${b}`) ?? 0) + 1)
      }
      g.save()
      g.font = '600 11px "JetBrains Mono", monospace'
      for (const [key, k] of counts) {
        const [a, b] = key.split('|').map(Number)
        const pa = centers.get(targetIds[a!]!)
        const pb = centers.get(targetIds[b!]!)
        if (!pa || !pb) continue
        const rate = k / (totals[a!] || 1)
        const dx = pb.x - pa.x
        const dy = pb.y - pa.y
        const len = Math.hypot(dx, dy) || 1
        const nx = -dy / len
        const ny = dx / len
        const off = 5
        const sx = pa.x + nx * off
        const sy = pa.y + ny * off
        const ex = pb.x + nx * off - (dx / len) * 10
        const ey = pb.y + ny * off - (dy / len) * 10
        g.strokeStyle = wrong
        g.fillStyle = wrong
        g.globalAlpha = 0.9
        g.lineWidth = 1 + Math.min(7, rate * 120)
        g.beginPath()
        g.moveTo(sx, sy)
        g.lineTo(ex, ey)
        g.stroke()
        g.beginPath()
        g.moveTo(ex + (dx / len) * 8, ey + (dy / len) * 8)
        g.lineTo(ex + nx * 6, ey + ny * 6)
        g.lineTo(ex - nx * 6, ey - ny * 6)
        g.closePath()
        g.fill()
        const label = `${(rate * 100).toFixed(1)}%`
        const lx = (sx + ex) / 2 + nx * 10
        const ly = (sy + ey) / 2 + ny * 10
        g.globalAlpha = 1
        g.fillStyle = 'rgba(4,17,29,0.85)'
        const tw = g.measureText(label).width
        g.fillRect(lx - tw / 2 - 4, ly - 9, tw + 8, 16)
        g.fillStyle = '#ffd9c7'
        g.fillText(label, lx - tw / 2, ly + 3)
      }
      g.restore()
    }
  }, [props.data, props.mode, snap, W, H, props.highlightId, props.sigma, props.showSigma, props.showBounds, props.focus, lab.runVersion, lab.prefs.theme])

  // Gap annotation between the focus pair (measured from the snapshot).
  const gapNote = useMemo(() => {
    if (!snap || !props.focus) return null
    const a = snap.targets.find(t => t.id === props.focus!.intendedId)
    const b = snap.targets.find(t => t.id === props.focus!.activatedId)
    if (!a || !b) return null
    const A = shapeBounds(a.shape)
    const B = shapeBounds(b.shape)
    const vGap = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h))
    const hGap = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w))
    if (vGap >= 0 && vGap >= hGap) {
      const top = Math.min(A.y + A.h, B.y + B.h)
      const x = Math.max(A.x, B.x) + Math.min(A.w, B.w) * 0.82
      return { x1: x, y1: top, x2: x, y2: top + vGap, label: `${vGap.toFixed(0)} px gap`, vertical: true }
    }
    if (hGap >= 0) {
      const left = Math.min(A.x + A.w, B.x + B.w)
      const y = Math.max(A.y, B.y) - 8
      return { x1: left, y1: y, x2: left + hGap, y2: y, label: `${hGap.toFixed(0)} px gap`, vertical: false }
    }
    return null
  }, [snap, props.focus])

  const Comp = spec.Component
  return (
    <div className="stage-scroll">
      <div className="stage" style={{ width: W, height: H }}>
        <div className="stage-specimen" ref={rootHost} style={{ left: pad, top: pad }}>
          <Comp instance={props.instance} onInert={inertPress} />
        </div>
        <canvas ref={canvas} className="stage-canvas" style={{ width: W, height: H }} aria-hidden="true" />
        {gapNote && (
          <svg className="stage-annot" width={W} height={H} aria-hidden="true">
            <g stroke="var(--accent)" strokeWidth="1" fill="none">
              <line x1={pad + gapNote.x1} y1={pad + gapNote.y1} x2={pad + gapNote.x2} y2={pad + gapNote.y2} />
              {gapNote.vertical ? (
                <>
                  <line x1={pad + gapNote.x1 - 5} y1={pad + gapNote.y1} x2={pad + gapNote.x1 + 5} y2={pad + gapNote.y1} />
                  <line x1={pad + gapNote.x2 - 5} y1={pad + gapNote.y2} x2={pad + gapNote.x2 + 5} y2={pad + gapNote.y2} />
                </>
              ) : (
                <>
                  <line x1={pad + gapNote.x1} y1={pad + gapNote.y1 - 5} x2={pad + gapNote.x1} y2={pad + gapNote.y1 + 5} />
                  <line x1={pad + gapNote.x2} y1={pad + gapNote.y2 - 5} x2={pad + gapNote.x2} y2={pad + gapNote.y2 + 5} />
                </>
              )}
            </g>
            <text
              x={pad + (gapNote.vertical ? gapNote.x1 + 10 : (gapNote.x1 + gapNote.x2) / 2)}
              y={pad + (gapNote.vertical ? (gapNote.y1 + gapNote.y2) / 2 + 4 : gapNote.y1 - 8)}
              textAnchor={gapNote.vertical ? 'start' : 'middle'}
              className="annot-text"
            >
              {gapNote.label}
            </text>
          </svg>
        )}
        <div className="stage-scale" aria-hidden="true">
          <span className="bar" style={{ width: 50 }} />
          <span>50 px ≈ 7.9 mm at 160 dp/in (A1)</span>
        </div>
      </div>
    </div>
  )
}

/** Hidden, always-mounted specimen instances used for measurement (base, probe). */
export function ProbeHost() {
  const lab = useLab()
  const spec = specimenById(lab.specimenId)
  const host = useRef<HTMLDivElement>(null)
  const { registerRoot, refreshBase } = lab
  useLayoutEffect(() => {
    const roots = host.current?.querySelectorAll<HTMLElement>('[data-specimen-root]')
    roots?.forEach(r => registerRoot(r.dataset['specimenInstance']!, r))
    refreshBase()
    return () => {
      registerRoot('base', null)
      registerRoot('probe', null)
    }
  }, [spec.id, registerRoot, refreshBase])
  const Comp = spec.Component
  return (
    <div ref={host} className="probe-host" data-probe-host="true" aria-hidden="true" {...({ inert: '' } as Record<string, string>)}>
      <div className="probe-slot">
        <Comp instance="base" />
      </div>
      <div className="probe-slot">
        <Comp instance="probe" />
      </div>
    </div>
  )
}
