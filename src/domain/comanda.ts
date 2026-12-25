import { addCents, clampNonNegative, mulCents } from './money'
import { applyCommissionSnapshots } from './commission'
import { validateSplitPayment } from './payment'
import { createId } from './ids'
import { nowIso } from './datetime'
import type {
  AppState,
  Barber,
  Comanda,
  ComandaItem,
  Payment,
  PaymentDraft,
  Result,
} from './types'

export function lineTotalCents(item: Pick<ComandaItem, 'unitPriceCents' | 'qty'>): number {
  return mulCents(item.unitPriceCents, item.qty)
}

export function recalcComanda(comanda: Comanda): Comanda {
  const subtotalCents = comanda.items.reduce((sum, item) => addCents(sum, lineTotalCents(item)), 0)
  const discountCents = clampNonNegative(comanda.discountCents)
  const totalCents = clampNonNegative(subtotalCents - discountCents)
  return { ...comanda, subtotalCents, discountCents, totalCents }
}

export function assertComandaMutable(comanda: Comanda): Result<true> {
  if (comanda.status !== 'aberta') {
    return { ok: false, error: 'Comanda fechada é imutável. Use estorno para reverter.' }
  }
  return { ok: true, value: true }
}

export function closeComanda(
  state: AppState,
  comandaId: string,
  payments: PaymentDraft[],
  now = new Date(),
): Result<AppState> {
  const comanda = state.comandas.find((c) => c.id === comandaId)
  if (!comanda) return { ok: false, error: 'Comanda não encontrada.' }
  const mutable = assertComandaMutable(comanda)
  if (!mutable.ok) return mutable
  if (comanda.items.length === 0) return { ok: false, error: 'Adicione ao menos um item.' }

  const recalculated = recalcComanda(comanda)
  const paymentCheck = validateSplitPayment(recalculated.totalCents, payments)
  if (!paymentCheck.ok) return paymentCheck

  const paidAt = nowIso(now)
  const closedPayments: Payment[] = payments.map((draft) => {
    const tendered = draft.method === 'dinheiro' ? (draft.tenderedCents ?? draft.amountCents) : draft.amountCents
    return {
      id: createId('pay'),
      method: draft.method,
      amountCents: draft.amountCents,
      tenderedCents: tendered,
      changeCents: draft.method === 'dinheiro' ? tendered - draft.amountCents : 0,
      paidAt,
    }
  })

  const withSnap = applyCommissionSnapshots(recalculated, state.barbers)
  const closed: Comanda = {
    ...withSnap,
    status: 'fechada',
    payments: closedPayments,
    paidAt,
    refund: null,
  }

  const products = state.products.map((product) => {
    const sold = closed.items
      .filter((item) => item.kind === 'product' && item.refId === product.id)
      .reduce((sum, item) => sum + item.qty, 0)
    if (!sold) return product
    return { ...product, stock: Math.max(0, product.stock - sold) }
  })

  let appointments = state.appointments
  if (closed.appointmentId) {
    appointments = appointments.map((appointment) =>
      appointment.id === closed.appointmentId
        ? { ...appointment, status: 'concluido', updatedAt: paidAt }
        : appointment,
    )
  }

  const clients = state.clients.map((client) =>
    client.id === closed.clientId ? { ...client, lastVisitAt: paidAt } : client,
  )

  return {
    ok: true,
    value: {
      ...state,
      products,
      appointments,
      clients,
      comandas: state.comandas.map((c) => (c.id === comandaId ? closed : c)),
      audit: [
        {
          id: createId('aud'),
          at: paidAt,
          kind: 'comanda_fechada',
          detail: `Comanda ${comandaId} fechada em ${recalculated.totalCents} centavos.`,
        },
        ...state.audit,
      ],
    },
  }
}

export function refundComanda(
  state: AppState,
  comandaId: string,
  reason: string,
  by: string,
  now = new Date(),
): Result<AppState> {
  const comanda = state.comandas.find((c) => c.id === comandaId)
  if (!comanda) return { ok: false, error: 'Comanda não encontrada.' }
  if (comanda.status !== 'fechada') {
    return { ok: false, error: 'Só é possível estornar uma comanda fechada.' }
  }
  const trimmed = reason.trim()
  if (trimmed.length < 3) {
    return { ok: false, error: 'Informe o motivo do estorno.' }
  }

  const at = nowIso(now)
  const refunded: Comanda = {
    ...comanda,
    status: 'estornada',
    refund: { at, reason: trimmed, by },
  }

  const products = state.products.map((product) => {
    const sold = comanda.items
      .filter((item) => item.kind === 'product' && item.refId === product.id)
      .reduce((sum, item) => sum + item.qty, 0)
    if (!sold) return product
    return { ...product, stock: product.stock + sold }
  })

  return {
    ok: true,
    value: {
      ...state,
      products,
      comandas: state.comandas.map((c) => (c.id === comandaId ? refunded : c)),
      audit: [
        {
          id: createId('aud'),
          at,
          kind: 'comanda_estorno',
          detail: `Estorno da comanda ${comandaId} por ${by}: ${trimmed}`,
        },
        ...state.audit,
      ],
    },
  }
}

export function updateOpenComanda(comanda: Comanda, patch: Partial<Comanda>): Result<Comanda> {
  const mutable = assertComandaMutable(comanda)
  if (!mutable.ok) return mutable
  return { ok: true, value: recalcComanda({ ...comanda, ...patch, id: comanda.id, status: 'aberta' }) }
}

export function barberById(barbers: Barber[], id: string | null | undefined): Barber | undefined {
  if (!id) return undefined
  return barbers.find((b) => b.id === id)
}
