import type { CelestialBody } from '../../data/types'
import { add, keplerPosition, rotateX, scale } from '../orbits/kepler'
import { bodySceneRadius, sceneSemiMajor } from '../orbits/scale'
import type { Vec3 } from '../orbits/kepler'

const positions = new Map<string, Vec3>()
let simDays = 0

export function currentDays(): number {
  return simDays
}

export function advanceDays(days: number): void {
  simDays += days
}

export function layoutBodies(bodies: readonly CelestialBody[], days: number): void {
  const byId = new Map(bodies.map((body) => [body.id, body]))
  const stars = bodies.filter((body) => body.parentId === null)
  positions.clear()

  const place = (id: string, origin: Vec3, parentTilt: number) => {
    const body = byId.get(id)
    if (!body) return
    let local: Vec3 = { x: 0, y: 0, z: 0 }
    if (body.orbit && body.orbit.semiMajor > 0) {
      const parent = body.parentId ? byId.get(body.parentId) : undefined
      const parentRadius = parent ? bodySceneRadius(parent) : 1
      const parentKm = parent?.radiusKm.value ?? 6371
      const physical = keplerPosition(body.orbit, days)
      const sceneA = sceneSemiMajor(body.orbit, parentRadius, parentKm)
      const factor = sceneA / body.orbit.semiMajor
      local = scale(physical, factor)
      if (parent && parent.class !== 'star') local = rotateX(local, parentTilt)
    }
    const world = add(origin, local)
    positions.set(id, world)
    const tilt = body.class === 'star' ? 0 : (body.axialTiltDeg.value ?? 0)
    for (const child of bodies) {
      if (child.parentId === id) place(child.id, world, tilt)
    }
  }

  for (const star of stars) place(star.id, { x: 0, y: 0, z: 0 }, 0)
}

export function getPosition(id: string): Vec3 {
  return positions.get(id) ?? { x: 0, y: 0, z: 0 }
}

export function orbitSamples(body: CelestialBody, parent: CelestialBody | null, count = 128): Vec3[] {
  if (!body.orbit) return []
  const parentRadius = parent ? bodySceneRadius(parent) : 1
  const parentKm = parent?.radiusKm.value ?? 6371
  const sceneA = sceneSemiMajor(body.orbit, parentRadius, parentKm)
  const factor = sceneA / body.orbit.semiMajor
  const points: Vec3[] = []
  for (let i = 0; i <= count; i += 1) {
    const day = (body.orbit.periodDays * i) / count
    const physical = keplerPosition(
      { ...body.orbit, meanAnomalyAtEpochDeg: 0 },
      day,
    )
    points.push(scale(physical, factor))
  }
  return points
}

export function homeOrbitDistance(bodies: readonly CelestialBody[]): number {
  const planets = bodies.filter((body) => body.orbit && body.parentId && bodies.some((p) => p.id === body.parentId && p.class === 'star'))
  const distances = planets
    .map((body) => sceneSemiMajor(body.orbit!, 1, 6371))
    .sort((a, b) => a - b)
  if (distances.length === 0) return 48
  const index = Math.min(distances.length - 1, 4)
  return frameDistance(distances[index])
}

export function fullOrbitDistance(bodies: readonly CelestialBody[]): number {
  let max = 24
  for (const body of bodies) {
    if (!body.orbit || body.orbit.semiMajorUnit !== 'AU') continue
    max = Math.max(max, sceneSemiMajor(body.orbit, 1, 6371))
  }
  return frameDistance(max)
}

export function frameDistance(orbit: number): number {
  return Math.max(26, orbit * 2.15)
}
