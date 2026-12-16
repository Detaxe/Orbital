import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { bodySceneRadius } from '../../engine/orbits/scale'
import { fullOrbitDistance, getPosition, homeOrbitDistance } from '../../engine/scene/ephemeris'
import { skyBodies, useOrbital } from '../../store/useOrbital'

const scratch = new THREE.Vector3()
const desired = new THREE.Vector3()
const focus = new THREE.Vector3()
const offset = new THREE.Vector3()

export function CameraRig() {
  const { camera, gl, scene } = useThree()
  const radius = useRef(90)
  const phi = useRef(1.08)
  const theta = useRef(0.55)
  const flying = useRef(false)
  const placed = useRef(false)
  const yaw = useRef(0)
  const pitch = useRef(0)
  const freePos = useRef(new THREE.Vector3(0, 20, 90))
  const keys = useRef({ w: false, a: false, s: false, d: false, q: false, e: false, shift: false })
  const drag = useRef({ active: false, moved: false, x: 0, y: 0, pointers: new Map<number, { x: number; y: number }>() })
  const lastClick = useRef({ time: 0, id: '' })
  const modeRef = useRef(useOrbital.getState().cameraMode)

  useEffect(() => {
    const element = gl.domElement
    const pointers = drag.current.pointers

    const onKey = (event: KeyboardEvent, down: boolean) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      const key = event.key.toLowerCase()
      if (key === 'shift') keys.current.shift = down
      if (key === 'w' || key === 'a' || key === 's' || key === 'd' || key === 'q' || key === 'e') {
        keys.current[key] = down
        if (down && useOrbital.getState().cameraMode !== 'free') {
          const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
          yaw.current = euler.y
          pitch.current = euler.x
          freePos.current.copy(camera.position)
          useOrbital.getState().setCameraMode('free')
        }
        event.preventDefault()
      }
    }
    const onDown = (event: KeyboardEvent) => onKey(event, true)
    const onUp = (event: KeyboardEvent) => onKey(event, false)

    const pinchDistance = () => {
      const points = [...pointers.values()]
      if (points.length < 2) return 0
      return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
    }
    let lastPinch = 0

    const onPointerDown = (event: PointerEvent) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      drag.current.active = true
      drag.current.moved = false
      drag.current.x = event.clientX
      drag.current.y = event.clientY
      lastPinch = pinchDistance()
      element.setPointerCapture(event.pointerId)
      useOrbital.getState().dismissHint()
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const sensitivity = useOrbital.getState().sensitivity
      if (pointers.size >= 2) {
        const next = pinchDistance()
        if (lastPinch > 0) {
          const factor = lastPinch / Math.max(next, 1)
          radius.current = THREE.MathUtils.clamp(radius.current * factor, minRadius(), maxRadius())
        }
        lastPinch = next
        drag.current.moved = true
        flying.current = false
        return
      }
      const dx = event.clientX - drag.current.x
      const dy = event.clientY - drag.current.y
      if (Math.hypot(dx, dy) > 4) drag.current.moved = true
      if (!drag.current.moved) return
      flying.current = false
      const mode = useOrbital.getState().cameraMode
      if (mode === 'free') {
        yaw.current -= dx * 0.005 * sensitivity
        pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.005 * sensitivity, -1.2, 1.2)
      } else {
        theta.current -= dx * 0.005 * sensitivity
        phi.current = THREE.MathUtils.clamp(phi.current + dy * 0.005 * sensitivity, 0.12, Math.PI - 0.12)
      }
      drag.current.x = event.clientX
      drag.current.y = event.clientY
    }
    const onPointerUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      if (pointers.size === 0 && drag.current.active && !drag.current.moved) pick(event)
      if (pointers.size < 2) lastPinch = 0
      drag.current.active = pointers.size > 0
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const sensitivity = useOrbital.getState().sensitivity
      const mode = useOrbital.getState().cameraMode
      if (mode === 'free') {
        const direction = new THREE.Vector3()
        camera.getWorldDirection(direction)
        freePos.current.addScaledVector(direction, -event.deltaY * 0.02 * sensitivity * Math.max(1, freePos.current.length() * 0.02))
      } else {
        const factor = Math.exp(event.deltaY * 0.0011 * sensitivity)
        radius.current = THREE.MathUtils.clamp(radius.current * factor, minRadius(), maxRadius())
      }
      flying.current = false
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('wheel', onWheel)
    }
  }, [camera, gl, scene])

  useEffect(() => {
    return useOrbital.subscribe((state, previous) => {
      if (
        state.focusId === previous.focusId &&
        state.overview === previous.overview &&
        state.flight === previous.flight &&
        state.systemId === previous.systemId
      ) {
        return
      }
      if (!placed.current) return
      const bodies = skyBodies(state)
      if (state.cameraMode === 'free') return
      if (!state.focusId) {
        radius.current = state.overview === 'full' ? fullOrbitDistance(bodies) : homeOrbitDistance(bodies)
      } else {
        const body = bodies.find((item) => item.id === state.focusId)
        if (body) {
          radius.current = Math.max(bodySceneRadius(body) * 4.6, minRadius())
          const star = bodies.find((item) => item.parentId === null)
          if (star && star.id !== body.id) {
            const from = getPosition(body.id)
            const sun = getPosition(star.id)
            const toward = new THREE.Vector3(sun.x - from.x, sun.y - from.y, sun.z - from.z)
            if (toward.lengthSq() > 1e-4) {
              const spherical = new THREE.Spherical().setFromVector3(toward.normalize())
              phi.current = THREE.MathUtils.clamp(spherical.phi, 0.28, Math.PI - 0.28)
              theta.current = spherical.theta
            }
          }
        }
      }
      flying.current = !state.reducedMotion
    })
  }, [])

  useFrame((_, delta) => {
    const state = useOrbital.getState()
    const bodies = skyBodies(state)
    const dt = Math.min(delta, 0.05)
    focus.set(0, 0, 0)
    if (state.focusId) {
      const position = getPosition(state.focusId)
      focus.set(position.x, position.y, position.z)
    }
    if (modeRef.current === 'free' && state.cameraMode === 'orbit') {
      const relative = camera.position.clone().sub(focus)
      const spherical = new THREE.Spherical().setFromVector3(relative)
      radius.current = THREE.MathUtils.clamp(spherical.radius, minRadius(), maxRadius())
      phi.current = THREE.MathUtils.clamp(spherical.phi, 0.12, Math.PI - 0.12)
      theta.current = spherical.theta
    }
    modeRef.current = state.cameraMode

    if (state.cameraMode === 'free') {
      const euler = new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ')
      camera.quaternion.setFromEuler(euler)
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
      const direction = new THREE.Vector3()
      if (keys.current.w) direction.add(forward)
      if (keys.current.s) direction.sub(forward)
      if (keys.current.d) direction.add(right)
      if (keys.current.a) direction.sub(right)
      if (keys.current.e) direction.y += 1
      if (keys.current.q) direction.y -= 1
      if (direction.lengthSq() > 0) direction.normalize()
      const nearest = nearestClearance(camera.position, bodies)
      const cruise = Math.max(1.2, Math.min(90, nearest * 0.65 + camera.position.length() * 0.04))
      const speed = cruise * (keys.current.shift ? 3.2 : 1) * state.sensitivity
      freePos.current.addScaledVector(direction, speed * dt)
      pushOutOfBodies(freePos.current, bodies)
      camera.position.copy(freePos.current)
      return
    }

    offset.setFromSpherical(new THREE.Spherical(radius.current, phi.current, theta.current))
    desired.copy(focus).add(offset)
    if (!placed.current) {
      radius.current = homeOrbitDistance(bodies)
      offset.setFromSpherical(new THREE.Spherical(radius.current, phi.current, theta.current))
      desired.copy(focus).add(offset)
      camera.position.copy(desired)
      camera.lookAt(focus)
      placed.current = true
      return
    }
    const blend = flying.current ? 1 - Math.exp(-dt * 7) : 1
    if (flying.current) {
      camera.position.lerp(desired, blend)
      if (camera.position.distanceTo(desired) < Math.max(0.05, radius.current * 0.01)) flying.current = false
    } else {
      camera.position.copy(desired)
    }
    camera.lookAt(focus)
  }, 1)

  function minRadius(): number {
    const state = useOrbital.getState()
    if (!state.focusId) return 8
    const body = skyBodies(state).find((item) => item.id === state.focusId)
    return body ? bodySceneRadius(body) * 1.45 : 1
  }
  function maxRadius(): number {
    const state = useOrbital.getState()
    if (state.focusId) {
      const body = skyBodies(state).find((item) => item.id === state.focusId)
      return body ? bodySceneRadius(body) * 90 : 400
    }
    return fullOrbitDistance(skyBodies(state)) * 1.8
  }
  function pick(event: PointerEvent) {
    const rect = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(scene.children, true)
    const hit = hits.find((item) => typeof item.object.userData.bodyId === 'string')
    const id = hit ? (hit.object.userData.bodyId as string) : ''
    const now = performance.now()
    if (id && id === lastClick.current.id && now - lastClick.current.time < 320) {
      useOrbital.getState().approach(id)
    } else if (id) {
      useOrbital.getState().selectBody(id)
    } else if (useOrbital.getState().panel === 'body') {
      useOrbital.getState().selectBody(null)
    }
    lastClick.current = { time: now, id }
  }

  return null
}

function nearestClearance(position: THREE.Vector3, bodies: ReturnType<typeof skyBodies>): number {
  let nearest = 80
  for (const body of bodies) {
    const place = getPosition(body.id)
    scratch.set(place.x, place.y, place.z)
    nearest = Math.min(nearest, position.distanceTo(scratch) - bodySceneRadius(body))
  }
  return Math.max(nearest, 0.4)
}

function pushOutOfBodies(position: THREE.Vector3, bodies: ReturnType<typeof skyBodies>): void {
  for (const body of bodies) {
    const place = getPosition(body.id)
    scratch.set(place.x, place.y, place.z)
    const limit = bodySceneRadius(body) * 1.35
    const delta = position.clone().sub(scratch)
    const distance = delta.length()
    if (distance < limit && distance > 0.0001) {
      position.copy(scratch).add(delta.multiplyScalar(limit / distance))
    }
  }
}
