import { createSeedState } from './seed'
import { parseBackup } from '../domain/backup'
import type { AppState } from '../domain/types'

export const STORAGE_KEY = 'barbearia-santos:v1'

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seeded = createSeedState()
      saveState(seeded)
      return seeded
    }
    const parsed = parseBackup(raw)
    if (!parsed.ok) {
      const seeded = createSeedState()
      saveState(seeded)
      return seeded
    }
    return parsed.value
  } catch {
    return createSeedState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY)
}
