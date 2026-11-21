/**
 * DOM oracle agreement, keyboard-only operation, axe scan, reduced motion and
 * narrow/zoomed layout (Opus).
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import * as fs from 'node:fs'
import { openFresh, runExperiment } from './helpers'

for (const specimen of ['dialog', 'toolbar', 'list', 'settings']) {
  test(`oracle: geometric classifier vs elementFromPoint — ${specimen}`, async ({ page, browserName }) => {
    await openFresh(page, 'evidence', { defaultSpecimen: specimen })
    await page.getByRole('button', { name: 'Measure agreement' }).click()
    const value = page.locator('.oracle-grid .stat .value')
    await expect(value).toBeVisible()
    const text = await value.innerText()
    const pct = parseFloat(text)
    fs.mkdirSync('test-results', { recursive: true })
    const out = `test-results/oracle-${browserName}.json`
    const prev = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}
    const disagreements = await page.locator('.oracle-grid .plain-list li').allInnerTexts()
    prev[specimen] = { agreement: text, detail: await page.locator('.oracle-grid .stat .ci').innerText(), firstDisagreements: disagreements }
    fs.writeFileSync(out, JSON.stringify(prev, null, 2))
    expect(pct).toBeGreaterThanOrEqual(98)
  })
}

test('keyboard only: reach Run, run, and move through the confusion matrix', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not Tab to buttons by default (macOS "Full Keyboard Access" off); covered in Chromium/Firefox.')
  await openFresh(page)
  await page.locator('body').focus()
  let found = false
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'run')) {
      found = true
      break
    }
  }
  expect(found).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('headline')).toBeVisible({ timeout: 30_000 })
  const cell = page.locator('table.matrix td[tabindex="0"]')
  await cell.focus()
  await page.keyboard.press('ArrowRight')
  const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
  expect(label).toMatch(/^Intended Cancel, activated Delete account: \d+ of \d+/)
})

test('axe: no serious or critical violations on each route', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'axe scan run once, in Chromium')
  await openFresh(page)
  await runExperiment(page)
  const report: Record<string, { id: string; impact: string | null | undefined; nodes: number }[]> = {}
  for (const route of ['workspaces', 'home', 'experiment', 'scan', 'repair', 'analysis', 'sessions', 'protocols', 'evidence', 'settings']) {
    await page.goto('/#/' + route)
    await page.waitForTimeout(300)
    const r = await new AxeBuilder({ page }).exclude('.probe-host').analyze()
    report[route] = r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))
  }
  fs.mkdirSync('test-results', { recursive: true })
  fs.writeFileSync('test-results/axe-report.json', JSON.stringify(report, null, 2))
  const serious = Object.entries(report).flatMap(([r, vs]) => vs.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${r}:${v.id}`))
  expect(serious).toEqual([])
})

test('reduced motion: results appear without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFresh(page)
  await page.getByTestId('run').click()
  await expect(page.getByTestId('headline')).toBeVisible({ timeout: 10_000 })
})

test('narrow viewport (≈200% zoom at 1280 px): no horizontal page overflow, bench first', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 })
  await openFresh(page)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  const order = await page.evaluate(() => {
    const y = (s: string) => document.querySelector(s)!.getBoundingClientRect().top
    return { bench: y('.col-bench'), run: y('.col-run'), readout: y('.col-readout'), protocol: y('.col-protocol') }
  })
  expect(order.bench).toBeLessThan(order.run)
  expect(order.run).toBeLessThan(order.readout)
  expect(order.readout).toBeLessThan(order.protocol)
  await runExperiment(page)
})
