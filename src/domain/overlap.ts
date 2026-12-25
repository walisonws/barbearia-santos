import { BLOCKING_STATUSES, type Appointment, type AppointmentStatus, type TimeBlock } from './types'

export function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart
}

export function isoOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return intervalsOverlap(
    new Date(aStart).getTime(),
    new Date(aEnd).getTime(),
    new Date(bStart).getTime(),
    new Date(bEnd).getTime(),
  )
}

export function isBlockingStatus(status: AppointmentStatus): boolean {
  return BLOCKING_STATUSES.includes(status)
}

export function findAppointmentConflicts(
  appointments: Appointment[],
  barberId: string,
  startsAt: string,
  endsAt: string,
  ignoreId?: string,
): Appointment[] {
  return appointments.filter((appointment) => {
    if (appointment.barberId !== barberId) return false
    if (ignoreId && appointment.id === ignoreId) return false
    if (!isBlockingStatus(appointment.status)) return false
    return isoOverlap(startsAt, endsAt, appointment.startsAt, appointment.endsAt)
  })
}

export function findBlockConflicts(
  blocks: TimeBlock[],
  barberId: string,
  startsAt: string,
  endsAt: string,
): TimeBlock[] {
  return blocks.filter((block) => {
    if (block.barberId !== barberId) return false
    return isoOverlap(startsAt, endsAt, block.startsAt, block.endsAt)
  })
}

export function hasConflict(
  appointments: Appointment[],
  blocks: TimeBlock[],
  barberId: string,
  startsAt: string,
  endsAt: string,
  ignoreId?: string,
): boolean {
  return (
    findAppointmentConflicts(appointments, barberId, startsAt, endsAt, ignoreId).length > 0 ||
    findBlockConflicts(blocks, barberId, startsAt, endsAt).length > 0
  )
}
