/**
 * M1, calibration registry and participant bootstrap (Opus). Uses a small
 * SYNTHETIC calibration fixture (made-up offsets, not study data) so engine
 * tests stay independent of data/calibration.json.
 */
import { describe, it, expect } from 'vitest'
import { makeEmpiricalResampler, validateCalibration } from './m1.js'
import { registerCalibration, getCalibration, type LoadedCalibration } from './calibrationRegistry.js'
import { CounterDraws } from '../rng/philox.js'
import { runExperiment, equalIntentWeights, type ExperimentConfig } from '../experiment/experiment.js'
import { dialogPair, isolatedCircle } from '../layouts/fixtures.js'
import { participantBootstrap, resampleParticipants } from '../stats/bootstrap.js'
import { buildEvidence, parseEvidence, replayEvidence, serializeEvidence, samplerFromSpec } from '../evidence/evidence.js'
import { summarize } from '../stats/summary.js'

function fixture(): LoadedCalibration {
  const participants = ['S1', 'S2', 'S3', 'S4']
  const tables = (['none', 'light', 'medium', 'strong'] as const).flatMap((level, li) =>
    [34, 51, 82].map(w => {
      const dx: number[] = []
      const dy: number[] = []
      const p: number[] = []
      for (let i = 0; i < 40; i++) {
        const sp = 4 + li * 3 + (i % 4)
        dx.push(((i * 7) % 11) - 5 + (i % 2 ? sp : -sp) * 0.5)
        dy.push(((i * 5) % 9) - 4)
        p.push(i % 4)
      }
      return { level, targetWidthCssPx: w, dxValues: dx, dyValues: dy, participantIndices: p }
    }),
  )
  return { sourceDoi: 'synthetic', archiveHash: 'a'.repeat(64), devicePxPerCssPx: 2.6, participants, supportedWidthRangeCssPx: [34, 82], offsetTables: tables }
}

const cal = fixture()
const hash = registerCalibration(cal)

const cfg = (s = dialogPair(8), level: 'none' | 'strong' = 'strong', seed = 3): ExperimentConfig => ({
  seed,
  trials: 600,
  sampler: { id: 'm1-empirical', level, calibrationHash: hash },
  intentWeights: equalIntentWeights(s),
  activation: 'lift',
})

describe('M1 empirical resampler', () => {
  it('accepts a valid calibration and rejects malformed ones', () => {
    expect(validateCalibration(cal)).toEqual([])
    expect(validateCalibration({ ...cal, archiveHash: 'x' }).length).toBeGreaterThan(0)
  })
  it('consumes a fixed number of draws per trial and returns recorded offsets (rotated)', () => {
    const m = makeEmpiricalResampler(cal, 'strong', hash)
    const d = new CounterDraws(1, 2, 3)
    const o = m.offset(d, { intended: dialogPair(8).targets[0]!, effectiveWidth: 51 })
    expect(d.consumed).toBe(3)
    const t = cal.offsetTables.find(x => x.level === 'strong' && x.targetWidthCssPx === 51)!
    const radii = t.dxValues.map((dx, i) => Math.hypot(dx, t.dyValues[i]!).toFixed(9))
    expect(radii).toContain(Math.hypot(o.dx, o.dy).toFixed(9))
  })
  it('is deterministic and replayable through the registry', () => {
    const s = dialogPair(8)
    const a = runExperiment(cfg(s), s, samplerFromSpec(cfg(s).sampler))
    const b = runExperiment(cfg(s), s, makeEmpiricalResampler(getCalibration(hash)!, 'strong', hash))
    expect(a.resultHash).toBe(b.resultHash)
    const file = buildEvidence({ specimen: { id: 'dialog', label: 'D' }, snapshot: s, result: a, headline: '', pairs: [], createdAt: 'x' })
    const p = parseEvidence(serializeEvidence(file))
    if (!p.ok) throw new Error(p.errors.join())
    expect(replayEvidence(p.file).match).toBe(true)
  })
  it('an isolated target never produces a wrong-target outcome (K3 under M1)', () => {
    const s = isolatedCircle(34)
    expect(summarize(runExperiment(cfg(s), s, samplerFromSpec(cfg(s).sampler)), s).totals.wrong).toBe(0)
  })
  it('replay fails with a readable error when the calibration is not loaded', () => {
    expect(() => samplerFromSpec({ id: 'm1-empirical', level: 'strong', calibrationHash: 'b'.repeat(64) })).toThrow(/not loaded/)
  })
})

describe('participant bootstrap', () => {
  it('resamples participants deterministically with replacement', () => {
    const a = resampleParticipants(24, 7, 0)
    expect(a).toEqual(resampleParticipants(24, 7, 0))
    expect(a.every(i => i >= 0 && i < 24)).toBe(true)
    expect(resampleParticipants(24, 7, 1)).not.toEqual(a)
  })
  it('gives reproducible intervals that contain the full-sample estimate here', () => {
    const s = dialogPair(4)
    const c = cfg(s)
    const full = summarize(runExperiment(c, s, samplerFromSpec(c.sampler)), s).pairs.find(p => p.intendedId === 'cancel' && p.activatedId === 'delete')!
    const iv = participantBootstrap({ config: c, snapshot: s, cal, calHash: hash, level: 'strong', pairKeys: ['cancel|delete'], replicates: 60 })
    const again = participantBootstrap({ config: c, snapshot: s, cal, calHash: hash, level: 'strong', pairKeys: ['cancel|delete'], replicates: 60 })
    expect(iv).toEqual(again)
    expect(iv['cancel|delete']!.lower).toBeLessThanOrEqual(iv['cancel|delete']!.upper)
    expect(iv['cancel|delete']!.lower).toBeLessThanOrEqual(full.r.rate + 1e-9)
    expect(iv['cancel|delete']!.upper).toBeGreaterThanOrEqual(full.r.rate - 1e-9)
  })
})
