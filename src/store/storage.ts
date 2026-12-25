import { parseBackup } from '../domain/backup'
import type { AppState } from '../domain/types'
import { migrateLoadedState } from './migrate'
import { createInitialState } from './seed'

export const STORAGE_KEY = 'barbearia-santos:v1'

function persistFresh(): AppState {
  const initial = createInitialState()
  saveState(initial)
  return initial
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return persistFresh()
    const parsed = parseBackup(raw)
    if (!parsed.ok) return persistFresh()
    const migrated = migrateLoadedState(parsed.value)
    if (migrated.migrated) saveState(migrated.state)
    return migrated.state
  } catch {
    return createInitialState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY)
}
