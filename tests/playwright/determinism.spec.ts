/**
 * K2 cross-engine reproducibility (Opus). The same seed/config on the same
 * rendered specimen must give the same snapshot hash and result hash in
 * Chromium, Firefox and WebKit, and Node must reproduce the browser's hash
 * from the exported evidence. Each browser writes its hashes to
 * test-results/k2-<browser>.json for the cross-browser comparison script.
 */
import { test, expect } from '@playwright/test'
import * as fs from 'node:fs'
import { openFresh, runExperiment } from './helpers' // helpers also registers data/calibration.json for Node replay
import { parseEvidence, replayEvidence } from '../../src/engine/evidence/evidence'

const SPECIMENS = ['dialog', 'toolbar', 'list', 'settings']

// What-if (W1) on every specimen, plus the dataset model (M1, strong) on two specimens.
const CASES = [...SPECIMENS.map(specimen => ({ specimen, model: 'w1' })), { specimen: 'dialog', model: 'm1' }, { specimen: 'settings', model: 'm1' }]

for (const { specimen, model } of CASES) {
  test(`K2: ${specimen} (${model}) hashes match Node replay`, async ({ page, browserName }) => {
    await openFresh(page, 'experiment', { defaultSpecimen: specimen, defaultSeed: 424242, defaultTrials: 1000, defaultSigma: 12, defaultModel: model, defaultLevel: 'strong' })
    await runExperiment(page)
    const resultHash = (await page.getByTestId('result-hash').innerText()).trim()
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export evidence/ }).first().click()])
    const parsed = parseEvidence(fs.readFileSync((await dl.path())!, 'utf8'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const rep = replayEvidence(parsed.file)
    expect(rep.recomputedResultHash).toBe(resultHash)
    expect(rep.match).toBe(true)
    fs.mkdirSync('test-results', { recursive: true })
    const out = `test-results/k2-${browserName}.json`
    const prev = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}
    prev[`${specimen}-${model}`] = { snapshotHash: parsed.file.snapshotHash, resultHash, nodeReplay: rep.recomputedResultHash }
    fs.writeFileSync(out, JSON.stringify(prev, null, 2))
  })
}
