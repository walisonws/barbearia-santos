import { ymdInShop } from './datetime'
import type { AppState, Comanda, PaymentMethod } from './types'

export function closedComandas(comandas: Comanda[]): Comanda[] {
  return comandas.filter((c) => c.status === 'fechada')
}

export function revenueCents(comandas: Comanda[]): number {
  return closedComandas(comandas).reduce((sum, c) => sum + c.totalCents, 0)
}

export function comandasOnDay(comandas: Comanda[], ymd: string): Comanda[] {
  return closedComandas(comandas).filter((c) => c.paidAt && ymdInShop(c.paidAt) === ymd)
}

export function revenueByMethod(comandas: Comanda[]): Record<PaymentMethod, number> {
  const map: Record<PaymentMethod, number> = { pix: 0, dinheiro: 0, debito: 0, credito: 0 }
  for (const comanda of closedComandas(comandas)) {
    for (const payment of comanda.payments) {
      map[payment.method] += payment.amountCents
    }
  }
  return map
}

export function ticketMedioCents(comandas: Comanda[]): number {
  const closed = closedComandas(comandas)
  if (closed.length === 0) return 0
  return Math.round(revenueCents(closed) / closed.length)
}

export function expensesCents(state: AppState, startYmd: string, endYmd: string): number {
  return state.expenses
    .filter((e) => e.date >= startYmd && e.date <= endYmd)
    .reduce((sum, e) => sum + e.amountCents, 0)
}

export function csvEscape(value: string): string {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function financeCsv(rows: string[][]): string {
  return rows.map((row) => row.map(csvEscape).join(';')).join('\n')
}
