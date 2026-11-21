/**
 * Calibration builder (Opus, 2026-11-21). Run AFTER a passing ingestion:
 *
 *   npx tsx tools/ingest/calibrate.ts
 *
 * Reads data/ingestion-report.json (must be `passed`), re-hashes the archive
 * (must match), and writes data/calibration.json: one offset table per
 * stimulation level × measured width, offsets = Select − Target rotated into
 * the movement frame (dx along From→Target, dy across it, left positive),
 * converted to CSS px with A1 (1 CSS px = 1 dp) at 125/48 device px per dp
 * (the paper: "48 dp ≈ 125 px"). Every trial is kept with its participant
 * index so the app can resample by participant and bootstrap participants.
 *
 * The output is derived from a CC BY 4.0 dataset and carries its attribution
 * and the level-mapping source verbatim.
 */

import * as fs from 'node:fs'
import * as crypto from 'node:crypto'
import { readZipDirectory, readZipEntry, parseDelimited, type IngestionReport } from './ingest.js'

export const DEVICE_PX_PER_DP = 125 / 48

export interface CalibrationFile {
  readonly format: 'tremor-lab-calibration'
  readonly version: 1
  readonly sourceDoi: string
  readonly paperDoi: string
  readonly licence: string
  readonly attribution: string
  readonly archiveHash: string
  readonly devicePxPerCssPx: number
  readonly devicePxPerCssPxSource: string
  readonly levelMapping: Record<string, string>
  readonly levelMappingSource: string
  readonly frame: 'movement'
  readonly endpoint: 'select'
  readonly participants: readonly string[]
  readonly supportedWidthRangeCssPx: readonly [number, number]
  readonly offsetTables: readonly {
    level: 'none' | 'light' | 'medium' | 'strong'
    targetWidthCssPx: number
    targetWidthDevicePx: number
    dxValues: number[]
    dyValues: number[]
    participantIndices: number[]
  }[]
}

const r3 = (x: number) => Math.round(x * 1000) / 1000

export function buildCalibration(archive: Buffer, report: IngestionReport & { levelMappingSource?: string | null }): CalibrationFile {
  if (!report.passed) throw new Error('Ingestion report did not pass; refusing to build a calibration.')
  const hash = crypto.createHash('sha256').update(archive).digest('hex')
  if (hash !== report.sha256) throw new Error('Archive hash differs from the ingestion report.')
  const mapping = report.stimulationLevelMapping
  if (!mapping) throw new Error('No level mapping.')
  const entries = readZipDirectory(archive).filter(e => /_sd1\.csv$/i.test(e.name))
  const participants = [...new Set(report.participants ?? [])].sort()
  const pIndex = new Map(participants.map((p, i) => [p, i]))
  type Acc = { dx: number[]; dy: number[]; p: number[]; wDev: number }
  const tables = new Map<string, Acc>()
  for (const e of entries) {
    const { rows } = parseDelimited(readZipEntry(archive, e).toString('utf8'))
    for (const r of rows) {
      const level = mapping[r['Condition'] ?? '']
      if (!level) throw new Error(`Unmapped condition ${r['Condition']}`)
      const fx = Number(r['FromX']), fy = Number(r['FromY']), tx = Number(r['TargetX']), ty = Number(r['TargetY'])
      const sx = Number(r['SelectX']), sy = Number(r['SelectY']), w = Number(r['W'])
      const ux0 = tx - fx, uy0 = ty - fy
      const len = Math.hypot(ux0, uy0)
      if (!(len > 0)) continue
      const ux = ux0 / len, uy = uy0 / len
      const ox = sx - tx, oy = sy - ty
      const along = ox * ux + oy * uy
      const across = -ox * uy + oy * ux
      const key = `${level}|${w.toFixed(3)}`
      const acc = tables.get(key) ?? { dx: [], dy: [], p: [], wDev: w }
      acc.dx.push(r3(along / DEVICE_PX_PER_DP))
      acc.dy.push(r3(across / DEVICE_PX_PER_DP))
      acc.p.push(pIndex.get(r['Participant']!)!)
      tables.set(key, acc)
    }
  }
  const order = ['none', 'light', 'medium', 'strong']
  const offsetTables = [...tables.entries()]
    .map(([k, a]) => ({
      level: k.split('|')[0] as 'none' | 'light' | 'medium' | 'strong',
      targetWidthCssPx: r3(a.wDev / DEVICE_PX_PER_DP),
      targetWidthDevicePx: r3(a.wDev),
      dxValues: a.dx,
      dyValues: a.dy,
      participantIndices: a.p,
    }))
    .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.targetWidthCssPx - b.targetWidthCssPx)
  const widths = offsetTables.map(t => t.targetWidthCssPx)
  return {
    format: 'tremor-lab-calibration',
    version: 1,
    sourceDoi: '10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679',
    paperDoi: '10.3390/s26185981',
    licence: 'CC BY 4.0',
    attribution:
      'Derived from: Dunlop, M. D. & MacKenzie, I. S. (2026). Data for: Modelling and Correcting the Effects of Tremor on Touchscreen Interaction. University of Strathclyde. doi:10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679 (CC BY 4.0). Changes: Select−Target offsets rotated into the movement frame and converted to CSS px; all other columns dropped.',
    archiveHash: hash,
    devicePxPerCssPx: DEVICE_PX_PER_DP,
    devicePxPerCssPxSource: 'Paper: "48 dp ≈ 125 px" → 125/48 device px per dp; A1 maps 1 dp to 1 CSS px.',
    levelMapping: mapping,
    levelMappingSource: report.levelMappingSource ?? 'unknown',
    frame: 'movement',
    endpoint: 'select',
    participants,
    supportedWidthRangeCssPx: [Math.min(...widths), Math.max(...widths)],
    offsetTables,
  }
}

if (process.argv[1] && process.argv[1].endsWith('calibrate.ts')) {
  const report = JSON.parse(fs.readFileSync('data/ingestion-report.json', 'utf8'))
  const archive = fs.readFileSync('data/raw/phone_data.zip')
  const cal = buildCalibration(archive, report)
  fs.writeFileSync('data/calibration.json', JSON.stringify(cal))
  const n = cal.offsetTables.reduce((s, t) => s + t.dxValues.length, 0)
  console.log(`Wrote data/calibration.json: ${cal.offsetTables.length} tables, ${n} offsets, ${cal.participants.length} participants, widths ${[...new Set(cal.offsetTables.map(t => t.targetWidthCssPx))].join(' / ')} CSS px`)
  console.log(`Level mapping source: ${cal.levelMappingSource}`)
}
