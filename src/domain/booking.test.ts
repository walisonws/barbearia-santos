import { describe, expect, it } from 'vitest'
import { createAppointment } from './booking'
import { createSeedState } from '../store/seed'
import { zonedLocalToUtcIso } from './datetime'

describe('atomic booking', () => {
  it('rejects a second booking on the same barber interval', () => {
    const state = createSeedState(new Date('2026-12-25T12:00:00.000Z'))
    const startsAt = zonedLocalToUtcIso('2026-12-25', '10:00')
    const first = createAppointment(state, {
      clientName: 'Cliente A',
      clientPhone: '85988119999',
      barberId: 'bar_rafael',
      serviceIds: ['srv_corte'],
      startsAt,
      source: 'painel',
    })
    expect(first.ok).toBe(false)
  })

  it('allows the adjacent [start, end) slot', () => {
    const state = createSeedState(new Date('2026-12-25T12:00:00.000Z'))
    const startsAt = zonedLocalToUtcIso('2026-12-25', '10:30')
    const result = createAppointment(state, {
      clientName: 'Cliente B',
      clientPhone: '85988118888',
      barberId: 'bar_rafael',
      serviceIds: ['srv_corte'],
      startsAt,
      source: 'painel',
    })
    expect(result.ok).toBe(true)
  })
})
