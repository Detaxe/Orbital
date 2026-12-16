import { openDB } from 'idb'
import type { ForgeInput, SavedWorld } from '../data/types'

export interface PersistedSettings {
  qualityMode: 'auto' | 'high' | 'medium' | 'low'
  effects: number
  daysPerSecond: number
  paused: boolean
  sensitivity: number
  performanceMode: boolean
}

export interface PersistedState {
  favorites: string[]
  studied: string[]
  history: { id: string; at: number }[]
  saved: SavedWorld[]
  settings: PersistedSettings
}

const EMPTY: PersistedState = {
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
}

export async function loadPersisted(): Promise<PersistedState> {
  const db = await openDB('orbital', 1, {
    upgrade(database) {
      database.createObjectStore('kv')
    },
  })
  const stored = await db.get('kv', 'state')
  if (!stored || typeof stored !== 'object') return EMPTY
  const raw = stored as Partial<PersistedState>
  return {
    favorites: Array.isArray(raw.favorites) ? raw.favorites.filter((id) => typeof id === 'string') : [],
    studied: Array.isArray(raw.studied) ? raw.studied.filter((id) => typeof id === 'string') : [],
    history: Array.isArray(raw.history)
      ? raw.history.filter((item) => item && typeof item.id === 'string' && typeof item.at === 'number').slice(0, 40)
      : [],
    saved: Array.isArray(raw.saved) ? raw.saved.filter(isSavedWorld).slice(0, 24) : [],
    settings: { ...EMPTY.settings, ...(raw.settings ?? {}) },
  }
}

function isSavedWorld(value: unknown): value is SavedWorld {
  if (!value || typeof value !== 'object') return false
  const item = value as SavedWorld
  return Boolean(item.input && typeof item.input.seed === 'string' && typeof item.savedAt === 'number')
}

export async function savePersisted(state: PersistedState): Promise<void> {
  const db = await openDB('orbital', 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains('kv')) database.createObjectStore('kv')
    },
  })
  await db.put('kv', state, 'state')
}

export type { ForgeInput }
