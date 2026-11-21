import { describe, it, expect } from 'vitest'
import { buildEvidence, parseEvidence, replayEvidence, serializeEvidence } from './evidence.js'
import { runExperiment, equalIntentWeights } from '../experiment/experiment.js'
import { makeWhatIfSpread } from '../model/sampler.js'
import { dialogPair } from '../layouts/fixtures.js'

function makeFile() {
  const s = dialogPair(8)
  const r = runExperiment(
    { seed: 99, trials: 800, sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: 12 }, intentWeights: equalIntentWeights(s), activation: 'lift' },
    s,
    makeWhatIfSpread(12),
  )
  return buildEvidence({ specimen: { id: 'dialog', label: 'Delete account dialog' }, snapshot: s, result: r, headline: 'h', pairs: [], createdAt: '2026-11-21T00:00:00Z' })
}

describe('evidence export → import → replay', () => {
  it('round-trips and reproduces the result hash', () => {
    const text = serializeEvidence(makeFile())
    const parsed = parseEvidence(text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const rep = replayEvidence(parsed.file)
    expect(rep.match).toBe(true)
    expect(rep.recomputedResultHash).toBe(parsed.file.resultHash)
  })
  it('detects a tampered configuration', () => {
    const f = JSON.parse(serializeEvidence(makeFile()))
    f.config.seed = 100
    const parsed = parseEvidence(JSON.stringify(f))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const rep = replayEvidence(parsed.file)
    expect(rep.match).toBe(false)
    expect(rep.differences.join(' ')).toMatch(/resultHash/)
  })
  it('detects tampered geometry via the snapshot hash', () => {
    const f = JSON.parse(serializeEvidence(makeFile()))
    f.snapshot.targets[0].shape.rect.w += 1
    const parsed = parseEvidence(JSON.stringify(f))
    if (!parsed.ok) throw new Error('parse failed')
    expect(replayEvidence(parsed.file).snapshotHashMatches).toBe(false)
  })
  it('rejects malformed files with readable errors', () => {
    expect(parseEvidence('not json')).toEqual({ ok: false, errors: ['Not valid JSON.'] })
    const r = parseEvidence(JSON.stringify({ format: 'other' }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/format/)
  })
})
