export type Provenance = 'observed' | 'interpretive' | 'synthetic'

export type BodyClass =
  | 'star'
  | 'rocky'
  | 'terrestrial'
  | 'gas-giant'
  | 'ice-giant'
  | 'ice-world'
  | 'desert'
  | 'ocean'
  | 'volcanic'
  | 'barren-moon'

export type TemperatureKind = 'effective' | 'mean-surface' | 'equilibrium' | 'cloud-top' | 'unknown'

export interface Measurement {
  value: number | null
  unit: string
  provenance: Provenance
  note?: string
}

export interface CompositionEntry {
  name: string
  percent: number | null
}

export interface AtmosphereRecord {
  provenance: Provenance
  pressureBar: number | null
  composition: CompositionEntry[]
  note: string
  tint: string
  thickness: number
}

export interface SurfaceVisual {
  seed: number
  palette: [string, string, string, string]
  relief: number
  ocean: number
  ice: number
  clouds: number
  roughness: number
  emissive: number
}

export interface RingRecord {
  inner: number
  outer: number
  opacity: number
  seed: number
  color: string
  provenance: Provenance
  note: string
}

export interface OrbitElements {
  semiMajor: number
  semiMajorUnit: 'AU' | 'km'
  eccentricity: number
  inclinationDeg: number
  longitudeOfAscendingNodeDeg: number
  argumentOfPeriapsisDeg: number
  meanAnomalyAtEpochDeg: number
  periodDays: number
  distanceProvenance: Provenance
  periodProvenance: Provenance
  distanceNote?: string
  periodNote?: string
}

/** Existence of the object, separate from any one measurement or from the drawing. */
export type RecordKind = 'observed' | 'synthetic'

export interface CelestialBody {
  id: string
  name: string
  systemId: string
  parentId: string | null
  class: BodyClass
  record: RecordKind
  summary: string
  radiusKm: Measurement
  massEarth: Measurement
  temperatureK: Measurement
  temperatureKind: TemperatureKind
  gravityG: Measurement
  rotationHours: Measurement
  axialTiltDeg: Measurement
  orbit: OrbitElements | null
  atmosphere: AtmosphereRecord | null
  surfaceNote: string
  surfaceProvenance: Provenance
  visual: SurfaceVisual
  rings: RingRecord | null
}

export interface StarSystem {
  id: string
  name: string
  summary: string
  provenance: Provenance
  sourcesNote: string
  starId: string
}

export type ForgeClass = Exclude<BodyClass, 'star'>

export type ForgeClimate = 'auto' | 'arid' | 'temperate' | 'frozen' | 'molten'

export interface ForgeInput {
  seed: string
  class: ForgeClass
  relief: number
  clouds: number
  atmosphere: number
  temperatureK: number
  tiltDeg: number
  rotationHours: number
  rings: boolean
  moonCount: number
  climate: ForgeClimate
}

export interface SavedWorld {
  input: ForgeInput
  savedAt: number
}

export const CLASS_LABEL: Record<BodyClass, string> = {
  star: 'Star',
  rocky: 'Rocky planet',
  terrestrial: 'Terrestrial planet',
  'gas-giant': 'Gas giant',
  'ice-giant': 'Ice giant',
  'ice-world': 'Ice world',
  desert: 'Desert world',
  ocean: 'Ocean world',
  volcanic: 'Volcanic world',
  'barren-moon': 'Barren moon',
}

export const CLASS_INDEX: Record<BodyClass, number> = {
  rocky: 0,
  terrestrial: 1,
  'gas-giant': 2,
  'ice-giant': 3,
  'ice-world': 4,
  desert: 5,
  ocean: 6,
  volcanic: 7,
  'barren-moon': 8,
  star: 9,
}

export const FORGE_CLASSES: ForgeClass[] = [
  'rocky',
  'terrestrial',
  'gas-giant',
  'ice-giant',
  'ice-world',
  'desert',
  'ocean',
  'volcanic',
  'barren-moon',
]

export const PROVENANCE_LABEL: Record<Provenance, string> = {
  observed: 'Observed',
  interpretive: 'Interpretive',
  synthetic: 'Synthetic',
}

export function measurement(
  value: number | null,
  unit: string,
  provenance: Provenance,
  note?: string,
): Measurement {
  return note ? { value, unit, provenance, note } : { value, unit, provenance }
}
