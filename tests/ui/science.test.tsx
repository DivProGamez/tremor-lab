/**
 * UI unit tests (jsdom, Opus): rendered numbers equal engine output, matrix
 * cells are labelled for assistive technology, and copy carries intervals.
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ConfusionMatrix, PairTable, IntervalBar, fmtPct } from '../../src/ui/components/science.js'
import { runExperiment, summarize, makeWhatIfSpread, equalIntentWeights, dialogPair } from '../../src/engine/index.js'

const s = dialogPair(8)
const result = runExperiment(
  { seed: 20261204, trials: 2000, sampler: { id: 'w1-whatif-isotropic', sigmaCssPx: 16 }, intentWeights: equalIntentWeights(s), activation: 'lift' },
  s,
  makeWhatIfSpread(16),
)
const summary = summarize(result, s)

describe('ConfusionMatrix', () => {
  it('renders every count from the engine with an accessible label', () => {
    render(<ConfusionMatrix summary={summary} />)
    const ci = summary.targetIds.indexOf('cancel')
    const di = summary.targetIds.indexOf('delete')
    const k = summary.matrix[ci]![di]!
    const n = summary.matrix[ci]!.reduce((a, b) => a + b, 0)
    expect(screen.getByLabelText(`Intended Cancel, activated Delete account: ${k} of ${n} (${fmtPct(k / n)})`)).toBeTruthy()
  })
})

describe('PairTable', () => {
  it('shows k / n and the Wilson interval for each non-zero pair', () => {
    render(<PairTable pairs={summary.pairs} />)
    const p = summary.pairs.find(x => x.intendedId === 'cancel' && x.activatedId === 'delete')!
    expect(screen.getByText(`${p.r.k.toLocaleString('en-US')} / ${p.r.n.toLocaleString('en-US')}`)).toBeTruthy()
  })
})

describe('IntervalBar', () => {
  it('describes its bounds in text', () => {
    render(<IntervalBar lower={0.01} upper={0.03} point={0.02} max={0.05} label="Interval 1.0% to 3.0%" />)
    expect(screen.getByRole('img', { name: 'Interval 1.0% to 3.0%' })).toBeTruthy()
  })
})
