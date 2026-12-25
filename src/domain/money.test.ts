import { describe, expect, it } from 'vitest'
import { addCents, formatBRL, mulCents, parseBRLToCents, percentOfCents } from './money'

describe('centavos math', () => {
  it('adds and multiplies only integers', () => {
    expect(addCents(4500, 3000, 1500)).toBe(9000)
    expect(mulCents(3500, 2)).toBe(7000)
    expect(() => addCents(10.5, 1)).toThrow(/centavos/)
  })

  it('rounds commission once with Math.round', () => {
    expect(percentOfCents(4500, 50)).toBe(2250)
    expect(percentOfCents(3333, 45)).toBe(1500)
    expect(percentOfCents(1, 50)).toBe(1)
  })

  it('formats BRL in pt-BR', () => {
    expect(formatBRL(4500)).toBe('R$ 45,00')
    expect(formatBRL(123456)).toBe('R$ 1.234,56')
  })

  it('parses typed BRL into cents without floats', () => {
    expect(parseBRLToCents('R$ 45,00')).toBe(4500)
    expect(parseBRLToCents('1.234,56')).toBe(123456)
    expect(parseBRLToCents('10')).toBe(1000)
    expect(parseBRLToCents('abc')).toBeNull()
  })
})
