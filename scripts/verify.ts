import assert from 'node:assert/strict'
import { buildWorld } from '../src/engine/procedural/generate'
import { keplerPosition } from '../src/engine/orbits/kepler'
import { sceneRadius, sceneSemiMajor } from '../src/engine/orbits/scale'
import type { ForgeInput, OrbitElements } from '../src/data/types'

const input: ForgeInput = {
  seed: 'Vesper',
  class: 'terrestrial',
  climate: 'temperate',
  relief: 0.55,
  clouds: 0.45,
  atmosphere: 0.55,
  temperatureK: 285,
  tiltDeg: 18,
  rotationHours: 22,
  rings: true,
  moonCount: 2,
}

const first = buildWorld(input)
const second = buildWorld({ ...input, seed: 'vesper' })
assert.deepEqual(first, second)

const other = buildWorld({ ...input, seed: 'other-seed' })
assert.notEqual(first.system.name, other.system.name)

const circle: OrbitElements = {
  semiMajor: 1,
  semiMajorUnit: 'AU',
  eccentricity: 0,
  inclinationDeg: 0,
  longitudeOfAscendingNodeDeg: 0,
  argumentOfPeriapsisDeg: 0,
  meanAnomalyAtEpochDeg: 0,
  periodDays: 365,
  distanceProvenance: 'synthetic',
  periodProvenance: 'synthetic',
}
const atEpoch = keplerPosition(circle, 0)
const atQuarter = keplerPosition(circle, 365 / 4)
assert.ok(Math.abs(atEpoch.x - 1) < 1e-6 && Math.abs(atEpoch.y) < 1e-6 && Math.abs(atEpoch.z) < 1e-6)
assert.ok(Math.abs(atQuarter.x) < 1e-4 && Math.abs(atQuarter.z - 1) < 1e-4)

const sun = sceneRadius(696340, true)
const mercuryOrbit = sceneSemiMajor(
  { ...circle, semiMajor: 0.387 },
  sun,
  696340,
)
assert.ok(mercuryOrbit > sun, `Mercury orbit ${mercuryOrbit} should sit outside the Sun ${sun}`)

console.log('verify ok')
