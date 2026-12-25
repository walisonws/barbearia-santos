import { formatBRL } from '../domain/money'
import { formatDateShort, hmInShop, ymdInShop } from '../domain/datetime'
import { formatPhone } from '../domain/phone'
import type { Appointment, AppState, Client } from '../domain/types'

export { formatBRL, formatPhone }

export function clientName(state: AppState, clientId: string | null | undefined): string {
  if (!clientId) return 'Balcão'
  return state.clients.find((c) => c.id === clientId)?.name ?? 'Cliente'
}

export function barberName(state: AppState, barberId: string | null | undefined): string {
  if (!barberId) return '—'
  return state.barbers.find((b) => b.id === barberId)?.name ?? 'Barbeiro'
}

export function clientById(state: AppState, id: string | null | undefined): Client | undefined {
  if (!id) return undefined
  return state.clients.find((c) => c.id === id)
}

export function appointmentWhen(appointment: Appointment): string {
  return `${formatDateShort(ymdInShop(appointment.startsAt))} · ${hmInShop(appointment.startsAt)}–${hmInShop(appointment.endsAt)}`
}

export function downloadText(filename: string, content: string, type = 'application/json'): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function publicBookingUrl(): string {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`
  return `${base}#/agendar`
}
