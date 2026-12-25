import { mulCents, percentOfCents } from './money'
import type { Barber, Comanda, ComandaItem } from './types'

export function snapshotCommission(
  item: Omit<ComandaItem, 'commissionPercentSnapshot' | 'commissionCents'>,
  barber: Barber | undefined,
): Pick<ComandaItem, 'commissionPercentSnapshot' | 'commissionCents'> {
  const percent =
    item.kind === 'product'
      ? (barber?.productCommissionPercent ?? 0)
      : (barber?.commissionPercent ?? 0)
  const line = mulCents(item.unitPriceCents, item.qty)
  return {
    commissionPercentSnapshot: percent,
    commissionCents: percentOfCents(line, percent),
  }
}

export function applyCommissionSnapshots(comanda: Comanda, barbers: Barber[]): Comanda {
  const items = comanda.items.map((item) => {
    const barber = barbers.find((b) => b.id === item.barberId)
    const snap = snapshotCommission(item, barber)
    return { ...item, ...snap }
  })
  return { ...comanda, items }
}

export function commissionForBarber(comandas: Comanda[], barberId: string): number {
  let total = 0
  for (const comanda of comandas) {
    if (comanda.status !== 'fechada') continue
    for (const item of comanda.items) {
      if (item.barberId === barberId) total += item.commissionCents
    }
  }
  return total
}

export function commissionsByBarber(comandas: Comanda[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const comanda of comandas) {
    if (comanda.status !== 'fechada') continue
    for (const item of comanda.items) {
      map[item.barberId] = (map[item.barberId] ?? 0) + item.commissionCents
    }
  }
  return map
}
