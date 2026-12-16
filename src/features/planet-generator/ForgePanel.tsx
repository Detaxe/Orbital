import { useEffect, useRef, useState } from 'react'
import type { ForgeClass, ForgeClimate } from '../../data/types'
import { CLASS_INDEX, CLASS_LABEL, FORGE_CLASSES } from '../../data/types'
import { parseForgeInput, worldId, worldName } from '../../engine/procedural/generate'
import { requestSurvey } from '../../workers/surveyClient'
import { useOrbital } from '../../store/useOrbital'

const CLIMATES: Array<{ id: ForgeClimate; label: string }> = [
  { id: 'auto', label: 'From class' },
  { id: 'arid', label: 'Arid' },
  { id: 'temperate', label: 'Temperate' },
  { id: 'frozen', label: 'Frozen' },
  { id: 'molten', label: 'Molten' },
]

export default function ForgePanel() {
  const closeRef = useRef<HTMLButtonElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const input = useOrbital((state) => state.forgeInput)
  const message = useOrbital((state) => state.forgeMessage)
  const importError = useOrbital((state) => state.importError)
  const saved = useOrbital((state) => state.saved)
  const planet = useOrbital((state) => state.workshop?.bodies.find((body) => body.parentId && body.orbit?.semiMajorUnit === 'AU') ?? null)
  const savedAlready = saved.some((entry) => worldId(entry.input) === worldId(input))
  const [fileError, setFileError] = useState<string | null>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => previous?.focus()
  }, [])

  return (
    <aside className="sheet" aria-label="New world">
      <div className="sheet-head">
        <h1>{worldName(input.seed)}</h1>
        <button ref={closeRef} type="button" onClick={() => useOrbital.getState().closePanel()}>
          Close
        </button>
      </div>
      <p>A synthetic system. The same seed and the same settings rebuild it. Nothing here is a published observation.</p>
      <label>
        Seed
        <input
          value={input.seed}
          maxLength={80}
          onChange={(event) => useOrbital.getState().patchForge({ seed: event.target.value })}
        />
      </label>
      <div className="plaque-actions">
        <button type="button" onClick={() => useOrbital.getState().rollSeed()}>
          New seed
        </button>
        <button type="button" onClick={() => useOrbital.getState().saveWorld()}>
          {savedAlready ? 'Update saved copy' : 'Save in this browser'}
        </button>
        <button type="button" onClick={() => exportWorld(input)}>
          Export
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          Import
        </button>
        <input
          ref={fileRef}
          className="file"
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            file
              .text()
              .then((text) => {
                const parsed = parseForgeInput(JSON.parse(text) as unknown)
                if (!parsed) {
                  setFileError('This file is not an ORBITAL world. Choose a JSON export from this app.')
                  return
                }
                setFileError(null)
                useOrbital.getState().importWorld(parsed)
              })
              .catch(() => setFileError('This file is not an ORBITAL world. Choose a JSON export from this app.'))
          }}
        />
      </div>
      {message ? <p role="status">{message}</p> : null}
      {importError ? <p className="error" role="alert">{importError}</p> : null}
      {fileError ? <p className="error" role="alert">{fileError}</p> : null}
      {savedAlready ? (
        <button type="button" onClick={() => useOrbital.getState().switchSystem(worldId(input))}>
          Open saved copy
        </button>
      ) : null}
      <fieldset>
        <legend>Class</legend>
        <div className="choices">
          {FORGE_CLASSES.map((item) => (
            <label key={item}>
              <input
                type="radio"
                name="forge-class"
                checked={input.class === item}
                onChange={() => useOrbital.getState().patchForge({ class: item satisfies ForgeClass })}
              />
              {CLASS_LABEL[item]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Climate</legend>
        <div className="choices">
          {CLIMATES.map((item) => (
            <label key={item.id}>
              <input
                type="radio"
                name="forge-climate"
                checked={input.climate === item.id}
                onChange={() => useOrbital.getState().patchForge({ climate: item.id })}
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Slider label="Relief" min={0} max={1} step={0.01} value={input.relief} onChange={(relief) => useOrbital.getState().patchForge({ relief })} />
      <Slider label="Clouds" min={0} max={1} step={0.01} value={input.clouds} onChange={(clouds) => useOrbital.getState().patchForge({ clouds })} />
      <Slider label="Atmosphere" min={0} max={1} step={0.01} value={input.atmosphere} onChange={(atmosphere) => useOrbital.getState().patchForge({ atmosphere })} />
      <Slider label="Temperature K" min={40} max={1600} step={1} value={input.temperatureK} onChange={(temperatureK) => useOrbital.getState().patchForge({ temperatureK })} />
      <Slider label="Axial tilt" min={0} max={180} step={1} value={input.tiltDeg} onChange={(tiltDeg) => useOrbital.getState().patchForge({ tiltDeg })} />
      <Slider label="Day length, hours" min={4} max={900} step={1} value={input.rotationHours} onChange={(rotationHours) => useOrbital.getState().patchForge({ rotationHours })} />
      <Slider label="Satellites" min={0} max={4} step={1} value={input.moonCount} onChange={(moonCount) => useOrbital.getState().patchForge({ moonCount })} />
      <label className="check">
        <input type="checkbox" checked={input.rings} onChange={(event) => useOrbital.getState().patchForge({ rings: event.target.checked })} />
        Rings
      </label>
      {planet ? <Schematic seed={planet.visual.seed} kind={CLASS_INDEX[planet.class]} /> : null}
    </aside>
  )
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label>
      {label}
      <span className="slider-value">{Number(value.toFixed(2))}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}

function Schematic({ seed, kind }: { seed: number; kind: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let cancel = false
    requestSurvey(seed, kind)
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
  }, [kind, seed])
  return (
    <figure className="survey">
      <canvas ref={canvasRef} width={192} height={96} aria-hidden="true" />
      <figcaption>Schematic from the seed. Not the live drawing and not a photograph.</figcaption>
    </figure>
  )
}

function exportWorld(input: ReturnType<typeof useOrbital.getState>['forgeInput']) {
  const blob = new Blob([JSON.stringify({ format: 'orbital-world', version: 1, input }, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${worldName(input.seed).toLowerCase()}.orbital.json`
  link.click()
  URL.revokeObjectURL(url)
}
