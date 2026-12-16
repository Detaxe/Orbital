import type { Measurement, Provenance, TemperatureKind } from './types'
import { PROVENANCE_LABEL } from './types'

function trimZeros(value: string): string {
  if (!value.includes('.')) return value
  return value.replace(/0+$/, '').replace(/\.$/, '')
}

export function formatNumber(value: number): string {
  const abs = Math.abs(value)
  if (abs !== 0 && abs < 0.01) return value.toExponential(2)
  if (abs >= 100) return Math.round(value).toLocaleString('en-US')
  if (abs >= 10) return trimZeros(value.toFixed(1))
  if (abs >= 1) return trimZeros(value.toFixed(2))
  return trimZeros(value.toPrecision(3))
}

export function formatMeasurement(measure: Measurement): string {
  if (measure.value === null) return 'Not included'
  return `${formatNumber(measure.value)} ${measure.unit}`.trim()
}

export function formatRotation(measure: Measurement): string {
  if (measure.value === null) return 'Not included'
  const retrograde = measure.value < 0
  const hours = formatNumber(Math.abs(measure.value))
  return retrograde ? `${hours} h, retrograde` : `${hours} h`
}

export function formatPeriod(days: number): string {
  const rounded = formatNumber(days)
  if (days >= 400) {
    const years = days / 365.25
    return `${rounded} days (${formatNumber(years)} years)`
  }
  return `${rounded} days`
}

export function formatDistance(value: number, unit: 'AU' | 'km'): string {
  if (unit === 'AU') return `${formatNumber(value)} AU`
  return `${Math.round(value).toLocaleString('en-US')} km`
}

export function temperaturePhrase(kind: TemperatureKind): string {
  switch (kind) {
    case 'effective':
      return 'effective temperature'
    case 'mean-surface':
      return 'mean surface temperature'
    case 'equilibrium':
      return 'equilibrium temperature, model'
    case 'cloud-top':
      return 'cloud-top temperature'
    default:
      return 'temperature'
  }
}

export function provenanceWord(provenance: Provenance): string {
  return PROVENANCE_LABEL[provenance]
}
