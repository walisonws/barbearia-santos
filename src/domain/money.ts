export function assertCents(value: number, label = 'valor'): void {
  if (!Number.isInteger(value)) {
    throw new Error(`${label} deve ser um inteiro em centavos`)
  }
}

export function addCents(...values: number[]): number {
  let total = 0
  for (const value of values) {
    assertCents(value)
    total += value
  }
  return total
}

export function mulCents(unitCents: number, qty: number): number {
  assertCents(unitCents, 'preço')
  if (!Number.isInteger(qty) || qty < 0) {
    throw new Error('quantidade deve ser um inteiro não negativo')
  }
  return unitCents * qty
}

export function percentOfCents(cents: number, percent: number): number {
  assertCents(cents)
  if (!Number.isInteger(percent) || percent < 0) {
    throw new Error('percentual deve ser um inteiro não negativo')
  }
  return Math.round((cents * percent) / 100)
}

export function formatBRL(cents: number): string {
  assertCents(cents)
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100)
}

export function parseBRLToCents(input: string): number | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const normalized = trimmed
    .replace(/[R$\s]/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) return null
  const [reais, frac = ''] = normalized.split('.')
  const sign = reais.startsWith('-') ? -1 : 1
  const absReais = reais.replace('-', '')
  const cents = Number(absReais) * 100 + Number((frac + '00').slice(0, 2))
  if (!Number.isInteger(cents)) return null
  return sign * cents
}

export function clampNonNegative(cents: number): number {
  assertCents(cents)
  return cents < 0 ? 0 : cents
}
