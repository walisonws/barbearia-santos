import { describe, expect, it } from 'vitest'
import { createAppointment } from './booking'
import { createInitialState } from '../store/seed'
import { zonedLocalToUtcIso } from './datetime'

describe('atomic booking', () => {
  it('rejects a second booking on the same barber interval', () => {
    const state = createInitialState()
    const startsAt = zonedLocalToUtcIso('2026-12-25', '10:00')
    const first = createAppointment(state, {
      clientName: 'Cliente A',
      clientPhone: '85988119999',
      barberId: 'bar_walison',
      serviceIds: ['srv_corte'],
      startsAt,
      source: 'painel',
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const second = createAppointment(first.value.state, {
      clientName: 'Cliente B',
      clientPhone: '85988118888',
      barberId: 'bar_walison',
      serviceIds: ['srv_corte'],
      startsAt,
      source: 'painel',
    })
    expect(second.ok).toBe(false)
  })

  it('allows the adjacent [start, end) slot', () => {
    const state = createInitialState()
    const firstStart = zonedLocalToUtcIso('2026-12-25', '10:00')
    const first = createAppointment(state, {
      clientName: 'Cliente A',
      clientPhone: '85988119999',
      barberId: 'bar_walison',
      serviceIds: ['srv_corte'],
      startsAt: firstStart,
      source: 'painel',
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const startsAt = zonedLocalToUtcIso('2026-12-25', '10:30')
    const result = createAppointment(first.value.state, {
      clientName: 'Cliente B',
      clientPhone: '85988118888',
      barberId: 'bar_walison',
      serviceIds: ['srv_corte'],
      startsAt,
      source: 'painel',
    })
    expect(result.ok).toBe(true)
  })
})
