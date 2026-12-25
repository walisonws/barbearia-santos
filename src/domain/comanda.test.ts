import { describe, expect, it } from 'vitest'
import { closeComanda, refundComanda, updateOpenComanda } from './comanda'
import { createSeedState } from '../store/seed'

describe('comanda immutability and estorno', () => {
  it('closes with split payment, snapshots commission and blocks later edits', () => {
    const state = createSeedState(new Date('2026-12-25T15:00:00.000Z'))
    const closed = closeComanda(state, 'cmd_aberta_1', [
      { method: 'pix', amountCents: 4000 },
      { method: 'debito', amountCents: 3000 },
    ])
    expect(closed.ok).toBe(true)
    if (!closed.ok) return
    const comanda = closed.value.comandas.find((c) => c.id === 'cmd_aberta_1')
    expect(comanda?.status).toBe('fechada')
    expect(comanda?.items[0]?.commissionPercentSnapshot).toBe(50)
    expect(comanda?.items[0]?.commissionCents).toBe(3500)
    expect(comanda?.payments).toHaveLength(2)

    const edit = updateOpenComanda(comanda!, { discountCents: 500 })
    expect(edit.ok).toBe(false)
  })

  it('refunds with an audit record and never deletes the closed comanda', () => {
    const state = createSeedState(new Date('2026-12-25T15:00:00.000Z'))
    const refunded = refundComanda(state, 'cmd_hoje_1', 'Cliente pediu devolução', 'Walison')
    expect(refunded.ok).toBe(true)
    if (!refunded.ok) return
    const comanda = refunded.value.comandas.find((c) => c.id === 'cmd_hoje_1')
    expect(comanda).toBeTruthy()
    expect(comanda?.status).toBe('estornada')
    expect(comanda?.refund?.reason).toBe('Cliente pediu devolução')
    expect(refunded.value.audit[0]?.kind).toBe('comanda_estorno')
    expect(refunded.value.comandas).toHaveLength(state.comandas.length)
  })

  it('does not refund an open comanda', () => {
    const state = createSeedState()
    const result = refundComanda(state, 'cmd_aberta_1', 'teste', 'Walison')
    expect(result.ok).toBe(false)
  })
})
