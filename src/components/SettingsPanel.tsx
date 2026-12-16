import { useEffect, useRef } from 'react'
import { detectQuality, useOrbital, type Quality } from '../store/useOrbital'

const QUALITY: Array<{ id: 'auto' | Quality; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]

export default function SettingsPanel() {
  const closeRef = useRef<HTMLButtonElement>(null)
  const qualityMode = useOrbital((state) => state.qualityMode)
  const quality = useOrbital((state) => state.quality)
  const performanceMode = useOrbital((state) => state.performanceMode)
  const effects = useOrbital((state) => state.effects)
  const sensitivity = useOrbital((state) => state.sensitivity)
  const daysPerSecond = useOrbital((state) => state.daysPerSecond)
  const paused = useOrbital((state) => state.paused)
  const coarse = useOrbital((state) => state.coarsePointer)
  const storageNote = useOrbital((state) => state.storageNote)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => previous?.focus()
  }, [])

  return (
    <aside className="sheet" aria-label="Settings">
      <div className="sheet-head">
        <h1>Settings</h1>
        <button ref={closeRef} type="button" onClick={() => useOrbital.getState().closePanel()}>
          Close
        </button>
      </div>
      <fieldset>
        <legend>Graphics</legend>
        <div className="choices" role="radiogroup" aria-label="Graphics">
          {QUALITY.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name="quality"
                checked={qualityMode === option.id}
                onChange={() => {
                  if (option.id === 'auto') useOrbital.getState().setQualityMode('auto', detectQuality())
                  else useOrbital.getState().setQualityMode(option.id)
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
        <p className="note">
          Drawing at {quality}. Auto steps down if the frame rate falls, and it starts lower on a narrow or coarse-pointer screen.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={performanceMode}
            onChange={(event) => useOrbital.getState().setPerformanceMode(event.target.checked)}
          />
          Performance mode
        </label>
      </fieldset>
      <label>
        Effect intensity
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={effects}
          onChange={(event) => useOrbital.getState().setEffects(Number(event.target.value))}
        />
      </label>
      <label>
        Camera sensitivity
        <input
          type="range"
          min={0.4}
          max={2}
          step={0.1}
          value={sensitivity}
          onChange={(event) => useOrbital.getState().setSensitivity(Number(event.target.value))}
        />
      </label>
      <div className="time-controls">
        <button type="button" onClick={() => useOrbital.getState().cycleTime()}>
          Time {daysPerSecond} d/s
        </button>
        <button type="button" onClick={() => useOrbital.getState().togglePause()}>
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>
      <p>Motion follows the reduced-motion setting of this device.</p>
      <h2>Controls</h2>
      {coarse ? (
        <ul>
          <li>Drag to look around.</li>
          <li>Pinch to move closer or farther.</li>
          <li>Tap a body to read it. Tap it again to approach.</li>
          <li>The name row approaches that body.</li>
        </ul>
      ) : (
        <ul>
          <li>Drag to orbit. Scroll to move closer.</li>
          <li>Click a body to read it. Double-click to approach.</li>
          <li>W A S D flies. Shift is faster. Q and E move up and down.</li>
          <li>Esc closes a panel, then leaves free flight, then steps back to the system.</li>
        </ul>
      )}
      {storageNote ? (
        <p className="error" role="status">
          {storageNote}
        </p>
      ) : (
        <p>Kept worlds, history, and these settings stay in this browser.</p>
      )}
    </aside>
  )
}
