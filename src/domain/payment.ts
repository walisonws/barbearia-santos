import { addCents, assertCents } from './money'
import type { PaymentDraft, PaymentMethod, Result } from './types'

const METHODS: PaymentMethod[] = ['pix', 'dinheiro', 'debito', 'credito']

export function isPaymentMethod(value: string): value is PaymentMethod {
  return METHODS.includes(value as PaymentMethod)
}

export function validateSplitPayment(
  totalCents: number,
  payments: PaymentDraft[],
): Result<{ changeCents: number; paidCents: number }> {
  try {
    assertCents(totalCents, 'total')
  } catch {
    return { ok: false, error: 'Total inválido.' }
  }
  if (totalCents < 0) return { ok: false, error: 'Total não pode ser negativo.' }
  if (totalCents === 0) {
    if (payments.length === 0) return { ok: true, value: { changeCents: 0, paidCents: 0 } }
    return { ok: false, error: 'Comanda zerada não precisa de pagamento.' }
  }
  if (payments.length === 0) {
    return { ok: false, error: 'Informe ao menos uma forma de pagamento.' }
  }

  let paidCents = 0
  let changeCents = 0

  for (const payment of payments) {
    if (!isPaymentMethod(payment.method)) {
      return { ok: false, error: 'Forma de pagamento inválida.' }
    }
    if (!Number.isInteger(payment.amountCents) || payment.amountCents <= 0) {
      return { ok: false, error: 'Cada parcela deve ser um valor inteiro em centavos maior que zero.' }
    }
    paidCents = addCents(paidCents, payment.amountCents)

    if (payment.method === 'dinheiro') {
      const tendered = payment.tenderedCents ?? payment.amountCents
      if (!Number.isInteger(tendered) || tendered < payment.amountCents) {
        return { ok: false, error: 'O valor em dinheiro precisa cobrir a parcela.' }
      }
      changeCents = addCents(changeCents, tendered - payment.amountCents)
    } else if (payment.tenderedCents != null && payment.tenderedCents !== payment.amountCents) {
      return { ok: false, error: 'Troco só se aplica a pagamento em dinheiro.' }
    }
  }

  if (paidCents !== totalCents) {
    return {
      ok: false,
      error: 'A soma das formas de pagamento precisa fechar exatamente o total da comanda.',
    }
  }

  return { ok: true, value: { changeCents, paidCents } }
}

export function remainingCents(totalCents: number, payments: PaymentDraft[]): number {
  const paid = payments.reduce((sum, payment) => sum + (Number.isInteger(payment.amountCents) ? payment.amountCents : 0), 0)
  return totalCents - paid
}
