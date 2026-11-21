/**
 * dom/patch — scoped, reversible stylesheet patches (Opus).
 *
 * One dedicated <style> element per specimen instance. CSS text is produced by
 * engine/repair patchToCss, which rejects anything outside the allow-list.
 * Rollback empties the element; callers verify by re-extracting and comparing
 * the snapshot hash with the baseline.
 */

import type { Patch } from '../engine/repair/repair.js'
import { patchToCss } from '../engine/repair/repair.js'

function styleEl(instance: string): HTMLStyleElement {
  const id = `tl-patch-${instance}`
  let el = document.getElementById(id) as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = id
    el.setAttribute('data-tl-patch', instance)
    document.head.appendChild(el)
  }
  return el
}

export function applyPatch(instance: string, patch: Patch): string {
  const css = patchToCss(`[data-specimen-instance="${instance}"]`, patch)
  styleEl(instance).textContent = css
  return css
}

export function rollbackPatch(instance: string): void {
  const el = document.getElementById(`tl-patch-${instance}`)
  if (el) el.textContent = ''
}

export function currentPatchCss(instance: string): string {
  return document.getElementById(`tl-patch-${instance}`)?.textContent ?? ''
}

/** Force synchronous layout so a subsequent getBoundingClientRect sees the patch. */
export function flushLayout(root: HTMLElement): void {
  void root.offsetHeight
}
