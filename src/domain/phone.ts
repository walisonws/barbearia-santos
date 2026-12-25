export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function normalizePhone(value: string): string | null {
  let digits = digitsOnly(value)
  if (digits.startsWith('55') && digits.length >= 12) {
    digits = digits.slice(2)
  }
  if (digits.length === 10 || digits.length === 11) {
    const ddd = Number(digits.slice(0, 2))
    if (ddd < 11 || ddd > 99) return null
    if (digits.length === 11 && digits[2] !== '9') return null
    return `55${digits}`
  }
  return null
}

export function formatPhone(value: string): string {
  const normalized = normalizePhone(value)
  if (!normalized) return value
  const local = normalized.slice(2)
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
  }
  return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
}

export function phonesMatch(a: string, b: string): boolean {
  const na = normalizePhone(a)
  const nb = normalizePhone(b)
  return Boolean(na && nb && na === nb)
}
