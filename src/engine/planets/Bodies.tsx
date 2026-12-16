import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CelestialBody } from '../../data/types'
import { bodySceneRadius } from '../orbits/scale'
import { currentDays, getPosition, orbitSamples } from '../scene/ephemeris'
import {
  applyBodyToMaterial,
  createAtmosphereMaterial,
  createCloudMaterial,
  createCoronaMaterial,
  createPlanetMaterial,
  createRingMaterial,
} from '../shaders/materials'
import type { QualityProfile } from '../quality'
import { useOrbital } from '../../store/useOrbital'

const TAU = Math.PI * 2

let softCircle: THREE.Texture | null = null

function circleTexture(): THREE.Texture {
  if (softCircle) return softCircle
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) {
    softCircle = new THREE.Texture()
    return softCircle
  }
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.75)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  softCircle = new THREE.CanvasTexture(canvas)
  softCircle.colorSpace = THREE.SRGBColorSpace
  return softCircle
}

function BodyMesh({ body, profile, starId }: { body: CelestialBody; profile: QualityProfile; starId: string }) {
  const radius = bodySceneRadius(body)
  const selected = useOrbital((state) => state.selectedId === body.id)
  const group = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const impostor = useRef<THREE.Mesh>(null)
  const marker = useRef<THREE.Mesh>(null)
  const lodRef = useRef(1)
  const [lod, setLod] = useState(1)
  const material = useMemo(() => createPlanetMaterial(), [])
  const cloudMaterial = useMemo(() => createCloudMaterial(), [])
  const atmosphere = useMemo(
    () => createAtmosphereMaterial(body.atmosphere?.tint ?? '#9eb6d2'),
    [body.atmosphere?.tint],
  )
  const corona = useMemo(() => createCoronaMaterial(body.visual.palette[0]), [body.visual.palette])
  const ringMaterial = useMemo(() => (body.rings ? createRingMaterial(body.rings.color) : null), [body.rings])
  const segments = lod === 2 ? profile.segments : lod === 1 ? Math.min(40, profile.segments) : 20
  const geometry = useMemo(() => new THREE.SphereGeometry(radius, segments, segments), [radius, segments])
  const cloudGeometry = useMemo(
    () => new THREE.SphereGeometry(radius * 1.014, Math.max(20, segments - 8), Math.max(20, segments - 8)),
    [radius, segments],
  )
  const atmosphereGeometry = useMemo(() => {
    const thickness = body.atmosphere?.thickness ?? 0.4
    return new THREE.SphereGeometry(radius * (1.045 + thickness * 0.04), 40, 40)
  }, [radius, body.atmosphere?.thickness])
  const coronaGeometry = useMemo(() => new THREE.SphereGeometry(radius * 1.32, 48, 32), [radius])
  const ringGeometry = useMemo(() => {
    if (!body.rings) return null
    return new THREE.RingGeometry(radius * body.rings.inner, radius * body.rings.outer, 128)
  }, [radius, body.rings])

  useEffect(() => {
    applyBodyToMaterial(
      material,
      { class: body.class, visual: body.visual, rings: body.rings, radius },
      profile.octaves,
    )
    cloudMaterial.uniforms.uSeed.value = body.visual.seed
    cloudMaterial.uniforms.uCover.value = body.visual.clouds
    cloudMaterial.uniforms.uOctaves.value = profile.octaves
    atmosphere.uniforms.uStrength.value = body.atmosphere?.thickness ?? 0.35
    if (ringMaterial && body.rings) {
      ringMaterial.uniforms.uInner.value = radius * body.rings.inner
      ringMaterial.uniforms.uOuter.value = radius * body.rings.outer
      ringMaterial.uniforms.uSeed.value = body.rings.seed
      ringMaterial.uniforms.uOpacity.value = body.rings.opacity
      ringMaterial.uniforms.uColor.value.set(body.rings.color)
      ringMaterial.uniforms.uPlanetRadius.value = radius
      ringMaterial.uniforms.uOctaves.value = profile.octaves
    }
  }, [atmosphere, body, cloudMaterial, material, profile.octaves, radius, ringMaterial])

  useEffect(() => {
    return () => {
      material.dispose()
      cloudMaterial.dispose()
      atmosphere.dispose()
      corona.dispose()
      ringMaterial?.dispose()
    }
  }, [atmosphere, cloudMaterial, corona, material, ringMaterial])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => cloudGeometry.dispose(), [cloudGeometry])
  useEffect(() => () => atmosphereGeometry.dispose(), [atmosphereGeometry])
  useEffect(() => () => coronaGeometry.dispose(), [coronaGeometry])
  useEffect(() => () => ringGeometry?.dispose(), [ringGeometry])

  useFrame(({ camera }) => {
    const position = getPosition(body.id)
    group.current?.position.set(position.x, position.y, position.z)
    const days = currentDays()
    const hours = body.rotationHours.value
    const spinHours = hours === null ? 48 : hours
    const sign = Math.sign(spinHours) || 1
    const turns = (days * 24) / Math.max(Math.abs(spinHours), 0.5)
    if (spin.current) spin.current.rotation.y = turns * TAU * sign
    if (clouds.current) clouds.current.rotation.y = turns * TAU * sign * 1.06
    const distance = camera.position.distanceTo(group.current?.position ?? new THREE.Vector3())
    const angular = radius / Math.max(distance, 0.001)
    const nextLod = angular > 0.22 ? 2 : angular > profile.detailDistance ? 1 : 0
    if (nextLod !== lodRef.current) {
      lodRef.current = nextLod
      setLod(nextLod)
    }
    const star = getPosition(starId)
    const light = material.uniforms.uLight.value as THREE.Vector3
    light.set(star.x, star.y, star.z)
    const center = material.uniforms.uPlanetCenter.value as THREE.Vector3
    center.set(position.x, position.y, position.z)
    material.uniforms.uTime.value = days
    material.uniforms.uTilt.value = ((body.axialTiltDeg.value ?? 0) * Math.PI) / 180
    material.uniforms.uDetail.value = nextLod === 0 ? 0 : 1
    cloudMaterial.uniforms.uTime.value = days
    cloudMaterial.uniforms.uLight.value.copy(light)
    atmosphere.uniforms.uLight.value.copy(light)
    if (ringMaterial) {
      ringMaterial.uniforms.uLight.value.copy(light)
      ;(ringMaterial.uniforms.uPlanetCenter.value as THREE.Vector3).copy(center)
    }
    if (marker.current) marker.current.quaternion.copy(camera.quaternion)
    if (impostor.current) {
      impostor.current.quaternion.copy(camera.quaternion)
      const fade = THREE.MathUtils.smoothstep(angular, 0.02, 0.008)
      impostor.current.visible = fade > 0.04 && body.class !== 'star'
      const scale = THREE.MathUtils.clamp(distance * 0.01, radius * 0.8, 2.2)
      impostor.current.scale.setScalar(scale)
      const mat = impostor.current.material as THREE.MeshBasicMaterial
      mat.opacity = fade
    }
    if (body.class === 'star') {
      corona.uniforms.uStrength.value = 0.42 + useOrbital.getState().effects * 0.28
    }
  })

  const tilt = ((body.axialTiltDeg.value ?? 0) * Math.PI) / 180
  const showClouds = body.visual.clouds > 0.03 && body.class !== 'star' && body.class !== 'gas-giant' && body.class !== 'ice-giant'
  const showAir = body.class !== 'star' && (body.atmosphere?.thickness ?? 0) > 0.02

  return (
    <group ref={group}>
      <group rotation={[tilt, 0, 0]}>
        <group ref={spin}>
          <mesh
            geometry={geometry}
            material={material}
            userData={{ bodyId: body.id }}
            castShadow={false}
            receiveShadow={false}
          />
        </group>
        {showClouds ? (
          <mesh ref={clouds} geometry={cloudGeometry} material={cloudMaterial} userData={{ bodyId: body.id }} />
        ) : null}
        {showAir ? (
          <mesh geometry={atmosphereGeometry} material={atmosphere} userData={{ bodyId: body.id }} renderOrder={2} />
        ) : null}
        {body.class === 'star' ? (
          <mesh geometry={coronaGeometry} material={corona} renderOrder={3} />
        ) : null}
        {ringGeometry && ringMaterial ? (
          <mesh geometry={ringGeometry} material={ringMaterial} rotation={[Math.PI / 2, 0, 0]} renderOrder={2} />
        ) : null}
      </group>
      {selected ? (
        <mesh ref={marker} renderOrder={4}>
          <ringGeometry args={[radius * 1.16, radius * 1.185, 96]} />
          <meshBasicMaterial color="#e8a85a" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ) : null}
      {body.class !== 'star' ? (
        <mesh ref={impostor} userData={{ bodyId: body.id }} renderOrder={1}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={circleTexture()}
            color={body.visual.palette[0]}
            transparent
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ) : null}
    </group>
  )
}

function OrbitLine({ body, parent }: { body: CelestialBody; parent: CelestialBody | null }) {
  const selected = useOrbital((state) => state.selectedId === body.id || state.focusId === body.id)
  const line = useMemo(() => {
    const points = orbitSamples(body, parent).map((point) => new THREE.Vector3(point.x, point.y, point.z))
    const geometry = new THREE.BufferGeometry().setFromPoints(points)
    const material = new THREE.LineBasicMaterial({ color: '#f4f0e6', transparent: true, opacity: 0.28 })
    const object = new THREE.Line(geometry, material)
    object.raycast = () => {}
    return object
  }, [body, parent])

  useEffect(() => {
    return () => {
      line.geometry.dispose()
      const material = line.material
      if (!Array.isArray(material)) material.dispose()
    }
  }, [line])

  useFrame(() => {
    const origin = parent ? getPosition(parent.id) : { x: 0, y: 0, z: 0 }
    line.position.set(origin.x, origin.y, origin.z)
    const tilt = parent && parent.class !== 'star' ? ((parent.axialTiltDeg.value ?? 0) * Math.PI) / 180 : 0
    line.rotation.set(tilt, 0, 0)
    const material = line.material as THREE.LineBasicMaterial
    material.opacity = selected ? 0.9 : 0.24
    material.color.set(selected ? '#e8a85a' : '#f4f0e6')
  })

  return <primitive object={line} />
}

export function SystemBodies({ bodies, profile }: { bodies: CelestialBody[]; profile: QualityProfile }) {
  const star = bodies.find((body) => body.parentId === null)
  const starId = star?.id ?? bodies[0]?.id ?? ''
  const byId = useMemo(() => new Map(bodies.map((body) => [body.id, body])), [bodies])

  return (
    <group>
      {bodies.map((body) => (
        <group key={body.id}>
          {body.orbit ? <OrbitLine body={body} parent={body.parentId ? (byId.get(body.parentId) ?? null) : null} /> : null}
          <BodyMesh body={body} profile={profile} starId={starId} />
        </group>
      ))}
    </group>
  )
}
