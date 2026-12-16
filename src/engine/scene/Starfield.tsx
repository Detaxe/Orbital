import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32 } from '../procedural/random'
import { createNebulaMaterial, createStarfieldMaterial } from '../shaders/materials'
import type { QualityProfile } from '../quality'
import { useOrbital } from '../../store/useOrbital'
import { currentDays } from './ephemeris'

export function Starfield({ profile }: { profile: QualityProfile }) {
  const material = useMemo(() => createStarfieldMaterial(), [])
  const nebula = useMemo(() => createNebulaMaterial(), [])
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), [])

  useLayoutEffect(() => {
    const current = mesh.current
    if (!current) return
    const rng = mulberry32(0x51a55eed)
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    for (let index = 0; index < profile.stars; index += 1) {
      const z = rng() * 2 - 1
      const angle = rng() * Math.PI * 2
      const ring = Math.sqrt(Math.max(0, 1 - z * z))
      const distance = 1400 + rng() * 900
      dummy.position.set(ring * Math.cos(angle) * distance, z * distance, ring * Math.sin(angle) * distance)
      const size = 1.1 + rng() ** 8 * 8.5
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      current.setMatrixAt(index, dummy.matrix)
      const warmth = rng()
      if (warmth > 0.92) color.set('#ffd2a4')
      else if (warmth > 0.84) color.set('#c9d4ff')
      else color.set('#f7f4ee')
      current.setColorAt(index, color)
    }
    current.instanceMatrix.needsUpdate = true
    if (current.instanceColor) current.instanceColor.needsUpdate = true
    current.frustumCulled = false
  }, [profile.stars])

  useEffectDispose(material, nebula, geometry)

  useFrame(() => {
    const { effects, reducedMotion } = useOrbital.getState()
    material.uniforms.uEffects.value = 0.35 + effects
    nebula.uniforms.uEffects.value = profile.nebula ? effects : 0
    nebula.uniforms.uTime.value = reducedMotion ? 0 : currentDays()
  })

  return (
    <group>
      <instancedMesh key={profile.stars} ref={mesh} args={[geometry, material, profile.stars]} frustumCulled={false} dispose={null} />
      {profile.nebula ? (
        <mesh material={nebula} frustumCulled={false} renderOrder={-1}>
          <sphereGeometry args={[3200, 32, 24]} />
        </mesh>
      ) : null}
    </group>
  )
}

function useEffectDispose(material: THREE.Material, nebula: THREE.Material, geometry: THREE.BufferGeometry) {
  useLayoutEffect(() => {
    return () => {
      material.dispose()
      nebula.dispose()
      geometry.dispose()
    }
  }, [geometry, material, nebula])
}
