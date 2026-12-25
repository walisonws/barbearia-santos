import type { AppState, BarberDay, Service } from '../domain/types'

function weekSchedule(start = '09:00', end = '19:00'): BarberDay[] {
  return [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    start,
    end: weekday === 6 ? '17:00' : end,
    breakStart: '12:00',
    breakEnd: '13:00',
    off: weekday === 0,
  }))
}

export const DEFAULT_SERVICES: Service[] = [
  { id: 'srv_corte', name: 'Corte', category: 'Cabelo', durationMin: 30, priceCents: 4500, active: true, bump: false },
  { id: 'srv_barba', name: 'Barba', category: 'Barba', durationMin: 20, priceCents: 3000, active: true, bump: true },
  { id: 'srv_combo', name: 'Corte + Barba', category: 'Combos', durationMin: 50, priceCents: 7000, active: true, bump: false },
  { id: 'srv_sobrancelha', name: 'Sobrancelha', category: 'Acabamento', durationMin: 10, priceCents: 1500, active: true, bump: true },
  { id: 'srv_pezinho', name: 'Pezinho', category: 'Acabamento', durationMin: 10, priceCents: 1500, active: true, bump: true },
  { id: 'srv_hidratacao', name: 'Hidratação', category: 'Tratamento', durationMin: 20, priceCents: 3500, active: true, bump: true },
  { id: 'srv_pigmentacao', name: 'Pigmentação', category: 'Barba', durationMin: 25, priceCents: 4000, active: true, bump: false },
]

export function createInitialState(): AppState {
  return {
    version: 1,
    demo: false,
    shop: {
      name: 'Barbearia Santos',
      phone: '',
      whatsapp: '',
      address: '',
      instagram: '',
      timezone: 'America/Fortaleza',
      slotStepMin: 15,
      minNoticeMin: 30,
      bookingWindowDays: 21,
      cancelDeadlineHours: 2,
      dailyGoalCents: 80000,
      meiMode: true,
    },
    services: DEFAULT_SERVICES,
    products: [
      { id: 'prd_pomada', name: 'Pomada modeladora', priceCents: 3500, costCents: 1600, stock: 0, lowStock: 4, active: true },
      { id: 'prd_oleo', name: 'Óleo para barba', priceCents: 2800, costCents: 1200, stock: 0, lowStock: 3, active: true },
    ],
    barbers: [
      {
        id: 'bar_walison',
        name: 'Walison Santos',
        phone: '',
        color: '#C9A227',
        commissionPercent: 100,
        productCommissionPercent: 10,
        active: true,
        schedule: weekSchedule(),
      },
    ],
    clients: [],
    appointments: [],
    comandas: [],
    expenses: [],
    clubPlans: [
      { id: 'plan_corte', name: 'Só Corte', priceCents: 9900, monthlyLimit: 4, serviceIds: ['srv_corte'], active: true },
      { id: 'plan_combo', name: 'Corte + Barba', priceCents: 14900, monthlyLimit: 4, serviceIds: ['srv_combo'], active: true },
    ],
    clubSubscriptions: [],
    blocks: [],
    audit: [],
  }
}

export function createCleanState(): AppState {
  return createInitialState()
}
