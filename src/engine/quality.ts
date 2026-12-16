import type { Quality } from '../store/useOrbital'

export interface QualityProfile {
  stars: number
  octaves: number
  segments: number
  nebula: boolean
  dpr: number
  detailDistance: number
}

export function profileFor(quality: Quality, performanceMode: boolean, effects: number): QualityProfile {
  const level: Quality = performanceMode ? 'low' : quality
  if (level === 'low') {
    return { stars: 420, octaves: 3, segments: 40, nebula: false, dpr: 1, detailDistance: 0.16 }
  }
  if (level === 'medium') {
    return { stars: 900, octaves: 4, segments: 64, nebula: effects > 0.2, dpr: 1.25, detailDistance: 0.1 }
  }
  return { stars: 1600, octaves: 5, segments: 96, nebula: effects > 0.05, dpr: 1.6, detailDistance: 0.06 }
}
