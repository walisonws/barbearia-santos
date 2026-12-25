import { describe, expect, it } from 'vitest'
import { findAppointmentConflicts, hasConflict, intervalsOverlap, isoOverlap } from './overlap'
import type { Appointment } from './types'

function apt(partial: Partial<Appointment> & Pick<Appointment, 'id' | 'startsAt' | 'endsAt' | 'status'>): Appointment {
  return {
    clientId: 'c1',
    barberId: 'b1',
    source: 'painel',
    services: [],
    totalPriceCents: 0,
    notes: '',
    publicToken: 't',
    createdAt: partial.startsAt,
    updatedAt: partial.startsAt,
    cancelledAt: null,
    cancelReason: null,
    ...partial,
  }
}

describe('overlap [start, end)', () => {
  it('does not conflict when one ends exactly when the next starts', () => {
    expect(intervalsOverlap(10, 30, 30, 50)).toBe(false)
    expect(
      isoOverlap(
        '2026-12-25T13:00:00.000Z',
        '2026-12-25T13:30:00.000Z',
        '2026-12-25T13:30:00.000Z',
        '2026-12-25T14:00:00.000Z',
      ),
    ).toBe(false)
  })

  it('detects partial and nested overlaps', () => {
    expect(intervalsOverlap(10, 40, 30, 50)).toBe(true)
    expect(intervalsOverlap(10, 50, 20, 30)).toBe(true)
    expect(intervalsOverlap(20, 30, 10, 50)).toBe(true)
  })

  it('ignores cancelled and no-show appointments', () => {
    const appointments = [
      apt({
        id: 'a1',
        startsAt: '2026-12-25T13:00:00.000Z',
        endsAt: '2026-12-25T13:30:00.000Z',
        status: 'cancelado',
      }),
      apt({
        id: 'a2',
        startsAt: '2026-12-25T13:00:00.000Z',
        endsAt: '2026-12-25T13:30:00.000Z',
        status: 'nao_compareceu',
      }),
    ]
    expect(
      findAppointmentConflicts(
        appointments,
        'b1',
        '2026-12-25T13:00:00.000Z',
        '2026-12-25T13:30:00.000Z',
      ),
    ).toHaveLength(0)
  })

  it('blocks active appointments for the same barber and allows the adjacent slot', () => {
    const appointments = [
      apt({
        id: 'a1',
        startsAt: '2026-12-25T13:00:00.000Z',
        endsAt: '2026-12-25T13:30:00.000Z',
        status: 'confirmado',
      }),
    ]
    expect(
      hasConflict(appointments, [], 'b1', '2026-12-25T13:15:00.000Z', '2026-12-25T13:45:00.000Z'),
    ).toBe(true)
    expect(
      hasConflict(appointments, [], 'b1', '2026-12-25T13:30:00.000Z', '2026-12-25T14:00:00.000Z'),
    ).toBe(false)
    expect(
      hasConflict(appointments, [], 'b2', '2026-12-25T13:00:00.000Z', '2026-12-25T13:30:00.000Z'),
    ).toBe(false)
  })

  it('ignores the appointment being rescheduled', () => {
    const appointments = [
      apt({
        id: 'a1',
        startsAt: '2026-12-25T13:00:00.000Z',
        endsAt: '2026-12-25T13:30:00.000Z',
        status: 'agendado',
      }),
    ]
    expect(
      hasConflict(
        appointments,
        [],
        'b1',
        '2026-12-25T13:00:00.000Z',
        '2026-12-25T13:30:00.000Z',
        'a1',
      ),
    ).toBe(false)
  })
})
