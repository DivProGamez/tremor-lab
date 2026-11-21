/**
 * Ingestion tool unit tests.
 *
 * Tests verify:
 * - Absent archive returns { ok: false } with clear K1 BLOCKED message
 * - validateSd1Header: conforming header passes
 * - validateSd1Header: missing column is flagged
 *
 * These tests do NOT require the real phone_data.zip.
 */
import { describe, it, expect } from 'vitest'
import { ingestDataset, validateSd1Header } from './ingest.js'
import { SD1_COLUMNS } from './schema.js'

describe('ingestDataset — absent archive', () => {
  it('returns ok: false with K1 BLOCKED message when archive is absent', async () => {
    const result = await ingestDataset('data/raw/DOES_NOT_EXIST.zip')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors[0]).toMatch(/K1 BLOCKED/)
      expect(result.errors.some(e => e.includes('doi.org'))).toBe(true)
    }
  })
})

describe('validateSd1Header', () => {
  const allColumns = SD1_COLUMNS.join('\t')

  it('all required columns present → all checks pass', () => {
    const checks = validateSd1Header(allColumns)
    expect(checks.every(c => c.present)).toBe(true)
  })

  it('correct count of columns checked', () => {
    const checks = validateSd1Header(allColumns)
    expect(checks).toHaveLength(SD1_COLUMNS.length)
  })

  it('missing Participant column → flagged as absent', () => {
    const withoutParticipant = SD1_COLUMNS.filter(c => c !== 'Participant').join('\t')
    const checks = validateSd1Header(withoutParticipant)
    const participantCheck = checks.find(c => c.column === 'Participant')
    expect(participantCheck?.present).toBe(false)
  })

  it('missing SensorT column → flagged as absent', () => {
    const withoutSensorT = SD1_COLUMNS.filter(c => c !== 'SensorT').join('\t')
    const checks = validateSd1Header(withoutSensorT)
    const sensorTCheck = checks.find(c => c.column === 'SensorT')
    expect(sensorTCheck?.present).toBe(false)
  })

  it('extra columns in header do not cause failures', () => {
    const withExtra = allColumns + '\tExtraColumn\tAnotherExtra'
    const checks = validateSd1Header(withExtra)
    expect(checks.every(c => c.present)).toBe(true)
  })

  it('empty header flags all columns as absent', () => {
    const checks = validateSd1Header('')
    expect(checks.every(c => !c.present)).toBe(true)
  })
})
