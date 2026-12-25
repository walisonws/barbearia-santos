import { createInitialState } from '../store/seed'
import type { AppState, Comanda } from './types'
import { zonedLocalToUtcIso } from './datetime'

/** Fixture for domain tests. Not used as the app default. */
export function createTestState(): AppState {
  const base = createInitialState()
  const openedAt = zonedLocalToUtcIso('2026-12-25', '09:30')
  const paidAt = zonedLocalToUtcIso('2026-12-25', '09:35')

  const closed: Comanda = {
    id: 'cmd_hoje_1',
    appointmentId: null,
    clientId: 'cli_teste',
    barberId: 'bar_walison',
    status: 'fechada',
    items: [
      {
        id: 'itm_1',
        kind: 'service',
        refId: 'srv_corte',
        nameSnapshot: 'Corte',
        qty: 1,
        unitPriceCents: 4500,
        barberId: 'bar_walison',
        commissionPercentSnapshot: 50,
        commissionCents: 2250,
      },
    ],
    discountCents: 0,
    subtotalCents: 4500,
    totalCents: 4500,
    payments: [
      {
        id: 'pay_1',
        method: 'pix',
        amountCents: 4500,
        tenderedCents: 4500,
        changeCents: 0,
        paidAt,
      },
    ],
    openedAt: zonedLocalToUtcIso('2026-12-25', '09:00'),
    paidAt,
    refund: null,
  }

  const open: Comanda = {
    id: 'cmd_aberta_1',
    appointmentId: null,
    clientId: 'cli_teste',
    barberId: 'bar_walison',
    status: 'aberta',
    items: [
      {
        id: 'itm_2',
        kind: 'service',
        refId: 'srv_combo',
        nameSnapshot: 'Corte + Barba',
        qty: 1,
        unitPriceCents: 7000,
        barberId: 'bar_walison',
        commissionPercentSnapshot: 0,
        commissionCents: 0,
      },
    ],
    discountCents: 0,
    subtotalCents: 7000,
    totalCents: 7000,
    payments: [],
    openedAt,
    paidAt: null,
    refund: null,
  }

  return {
    ...base,
    barbers: base.barbers.map((barber) => ({ ...barber, commissionPercent: 50 })),
    clients: [
      {
        id: 'cli_teste',
        name: 'Cliente Teste',
        phone: '85988119999',
        notes: '',
        preferences: '',
        tags: [],
        createdAt: openedAt,
        lastVisitAt: null,
      },
    ],
    comandas: [closed, open],
  }
}
