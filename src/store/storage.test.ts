import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createInitialState } from './seed'
import { loadState, STORAGE_KEY } from './storage'
import type { AppState } from '../domain/types'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
  }
}

function legacyDemoState(): AppState {
  const clean = createInitialState()
  return {
    ...clean,
    demo: true,
    shop: { ...clean.shop, phone: '85999990000', whatsapp: '85999990000' },
    barbers: [
      { ...clean.barbers[0]!, phone: '85999990001' },
      {
        ...clean.barbers[0]!,
        id: 'bar_rafael',
        name: 'Rafael Costa',
        phone: '85999990002',
      },
    ],
    clients: [
      {
        id: 'cli_joao',
        name: 'João Pedro Almeida',
        phone: '85988110001',
        notes: '',
        preferences: '',
        tags: ['VIP'],
        createdAt: '2026-01-10T12:00:00.000Z',
        lastVisitAt: null,
      },
    ],
  }
}

describe('localStorage load and demo migration', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true })
  })

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY)
  })

  it('creates a clean empty state when nothing is stored', () => {
    const state = loadState()
    expect(state.clients).toHaveLength(0)
    expect(state.appointments).toHaveLength(0)
    expect(state.demo).toBe(false)
    expect(state.barbers[0]?.phone).toBe('')
  })

  it('migrates the old demo seed saved on the phone to a clean empty state', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyDemoState()))
    const state = loadState()
    expect(state.demo).toBe(false)
    expect(state.clients).toHaveLength(0)
    expect(state.appointments).toHaveLength(0)
    expect(state.comandas).toHaveLength(0)
    expect(state.barbers.some((barber) => barber.id === 'bar_rafael')).toBe(false)
    expect(state.shop.whatsapp).toBe('')
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as AppState
    expect(saved.clients).toHaveLength(0)
    expect(saved.demo).toBe(false)
  })

  it('keeps real user-created data when demo mode was already cleared', () => {
    const real = createInitialState()
    real.shop.whatsapp = '85988776655'
    real.clients = [
      {
        id: 'cli_real',
        name: 'Cliente Real',
        phone: '85988776655',
        notes: '',
        preferences: '',
        tags: [],
        createdAt: '2026-12-25T12:00:00.000Z',
        lastVisitAt: null,
      },
    ]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(real))
    const state = loadState()
    expect(state.clients).toHaveLength(1)
    expect(state.clients[0]?.name).toBe('Cliente Real')
    expect(state.shop.whatsapp).toBe('85988776655')
  })
})
