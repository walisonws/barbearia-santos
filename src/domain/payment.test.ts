import { describe, expect, it } from 'vitest'
import { remainingCents, validateSplitPayment } from './payment'

describe('split payment validation', () => {
  it('accepts PIX + dinheiro that close the total and computes change', () => {
    const result = validateSplitPayment(8000, [
      { method: 'pix', amountCents: 5000 },
      { method: 'dinheiro', amountCents: 3000, tenderedCents: 5000 },
    ])
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.paidCents).toBe(8000)
      expect(result.value.changeCents).toBe(2000)
    }
  })

  it('rejects mismatched totals, floats and empty payments', () => {
    expect(validateSplitPayment(8000, [{ method: 'pix', amountCents: 7999 }]).ok).toBe(false)
    expect(validateSplitPayment(8000, []).ok).toBe(false)
    expect(validateSplitPayment(8000, [{ method: 'pix', amountCents: 80.5 }]).ok).toBe(false)
  })

  it('rejects cash tender below the installment', () => {
    const result = validateSplitPayment(3000, [{ method: 'dinheiro', amountCents: 3000, tenderedCents: 2000 }])
    expect(result.ok).toBe(false)
  })

  it('reports remaining cents while the cashier splits', () => {
    expect(remainingCents(8000, [{ method: 'pix', amountCents: 2500 }])).toBe(5500)
  })
})
