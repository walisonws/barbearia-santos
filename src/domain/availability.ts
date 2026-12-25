import {
  addMinutesIso,
  hmFromMinutes,
  isPastSlot,
  minutesOfDay,
  weekdayOfYmd,
  zonedLocalToUtcIso,
} from './datetime'
import { hasConflict } from './overlap'
import type { AppState, Barber, Service } from './types'

export function durationOfServices(services: Service[], serviceIds: string[]): number {
  return serviceIds.reduce((sum, id) => {
    const service = services.find((s) => s.id === id)
    return sum + (service?.durationMin ?? 0)
  }, 0)
}

export function priceOfServices(services: Service[], serviceIds: string[]): number {
  return serviceIds.reduce((sum, id) => {
    const service = services.find((s) => s.id === id)
    return sum + (service?.priceCents ?? 0)
  }, 0)
}

function barberWorksSlot(barber: Barber, ymd: string, startMin: number, durationMin: number): boolean {
  const day = barber.schedule.find((d) => d.weekday === weekdayOfYmd(ymd))
  if (!day || day.off) return false
  const workStart = minutesOfDay(day.start)
  const workEnd = minutesOfDay(day.end)
  const slotEnd = startMin + durationMin
  if (startMin < workStart || slotEnd > workEnd) return false
  if (day.breakStart && day.breakEnd) {
    const breakStart = minutesOfDay(day.breakStart)
    const breakEnd = minutesOfDay(day.breakEnd)
    if (startMin < breakEnd && slotEnd > breakStart) return false
  }
  return true
}

export function listAvailableSlots(
  state: AppState,
  opts: {
    ymd: string
    barberId: string | 'any'
    durationMin: number
    now?: Date
    ignoreAppointmentId?: string
  },
): { barberId: string; hm: string; startsAt: string; endsAt: string }[] {
  const now = opts.now ?? new Date()
  const step = state.shop.slotStepMin
  const minNoticeMs = state.shop.minNoticeMin * 60_000
  const barbers =
    opts.barberId === 'any'
      ? state.barbers.filter((b) => b.active)
      : state.barbers.filter((b) => b.id === opts.barberId && b.active)

  const slots: { barberId: string; hm: string; startsAt: string; endsAt: string }[] = []
  const seen = new Set<string>()

  for (const barber of barbers) {
    const day = barber.schedule.find((d) => d.weekday === weekdayOfYmd(opts.ymd))
    if (!day || day.off) continue
    const workStart = minutesOfDay(day.start)
    const workEnd = minutesOfDay(day.end)
    for (let start = workStart; start + opts.durationMin <= workEnd; start += step) {
      if (!barberWorksSlot(barber, opts.ymd, start, opts.durationMin)) continue
      const hm = hmFromMinutes(start)
      if (isPastSlot(opts.ymd, hm, now)) continue
      const startsAt = zonedLocalToUtcIso(opts.ymd, hm)
      if (new Date(startsAt).getTime() < now.getTime() + minNoticeMs) continue
      const endsAt = addMinutesIso(startsAt, opts.durationMin)
      if (
        hasConflict(
          state.appointments,
          state.blocks,
          barber.id,
          startsAt,
          endsAt,
          opts.ignoreAppointmentId,
        )
      ) {
        continue
      }
      const key = opts.barberId === 'any' ? hm : `${barber.id}-${hm}`
      if (seen.has(key)) continue
      seen.add(key)
      slots.push({ barberId: barber.id, hm, startsAt, endsAt })
    }
  }

  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.barberId.localeCompare(b.barberId))
}

export function nextFreeSlots(
  state: AppState,
  barberId: string,
  durationMin: number,
  fromYmd: string,
  limit = 5,
  now = new Date(),
): { ymd: string; hm: string; startsAt: string }[] {
  const found: { ymd: string; hm: string; startsAt: string }[] = []
  for (let i = 0; i < state.shop.bookingWindowDays && found.length < limit; i += 1) {
    const ymd = addDaysSafe(fromYmd, i)
    const slots = listAvailableSlots(state, { ymd, barberId, durationMin, now })
    for (const slot of slots) {
      found.push({ ymd, hm: slot.hm, startsAt: slot.startsAt })
      if (found.length >= limit) break
    }
  }
  return found
}

function addDaysSafe(ymd: string, days: number): string {
  const date = new Date(`${ymd}T12:00:00-03:00`)
  date.setUTCDate(date.getUTCDate() + days)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}
