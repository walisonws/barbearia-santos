import { addMinutesIso, nowIso } from './datetime'
import { createId, createToken } from './ids'
import { hasConflict } from './overlap'
import { durationOfServices, priceOfServices } from './availability'
import { normalizePhone } from './phone'
import type {
  AppState,
  Appointment,
  AppointmentSource,
  Client,
  Result,
  Service,
} from './types'

export interface BookingInput {
  clientName: string
  clientPhone: string
  barberId: string
  serviceIds: string[]
  startsAt: string
  source: AppointmentSource
  notes?: string
  allowOverlap?: boolean
  now?: Date
}

export function snapshotServices(services: Service[], serviceIds: string[]) {
  return serviceIds
    .map((id) => services.find((s) => s.id === id && s.active))
    .filter((s): s is Service => Boolean(s))
    .map((s) => ({
      serviceId: s.id,
      name: s.name,
      priceCents: s.priceCents,
      durationMin: s.durationMin,
    }))
}

export function upsertClient(state: AppState, name: string, phone: string, now = new Date()): Result<{ state: AppState; client: Client }> {
  const normalized = normalizePhone(phone)
  if (!normalized) return { ok: false, error: 'Informe um WhatsApp válido com DDD.' }
  const trimmed = name.trim()
  if (trimmed.length < 2) return { ok: false, error: 'Informe o nome do cliente.' }

  const existing = state.clients.find((c) => c.phone === normalized)
  if (existing) {
    const updated = { ...existing, name: trimmed }
    return {
      ok: true,
      value: {
        client: updated,
        state: {
          ...state,
          clients: state.clients.map((c) => (c.id === existing.id ? updated : c)),
        },
      },
    }
  }

  const client: Client = {
    id: createId('cli'),
    name: trimmed,
    phone: normalized,
    notes: '',
    preferences: '',
    tags: ['Novo'],
    createdAt: nowIso(now),
    lastVisitAt: null,
  }
  return { ok: true, value: { client, state: { ...state, clients: [client, ...state.clients] } } }
}

export function createAppointment(state: AppState, input: BookingInput): Result<{ state: AppState; appointment: Appointment }> {
  const snaps = snapshotServices(state.services, input.serviceIds)
  if (snaps.length === 0) return { ok: false, error: 'Escolha ao menos um serviço.' }
  const barber = state.barbers.find((b) => b.id === input.barberId && b.active)
  if (!barber) return { ok: false, error: 'Barbeiro indisponível.' }

  const durationMin = durationOfServices(state.services, snaps.map((s) => s.serviceId))
  const endsAt = addMinutesIso(input.startsAt, durationMin)
  if (new Date(endsAt).getTime() <= new Date(input.startsAt).getTime()) {
    return { ok: false, error: 'Duração inválida.' }
  }

  if (!input.allowOverlap && hasConflict(state.appointments, state.blocks, barber.id, input.startsAt, endsAt)) {
    return { ok: false, error: 'Esse horário acabou de ser reservado. Escolha outro.' }
  }

  const clientResult = upsertClient(state, input.clientName, input.clientPhone, input.now)
  if (!clientResult.ok) return clientResult

  const now = nowIso(input.now)
  const appointment: Appointment = {
    id: createId('apt'),
    clientId: clientResult.value.client.id,
    barberId: barber.id,
    startsAt: input.startsAt,
    endsAt,
    status: input.source === 'online' ? 'agendado' : 'confirmado',
    source: input.source,
    services: snaps,
    totalPriceCents: priceOfServices(state.services, snaps.map((s) => s.serviceId)),
    notes: input.notes?.trim() ?? '',
    publicToken: createToken(),
    createdAt: now,
    updatedAt: now,
    cancelledAt: null,
    cancelReason: null,
  }

  return {
    ok: true,
    value: {
      appointment,
      state: {
        ...clientResult.value.state,
        appointments: [...clientResult.value.state.appointments, appointment],
      },
    },
  }
}

export function rescheduleAppointment(
  state: AppState,
  appointmentId: string,
  startsAt: string,
  barberId?: string,
): Result<AppState> {
  const appointment = state.appointments.find((a) => a.id === appointmentId)
  if (!appointment) return { ok: false, error: 'Agendamento não encontrado.' }
  if (appointment.status === 'cancelado' || appointment.status === 'nao_compareceu' || appointment.status === 'concluido') {
    return { ok: false, error: 'Este agendamento não pode ser reagendado.' }
  }
  const nextBarber = barberId ?? appointment.barberId
  const durationMin = appointment.services.reduce((sum, s) => sum + s.durationMin, 0)
  const endsAt = addMinutesIso(startsAt, durationMin)
  if (hasConflict(state.appointments, state.blocks, nextBarber, startsAt, endsAt, appointment.id)) {
    return { ok: false, error: 'Conflito de horário. Escolha outro intervalo.' }
  }
  const updatedAt = nowIso()
  return {
    ok: true,
    value: {
      ...state,
      appointments: state.appointments.map((a) =>
        a.id === appointmentId ? { ...a, startsAt, endsAt, barberId: nextBarber, updatedAt } : a,
      ),
    },
  }
}
