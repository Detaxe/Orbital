import type { OrbitElements } from '../../data/types'

export interface Vec3 {
  x: number
  y: number
  z: number
}

const TAU = Math.PI * 2

function wrap(angle: number): number {
  const turns = TAU
  let a = angle % turns
  if (a < 0) a += turns
  return a
}

/** Position in physical units (AU or km), y-up, from simplified Keplerian elements. */
export function keplerPosition(orbit: OrbitElements, days: number): Vec3 {
  const e = Math.min(Math.max(orbit.eccentricity, 0), 0.82)
  const period = orbit.periodDays === 0 ? 1 : orbit.periodDays
  const mean0 = (orbit.meanAnomalyAtEpochDeg * Math.PI) / 180
  const M = wrap(mean0 + TAU * (days / period))
  let E = e < 0.8 ? M : Math.PI
  for (let i = 0; i < 14; i += 1) {
    const f = E - e * Math.sin(E) - M
    const fp = 1 - e * Math.cos(E)
    E -= f / fp
  }
  const x = orbit.semiMajor * (Math.cos(E) - e)
  const y = orbit.semiMajor * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E)
  const w = (orbit.argumentOfPeriapsisDeg * Math.PI) / 180
  const inc = (orbit.inclinationDeg * Math.PI) / 180
  const node = (orbit.longitudeOfAscendingNodeDeg * Math.PI) / 180
  const cosw = Math.cos(w)
  const sinw = Math.sin(w)
  const x1 = x * cosw - y * sinw
  const y1 = x * sinw + y * cosw
  const cosi = Math.cos(inc)
  const sini = Math.sin(inc)
  const y2 = y1 * cosi
  const z2 = y1 * sini
  const cosO = Math.cos(node)
  const sinO = Math.sin(node)
  const x3 = x1 * cosO - y2 * sinO
  const y3 = x1 * sinO + y2 * cosO
  return { x: x3, y: z2, z: y3 }
}

export function rotateX(v: Vec3, degrees: number): Vec3 {
  const a = (degrees * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

export function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s }
}

export function length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z)
}
