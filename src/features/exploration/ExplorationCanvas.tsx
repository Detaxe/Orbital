import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { EphemerisDriver } from '../../engine/scene/EphemerisDriver'
import { Starfield } from '../../engine/scene/Starfield'
import { SystemBodies } from '../../engine/planets/Bodies'
import { profileFor } from '../../engine/quality'
import { CameraRig } from './CameraRig'
import { skyBodies, useOrbital } from '../../store/useOrbital'

function PixelRatio({ dpr }: { dpr: number }) {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, dpr))
  }, [dpr, gl])
  return null
}

function FirstFrame() {
  const sent = useRef(false)
  useFrame(() => {
    if (sent.current) return
    sent.current = true
    useOrbital.getState().markFrame()
  })
  return null
}

export function ExplorationCanvas() {
  const panel = useOrbital((state) => state.panel)
  const systemId = useOrbital((state) => state.systemId)
  const saved = useOrbital((state) => state.saved)
  const workshop = useOrbital((state) => state.workshop)
  const bodies = useMemo(
    () => skyBodies({ panel, systemId, saved, workshop }),
    [panel, saved, systemId, workshop],
  )
  const systemKey = panel === 'forge' ? 'workshop' : systemId
  const quality = useOrbital((state) => state.quality)
  const performanceMode = useOrbital((state) => state.performanceMode)
  const effects = useOrbital((state) => state.effects)
  const profile = profileFor(quality, performanceMode, effects)

  return (
    <Canvas
      className="sky"
      camera={{ fov: 42, near: 0.08, far: 9000, position: [0, 28, 110] }}
      gl={{
        antialias: quality !== 'low',
        alpha: false,
        powerPreference: 'high-performance',
        logarithmicDepthBuffer: true,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor('#07080b')
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
    >
      <PixelRatio dpr={profile.dpr} />
      <FirstFrame />
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => useOrbital.getState().stepQualityDown()}
      />
      <EphemerisDriver bodies={bodies} />
      <CameraRig />
      <Starfield profile={profile} />
      <SystemBodies key={systemKey} bodies={bodies} profile={profile} />
    </Canvas>
  )
}
