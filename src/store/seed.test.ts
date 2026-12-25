import { describe, expect, it } from 'vitest'
import { createInitialState } from './seed'

describe('clean default state', () => {
  it('starts with no people, phones, appointments or money movement', () => {
    const state = createInitialState()
    expect(state.demo).toBe(false)
    expect(state.clients).toHaveLength(0)
    expect(state.appointments).toHaveLength(0)
    expect(state.comandas).toHaveLength(0)
    expect(state.expenses).toHaveLength(0)
    expect(state.clubSubscriptions).toHaveLength(0)
    expect(state.barbers).toHaveLength(1)
    expect(state.barbers[0]?.name).toBe('Walison Santos')
    expect(state.barbers[0]?.phone).toBe('')
    expect(state.shop.phone).toBe('')
    expect(state.shop.whatsapp).toBe('')
    expect(state.services.map((service) => service.name)).toEqual(
      expect.arrayContaining(['Corte', 'Barba', 'Corte + Barba', 'Sobrancelha']),
    )
  })
})
