/**
 * Tremor Lab app root (Opus, 2026-11-21). Replaces Kiro's placeholder shell,
 * which is preserved unchanged in src/ui/legacy/KiroAppShell.tsx.
 */

import { useCallback, useState } from 'react'
import { LabProvider, useLab } from './state/LabContext.js'
import { AppShell } from './shell/AppShell.js'
import { navigate, parseHash, useRoute, type Route } from './router.js'
import ExperimentPage from './pages/Experiment.js'
import ScanPage from './pages/Scan.js'
import RepairPage from './pages/Repair.js'
import SettingsPage from './pages/Settings.js'
import { HomePage, SplashPage, WorkspacesPage } from './pages/Overview.js'
import { SessionsPage, ProtocolsPage } from './pages/Records.js'
import { AnalysisPage, EvidencePage } from './pages/Insight.js'
import { ProbeHost } from './bench/SpecimenStage.js'

const initialHash = typeof location !== 'undefined' ? parseHash(location.hash) : null

function Routed() {
  const lab = useLab()
  const start: Route = lab.prefs.startScreen
  const [splashDone, setSplashDone] = useState(() => !(lab.prefs.showSplash && (initialHash === null || initialHash === 'splash')))
  const route = useRoute(splashDone ? start : 'splash')
  const finishSplash = useCallback(() => {
    setSplashDone(true)
    navigate(start)
  }, [start])

  if (route === 'splash') {
    return (
      <>
        <SplashPage onDone={finishSplash} />
        <ProbeHost />
      </>
    )
  }
  return (
    <AppShell route={route}>
      {route === 'workspaces' && <WorkspacesPage />}
      {route === 'home' && <HomePage />}
      {route === 'experiment' && <ExperimentPage />}
      {route === 'scan' && <ScanPage />}
      {route === 'repair' && <RepairPage />}
      {route === 'analysis' && <AnalysisPage />}
      {route === 'sessions' && <SessionsPage />}
      {route === 'protocols' && <ProtocolsPage />}
      {route === 'evidence' && <EvidencePage />}
      {route === 'settings' && <SettingsPage />}
    </AppShell>
  )
}

export default function App() {
  return (
    <LabProvider>
      <Routed />
    </LabProvider>
  )
}
