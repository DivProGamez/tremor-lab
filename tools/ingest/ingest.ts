/**
 * Dataset ingestion tool — K1 implementation.
 *
 * Usage: npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip
 *
 * When the archive is absent → exits with code 1 and clear instructions.
 * When the archive is present → validates schema, reconciles counts, produces report.
 *
 * This module runs under Node only (uses fs, crypto, zlib).
 * It must NEVER be imported by src/engine/** or src/ui/**.
 *
 * History: scaffold by Kiro (2026-11-21; archive-absent path, header check,
 * local-header file listing). Completed by Opus (2026-11-21): central-directory
 * ZIP reader with deflate, sd1 parsing, condition inventory, level decoding
 * (only when unambiguous), row reconciliation, Miss recomputation, per-level
 * ingestion check, and calibration output. Opus could NOT run this against the
 * real archive: it was not present in the workspace. Nothing here invents data;
 * every number in a report comes from the parsed file.
 */

import * as fs from 'node:fs'
import * as path from 'node:path'
import * as crypto from 'node:crypto'
import * as zlib from 'node:zlib'
import {
  SD1_COLUMNS,
  PUBLISHED_ERROR_RATES,
  PUBLISHED_ERROR_RATE_TOLERANCE_PP,
  PUBLISHED_TRIAL_COUNT,
  MIN_MISS_AGREEMENT_RATE,
} from './schema.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ColumnCheck {
  column: string
  present: boolean
}

export interface LevelErrorRate {
  level: string
  computed: number
  published: number
  withinTolerance: boolean
  differencePercentagePoints: number
}

export interface IngestionReport {
  archivePath: string
  sha256: string
  fileInventory: string[]
  sd1ColumnCheck: ColumnCheck[]
  conditionValues: string[]
  stimulationLevelMapping: Record<string, string> | null
  rowCount: number
  rowCountMatch: boolean
  missAgreementRate: number | null
  perLevelErrorRates: LevelErrorRate[]
  passed: boolean
  blockers: string[]
  warnings: string[]
  /** Added by Opus: distinct values of grouping columns, for human review. */
  columnValueInventory?: Record<string, string[]>
  sd1Files?: string[]
  participants?: string[]
  levelMappingSource?: string | null
  conditionSummaries?: ConditionSummary[]
  consistentPermutations?: ConsistentPermutation[]
}

export type IngestionResult =
  | { ok: true; report: IngestionReport }
  | { ok: false; errors: string[] }

// ---------------------------------------------------------------------------
// SHA-256 of a file
// ---------------------------------------------------------------------------

function sha256File(filePath: string): string {
  const content = fs.readFileSync(filePath)
  return crypto.createHash('sha256').update(content).digest('hex')
}

// ---------------------------------------------------------------------------
// ZIP reader (central directory; stored and deflate entries)
// ---------------------------------------------------------------------------

export interface ZipEntry {
  name: string
  method: number
  compressedSize: number
  uncompressedSize: number
  localHeaderOffset: number
}

export function readZipDirectory(buf: Buffer): ZipEntry[] {
  // End of central directory record: signature 0x06054b50, search backwards.
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Not a ZIP archive (no end-of-central-directory record).')
  const count = buf.readUInt16LE(eocd + 10)
  const cdOffset = buf.readUInt32LE(eocd + 16)
  if (cdOffset === 0xffffffff) throw new Error('ZIP64 archives are not supported by this reader.')
  const entries: ZipEntry[] = []
  let p = cdOffset
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error(`Corrupt central directory at entry ${i}.`)
    const method = buf.readUInt16LE(p + 10)
    const compressedSize = buf.readUInt32LE(p + 20)
    const uncompressedSize = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const localHeaderOffset = buf.readUInt32LE(p + 42)
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
    entries.push({ name, method, compressedSize, uncompressedSize, localHeaderOffset })
    p += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

export function readZipEntry(buf: Buffer, e: ZipEntry): Buffer {
  const lh = e.localHeaderOffset
  if (buf.readUInt32LE(lh) !== 0x04034b50) throw new Error(`Bad local header for ${e.name}`)
  const nameLen = buf.readUInt16LE(lh + 26)
  const extraLen = buf.readUInt16LE(lh + 28)
  const start = lh + 30 + nameLen + extraLen
  const data = buf.subarray(start, start + e.compressedSize)
  if (e.method === 0) return Buffer.from(data)
  if (e.method === 8) return zlib.inflateRawSync(data)
  throw new Error(`Unsupported compression method ${e.method} for ${e.name}`)
}

function listZipFiles(zipPath: string): string[] {
  return readZipDirectory(fs.readFileSync(zipPath)).map(e => e.name)
}

// ---------------------------------------------------------------------------
// TSV/CSV schema validation
// ---------------------------------------------------------------------------

function checkColumns(headerLine: string, separator = '\t'): ColumnCheck[] {
  const actual = headerLine.trim().split(separator).map(s => s.trim())
  return SD1_COLUMNS.map(col => ({
    column: col,
    present: actual.includes(col),
  }))
}

export function detectSeparator(headerLine: string): string {
  const tabs = (headerLine.match(/\t/g) ?? []).length
  const commas = (headerLine.match(/,/g) ?? []).length
  return tabs >= commas ? '\t' : ','
}

export interface Sd1Row {
  [column: string]: string
}

/**
 * The real archive writes unit suffixes ("MT(ms)", "FingerDownUpTime(ms)", "SensorT(ms)")
 * that the documented schema omits. Strip a trailing "(unit)" so the columns match, and
 * report every such alias rather than hiding it (Opus, after first contact with the data).
 */
export function normalizeHeader(h: string): string {
  return h.trim().replace(/\s*\([^)]*\)\s*$/, '')
}

export function parseDelimited(text: string): { header: string[]; rows: Sd1Row[]; separator: string; rawHeader: string[] } {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0)
  if (lines.length === 0) return { header: [], rows: [], separator: '\t', rawHeader: [] }
  const separator = detectSeparator(lines[0]!)
  const rawHeader = lines[0]!.split(separator).map(s => s.trim())
  const header = rawHeader.map(normalizeHeader)
  const rows: Sd1Row[] = []
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i]!.split(separator)
    // FittsTouch writes summary lines in some files; keep only rows with the full column count.
    if (cells.length < header.length) continue
    const row: Sd1Row = {}
    header.forEach((h, j) => {
      row[h] = (cells[j] ?? '').trim()
    })
    rows.push(row)
  }
  return { header, rows, separator, rawHeader }
}

/** Parse "C10=none,C01=light,..." supplied by a human from a documented source. */
export function parseLevelMap(spec: string, conditionValues: string[]): { map: Record<string, string> } | { error: string } {
  const map: Record<string, string> = {}
  for (const part of spec.split(',').map(s => s.trim()).filter(Boolean)) {
    const [k, v] = part.split('=').map(s => s?.trim())
    if (!k || !v) return { error: `Bad level-map entry "${part}"` }
    map[k] = v
  }
  const levels = Object.values(map)
  const ok = ['none', 'light', 'medium', 'strong'].every(l => levels.includes(l)) && levels.length === 4
  if (!ok) return { error: 'Level map must assign each of none, light, medium, strong exactly once.' }
  const keys = Object.keys(map).sort().join(',')
  if (keys !== [...conditionValues].sort().join(',')) return { error: `Level map keys (${keys}) must equal the Condition values (${conditionValues.join(',')}).` }
  return { map }
}

export interface ConditionSummary {
  condition: string
  rows: number
  participants: number
  errorRate: number
  meanAbsOffsetPx: number
  sdDxPx: number
  sdDyPx: number
}

export interface ConsistentPermutation {
  mapping: Record<string, string>
  maxAbsDiffPp: number
}

// ---------------------------------------------------------------------------
// Level decoding — only when unambiguous. Never guessed.
// ---------------------------------------------------------------------------

const LEVEL_PATTERNS: [string, RegExp][] = [
  ['none', /(^|[^0-9])0\s*m?a?$|none|^c?0$/i],
  ['light', /15\s*m?a?|light/i],
  ['medium', /19\s*m?a?|medium/i],
  ['strong', /23\s*m?a?|strong/i],
]

export function decodeLevels(values: string[]): Record<string, string> | null {
  if (values.length !== 4) return null
  const mapping: Record<string, string> = {}
  for (const v of values) {
    const matches = LEVEL_PATTERNS.filter(([, re]) => re.test(v)).map(([l]) => l)
    if (matches.length !== 1) return null
    mapping[v] = matches[0]!
  }
  const levels = new Set(Object.values(mapping))
  return levels.size === 4 ? mapping : null
}

// ---------------------------------------------------------------------------
// Main ingestion function
// ---------------------------------------------------------------------------

const num = (s: string | undefined): number => (s === undefined || s === '' ? NaN : Number(s))

export interface IngestOptions {
  /** Human-documented mapping, e.g. "C10=none,C01=light,C02=medium,C03=strong". */
  levelMap?: string
  /** Where the mapping comes from (citation, email, protocol file). Required with levelMap. */
  levelMapSource?: string
}

export async function ingestDataset(archivePath: string, opts: IngestOptions = {}): Promise<IngestionResult> {
  // K1 step 1: Check presence
  if (!fs.existsSync(archivePath)) {
    const absPath = path.resolve(archivePath)
    return {
      ok: false,
      errors: [
        `K1 BLOCKED — dataset unavailable.`,
        `Expected: ${absPath}`,
        ``,
        `To unblock:`,
        `  1. Download phone_data.zip from:`,
        `     https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679`,
        `  2. Place it at: data/raw/phone_data.zip`,
        `  3. Run: npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip`,
        ``,
        `The archive is CC BY 4.0. Attribute as:`,
        `  Dunlop, M. D. & MacKenzie, I. S. (2026). University of Strathclyde.`,
        `  DOI: 10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679`,
      ],
    }
  }

  const blockers: string[] = []
  const warnings: string[] = []

  // K1 step 1: SHA-256
  const sha256 = sha256File(archivePath)
  const buf = fs.readFileSync(archivePath)

  // K1 step 2: File inventory
  let entries: ZipEntry[] = []
  try {
    entries = readZipDirectory(buf)
  } catch (e) {
    blockers.push(`Could not read ZIP directory: ${String((e as Error).message)}`)
  }
  const fileInventory = entries.map(e => e.name)
  const sd1Entries = entries.filter(e => /sd1/i.test(path.basename(e.name)) && !/sd2/i.test(path.basename(e.name)) && !e.name.endsWith('/'))

  let sd1ColumnCheck: ColumnCheck[] = SD1_COLUMNS.map(col => ({ column: col, present: false }))
  const rows: Sd1Row[] = []
  const headerMismatches = new Set<string>()
  const aliases = new Set<string>()
  if (sd1Entries.length === 0) {
    blockers.push('Could not locate any sd1 file in archive. Schema validation incomplete.')
  } else {
    sd1Entries.forEach((e, i) => {
      let text: string
      try {
        text = readZipEntry(buf, e).toString('utf8')
      } catch (err) {
        blockers.push(`Could not extract ${e.name}: ${String((err as Error).message)}`)
        return
      }
      const parsed = parseDelimited(text)
      parsed.rawHeader.forEach((h, j) => { if (h !== parsed.header[j]) aliases.add(`${h} → ${parsed.header[j]}`) })
      const check = checkColumns(parsed.header.join(parsed.separator), parsed.separator)
      if (i === 0) sd1ColumnCheck = check
      check.filter(c => !c.present).forEach(c => headerMismatches.add(`${e.name}: missing ${c.column}`))
      rows.push(...parsed.rows)
    })
  }
  if (headerMismatches.size > 0) {
    blockers.push(`sd1 schema mismatch (${headerMismatches.size}): ` + [...headerMismatches].slice(0, 20).join('; '))
  }

  if (aliases.size > 0) {
    warnings.push(`Column names carry unit suffixes not in the documented schema (treated as the same columns): ${[...aliases].join('; ')}.`)
  }

  // K1 step 3: condition encoding
  const inventoryCols = ['Participant', 'Session', 'Block', 'Group', 'Condition', 'Mode', 'A', 'W']
  const columnValueInventory: Record<string, string[]> = {}
  for (const c of inventoryCols) {
    columnValueInventory[c] = [...new Set(rows.map(r => r[c] ?? ''))].sort().slice(0, 100)
  }
  const conditionValues = columnValueInventory['Condition'] ?? []
  let stimulationLevelMapping = decodeLevels(conditionValues)
  let levelMappingSource: string | null = stimulationLevelMapping ? 'decoded from unambiguous condition labels' : null
  if (!stimulationLevelMapping && opts.levelMap) {
    if (!opts.levelMapSource || opts.levelMapSource.trim().length < 8) {
      blockers.push('A --level-map was given without a --level-map-source citation; it was ignored.')
    } else {
      const parsedMap = parseLevelMap(opts.levelMap, conditionValues)
      if ('error' in parsedMap) blockers.push('Level map rejected: ' + parsedMap.error)
      else {
        stimulationLevelMapping = parsedMap.map
        levelMappingSource = 'human-supplied: ' + opts.levelMapSource.trim()
        warnings.push(`Level mapping supplied by a human (${levelMappingSource}); it is not derivable from the files.`)
      }
    }
  }
  if (rows.length > 0 && !stimulationLevelMapping) {
    blockers.push(
      `Stimulation level encoding could not be determined from Condition values [${conditionValues.join(', ')}]. ` +
        'Per-level calibration is NO-GO until a human documents the mapping (see Session/Group/Block inventory).',
    )
  }

  // K1 step 4: row count
  const rowCount = rows.length
  const rowCountMatch = rowCount === PUBLISHED_TRIAL_COUNT
  if (rows.length > 0 && !rowCountMatch) {
    warnings.push(
      `Row count ${rowCount} differs from the published ${PUBLISHED_TRIAL_COUNT}. ` +
        'Explain excluded participants / repeated sequences before proceeding.',
    )
  }

  // K1 step 5: recompute Miss from geometry
  let missAgreementRate: number | null = null
  if (rows.length > 0) {
    let agree = 0
    let usable = 0
    for (const r of rows) {
      const sx = num(r['SelectX']), sy = num(r['SelectY']), tx = num(r['TargetX']), ty = num(r['TargetY']), w = num(r['W'])
      const miss = num(r['Miss'])
      if ([sx, sy, tx, ty, w, miss].some(Number.isNaN)) continue
      usable++
      const computed = Math.hypot(sx - tx, sy - ty) > w / 2 ? 1 : 0
      if (computed === (miss > 0 ? 1 : 0)) agree++
    }
    missAgreementRate = usable > 0 ? agree / usable : null
    if (missAgreementRate === null || missAgreementRate < MIN_MISS_AGREEMENT_RATE) {
      blockers.push(`Miss agreement ${missAgreementRate === null ? 'n/a' : (missAgreementRate * 100).toFixed(2) + '%'} is below ${MIN_MISS_AGREEMENT_RATE * 100}%.`)
    }
  }

  // K1 step 6: per-level error rate (ingestion check only — never a model target)
  const perLevelErrorRates: LevelErrorRate[] = []
  if (stimulationLevelMapping) {
    for (const level of Object.keys(PUBLISHED_ERROR_RATES)) {
      const lr = rows.filter(r => stimulationLevelMapping[r['Condition'] ?? ''] === level)
      const errs = lr.filter(r => num(r['Miss']) > 0).length
      const computed = lr.length ? errs / lr.length : NaN
      const published = PUBLISHED_ERROR_RATES[level]!
      const diff = (computed - published) * 100
      perLevelErrorRates.push({
        level,
        computed,
        published,
        withinTolerance: Math.abs(diff) <= PUBLISHED_ERROR_RATE_TOLERANCE_PP,
        differencePercentagePoints: diff,
      })
    }
    for (const l of perLevelErrorRates) {
      if (!l.withinTolerance) blockers.push(`Level ${l.level}: error rate differs from published by ${l.differencePercentagePoints.toFixed(2)} pp.`)
    }
  }

  const participants = columnValueInventory['Participant'] ?? []

  // Per-condition facts (aggregates only; codes are NOT labelled with levels here).
  const conditionSummaries: ConditionSummary[] = conditionValues.map(c => {
    const cr = rows.filter(r => r['Condition'] === c)
    let abs = 0, sx = 0, sy = 0, sxx = 0, syy = 0, n = 0
    for (const r of cr) {
      const dx = num(r['SelectX']) - num(r['TargetX'])
      const dy = num(r['SelectY']) - num(r['TargetY'])
      if (Number.isNaN(dx) || Number.isNaN(dy)) continue
      n++; abs += Math.hypot(dx, dy); sx += dx; sy += dy; sxx += dx * dx; syy += dy * dy
    }
    return {
      condition: c,
      rows: cr.length,
      participants: new Set(cr.map(r => r['Participant'])).size,
      errorRate: cr.length ? cr.filter(r => num(r['Miss']) > 0).length / cr.length : NaN,
      meanAbsOffsetPx: n ? abs / n : NaN,
      sdDxPx: n ? Math.sqrt(sxx / n - (sx / n) ** 2) : NaN,
      sdDyPx: n ? Math.sqrt(syy / n - (sy / n) ** 2) : NaN,
    }
  })

  // INFORMATIONAL ONLY: which code→level permutations would agree with the published
  // per-level error rates within the K1 tolerance. Choosing a mapping this way would be
  // circular (it uses the step-6 check as the answer), so this never sets the mapping.
  const consistentPermutations: ConsistentPermutation[] = []
  if (conditionValues.length === 4) {
    const levels = ['none', 'light', 'medium', 'strong']
    const perms = (a: string[]): string[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])))
    for (const p of perms(conditionValues)) {
      const mapping: Record<string, string> = {}
      p.forEach((c, i) => (mapping[c] = levels[i]!))
      const maxAbsDiffPp = Math.max(...p.map((c, i) => Math.abs((conditionSummaries.find(x => x.condition === c)!.errorRate - PUBLISHED_ERROR_RATES[levels[i]!]!) * 100)))
      if (maxAbsDiffPp <= PUBLISHED_ERROR_RATE_TOLERANCE_PP) consistentPermutations.push({ mapping, maxAbsDiffPp })
    }
  }

  const report: IngestionReport = {
    archivePath: path.resolve(archivePath),
    sha256,
    fileInventory,
    sd1ColumnCheck,
    conditionValues,
    stimulationLevelMapping,
    rowCount,
    rowCountMatch,
    missAgreementRate,
    perLevelErrorRates,
    passed: blockers.length === 0 && rows.length > 0,
    blockers,
    warnings,
    columnValueInventory,
    sd1Files: sd1Entries.map(e => e.name),
    participants,
    levelMappingSource,
    conditionSummaries,
    consistentPermutations,
  }

  return { ok: true, report }
}

/**
 * Validate a TSV header string against the SD1 schema.
 * Used in unit tests with a mock TSV — does not require the real archive.
 */
export function validateSd1Header(headerLine: string, separator = '\t'): ColumnCheck[] {
  return checkColumns(headerLine, separator)
}

export { listZipFiles }

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

if (process.argv[1] && process.argv[1].endsWith('ingest.ts')) {
  const args = process.argv.slice(2)
  const flag = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
  const archivePath = args.find(a => !a.startsWith('--') && a !== flag('--level-map') && a !== flag('--level-map-source')) ?? 'data/raw/phone_data.zip'
  ingestDataset(archivePath, { levelMap: flag('--level-map'), levelMapSource: flag('--level-map-source') }).then(result => {
    if (!result.ok) {
      console.error('\n' + result.errors.join('\n'))
      process.exit(1)
    }
    const { report } = result
    console.log('\n=== Tremor Lab — K1 Ingestion Report ===')
    console.log(`SHA-256: ${report.sha256}`)
    console.log(`Files in archive: ${report.fileInventory.length}; sd1 files: ${report.sd1Files?.length ?? 0}`)
    console.log(`Rows: ${report.rowCount} (published ${PUBLISHED_TRIAL_COUNT})`)
    console.log(`Condition values: ${report.conditionValues.join(', ') || '(none)'}`)
    console.log(`Level mapping: ${report.stimulationLevelMapping ? JSON.stringify(report.stimulationLevelMapping) : 'UNDETERMINED'}`)
    console.log(`Miss agreement: ${report.missAgreementRate === null ? 'n/a' : (report.missAgreementRate * 100).toFixed(2) + '%'}`)
    report.conditionSummaries?.forEach(c =>
      console.log(`  ${c.condition}: rows ${c.rows}, participants ${c.participants}, error ${(c.errorRate * 100).toFixed(2)}%, mean |offset| ${c.meanAbsOffsetPx.toFixed(1)} px`),
    )
    console.log(`Permutations consistent with published rates (informational, circular): ${report.consistentPermutations?.length ?? 0}`)
    report.consistentPermutations?.forEach(p => console.log('  ' + JSON.stringify(p.mapping) + ' max |diff| ' + p.maxAbsDiffPp.toFixed(2) + ' pp'))
    report.perLevelErrorRates.forEach(l =>
      console.log(`  ${l.level}: ${(l.computed * 100).toFixed(2)}% vs ${(l.published * 100).toFixed(1)}% (${l.withinTolerance ? 'ok' : 'OUT OF TOLERANCE'})`),
    )
    if (report.blockers.length > 0) {
      console.log('\nBLOCKERS:')
      report.blockers.forEach(b => console.log(`  ✗ ${b}`))
    }
    if (report.warnings.length > 0) {
      console.log('\nWarnings:')
      report.warnings.forEach(w => console.log(`  ⚠ ${w}`))
    }
    const out = path.resolve('data/ingestion-report.json')
    // Never write raw participant rows; the report holds aggregates and inventories only.
    fs.writeFileSync(out, JSON.stringify({ ...report, archivePath: path.basename(report.archivePath) }, null, 2))
    console.log(`\nWrote ${out}`)
    console.log(`\nK1 result: ${report.passed ? 'PASS (ingestion checks)' : 'NOT PASSED'}`)
    process.exit(report.passed ? 0 : 1)
  })
}
