/**
 * End-to-end flow (Opus): run → propose → preview → compare → rollback →
 * export → import → replay hash match. Runs in Chromium, Firefox and WebKit.
 */
import { test, expect } from '@playwright/test'
import * as fs from 'node:fs'
import { openFresh, runExperiment, installEventSpy, spiedEvents, CAL_HASH } from './helpers'
import { parseEvidence, replayEvidence } from '../../src/engine/evidence/evidence'

test('initial load shows the real specimen, a Run button and no numbers', async ({ page }) => {
  await openFresh(page)
  await expect(page.locator('[data-specimen-instance="bench"] [data-tl-target="delete"]')).toBeVisible()
  await expect(page.locator('[data-specimen-instance="bench"] [data-tl-target="cancel"]')).toBeVisible()
  await expect(page.getByTestId('run')).toBeEnabled()
  await expect(page.getByText('No numbers are shown before a run.')).toBeVisible()
  await expect(page.getByTestId('headline')).toHaveCount(0)
})

test('full flow with zero input events reaching the specimen', async ({ page }) => {
  await openFresh(page)
  await installEventSpy(page)
  await runExperiment(page)
  // Spy counted every capture-phase input event on all specimen instances during the run.
  expect(await spiedEvents(page)).toEqual([])
  await expect(page.getByTestId('input-events')).toHaveText('0 during the run')
  const headline = await page.getByTestId('headline').innerText()
  expect(headline).toMatch(/^Of \d+ attempts aimed at Cancel, \d+ (was|were) classified as activating Delete account \(\d+\.\d%, (participant )?interval \d+\.\d%–\d+\.\d%\)/)
  // Default model is M1: the participant-bootstrap interval follows and the headline is rewritten with it.
  await expect(page.getByTestId('participant-interval')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('headline')).toContainText('participant interval')
  await expect(page.getByTestId('headline')).toContainText('inferred level coding')
  const resultHash = (await page.getByTestId('result-hash').innerText()).trim()
  expect(resultHash).toMatch(/^[0-9a-f]{64}$/)

  // Export evidence and replay it in Node with the same engine.
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export evidence/ }).first().click()])
  const file = await dl.path()
  const text = fs.readFileSync(file!, 'utf8')
  const parsed = parseEvidence(text)
  expect(parsed.ok).toBe(true)
  if (!parsed.ok) return
  expect(parsed.file.resultHash).toBe(resultHash)
  expect(parsed.file.config.sampler).toEqual({ id: 'm1-empirical', level: 'strong', calibrationHash: CAL_HASH })
  const rep = replayEvidence(parsed.file)
  expect(rep.match).toBe(true)

  // Repair: propose, apply the top candidate, compare, roll back.
  await page.getByRole('button', { name: /Propose a repair/ }).click()
  await expect(page).toHaveURL(/#\/repair/)
  const apply = page.locator('.candidate').getByRole('button', { name: 'Apply in preview' }).first()
  await expect(apply).toBeVisible({ timeout: 30_000 })
  await apply.click()
  await expect(page.getByText('Paired comparison')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/Same seed · same trial indices · same assumptions\./)).toBeVisible()
  await expect(page.getByText('geometry match').first()).toBeVisible()
  expect(await spiedEvents(page)).toEqual([])
  await page.getByRole('button', { name: 'Roll back' }).click()
  await expect(page.getByText('rollback verified')).toBeVisible()

  // Import the exported file through the UI and check the replay verdict.
  await page.goto('/#/evidence')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose evidence file' }).click()])
  await chooser.setFiles(file!)
  await expect(page.getByText(`Replay hash matches: ${resultHash}`)).toBeVisible({ timeout: 30_000 })
})

test('tampered evidence is reported as a replay mismatch', async ({ page }, info) => {
  await openFresh(page)
  await runExperiment(page)
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export evidence/ }).first().click()])
  const j = JSON.parse(fs.readFileSync((await dl.path())!, 'utf8'))
  j.config.seed = j.config.seed + 1
  const tampered = info.outputPath('tampered.json')
  fs.writeFileSync(tampered, JSON.stringify(j))
  await page.goto('/#/evidence')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose evidence file' }).click()])
  await chooser.setFiles(tampered)
  await expect(page.getByText(/Replay hash differs/)).toBeVisible({ timeout: 30_000 })
})

test('sessions persist, replay verifies and delete asks for confirmation', async ({ page }) => {
  await openFresh(page)
  await runExperiment(page)
  await page.goto('/#/sessions')
  await expect(page.getByRole('button', { name: 'S-0001', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Replay S-0001' }).click()
  await expect(page.getByText('Replay reproduced the result')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('.badge', { hasText: 'replay verified' }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Delete S-0001' }).click()
  await expect(page.getByRole('dialog', { name: /Delete S-0001/ })).toBeVisible()
  await page.getByRole('button', { name: 'Delete session' }).click()
  await expect(page.getByText('No sessions yet')).toBeVisible()
})
