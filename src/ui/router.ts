import { useEffect, useState } from 'react'

export type Route =
  | 'splash'
  | 'workspaces'
  | 'home'
  | 'experiment'
  | 'scan'
  | 'repair'
  | 'analysis'
  | 'sessions'
  | 'protocols'
  | 'evidence'
  | 'settings'

export const ROUTES: readonly Route[] = ['splash', 'workspaces', 'home', 'experiment', 'scan', 'repair', 'analysis', 'sessions', 'protocols', 'evidence', 'settings']

export function parseHash(h: string): Route | null {
  const r = h.replace(/^#\/?/, '').split(/[?/]/)[0] ?? ''
  return (ROUTES as readonly string[]).includes(r) ? (r as Route) : null
}

export function navigate(r: Route): void {
  if (location.hash !== `#/${r}`) location.hash = `#/${r}`
}

export function useRoute(fallback: Route): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash) ?? fallback)
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash) ?? fallback)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [fallback])
  return route
}
