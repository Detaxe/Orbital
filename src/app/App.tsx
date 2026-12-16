import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { ExplorationCanvas } from '../features/exploration/ExplorationCanvas'
import { Chrome } from '../components/Chrome'
import { bootPersistence, useOrbital } from '../store/useOrbital'

const CatalogPanel = lazy(() => import('../features/discovery/CatalogPanel'))
const ForgePanel = lazy(() => import('../features/planet-generator/ForgePanel'))
const SettingsPanel = lazy(() => import('../components/SettingsPanel'))

export function App() {
  const panel = useOrbital((state) => state.panel)

  useEffect(() => {
    void bootPersistence()
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (event.key === 'Escape') {
        event.preventDefault()
        useOrbital.getState().releaseView()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="app">
      <SkyError>
        <ExplorationCanvas />
      </SkyError>
      <Chrome />
      <Suspense fallback={panel === 'none' ? null : <p className="sheet-fallback">Opening.</p>}>
        {panel === 'catalog' ? <CatalogPanel /> : null}
        {panel === 'forge' ? <ForgePanel /> : null}
        {panel === 'settings' ? <SettingsPanel /> : null}
      </Suspense>
    </div>
  )
}

class SkyError extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null }

  static getDerivedStateFromError(error: Error) {
    return { message: error.message }
  }

  render() {
    if (!this.state.message) return this.props.children
    return (
      <div className="sky-error" role="alert">
        <p>The sky failed to draw.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}
