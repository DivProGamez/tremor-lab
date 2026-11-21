/**
 * dom/inputMonitor — counts real input events reaching a specimen (Opus).
 *
 * Used to show, truthfully, that a simulation run delivers ZERO events to the
 * specimen: the simulation is geometric only. Listeners are passive and in
 * the capture phase; they never prevent or create events.
 */

export const MONITORED_EVENTS = [
  'click',
  'dblclick',
  'mousedown',
  'mouseup',
  'pointerdown',
  'pointerup',
  'touchstart',
  'touchend',
  'keydown',
  'focusin',
] as const

export interface InputMonitor {
  readonly count: () => number
  readonly reset: () => void
  readonly detach: () => void
}

export function attachInputMonitor(root: HTMLElement): InputMonitor {
  let n = 0
  const handler = () => {
    n++
  }
  for (const t of MONITORED_EVENTS) root.addEventListener(t, handler, { capture: true, passive: true })
  return {
    count: () => n,
    reset: () => {
      n = 0
    },
    detach: () => {
      for (const t of MONITORED_EVENTS) root.removeEventListener(t, handler, { capture: true })
    },
  }
}
