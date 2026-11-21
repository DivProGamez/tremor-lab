import { expect, type Page } from '@playwright/test'
import * as fs from 'node:fs'
import { registerCalibration } from '../../src/engine/model/calibrationRegistry'

/** Node-side replay needs the same calibration the app loads. */
export const CAL_HASH = registerCalibration(JSON.parse(fs.readFileSync('data/calibration.json', 'utf8')))

/** Fresh lab: clear local data, skip the splash, open a route. */
export async function openFresh(page: Page, route = 'experiment', prefs: Record<string, unknown> = {}) {
  await page.goto('/#/' + route)
  await page.evaluate(p => {
    localStorage.clear()
    localStorage.setItem('tremorlab.prefs.v1', JSON.stringify({ showSplash: false, ...p }))
  }, prefs)
  await page.goto('/#/' + route)
  await page.reload()
  await expect(page.locator('[data-specimen-instance="base"]')).toHaveCount(1)
}

export async function runExperiment(page: Page) {
  await page.getByTestId('run').click()
  await expect(page.getByTestId('headline')).toBeVisible({ timeout: 30_000 })
}

/** Install capture-phase listeners on every specimen root that count real input events. */
export async function installEventSpy(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __tlEvents: string[] }
    w.__tlEvents = []
    const types = ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'keydown', 'focusin', 'input', 'change']
    document.querySelectorAll('[data-specimen-root]').forEach(root => {
      for (const t of types) root.addEventListener(t, e => w.__tlEvents.push(`${t}@${(root as HTMLElement).dataset['specimenInstance']}:${(e.target as HTMLElement).tagName}`), { capture: true })
    })
  })
}

export async function spiedEvents(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __tlEvents: string[] }).__tlEvents)
}
