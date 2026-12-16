import type {
  AtmosphereRecord,
  CelestialBody,
  ForgeClimate,
  ForgeInput,
  StarSystem,
  SurfaceVisual,
} from '../../data/types'
import { measurement } from '../../data/types'
import { hashString, mulberry32, pick, unitFloat } from './random'

const SYLLABLES = ['ke', 'va', 'or', 'syl', 'mir', 'cael', 'nyx', 'aer', 'ith', 'qua', 'vel', 'ryn', 'os', 'lum', 'tar', 'sen']
const ENDINGS = ['a', 'e', 'i', 'ara', 'ion', 'is', 'ea', 'or', 'um', 'en']

const CLASS_PALETTES: Record<ForgeInput['class'], Array<[string, string, string, string]>> = {
  rocky: [
    ['#8d8378', '#5c564e', '#c8bba8', '#3e3832'],
    ['#a08a78', '#6a5346', '#d8c4ae', '#4a342c'],
  ],
  terrestrial: [
    ['#1d4f86', '#6d8f52', '#c6b48a', '#f2f5f4'],
    ['#245e78', '#8aa05a', '#d2c2a0', '#e7e4dc'],
  ],
  'gas-giant': [
    ['#d7b48a', '#a67b4b', '#f3e6cf', '#b85c38'],
    ['#e0c39a', '#c48a58', '#f7efe2', '#8a5a3c'],
  ],
  'ice-giant': [
    ['#b7e0dc', '#6eafb8', '#e7f4f3', '#3e7f8c'],
    ['#9eb8e6', '#4d6eaa', '#d5e2f6', '#2e4e86'],
  ],
  'ice-world': [
    ['#d5e4ea', '#f7fbfb', '#9db4c0', '#e7eef2'],
    ['#e4eef2', '#c5d8e0', '#f8fbfc', '#8aa4b0'],
  ],
  desert: [
    ['#c4844e', '#8a4e32', '#e6c49a', '#5c301c'],
    ['#d2a06a', '#a86a3c', '#f0ddb8', '#6a4024'],
  ],
  ocean: [
    ['#123e66', '#1d6a78', '#d5e4ea', '#0c2838'],
    ['#0e4a62', '#3d8a78', '#e4f0ea', '#123040'],
  ],
  volcanic: [
    ['#2a2422', '#4a3028', '#1a1412', '#e25a28'],
    ['#3a2824', '#5c382c', '#221816', '#ff6a32'],
  ],
  'barren-moon': [
    ['#c8c2b8', '#8a857c', '#ece7df', '#4e4a44'],
    ['#b0aea6', '#6e6c66', '#dedcd4', '#3a3834'],
  ],
}

export function stableKey(input: ForgeInput): string {
  return [
    input.seed.trim().toLowerCase(),
    input.class,
    input.climate,
    round(input.relief),
    round(input.clouds),
    round(input.atmosphere),
    Math.round(input.temperatureK),
    round(input.tiltDeg),
    round(input.rotationHours),
    input.rings ? 'rings' : 'plain',
    String(Math.round(input.moonCount)),
  ].join('|')
}

function round(n: number): string {
  return n.toFixed(3)
}

export function worldName(seed: string): string {
  const rng = mulberry32(hashString(`name:${seed.trim().toLowerCase()}`))
  const parts = [pick(rng, SYLLABLES), pick(rng, SYLLABLES), pick(rng, ENDINGS)]
  const raw = parts.join('')
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function climateShift(climate: ForgeClimate, ocean: number, ice: number, emissive: number) {
  if (climate === 'arid') return { ocean: Math.min(ocean, 0.08), ice: Math.min(ice, 0.05), emissive }
  if (climate === 'temperate') return { ocean: Math.max(ocean, 0.42), ice: 0.25, emissive: Math.min(emissive, 0.05) }
  if (climate === 'frozen') return { ocean: 0.15, ice: 0.9, emissive: 0 }
  if (climate === 'molten') return { ocean: 0, ice: 0, emissive: Math.max(emissive, 0.75) }
  return { ocean, ice, emissive }
}

function atmosphereFor(input: ForgeInput): AtmosphereRecord | null {
  if (input.atmosphere < 0.04) return null
  const tint =
    input.class === 'volcanic'
      ? '#e8a07a'
      : input.class === 'ice-world' || input.class === 'ice-giant'
        ? '#c5e4ea'
        : input.class === 'desert'
          ? '#e6c49a'
          : input.class === 'gas-giant'
            ? '#f0d8b4'
            : '#9eb6d2'
  const note =
    input.atmosphere > 0.75
      ? 'A thick haze is part of the drawing. No gas mixture is claimed.'
      : 'A thin haze is part of the drawing. No gas mixture is claimed.'
  return {
    provenance: 'synthetic',
    pressureBar: null,
    composition: [],
    note,
    tint,
    thickness: 0.15 + input.atmosphere * 0.9,
  }
}

function visualFor(input: ForgeInput, rng: () => number): SurfaceVisual {
  const base = pick(rng, CLASS_PALETTES[input.class])
  let ocean = input.class === 'ocean' ? 0.72 : input.class === 'terrestrial' ? 0.46 : 0.04
  let ice = input.class === 'ice-world' || input.class === 'ice-giant' ? 0.85 : input.class === 'terrestrial' ? 0.35 : 0.08
  let emissive = input.class === 'volcanic' ? 0.7 : 0
  const shifted = climateShift(input.climate, ocean, ice, emissive)
  ocean = shifted.ocean
  ice = shifted.ice
  emissive = shifted.emissive
  if (input.temperatureK > 500) {
    ice = 0
    ocean = Math.min(ocean, 0.05)
  }
  if (input.temperatureK < 180 && input.class !== 'volcanic') ice = Math.max(ice, 0.7)
  return {
    seed: hashString(`vis:${input.seed.trim().toLowerCase()}`) % 997,
    palette: base,
    relief: input.class === 'gas-giant' || input.class === 'ice-giant' ? input.relief * 0.15 : input.relief,
    ocean,
    ice,
    clouds: input.class === 'gas-giant' || input.class === 'ice-giant' ? 0 : input.clouds,
    roughness: input.class === 'ocean' || input.class === 'ice-world' ? 0.22 : 0.72,
    emissive,
  }
}

export function worldId(input: ForgeInput): string {
  return `synth-${hashString(stableKey(input)).toString(16)}`
}

export function buildWorld(input: ForgeInput, systemId = worldId(input)): { system: StarSystem; bodies: CelestialBody[] } {
  const id = systemId
  const seed = input.seed.trim().toLowerCase()
  const rng = mulberry32(hashString(`${seed}|${input.class}`))
  const name = worldName(seed)
  const starId = `${id}-star`
  const starTemp = Math.round(unitFloat(rng, 3400, 6200))
  const starRadius = Math.round(unitFloat(rng, 400000, 900000))
  const star: CelestialBody = {
    id: starId,
    name: `${name} Primary`,
    systemId: id,
    parentId: null,
    class: 'star',
    record: 'synthetic',
    summary: `Primary of a generated system. Nothing here is a published object. Seed ${seed}.`,
    radiusKm: measurement(starRadius, 'km', 'synthetic', 'Chosen for the drawing.'),
    massEarth: measurement(Math.round(unitFloat(rng, 180000, 420000)), 'Earth', 'synthetic'),
    temperatureK: measurement(starTemp, 'K', 'synthetic', 'A color temperature for the lamp, not a survey.'),
    temperatureKind: 'effective',
    gravityG: measurement(null, 'g', 'synthetic', 'Not derived.'),
    rotationHours: measurement(Math.round(unitFloat(rng, 400, 800)), 'h', 'synthetic'),
    axialTiltDeg: measurement(unitFloat(rng, 0, 12), 'deg', 'synthetic'),
    orbit: null,
    atmosphere: null,
    surfaceNote: 'Procedural photosphere. Not a photograph.',
    surfaceProvenance: 'synthetic',
    visual: {
      seed: hashString(`star:${seed}`) % 997,
      palette: ['#fff1d4', '#ffd2a2', '#ffb07a', '#ff7a3c'],
      relief: 0,
      ocean: 0,
      ice: 0,
      clouds: 0,
      roughness: 1,
      emissive: 1,
    },
    rings: null,
  }

  const radius = radiusFor(input.class, rng)
  const mass = massFor(input.class, radius, rng)
  const gravity =
    radius > 0 ? mass / (radius / 6371) ** 2 : null
  const planetId = `${id}-world`
  const tilt = input.tiltDeg
  const visual = visualFor(input, rng)
  const planet: CelestialBody = {
    id: planetId,
    name,
    systemId: id,
    parentId: starId,
    class: input.class,
    record: 'synthetic',
    summary: `${name} is generated in this browser from seed “${seed}”. The same seed and the same settings rebuild it. It is not a discovery.`,
    radiusKm: measurement(Math.round(radius), 'km', 'synthetic'),
    massEarth: measurement(Number(mass.toFixed(3)), 'Earth', 'synthetic'),
    temperatureK: measurement(Math.round(input.temperatureK), 'K', 'synthetic', 'Set in the forge. Not a measured temperature.'),
    temperatureKind: 'equilibrium',
    gravityG: measurement(
      gravity === null ? null : Number(gravity.toFixed(2)),
      'g',
      'synthetic',
      'Derived from the generated mass and radius.',
    ),
    rotationHours: measurement(input.rotationHours, 'h', 'synthetic'),
    axialTiltDeg: measurement(tilt, 'deg', 'synthetic'),
    orbit: {
      semiMajor: 1,
      semiMajorUnit: 'AU',
      eccentricity: 0.02,
      inclinationDeg: 1.2,
      longitudeOfAscendingNodeDeg: 18,
      argumentOfPeriapsisDeg: 40,
      meanAnomalyAtEpochDeg: Math.round(rng() * 360),
      periodDays: 320,
      distanceProvenance: 'synthetic',
      periodProvenance: 'synthetic',
      distanceNote: 'Placed at 1 AU so the world can be approached. Not an orbit fit.',
      periodNote: 'A visual year.',
    },
    atmosphere: atmosphereFor(input),
    surfaceNote: 'Procedural surface from the seed. Not a photograph.',
    surfaceProvenance: 'synthetic',
    visual,
    rings: input.rings
      ? {
          inner: 1.45,
          outer: 2.35,
          opacity: 0.72,
          seed: hashString(`ring:${seed}`) % 997,
          color: visual.palette[2],
          provenance: 'synthetic',
          note: 'Rings were requested in the forge. They are not an observed system.',
        }
      : null,
  }

  const moons: CelestialBody[] = []
  const count = Math.max(0, Math.min(4, Math.round(input.moonCount)))
  for (let i = 0; i < count; i += 1) {
    const moonRadius = radius * unitFloat(rng, 0.08, 0.28)
    const roll = rng()
    const moonClass: ForgeInput['class'] =
      input.temperatureK < 200 ? 'ice-world' : roll > 0.7 ? 'volcanic' : 'barren-moon'
    const moonName = `${name} ${['I', 'II', 'III', 'IV'][i]}`
    moons.push({
      id: `${planetId}-m${i}`,
      name: moonName,
      systemId: id,
      parentId: planetId,
      class: moonClass,
      record: 'synthetic',
      summary: `${moonName} is a generated satellite of ${name}.`,
      radiusKm: measurement(Math.round(moonRadius), 'km', 'synthetic'),
      massEarth: measurement(Number((mass * unitFloat(rng, 0.002, 0.04)).toFixed(4)), 'Earth', 'synthetic'),
      temperatureK: measurement(Math.round(input.temperatureK - 30 - i * 8), 'K', 'synthetic'),
      temperatureKind: 'equilibrium',
      gravityG: measurement(null, 'g', 'synthetic', 'Not derived.'),
      rotationHours: measurement(18 + i * 20, 'h', 'synthetic'),
      axialTiltDeg: measurement(unitFloat(rng, 0, 8), 'deg', 'synthetic'),
      orbit: {
        semiMajor: radius * (4 + i * 5),
        semiMajorUnit: 'km',
        eccentricity: 0.01,
        inclinationDeg: unitFloat(rng, 0.2, 4),
        longitudeOfAscendingNodeDeg: i * 28,
        argumentOfPeriapsisDeg: i * 15,
        meanAnomalyAtEpochDeg: i * 70 + 20,
        periodDays: 2 + i * 3.5,
        distanceProvenance: 'synthetic',
        periodProvenance: 'synthetic',
      },
      atmosphere: null,
      surfaceNote: 'Procedural satellite. Not a photograph.',
      surfaceProvenance: 'synthetic',
      visual: {
        seed: hashString(`moon:${seed}:${i}`) % 997,
        palette: CLASS_PALETTES[moonClass][0],
        relief: 0.65,
        ocean: 0,
        ice: moonClass === 'ice-world' ? 0.8 : 0.1,
        clouds: 0,
        roughness: 0.86,
        emissive: moonClass === 'volcanic' ? 0.55 : 0,
      },
      rings: null,
    })
  }

  const system: StarSystem = {
    id,
    name,
    summary: `A generated pair: ${name} Primary and ${name}. Satellites, if any, are part of the same seed.`,
    provenance: 'synthetic',
    sourcesNote: 'Synthetic. Rebuilt from the saved seed and settings. Not a catalog entry from an observatory.',
    starId,
  }

  return { system, bodies: [star, planet, ...moons] }
}

function radiusFor(kind: ForgeInput['class'], rng: () => number): number {
  if (kind === 'gas-giant') return unitFloat(rng, 50000, 80000)
  if (kind === 'ice-giant') return unitFloat(rng, 22000, 32000)
  if (kind === 'barren-moon') return unitFloat(rng, 400, 2200)
  return unitFloat(rng, 2800, 9000)
}

function massFor(kind: ForgeInput['class'], radiusKm: number, rng: () => number): number {
  if (kind === 'gas-giant') return unitFloat(rng, 40, 320)
  if (kind === 'ice-giant') return unitFloat(rng, 8, 20)
  const earthR = radiusKm / 6371
  return Math.max(0.002, earthR ** 3 * unitFloat(rng, 0.6, 1.3))
}

export function parseForgeInput(value: unknown): ForgeInput | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const source = (raw.input && typeof raw.input === 'object' ? raw.input : raw) as Record<string, unknown>
  const classes = new Set([
    'rocky',
    'terrestrial',
    'gas-giant',
    'ice-giant',
    'ice-world',
    'desert',
    'ocean',
    'volcanic',
    'barren-moon',
  ])
  const climates = new Set(['auto', 'arid', 'temperate', 'frozen', 'molten'])
  if (typeof source.seed !== 'string' || !source.seed.trim() || source.seed.length > 80) return null
  if (typeof source.class !== 'string' || !classes.has(source.class)) return null
  const climate = typeof source.climate === 'string' && climates.has(source.climate) ? source.climate : 'auto'
  return {
    seed: source.seed.trim(),
    class: source.class as ForgeInput['class'],
    relief: clampNum(source.relief, 0, 1, 0.5),
    clouds: clampNum(source.clouds, 0, 1, 0.4),
    atmosphere: clampNum(source.atmosphere, 0, 1, 0.5),
    temperatureK: clampNum(source.temperatureK, 20, 2000, 280),
    tiltDeg: clampNum(source.tiltDeg, 0, 180, 15),
    rotationHours: clampNum(source.rotationHours, 2, 10000, 24),
    rings: Boolean(source.rings),
    moonCount: Math.round(clampNum(source.moonCount, 0, 4, 0)),
    climate: climate as ForgeClimate,
  }
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}
