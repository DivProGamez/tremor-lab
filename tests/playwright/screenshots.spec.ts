/**
 * Captures REAL screenshots of the production build for the design audit
 * (Opus). Writes docs/design/actual-screenshots/<viewport>/<route>.png.
 * Run only in Chromium: `npx playwright test screenshots --project=chromium`.
 */
import { test, expect, type Page } from '@playwright/test'
import * as fs from 'node:fs'
import { openFresh, runExperiment } from './helpers'

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
]

async function shot(page: Page, dir: string, name: string, full = false) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: full })
}

for (const vp of VIEWPORTS) {
  test(`screenshots ${vp.name}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium')
    test.setTimeout(180_000)
    await page.setViewportSize({ width: vp.width, height: vp.height })
    const dir = `docs/design/actual-screenshots/${vp.name}`
    fs.mkdirSync(dir, { recursive: true })

    // Splash (AM-1): real start-up steps; capture while it is on screen.
    await page.goto('/#/experiment')
    await page.evaluate(() => localStorage.clear())
    await page.goto('/')
    await page.reload()
    await expect(page.locator('.splash')).toBeVisible()
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${dir}/01-splash.png` })

    await openFresh(page, 'experiment')
    await shot(page, dir, '04a-experiment-before-run')
    await runExperiment(page)
    await shot(page, dir, '04-experiment')
    if (vp.width < 800) await shot(page, dir, '04-experiment-full', true)
    await page.goto('/#/workspaces')
    await shot(page, dir, '02-workspaces')
    await page.goto('/#/home')
    await shot(page, dir, '03-home')
    await page.goto('/#/scan')
    await shot(page, dir, '05-scan')
    await page.goto('/#/repair')
    await page.getByRole('button', { name: /Propose a repair/ }).click()
    await page.locator('.candidate').getByRole('button', { name: 'Apply in preview' }).first().click({ timeout: 30_000 })
    await expect(page.getByText('Paired comparison')).toBeVisible({ timeout: 30_000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(page, dir, '06-repair')
    await shot(page, dir, '06-repair-full', true)
    await page.goto('/#/sessions')
    await page.getByRole('button', { name: 'S-0001', exact: true }).click()
    await shot(page, dir, '07-sessions')
    await page.goto('/#/settings')
    await shot(page, dir, '08-settings')
    await page.goto('/#/analysis')
    await page.getByRole('button', { name: 'Run sweeps' }).click()
    await expect(page.getByText('Sweep table')).toBeVisible({ timeout: 60_000 })
    await shot(page, dir, '09-analysis')
    await page.goto('/#/evidence')
    await page.getByRole('button', { name: 'Measure agreement' }).click()
    await shot(page, dir, '10-evidence')
    await page.goto('/#/protocols')
    await shot(page, dir, '11-protocols')
  })
}
