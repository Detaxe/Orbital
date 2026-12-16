import type { CelestialBody, OrbitElements } from '../../data/types'

const EARTH_KM = 6371

/** Display radius. Stellar radii are compressed so planets stay reachable. */
export function sceneRadius(radiusKm: number, isStar: boolean): number {
  const ratio = Math.max(radiusKm / EARTH_KM, 0.02)
  if (isStar) return 0.92 * Math.pow(ratio, 0.4)
  return 0.24 + Math.pow(ratio, 0.55) * 0.66
}

export function sceneSemiMajor(
  orbit: OrbitElements,
  parentSceneRadius: number,
  parentRadiusKm: number,
): number {
  if (orbit.semiMajor <= 0) return parentSceneRadius * 2.2
  if (orbit.semiMajorUnit === 'AU') {
    return 10 + Math.pow(orbit.semiMajor, 0.56) * 24
  }
  const ratio = orbit.semiMajor / Math.max(parentRadiusKm, 1)
  return parentSceneRadius * (2.15 + Math.min(ratio, 28) * 0.16)
}

export function bodySceneRadius(body: CelestialBody): number {
  return sceneRadius(body.radiusKm.value ?? EARTH_KM, body.class === 'star')
}
