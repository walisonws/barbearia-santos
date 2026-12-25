import { describe, expect, it } from 'vitest'
import { applyCommissionSnapshots, commissionForBarber } from './commission'
import { closeComanda } from './comanda'
import { createSeedState } from '../store/seed'

describe('commission snapshots', () => {
  it('freezes the barber percent at close time', () => {
    const state = createSeedState(new Date('2026-12-25T15:00:00.000Z'))
    const closed = closeComanda(state, 'cmd_aberta_1', [{ method: 'pix', amountCents: 7000 }])
    expect(closed.ok).toBe(true)
    if (!closed.ok) return

    const later = {
      ...closed.value,
      barbers: closed.value.barbers.map((b) =>
        b.id === 'bar_walison' ? { ...b, commissionPercent: 10 } : b,
      ),
    }
    const comanda = later.comandas.find((c) => c.id === 'cmd_aberta_1')!
    expect(comanda.items[0]?.commissionPercentSnapshot).toBe(50)
    expect(comanda.items[0]?.commissionCents).toBe(3500)
    expect(commissionForBarber(later.comandas, 'bar_walison')).toBe(2250 + 3500)
  })

  it('does not rewrite historical snapshots when reapplied after a percent change', () => {
    const state = createSeedState()
    const historical = state.comandas.find((c) => c.id === 'cmd_hoje_1')!
    const changedBarbers = state.barbers.map((b) =>
      b.id === 'bar_walison' ? { ...b, commissionPercent: 90 } : b,
    )
    const recomputedNow = applyCommissionSnapshots(historical, changedBarbers)
    expect(historical.items[0]?.commissionPercentSnapshot).toBe(50)
    expect(recomputedNow.items[0]?.commissionPercentSnapshot).toBe(90)
    expect(historical.items[0]?.commissionCents).toBe(2250)
  })
})
