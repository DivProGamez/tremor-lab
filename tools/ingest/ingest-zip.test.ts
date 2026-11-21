/**
 * Opus: tests of the completed ingest pipeline using a SYNTHETIC archive built
 * in memory. These rows are made up to exercise the parser and the K1 checks;
 * they are not, and are never presented as, data from the study.
 */
import { describe, it, expect, afterAll } from 'vitest'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import * as zlib from 'node:zlib'
import { ingestDataset, readZipDirectory, readZipEntry, decodeLevels, parseDelimited } from './ingest.js'
import { SD1_COLUMNS } from './schema.js'

function zip(files: Record<string, string>, deflate = true): Buffer {
  const locals: Buffer[] = []
  const centrals: Buffer[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const raw = Buffer.from(content, 'utf8')
    const data = deflate ? zlib.deflateRawSync(raw) : raw
    const nameBuf = Buffer.from(name, 'utf8')
    const crc = zlib.crc32 ? zlib.crc32(raw) : 0
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0)
    lh.writeUInt16LE(20, 4)
    lh.writeUInt16LE(deflate ? 8 : 0, 8)
    lh.writeUInt32LE(crc >>> 0, 14)
    lh.writeUInt32LE(data.length, 18)
    lh.writeUInt32LE(raw.length, 22)
    lh.writeUInt16LE(nameBuf.length, 26)
    locals.push(lh, nameBuf, data)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0)
    ch.writeUInt16LE(20, 4)
    ch.writeUInt16LE(20, 6)
    ch.writeUInt16LE(deflate ? 8 : 0, 10)
    ch.writeUInt32LE(crc >>> 0, 16)
    ch.writeUInt32LE(data.length, 20)
    ch.writeUInt32LE(raw.length, 24)
    ch.writeUInt16LE(nameBuf.length, 28)
    ch.writeUInt32LE(offset, 42)
    centrals.push(ch, nameBuf)
    offset += 30 + nameBuf.length + data.length
  }
  const cd = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(Object.keys(files).length, 8)
  eocd.writeUInt16LE(Object.keys(files).length, 10)
  eocd.writeUInt32LE(cd.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cd, eocd])
}

function syntheticSd1(conditions: string[]): string {
  const header = SD1_COLUMNS.join(',')
  const lines = [header]
  conditions.forEach((c, i) => {
    const miss = i % 5 === 0 ? 1 : 0
    const row: Record<string, string | number> = Object.fromEntries(SD1_COLUMNS.map(k => [k, 0]))
    Object.assign(row, { Participant: 'P01', Condition: c, W: 100, TargetX: 500, TargetY: 500, SelectX: miss ? 560 : 510, SelectY: 500, Miss: miss })
    lines.push(SD1_COLUMNS.map(k => String(row[k])).join(','))
  })
  return lines.join('\n')
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-ingest-'))
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }))

describe('ZIP reader', () => {
  it('reads stored and deflated entries from the central directory', () => {
    for (const deflate of [true, false]) {
      const z = zip({ 'a/sd1.csv': 'hello', 'b.txt': 'world' }, deflate)
      const entries = readZipDirectory(z)
      expect(entries.map(e => e.name)).toEqual(['a/sd1.csv', 'b.txt'])
      expect(readZipEntry(z, entries[0]!).toString()).toBe('hello')
    }
  })
  it('rejects non-zip input', () => {
    expect(() => readZipDirectory(Buffer.from('not a zip at all, definitely not'))).toThrow(/ZIP/)
  })
})

describe('level decoding never guesses', () => {
  it('decodes an unambiguous four-value encoding', () => {
    expect(decodeLevels(['0mA', '15mA', '19mA', '23mA'])).toEqual({ '0mA': 'none', '15mA': 'light', '19mA': 'medium', '23mA': 'strong' })
  })
  it('returns null for opaque codes', () => {
    expect(decodeLevels(['C1', 'C2', 'C3', 'C4'])).toBeNull()
    expect(decodeLevels(['0', '15'])).toBeNull()
  })
})

describe('ingestDataset on a synthetic archive', () => {
  it('runs every K1 check and reports opaque condition codes as a blocker', async () => {
    const p = path.join(tmp, 'opaque.zip')
    fs.writeFileSync(p, zip({ 'phone_data/P01-sd1.csv': syntheticSd1(['C1', 'C2', 'C3', 'C4', 'C1']) }))
    const r = await ingestDataset(p)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.report.sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(r.report.sd1ColumnCheck.every(c => c.present)).toBe(true)
    expect(r.report.rowCount).toBe(5)
    expect(r.report.missAgreementRate).toBe(1)
    expect(r.report.stimulationLevelMapping).toBeNull()
    expect(r.report.passed).toBe(false)
    expect(r.report.blockers.join(' ')).toMatch(/encoding could not be determined/)
  })
  it('reports a readable schema mismatch, never a silent default', async () => {
    const p = path.join(tmp, 'schema.zip')
    fs.writeFileSync(p, zip({ 'x-sd1.txt': 'Participant\tCondition\nP1\tC1\n' }))
    const r = await ingestDataset(p)
    if (!r.ok) throw new Error('expected ok')
    expect(r.report.blockers.join(' ')).toMatch(/schema mismatch/)
  })
  it('parses comma and tab separated files', () => {
    expect(parseDelimited('a,b\n1,2').header).toEqual(['a', 'b'])
    expect(parseDelimited('a\tb\n1\t2').rows[0]).toEqual({ a: '1', b: '2' })
  })
})

import { normalizeHeader, parseLevelMap } from './ingest.js'

describe('real-archive schema handling (Opus, after first contact with the data)', () => {
  it('treats unit-suffixed headers as the documented columns', () => {
    expect(normalizeHeader('MT(ms)')).toBe('MT')
    expect(normalizeHeader('FingerDownUpTime(ms)')).toBe('FingerDownUpTime')
    expect(normalizeHeader('SelectX')).toBe('SelectX')
  })
  it('accepts a level map only when complete and matching the condition codes', () => {
    const codes = ['C01', 'C02', 'C03', 'C10']
    expect('map' in parseLevelMap('C10=none,C01=light,C02=medium,C03=strong', codes)).toBe(true)
    expect('error' in parseLevelMap('C10=none,C01=light,C02=medium', codes)).toBe(true)
    expect('error' in parseLevelMap('C10=none,C01=none,C02=medium,C03=strong', codes)).toBe(true)
    expect('error' in parseLevelMap('C10=none,C01=light,C02=medium,C04=strong', codes)).toBe(true)
  })
  it('ignores a level map that has no cited source', async () => {
    const p = path.join(tmp, 'opaque2.zip')
    fs.writeFileSync(p, zip({ 'x-sd1.csv': syntheticSd1(['C1', 'C2', 'C3', 'C4']) }))
    const r = await ingestDataset(p, { levelMap: 'C1=none,C2=light,C3=medium,C4=strong' })
    if (!r.ok) throw new Error('expected ok')
    expect(r.report.stimulationLevelMapping).toBeNull()
    expect(r.report.blockers.join(' ')).toMatch(/without a --level-map-source/)
  })
})
