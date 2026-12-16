import { create } from 'zustand'
import type { CelestialBody, ForgeInput, StarSystem } from '../data/types'
import { builtinBodies, builtinSystems } from '../data/systems'
import { buildWorld, worldId } from '../engine/procedural/generate'
import { loadPersisted, savePersisted, type PersistedSettings, type PersistedState } from './db'

export type Quality = 'high' | 'medium' | 'low'
export type Panel = 'none' | 'body' | 'system' | 'catalog' | 'forge' | 'settings'
export type CameraMode = 'orbit' | 'free'
export type Overview = 'home' | 'full'

const DEFAULT_FORGE: ForgeInput = {
  seed: 'vesper',
  class: 'terrestrial',
  relief: 0.55,
  clouds: 0.45,
  atmosphere: 0.55,
  temperatureK: 285,
  tiltDeg: 18,
  rotationHours: 22,
  rings: false,
  moonCount: 1,
  climate: 'auto',
}

export interface OrbitalState {
  storageNote: string | null
  readyToLift: boolean
  frameReady: boolean
  dataReady: boolean
  systemId: string
  panel: Panel
  selectedId: string | null
  focusId: string | null
  overview: Overview
  cameraMode: CameraMode
  flight: number
  simDays: number
  paused: boolean
  daysPerSecond: number
  sensitivity: number
  effects: number
  qualityMode: PersistedSettings['qualityMode']
  quality: Quality
  performanceMode: boolean
  reducedMotion: boolean
  coarsePointer: boolean
  favorites: string[]
  studied: string[]
  history: { id: string; at: number }[]
  saved: PersistedState['saved']
  forgeInput: ForgeInput
  workshop: { system: StarSystem; bodies: CelestialBody[] } | null
  forgeMessage: string | null
  importError: string | null
  hintVisible: boolean
  markFrame: () => void
  hydrate: (data: PersistedState, quality: Quality, reduced: boolean, coarse: boolean) => void
  setStorageNote: (note: string | null) => void
  switchSystem: (id: string) => void
  selectBody: (id: string | null) => void
  approach: (id: string) => void
  releaseView: () => void
  setOverview: (overview: Overview) => void
  setCameraMode: (mode: CameraMode) => void
  openPanel: (panel: Panel) => void
  closePanel: () => void
  cycleTime: () => void
  togglePause: () => void
  addDays: (days: number) => void
  setEffects: (effects: number) => void
  setSensitivity: (sensitivity: number) => void
  setQualityMode: (mode: PersistedSettings['qualityMode'], resolved?: Quality) => void
  setPerformanceMode: (on: boolean) => void
  stepQualityDown: () => void
  toggleFavorite: (id: string) => void
  openForge: () => void
  patchForge: (patch: Partial<ForgeInput>) => void
  rollSeed: () => void
  saveWorld: () => void
  removeWorld: (systemId: string) => void
  importWorld: (input: ForgeInput) => void
  setImportError: (message: string | null) => void
  dismissHint: () => void
}

function materialize(saved: PersistedState['saved']): { systems: StarSystem[]; bodies: CelestialBody[] } {
  const systems: StarSystem[] = []
  const bodies: CelestialBody[] = []
  for (const entry of saved) {
    const built = buildWorld(entry.input)
    systems.push(built.system)
    bodies.push(...built.bodies)
  }
  return { systems, bodies }
}

let persistTimer = 0

function schedulePersist(state: OrbitalState): void {
  window.clearTimeout(persistTimer)
  persistTimer = window.setTimeout(() => {
    const payload: PersistedState = {
      favorites: state.favorites,
      studied: state.studied,
      history: state.history.slice(0, 40),
      saved: state.saved.slice(0, 24),
      settings: {
        qualityMode: state.qualityMode,
        effects: state.effects,
        daysPerSecond: state.daysPerSecond,
        paused: state.paused,
        sensitivity: state.sensitivity,
        performanceMode: state.performanceMode,
      },
    }
    savePersisted(payload).catch(() => {
      useOrbital.setState({ storageNote: 'This browser did not keep the last change. The sky still works for this visit.' })
    })
  }, 200)
}

function study(state: OrbitalState, id: string): Pick<OrbitalState, 'studied'> {
  if (state.studied.includes(id)) return { studied: state.studied }
  return { studied: [...state.studied, id] }
}

function visit(state: OrbitalState, id: string): Pick<OrbitalState, 'history'> {
  const history = [{ id, at: Date.now() }, ...state.history.filter((item) => item.id !== id)].slice(0, 40)
  return { history }
}

export const useOrbital = create<OrbitalState>((set, get) => ({
  storageNote: null,
  readyToLift: false,
  frameReady: false,
  dataReady: false,
  systemId: 'sol',
  panel: 'none',
  selectedId: null,
  focusId: null,
  overview: 'home',
  cameraMode: 'orbit',
  flight: 0,
  simDays: 0,
  paused: false,
  daysPerSecond: 12,
  sensitivity: 1,
  effects: 0.7,
  qualityMode: 'auto',
  quality: 'medium',
  performanceMode: false,
  reducedMotion: false,
  coarsePointer: false,
  favorites: [],
  studied: [],
  history: [],
  saved: [],
  forgeInput: DEFAULT_FORGE,
  workshop: null,
  forgeMessage: null,
  importError: null,
  hintVisible: true,
  markFrame: () => {
    const state = get()
    if (state.frameReady) return
    set({ frameReady: true, readyToLift: state.dataReady })
  },
  hydrate: (data, quality, reduced, coarse) => {
    set({
      favorites: data.favorites,
      studied: data.studied,
      history: data.history,
      saved: data.saved,
      qualityMode: data.settings.qualityMode,
      effects: data.settings.effects,
      daysPerSecond: data.settings.daysPerSecond,
      paused: data.settings.paused,
      sensitivity: data.settings.sensitivity,
      performanceMode: data.settings.performanceMode,
      quality,
      reducedMotion: reduced,
      coarsePointer: coarse,
      dataReady: true,
      readyToLift: get().frameReady,
    })
  },
  setStorageNote: (storageNote) => set({ storageNote }),
  switchSystem: (id) =>
    set({
      systemId: id,
      panel: 'none',
      selectedId: null,
      focusId: null,
      overview: 'home',
      cameraMode: 'orbit',
      flight: get().flight + 1,
    }),
  selectBody: (id) => {
    if (!id) {
      set({ selectedId: null, panel: get().panel === 'body' ? 'none' : get().panel })
      return
    }
    if (get().panel === 'forge') {
      const next = { ...study(get(), id), selectedId: id }
      set(next)
      schedulePersist({ ...get(), ...next })
      return
    }
    const next = { ...study(get(), id), selectedId: id, panel: 'body' as Panel }
    set(next)
    schedulePersist({ ...get(), ...next })
  },
  approach: (id) => {
    const state = get()
    if (state.panel === 'forge') {
      const next = {
        ...study(state, id),
        ...visit(state, id),
        selectedId: id,
        focusId: id,
        cameraMode: 'orbit' as CameraMode,
        flight: state.flight + 1,
      }
      set(next)
      schedulePersist({ ...get(), ...next })
      return
    }
    const body = findBody(state, id)
    const next = {
      ...study(state, id),
      ...visit(state, id),
      systemId: body?.systemId ?? state.systemId,
      selectedId: id,
      focusId: id,
      panel: 'body' as Panel,
      overview: 'home' as Overview,
      cameraMode: 'orbit' as CameraMode,
      flight: state.flight + 1,
    }
    set(next)
    schedulePersist({ ...get(), ...next })
  },
  releaseView: () => {
    const state = get()
    if (state.panel === 'catalog' || state.panel === 'settings') {
      set({ panel: 'none', importError: null })
      return
    }
    if (state.panel === 'forge') {
      set({
        panel: 'none',
        importError: null,
        focusId: null,
        selectedId: null,
        overview: 'home',
        cameraMode: 'orbit',
        flight: state.flight + 1,
      })
      return
    }
    if (state.panel === 'body' || state.panel === 'system') {
      set({ panel: 'none', selectedId: null })
      return
    }
    if (state.cameraMode === 'free') {
      set({ cameraMode: 'orbit', flight: state.flight + 1 })
      return
    }
    if (state.focusId) {
      set({ focusId: null, overview: 'home', flight: state.flight + 1 })
    }
  },
  setOverview: (overview) => set({ overview, focusId: null, cameraMode: 'orbit', flight: get().flight + 1 }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  openPanel: (panel) => set({ panel, importError: null }),
  closePanel: () => {
    const state = get()
    if (state.panel === 'forge') {
      set({
        panel: 'none',
        importError: null,
        focusId: null,
        selectedId: null,
        overview: 'home',
        flight: state.flight + 1,
      })
      return
    }
    set({ panel: 'none', importError: null })
  },
  cycleTime: () => {
    const steps = [2, 12, 80, 400]
    const current = get().daysPerSecond
    const index = steps.findIndex((step) => step === current)
    const daysPerSecond = steps[(index + 1) % steps.length]
    set({ daysPerSecond, paused: false })
    schedulePersist(get())
  },
  togglePause: () => {
    set({ paused: !get().paused })
    schedulePersist(get())
  },
  addDays: (days) => set({ simDays: get().simDays + days }),
  setEffects: (effects) => {
    set({ effects })
    schedulePersist(get())
  },
  setSensitivity: (sensitivity) => {
    set({ sensitivity })
    schedulePersist(get())
  },
  setQualityMode: (qualityMode, resolved) => {
    const quality = qualityMode === 'auto' ? (resolved ?? get().quality) : qualityMode
    set({ qualityMode, quality })
    schedulePersist(get())
  },
  setPerformanceMode: (performanceMode) => {
    const mode = get().qualityMode
    const quality: Quality = performanceMode ? 'low' : mode === 'auto' ? get().quality : mode
    set({ performanceMode, quality })
    schedulePersist(get())
  },
  stepQualityDown: () => {
    if (get().qualityMode !== 'auto') return
    const order: Quality[] = ['high', 'medium', 'low']
    const index = order.indexOf(get().quality)
    if (index < order.length - 1) set({ quality: order[index + 1] })
  },
  toggleFavorite: (id) => {
    const favorites = get().favorites.includes(id) ? get().favorites.filter((item) => item !== id) : [...get().favorites, id]
    set({ favorites })
    schedulePersist(get())
  },
  openForge: () => {
    const workshop = buildWorld(get().forgeInput, 'workshop')
    const planet = workshop.bodies.find((item) => item.parentId === workshop.system.starId)
    set({
      panel: 'forge',
      workshop,
      focusId: planet?.id ?? null,
      selectedId: planet?.id ?? null,
      cameraMode: 'orbit',
      flight: get().flight + 1,
      forgeMessage: null,
    })
  },
  patchForge: (patch) => {
    const forgeInput = { ...get().forgeInput, ...patch }
    const workshop = buildWorld(forgeInput, 'workshop')
    const planet = workshop.bodies.find((item) => item.parentId === workshop.system.starId)
    const classChanged = patch.class !== undefined && patch.class !== get().forgeInput.class
    set({
      forgeInput,
      workshop,
      focusId: planet?.id ?? get().focusId,
      selectedId: planet?.id ?? get().selectedId,
      forgeMessage: null,
      flight: classChanged ? get().flight + 1 : get().flight,
    })
  },
  rollSeed: () => {
    const bytes = new Uint32Array(2)
    crypto.getRandomValues(bytes)
    const seed = bytes[0].toString(36) + bytes[1].toString(36)
    get().patchForge({ seed })
  },
  saveWorld: () => {
    const input = get().forgeInput
    const id = worldId(input)
    if (get().saved.length >= 24 && !get().saved.some((item) => worldId(item.input) === id)) {
      set({ forgeMessage: 'This browser is keeping 24 worlds. Remove one to save another.' })
      return
    }
    const saved = [
      { input, savedAt: Date.now() },
      ...get().saved.filter((item) => worldId(item.input) !== id),
    ]
    set({ saved, forgeMessage: 'Saved in this browser.' })
    schedulePersist(get())
  },
  removeWorld: (systemId) => {
    const saved = get().saved.filter((item) => worldId(item.input) !== systemId)
    const drop = (id: string) => !id.startsWith(systemId)
    const next = {
      saved,
      favorites: get().favorites.filter(drop),
      studied: get().studied.filter(drop),
      history: get().history.filter((item) => drop(item.id)),
      systemId: get().systemId === systemId ? 'sol' : get().systemId,
      panel: get().panel,
    }
    set(next)
    schedulePersist({ ...get(), ...next })
  },
  importWorld: (input) => {
    const id = worldId(input)
    if (get().saved.length >= 24 && !get().saved.some((item) => worldId(item.input) === id)) {
      set({ importError: 'This browser is keeping 24 worlds. Remove one, then import again.' })
      return
    }
    const saved = [{ input, savedAt: Date.now() }, ...get().saved.filter((item) => worldId(item.input) !== id)]
    const built = buildWorld(input)
    const planet = built.bodies.find((item) => item.parentId === built.system.starId)
    set({
      saved,
      importError: null,
      forgeMessage: null,
      panel: 'body',
      systemId: built.system.id,
      selectedId: planet?.id ?? null,
      focusId: planet?.id ?? null,
      cameraMode: 'orbit',
      flight: get().flight + 1,
    })
    schedulePersist(get())
  },
  setImportError: (importError) => set({ importError }),
  dismissHint: () => set({ hintVisible: false }),
}))

export function findBody(state: Pick<OrbitalState, 'saved' | 'workshop' | 'panel'>, id: string): CelestialBody | undefined {
  return allBodies(state).find((body) => body.id === id)
}

export function allBodies(state: Pick<OrbitalState, 'saved' | 'workshop' | 'panel'>): CelestialBody[] {
  const savedBodies = materialize(state.saved).bodies
  const workshop = state.panel === 'forge' && state.workshop ? state.workshop.bodies : []
  return [...builtinBodies, ...savedBodies, ...workshop]
}

export function allSystems(state: Pick<OrbitalState, 'saved'>): StarSystem[] {
  return [...builtinSystems, ...materialize(state.saved).systems]
}

export function skyBodies(state: Pick<OrbitalState, 'saved' | 'workshop' | 'panel' | 'systemId'>): CelestialBody[] {
  if (state.panel === 'forge' && state.workshop) return state.workshop.bodies
  return allBodies(state).filter((body) => body.systemId === state.systemId)
}

export function activeSystem(state: Pick<OrbitalState, 'saved' | 'workshop' | 'panel' | 'systemId'>): StarSystem | undefined {
  if (state.panel === 'forge' && state.workshop) return state.workshop.system
  return allSystems(state).find((system) => system.id === state.systemId)
}

export async function bootPersistence(): Promise<void> {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const quality = detectQuality()
  try {
    const data = await loadPersisted()
    const resolved = data.settings.qualityMode === 'auto' ? quality : data.settings.qualityMode
    useOrbital.getState().hydrate(
      data,
      data.settings.performanceMode ? 'low' : resolved,
      reduced,
      coarse,
    )
  } catch {
    useOrbital.getState().hydrate(
      {
        favorites: [],
        studied: [],
        history: [],
        saved: [],
        settings: {
          qualityMode: 'auto',
          effects: 0.7,
          daysPerSecond: 12,
          paused: false,
          sensitivity: 1,
          performanceMode: false,
        },
      },
      quality,
      reduced,
      coarse,
    )
    useOrbital.getState().setStorageNote('This browser did not open local storage. Nothing will be kept after you leave.')
  }
}

export function detectQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const memory = nav.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const narrow = window.innerWidth < 800
  if (coarse || narrow || memory <= 4 || cores <= 4) return 'low'
  if (memory >= 8 && cores >= 8 && window.innerWidth >= 1200) return 'high'
  return 'medium'
}
