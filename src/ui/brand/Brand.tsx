/**
 * Tremor Lab brand (Opus): original vector mark — concentric touch rings over a
 * line-drawn pointing hand, with a short signal-wave glyph — plus the wordmark
 * ("Tremor" near-white, "Lab" cyan). No raster crops from the references.
 *
 * HeroArt is DECORATIVE ONLY (aria-hidden). Its particles are soft glows in
 * violet/magenta, never the hit/wrong/miss marker shapes, and it carries no data.
 */

import { useId } from 'react'

export function LogoMark({ size = 56, animated = false }: { size?: number; animated?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 96 78" aria-hidden="true" focusable="false" className={animated ? 'logo-anim' : undefined}>
      <defs>
        <linearGradient id={`lg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2ff5ec" />
          <stop offset="0.6" stopColor="#29d9f7" />
          <stop offset="1" stopColor="#a36cff" />
        </linearGradient>
        <filter id={`gl-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g fill="none" stroke={`url(#lg-${id})`} strokeLinecap="round" strokeLinejoin="round" filter={`url(#gl-${id})`}>
        {/* touch rings, open at the bottom */}
        <path className="ring r3" d="M10 34 A26 26 0 0 1 62 34" strokeWidth="3.4" />
        <path className="ring r2" d="M18 34 A18 18 0 0 1 54 34" strokeWidth="3.4" />
        <path className="ring r1" d="M26 35 A10 10 0 0 1 46 35" strokeWidth="3.4" />
        {/* pointing hand */}
        <path
          d="M33 64 L33 30 a3.6 3.6 0 0 1 7.2 0 L40.2 46 M40.2 44 a3.4 3.4 0 0 1 6.8 0 L47 48 M47 46 a3.3 3.3 0 0 1 6.6 0 L53.6 50 M53.6 49 a3.2 3.2 0 0 1 6.4 0 L60 58 C60 68 54 74 46 74 L42 74 C37 74 34 71 31 67 L24.5 57.5 a3.6 3.6 0 0 1 5.6 -4.4 L33 57"
          strokeWidth="3.2"
        />
        {/* signal wave */}
        <path d="M62 48 L68 48 L71 40 L75 58 L79 34 L83 52 L86 46 L93 46" strokeWidth="3" />
      </g>
    </svg>
  )
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <span className="wordmark brand-word" style={{ fontSize: size }}>
      <span className="w1">Tremor</span> <span className="w2">Lab</span>
    </span>
  )
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`lockup${compact ? ' compact' : ''}`}>
      <LogoMark size={compact ? 40 : 58} />
      <Wordmark size={compact ? 22 : 29} />
    </span>
  )
}

export function Waveform({ width = 150, height = 40, className }: { width?: number; height?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={width} height={height} viewBox="0 0 150 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`wf-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#16e0dd" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#29d9f7" />
          <stop offset="1" stopColor="#a36cff" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <path
        d="M0 24 C14 24 18 24 26 24 C34 24 36 10 44 10 C52 10 52 34 60 34 C66 34 68 4 76 4 C84 4 84 30 92 30 C100 30 102 18 110 18 C118 18 122 24 150 24"
        fill="none"
        stroke={`url(#wf-${id})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Deterministic decorative particle positions (no randomness, no data). */
function decoParticles(n: number, w: number, h: number, salt: number) {
  const out: { x: number; y: number; r: number; o: number; c: number }[] = []
  let s = 2463534242 ^ salt
  for (let i = 0; i < n; i++) {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    const a = (s % 10000) / 10000
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    const b = (s % 10000) / 10000
    out.push({ x: a * w, y: b * h * (0.3 + a * 0.7), r: 0.8 + ((i * 7) % 5) * 0.45, o: 0.25 + ((i * 13) % 10) / 16, c: i % 3 })
  }
  return out
}

/**
 * Decorative touch scene: perspective measurement grid, target rings, a
 * line-drawn finger approaching from the upper right, and soft glow motes.
 */
export function HeroArt({ variant = 'header', className }: { variant?: 'header' | 'splash'; className?: string }) {
  const id = useId().replace(/:/g, '')
  const W = 640
  const H = variant === 'splash' ? 360 : 200
  const cx = variant === 'splash' ? 470 : 420
  const cy = variant === 'splash' ? 210 : 150
  const parts = decoParticles(variant === 'splash' ? 70 : 46, W, H, variant === 'splash' ? 7 : 3)
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`tg-${id}`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.18" stopColor="#ff4fd8" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#a36cff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#a36cff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fg-${id}`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a36cff" stopOpacity="0.15" />
          <stop offset="0.55" stopColor="#c7a6ff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd2f4" />
        </linearGradient>
        <linearGradient id={`gr-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#29d9f7" stopOpacity="0" />
          <stop offset="1" stopColor="#29d9f7" stopOpacity="0.32" />
        </linearGradient>
        <filter id={`bl-${id}`}>
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      {/* perspective grid */}
      <g stroke={`url(#gr-${id})`} strokeWidth="1">
        {Array.from({ length: 15 }, (_, i) => {
          const x = (i - 7) * 70
          return <line key={`v${i}`} x1={cx + x * 0.15} y1={cy - 30} x2={cx + x * 1.6} y2={H} />
        })}
        {Array.from({ length: 6 }, (_, i) => {
          const y = cy - 10 + Math.pow(i + 1, 1.7) * 7
          return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} />
        })}
      </g>
      {/* target rings */}
      <g fill="none">
        <ellipse cx={cx} cy={cy} rx="110" ry="28" stroke="#a36cff" strokeOpacity="0.55" strokeWidth="1.5" />
        <ellipse cx={cx} cy={cy} rx="72" ry="18" stroke="#ff4fd8" strokeOpacity="0.6" strokeWidth="1.5" />
        <ellipse cx={cx} cy={cy} rx="40" ry="10" stroke="#ff9be9" strokeOpacity="0.8" strokeWidth="1.6" />
        <ellipse cx={cx} cy={cy} rx="60" ry="22" fill={`url(#tg-${id})`} stroke="none" />
      </g>
      {/* decorative glow motes — not data */}
      <g filter={`url(#bl-${id})`}>
        {parts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c === 0 ? '#ff7be5' : p.c === 1 ? '#b48bff' : '#7fe9ff'} opacity={p.o} />
        ))}
      </g>
      {/* line-drawn finger approaching the target */}
      <g fill="none" stroke={`url(#fg-${id})`} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${cx + 14} ${cy - 14} C ${cx + 6} ${cy - 26}, ${cx + 10} ${cy - 40}, ${cx + 30} ${cy - 54} L ${cx + 150} ${cy - 140}`} />
        <path d={`M${cx + 14} ${cy - 14} C ${cx + 26} ${cy - 8}, ${cx + 44} ${cy - 18}, ${cx + 58} ${cy - 32} L ${cx + 176} ${cy - 118}`} />
        <path d={`M${cx + 6} ${cy - 24} C ${cx + 14} ${cy - 30}, ${cx + 22} ${cy - 26}, ${cx + 22} ${cy - 18}`} strokeOpacity="0.7" />
        <path d={`M${cx + 120} ${cy - 120} C ${cx + 150} ${cy - 112}, ${cx + 186} ${cy - 128}, ${cx + 210} ${cy - 150}`} strokeOpacity="0.6" />
      </g>
    </svg>
  )
}

/** Decorative dotted wave used at the bottom of the sidebar and on feature cards. */
export function DotWave({ className, hue = 'teal' }: { className?: string; hue?: 'teal' | 'violet' | 'coral' | 'blue' | 'green' }) {
  const color = { teal: '#16e0dd', violet: '#a36cff', coral: '#ff7188', blue: '#29a3f7', green: '#49e6b7' }[hue]
  const dots: { x: number; y: number; o: number }[] = []
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 46; col++) {
      const x = col * 7
      const y = 60 - row * 5 - 26 * Math.sin((col / 46) * Math.PI * 1.15 + row * 0.18) * (0.4 + row / 18)
      dots.push({ x, y: y + 40, o: 0.12 + (row / 9) * 0.55 })
    }
  }
  return (
    <svg className={className} viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="1.1" fill={color} opacity={d.o} />
      ))}
    </svg>
  )
}
