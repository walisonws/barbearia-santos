import type { AppState, Result } from './types'

export const BACKUP_APP_ID = 'barbearia-santos'
export const BACKUP_VERSION = 1

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  version: number
  exportedAt: string
  state: AppState
}

export function exportBackup(state: AppState, now = new Date()): BackupFile {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    state,
  }
}

export function serializeBackup(state: AppState, now = new Date()): string {
  return JSON.stringify(exportBackup(state, now), null, 2)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function hasArray(state: Record<string, unknown>, key: string): boolean {
  return Array.isArray(state[key])
}

export function parseBackup(raw: string): Result<AppState> {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Arquivo JSON inválido.' }
  }
  if (!isRecord(parsed)) return { ok: false, error: 'Backup inválido.' }

  const stateCandidate = isRecord(parsed.state) ? parsed.state : parsed
  if (parsed.app && parsed.app !== BACKUP_APP_ID) {
    return { ok: false, error: 'Este arquivo não é um backup da Barbearia Santos.' }
  }
  if (!isRecord(stateCandidate.shop) || typeof stateCandidate.shop !== 'object') {
    return { ok: false, error: 'Backup sem dados da barbearia.' }
  }
  const required = [
    'services',
    'products',
    'barbers',
    'clients',
    'appointments',
    'comandas',
    'expenses',
    'clubPlans',
    'clubSubscriptions',
    'blocks',
    'audit',
  ]
  for (const key of required) {
    if (!hasArray(stateCandidate, key)) {
      return { ok: false, error: `Backup incompleto: falta ${key}.` }
    }
  }
  if (stateCandidate.version !== 1) {
    return { ok: false, error: 'Versão de backup não suportada.' }
  }

  return { ok: true, value: stateCandidate as unknown as AppState }
}

export function restoreBackup(raw: string): Result<AppState> {
  return parseBackup(raw)
}
