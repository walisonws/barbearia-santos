import { describe, expect, it } from 'vitest'
import { parseBackup, restoreBackup, serializeBackup } from './backup'
import { createInitialState } from '../store/seed'

describe('JSON backup restore', () => {
  it('roundtrips the full shop state', () => {
    const state = createInitialState()
    const raw = serializeBackup(state, new Date('2026-12-25T16:00:00.000Z'))
    const restored = restoreBackup(raw)
    expect(restored.ok).toBe(true)
    if (!restored.ok) return
    expect(restored.value.shop.name).toBe('Barbearia Santos')
    expect(restored.value.clients).toHaveLength(0)
    expect(restored.value.comandas).toHaveLength(0)
    expect(restored.value.version).toBe(1)
  })

  it('rejects invalid JSON and foreign files', () => {
    expect(parseBackup('{').ok).toBe(false)
    expect(parseBackup(JSON.stringify({ app: 'outro', version: 1, state: {} })).ok).toBe(false)
  })
})
