import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import type { CelestialBody } from '../data/types'
import { CLASS_INDEX, CLASS_LABEL } from '../data/types'
import {
  formatDistance,
  formatMeasurement,
  formatPeriod,
  formatRotation,
  provenanceWord,
  temperaturePhrase,
} from '../data/format'
import { sweepOrder } from '../data/systems'
import { worldId, worldName } from '../engine/procedural/generate'
import { requestSurvey } from '../workers/surveyClient'
import { createAmbience, type Ambience } from '../audio/ambience'
import { activeSystem, skyBodies, useOrbital } from '../store/useOrbital'

export function Chrome() {
  return (
    <>
      <Boot />
      <header className="top">
        <div className="top-primary">
          <button type="button" className="word" onClick={() => home()}>
            ORBITAL
          </button>
          <TimeControls />
        </div>
        <div className="top-scroll">
          <SystemTabs />
          <button type="button" onClick={() => useOrbital.getState().setOverview('full')}>
            Whole system
          </button>
          <SoundButton />
          <button type="button" onClick={() => useOrbital.getState().openPanel('catalog')}>
            Catalog
          </button>
          <button type="button" onClick={() => useOrbital.getState().openForge()}>
            New world
          </button>
          <button type="button" onClick={() => useOrbital.getState().openPanel('settings')}>
            Settings
          </button>
        </div>
      </header>
      <Sweep />
      <Hint />
      <Reading />
    </>
  )
}

function home() {
  const state = useOrbital.getState()
  useOrbital.setState({
    panel: 'none',
    selectedId: null,
    focusId: null,
    overview: 'home',
    cameraMode: 'orbit',
    flight: state.flight + 1,
  })
}

function TimeControls() {
  const daysPerSecond = useOrbital((state) => state.daysPerSecond)
  const paused = useOrbital((state) => state.paused)
  return (
    <div className="time-controls">
      <button type="button" onClick={() => useOrbital.getState().cycleTime()}>
        Time {daysPerSecond} d/s
      </button>
      <button type="button" onClick={() => useOrbital.getState().togglePause()}>
        {paused ? 'Resume' : 'Pause'}
      </button>
    </div>
  )
}

function SystemTabs() {
  const systemId = useOrbital((state) => state.systemId)
  const panel = useOrbital((state) => state.panel)
  const saved = useOrbital((state) => state.saved)
  const builtin = [
    { id: 'sol', name: 'Sol' },
    { id: 'peg51', name: '51 Pegasi' },
    { id: 'trappist1', name: 'TRAPPIST-1' },
  ]
  return (
    <nav aria-label="Systems" className="systems">
      {builtin.map((system) => (
        <SystemButton key={system.id} id={system.id} name={system.name} current={panel !== 'forge' && systemId === system.id} />
      ))}
      {saved.map((entry) => {
        const id = worldId(entry.input)
        return (
          <SystemButton
            key={id}
            id={id}
            name={worldName(entry.input.seed)}
            current={panel !== 'forge' && systemId === id}
          />
        )
      })}
    </nav>
  )
}

function SystemButton({ id, name, current }: { id: string; name: string; current: boolean }) {
  return (
    <button
      type="button"
      aria-current={current ? 'true' : undefined}
      onClick={() => {
        const state = useOrbital.getState()
        if (current) state.openPanel('system')
        else state.switchSystem(id)
      }}
    >
      {name}
    </button>
  )
}

function SoundButton() {
  const [on, setOn] = useState(false)
  const audio = useRef<Ambience | null>(null)
  useEffect(() => () => audio.current?.stop(), [])
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        if (!audio.current) audio.current = createAmbience()
        const next = !on
        void audio.current.resume().then(() => audio.current?.setOn(next))
        setOn(next)
      }}
    >
      {on ? 'Sound on' : 'Sound off'}
    </button>
  )
}

function Sweep() {
  const panel = useOrbital((state) => state.panel)
  const systemId = useOrbital((state) => state.systemId)
  const saved = useOrbital((state) => state.saved)
  const workshop = useOrbital((state) => state.workshop)
  const bodies = useMemo(
    () => sweepOrder(skyBodies({ panel, systemId, saved, workshop })),
    [panel, saved, systemId, workshop],
  )
  const selectedId = useOrbital((state) => state.selectedId)
  const focusId = useOrbital((state) => state.focusId)
  return (
    <div className="sweep" role="list" aria-label="Bodies in view">
      {bodies.map((body) => {
        const current = body.id === focusId || body.id === selectedId
        return (
          <button
            key={body.id}
            type="button"
            role="listitem"
            aria-current={current ? 'true' : undefined}
            className={body.parentId && bodies.some((item) => item.id === body.parentId && item.parentId) ? 'moon' : undefined}
            onClick={() => useOrbital.getState().approach(body.id)}
          >
            {body.name}
          </button>
        )
      })}
    </div>
  )
}

function Hint() {
  const visible = useOrbital((state) => state.hintVisible)
  const coarse = useOrbital((state) => state.coarsePointer)
  const panel = useOrbital((state) => state.panel)
  const storageNote = useOrbital((state) => state.storageNote)
  if (panel !== 'none') return null
  return (
    <div className="hint">
      {visible ? (
        <p>
          {coarse
            ? 'Drag to look. Pinch to move closer. Double-tap a body to approach.'
            : 'Drag to look. Scroll to move closer. Double-click a body to approach. WASD flies, Shift is faster, Q and E move up and down. Esc steps back.'}
        </p>
      ) : null}
      {storageNote ? <p role="status">{storageNote}</p> : null}
    </div>
  )
}

function Boot() {
  const ready = useOrbital((state) => state.readyToLift)
  const ref = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!ready || !ref.current || gone) return
    const reduced = useOrbital.getState().reducedMotion
    if (reduced) {
      setGone(true)
      return
    }
    const tween = gsap.to(ref.current, {
      autoAlpha: 0,
      duration: 0.8,
      delay: 0.35,
      ease: 'power2.inOut',
      onComplete: () => setGone(true),
    })
    return () => {
      tween.kill()
    }
  }, [gone, ready])
  if (gone) return null
  return (
    <div className={ready ? 'boot lifting' : 'boot'} ref={ref}>
      <p className="boot-name">ORBITAL</p>
      <p>Drag to look. Scroll to move closer. Double-click a body to approach it.</p>
    </div>
  )
}

function Reading() {
  const panel = useOrbital((state) => state.panel)
  const selectedId = useOrbital((state) => state.selectedId)
  const body = useOrbital((state) => skyBodies(state).find((item) => item.id === selectedId) ?? null)
  const system = useOrbital(activeSystem)
  if (panel !== 'body' && panel !== 'system') return null
  if (panel === 'system' && system) return <SystemReading name={system.name} summary={system.summary} sources={system.sourcesNote} />
  if (panel === 'body' && body) return <BodyReading body={body} />
  return null
}

function SystemReading({ name, summary, sources }: { name: string; summary: string; sources: string }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!ref.current || useOrbital.getState().reducedMotion) return
    const tween = gsap.fromTo(ref.current, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' })
    return () => {
      tween.kill()
    }
  }, [name])
  return (
    <aside className="plaque" ref={ref} aria-label={name}>
      <h1>{name}</h1>
      <p>{summary}</p>
      <p>{sources}</p>
      <button type="button" onClick={() => useOrbital.getState().closePanel()}>
        Close
      </button>
    </aside>
  )
}

function BodyReading({ body }: { body: CelestialBody }) {
  const ref = useRef<HTMLElement>(null)
  const focusId = useOrbital((state) => state.focusId)
  const kept = useOrbital((state) => state.favorites.includes(body.id))
  useEffect(() => {
    if (!ref.current || useOrbital.getState().reducedMotion) return
    const tween = gsap.fromTo(ref.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' })
    return () => {
      tween.kill()
    }
  }, [body.id])
  return (
    <aside className="plaque" ref={ref} aria-live="polite">
      <h1>{body.name}</h1>
      <p>{body.summary}</p>
      <dl>
        <div>
          <dt>Class</dt>
          <dd>{CLASS_LABEL[body.class]}</dd>
        </div>
        <div>
          <dt>Record</dt>
          <dd>{body.record === 'observed' ? 'Published object' : 'Synthetic'}</dd>
        </div>
        <Measure label="Radius" measure={body.radiusKm} />
        <Measure label="Mass" measure={body.massEarth} />
        <div>
          <dt>{temperaturePhrase(body.temperatureKind)}</dt>
          <dd>
            {formatMeasurement(body.temperatureK)}
            <Provenance measure={body.temperatureK} />
          </dd>
        </div>
        <Measure label="Gravity" measure={body.gravityG} />
        <div>
          <dt>Day</dt>
          <dd>
            {formatRotation(body.rotationHours)}
            <Provenance measure={body.rotationHours} />
          </dd>
        </div>
        <Measure label="Axial tilt" measure={body.axialTiltDeg} />
        {body.orbit ? (
          <>
            <div>
              <dt>Orbital distance</dt>
              <dd>
                {formatDistance(body.orbit.semiMajor, body.orbit.semiMajorUnit)}
                <span className="tag"> {provenanceWord(body.orbit.distanceProvenance)}</span>
                {body.orbit.distanceNote ? <span className="note">{body.orbit.distanceNote}</span> : null}
              </dd>
            </div>
            <div>
              <dt>Orbital period</dt>
              <dd>
                {formatPeriod(body.orbit.periodDays)}
                <span className="tag"> {provenanceWord(body.orbit.periodProvenance)}</span>
              </dd>
            </div>
          </>
        ) : null}
        <div>
          <dt>Atmosphere</dt>
          <dd>
            {body.atmosphere
              ? body.atmosphere.composition.length
                ? body.atmosphere.composition.map((gas) => `${gas.name}${gas.percent === null ? '' : ` ${gas.percent}%`}`).join(', ')
                : 'No mixture is listed.'
              : 'None is included.'}
            {body.atmosphere ? <span className="note">{body.atmosphere.note}</span> : null}
            {body.atmosphere ? <span className="tag"> {provenanceWord(body.atmosphere.provenance)}</span> : null}
          </dd>
        </div>
        <div>
          <dt>Surface</dt>
          <dd>
            {body.surfaceNote}
            <span className="tag"> {provenanceWord(body.surfaceProvenance)}</span>
          </dd>
        </div>
        {body.rings ? (
          <div>
            <dt>Rings</dt>
            <dd>
              {body.rings.note}
              <span className="tag"> {provenanceWord(body.rings.provenance)}</span>
            </dd>
          </div>
        ) : null}
      </dl>
      {body.record === 'synthetic' ? <Survey body={body} /> : null}
      <div className="plaque-actions">
        {focusId !== body.id ? (
          <button type="button" onClick={() => useOrbital.getState().approach(body.id)}>
            Approach
          </button>
        ) : (
          <button type="button" onClick={() => useOrbital.getState().releaseView()}>
            Step back
          </button>
        )}
        <button type="button" aria-pressed={kept} onClick={() => useOrbital.getState().toggleFavorite(body.id)}>
          {kept ? 'Kept' : 'Keep'}
        </button>
        <button type="button" onClick={() => useOrbital.getState().closePanel()}>
          Close
        </button>
      </div>
    </aside>
  )
}

function Measure({ label, measure }: { label: string; measure: CelestialBody['radiusKm'] }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {formatMeasurement(measure)}
        <Provenance measure={measure} />
      </dd>
    </div>
  )
}

function Provenance({ measure }: { measure: CelestialBody['radiusKm'] }) {
  return (
    <>
      <span className="tag"> {provenanceWord(measure.provenance)}</span>
      {measure.note ? <span className="note">{measure.note}</span> : null}
    </>
  )
}

function Survey({ body }: { body: CelestialBody }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let cancel = false
    requestSurvey(body.visual.seed, CLASS_INDEX[body.class])
      .then((image) => {
        if (cancel || !canvasRef.current) return
        const context = canvasRef.current.getContext('2d')
        if (!context) return
        const pixels = new Uint8ClampedArray(image.pixels)
        context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0)
      })
      .catch(() => undefined)
    return () => {
      cancel = true
    }
  }, [body])
  return (
    <figure className="survey">
      <canvas ref={canvasRef} width={192} height={96} aria-hidden="true" />
      <figcaption>Schematic from the seed. Not the live drawing and not a photograph.</figcaption>
    </figure>
  )
}
