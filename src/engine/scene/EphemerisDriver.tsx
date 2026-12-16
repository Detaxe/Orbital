import { useFrame } from '@react-three/fiber'
import type { CelestialBody } from '../../data/types'
import { useOrbital } from '../../store/useOrbital'
import { advanceDays, currentDays, layoutBodies } from './ephemeris'

export function EphemerisDriver({ bodies }: { bodies: readonly CelestialBody[] }) {
  useFrame((_, delta) => {
    const state = useOrbital.getState()
    const step = Math.min(delta, 0.05)
    if (!state.paused) advanceDays(step * state.daysPerSecond)
    layoutBodies(bodies, currentDays())
  }, -20)
  return null
}
