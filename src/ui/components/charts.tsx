/** Small SVG line chart with interval band (Opus). Plots only the points it is given. */

export interface ChartPoint {
  x: number
  y: number
  lo: number
  hi: number
  label?: string
}

export function LineChart(props: {
  points: readonly ChartPoint[]
  xLabel: string
  yLabel: string
  ariaLabel: string
  xFmt?: (x: number) => string
  yFmt?: (y: number) => string
  height?: number
  color?: string
}) {
  const W = 560
  const H = props.height ?? 220
  const m = { l: 52, r: 16, t: 14, b: 38 }
  const pts = props.points
  if (pts.length === 0) return null
  const xs = pts.map(p => p.x)
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs)
  const yMax = Math.max(0.005, ...pts.map(p => p.hi)) * 1.1
  const sx = (x: number) => m.l + ((x - x0) / (x1 - x0)) * (W - m.l - m.r)
  const sy = (y: number) => H - m.b - (y / yMax) * (H - m.t - m.b)
  const yf = props.yFmt ?? ((y: number) => `${(y * 100).toFixed(1)}%`)
  const xf = props.xFmt ?? ((x: number) => String(x))
  const band = [...pts.map(p => `${sx(p.x)},${sy(p.hi)}`), ...[...pts].reverse().map(p => `${sx(p.x)},${sy(p.lo)}`)].join(' ')
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x)},${sy(p.y)}`).join(' ')
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * yMax)
  const color = props.color ?? 'var(--accent)'
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={props.ariaLabel} style={{ maxHeight: H + 20 }}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="var(--stroke-soft)" />
            <text x={m.l - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">
              {yf(t)}
            </text>
          </g>
        ))}
        {pts.map(p => (
          <text key={`x${p.x}`} x={sx(p.x)} y={H - m.b + 18} textAnchor="middle" fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">
            {p.label ?? xf(p.x)}
          </text>
        ))}
        <polygon points={band} fill={color} opacity="0.16" />
        <path d={line} fill="none" stroke={color} strokeWidth="2.2" />
        {pts.map(p => (
          <circle key={`p${p.x}`} cx={sx(p.x)} cy={sy(p.y)} r="3.6" fill={color} stroke="var(--bg)" strokeWidth="1.5">
            <title>
              {xf(p.x)}: {yf(p.y)} [{yf(p.lo)}–{yf(p.hi)}]
            </title>
          </circle>
        ))}
        <text x={(W + m.l) / 2} y={H - 4} textAnchor="middle" fontSize="11.5" fill="var(--text-2)">
          {props.xLabel}
        </text>
        <text x={12} y={H / 2} textAnchor="middle" fontSize="11.5" fill="var(--text-2)" transform={`rotate(-90 12 ${H / 2})`}>
          {props.yLabel}
        </text>
      </svg>
    </figure>
  )
}
