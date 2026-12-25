import { addDaysYmd, addMinutesIso, todayYmd, zonedLocalToUtcIso } from '../domain/datetime'
import { createId, createToken } from '../domain/ids'
import type {
  AppState,
  Appointment,
  AppointmentStatus,
  Barber,
  BarberDay,
  Client,
  Comanda,
  Service,
} from '../domain/types'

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

const SERVICES: Service[] = [
  { id: 'srv_corte', name: 'Corte', category: 'Cabelo', durationMin: 30, priceCents: 4500, active: true, bump: false },
  { id: 'srv_barba', name: 'Barba', category: 'Barba', durationMin: 20, priceCents: 3000, active: true, bump: true },
  { id: 'srv_combo', name: 'Corte + Barba', category: 'Combos', durationMin: 50, priceCents: 7000, active: true, bump: false },
  { id: 'srv_sobrancelha', name: 'Sobrancelha', category: 'Acabamento', durationMin: 10, priceCents: 1500, active: true, bump: true },
  { id: 'srv_pezinho', name: 'Pezinho', category: 'Acabamento', durationMin: 10, priceCents: 1500, active: true, bump: true },
  { id: 'srv_hidratacao', name: 'Hidratação', category: 'Tratamento', durationMin: 20, priceCents: 3500, active: true, bump: true },
  { id: 'srv_pigmentacao', name: 'Pigmentação', category: 'Barba', durationMin: 25, priceCents: 4000, active: true, bump: false },
]

function client(
  id: string,
  name: string,
  phone: string,
  extras: Partial<Client> = {},
): Client {
  return {
    id,
    name,
    phone,
    notes: '',
    preferences: '',
    tags: [],
    createdAt: '2026-01-10T12:00:00.000Z',
    lastVisitAt: null,
    ...extras,
  }
}

function appointment(opts: {
  id: string
  clientId: string
  barberId: string
  ymd: string
  hm: string
  durationMin: number
  status: AppointmentStatus
  serviceIds: string[]
  source?: Appointment['source']
  notes?: string
}): Appointment {
  const startsAt = zonedLocalToUtcIso(opts.ymd, opts.hm)
  const services = SERVICES.filter((s) => opts.serviceIds.includes(s.id)).map((s) => ({
    serviceId: s.id,
    name: s.name,
    priceCents: s.priceCents,
    durationMin: s.durationMin,
  }))
  return {
    id: opts.id,
    clientId: opts.clientId,
    barberId: opts.barberId,
    startsAt,
    endsAt: addMinutesIso(startsAt, opts.durationMin),
    status: opts.status,
    source: opts.source ?? 'painel',
    services,
    totalPriceCents: services.reduce((sum, s) => sum + s.priceCents, 0),
    notes: opts.notes ?? '',
    publicToken: createToken(),
    createdAt: startsAt,
    updatedAt: startsAt,
    cancelledAt: opts.status === 'cancelado' ? startsAt : null,
    cancelReason: opts.status === 'cancelado' ? 'Cliente desmarcou' : null,
  }
}

export function createSeedState(now = new Date()): AppState {
  const today = todayYmd(now)
  const yesterday = addDaysYmd(today, -1)
  const tomorrow = addDaysYmd(today, 1)
  const lastMonth = addDaysYmd(today, -32)
  const lastVisitOld = addDaysYmd(today, -28)

  const barbers: Barber[] = [
    {
      id: 'bar_walison',
      name: 'Walison Santos',
      phone: '85999990001',
      color: '#C9A227',
      commissionPercent: 50,
      productCommissionPercent: 10,
      active: true,
      schedule: weekSchedule(),
    },
    {
      id: 'bar_rafael',
      name: 'Rafael Costa',
      phone: '85999990002',
      color: '#3B82F6',
      commissionPercent: 45,
      productCommissionPercent: 10,
      active: true,
      schedule: weekSchedule('09:00', '18:00'),
    },
  ]

  const clients: Client[] = [
    client('cli_joao', 'João Pedro Almeida', '85988110001', {
      preferences: 'Máquina 2 nas laterais, tesoura em cima.',
      tags: ['VIP', 'Clube'],
      lastVisitAt: zonedLocalToUtcIso(yesterday, '10:00'),
    }),
    client('cli_lucas', 'Lucas Ferreira', '85988110002', {
      preferences: 'Degradê navalhado.',
      tags: ['Pontual'],
      lastVisitAt: zonedLocalToUtcIso(today, '09:00'),
    }),
    client('cli_marcos', 'Marcos Vinícius', '85988110003', {
      notes: 'Prefere conversar pouco.',
      tags: ['Recorrente'],
      lastVisitAt: zonedLocalToUtcIso(yesterday, '16:00'),
    }),
    client('cli_rafa', 'Rafael Nogueira', '85988110004', {
      tags: ['Online'],
      lastVisitAt: zonedLocalToUtcIso(addDaysYmd(today, -10), '11:00'),
    }),
    client('cli_bruno', 'Bruno Carvalho', '85988110005', {
      tags: ['Sumido'],
      lastVisitAt: zonedLocalToUtcIso(lastVisitOld, '15:00'),
      createdAt: '2025-11-02T12:00:00.000Z',
    }),
    client('cli_diego', 'Diego Martins', '85988110006', {
      tags: ['Sumido'],
      lastVisitAt: zonedLocalToUtcIso(lastMonth, '14:00'),
    }),
    client('cli_andre', 'André Luiz', '85988110007', {
      preferences: 'Barba desenhada.',
      tags: ['Clube'],
      lastVisitAt: zonedLocalToUtcIso(addDaysYmd(today, -6), '17:00'),
    }),
    client('cli_paulo', 'Paulo Henrique', '85988110008', {
      tags: ['Novo'],
    }),
  ]

  const appointments: Appointment[] = [
    appointment({
      id: 'apt_hoje_1',
      clientId: 'cli_lucas',
      barberId: 'bar_walison',
      ymd: today,
      hm: '09:00',
      durationMin: 30,
      status: 'concluido',
      serviceIds: ['srv_corte'],
    }),
    appointment({
      id: 'apt_hoje_2',
      clientId: 'cli_joao',
      barberId: 'bar_walison',
      ymd: today,
      hm: '09:30',
      durationMin: 50,
      status: 'em_atendimento',
      serviceIds: ['srv_combo'],
    }),
    appointment({
      id: 'apt_hoje_3',
      clientId: 'cli_marcos',
      barberId: 'bar_rafael',
      ymd: today,
      hm: '10:00',
      durationMin: 30,
      status: 'confirmado',
      serviceIds: ['srv_corte'],
    }),
    appointment({
      id: 'apt_hoje_4',
      clientId: 'cli_rafa',
      barberId: 'bar_walison',
      ymd: today,
      hm: '11:00',
      durationMin: 30,
      status: 'agendado',
      serviceIds: ['srv_corte'],
      source: 'online',
    }),
    appointment({
      id: 'apt_hoje_5',
      clientId: 'cli_andre',
      barberId: 'bar_rafael',
      ymd: today,
      hm: '14:00',
      durationMin: 50,
      status: 'confirmado',
      serviceIds: ['srv_combo'],
    }),
    appointment({
      id: 'apt_hoje_6',
      clientId: 'cli_paulo',
      barberId: 'bar_walison',
      ymd: today,
      hm: '16:00',
      durationMin: 30,
      status: 'agendado',
      serviceIds: ['srv_corte'],
      source: 'online',
    }),
    appointment({
      id: 'apt_amanha_1',
      clientId: 'cli_joao',
      barberId: 'bar_walison',
      ymd: tomorrow,
      hm: '10:00',
      durationMin: 30,
      status: 'confirmado',
      serviceIds: ['srv_corte'],
    }),
    appointment({
      id: 'apt_ontem_1',
      clientId: 'cli_marcos',
      barberId: 'bar_rafael',
      ymd: yesterday,
      hm: '16:00',
      durationMin: 30,
      status: 'concluido',
      serviceIds: ['srv_corte'],
    }),
  ]

  const comandas: Comanda[] = [
    {
      id: 'cmd_hoje_1',
      appointmentId: 'apt_hoje_1',
      clientId: 'cli_lucas',
      barberId: 'bar_walison',
      status: 'fechada',
      items: [
        {
          id: 'itm_1',
          kind: 'service',
          refId: 'srv_corte',
          nameSnapshot: 'Corte',
          qty: 1,
          unitPriceCents: 4500,
          barberId: 'bar_walison',
          commissionPercentSnapshot: 50,
          commissionCents: 2250,
        },
      ],
      discountCents: 0,
      subtotalCents: 4500,
      totalCents: 4500,
      payments: [
        {
          id: 'pay_1',
          method: 'pix',
          amountCents: 4500,
          tenderedCents: 4500,
          changeCents: 0,
          paidAt: zonedLocalToUtcIso(today, '09:35'),
        },
      ],
      openedAt: zonedLocalToUtcIso(today, '09:00'),
      paidAt: zonedLocalToUtcIso(today, '09:35'),
      refund: null,
    },
    {
      id: 'cmd_aberta_1',
      appointmentId: 'apt_hoje_2',
      clientId: 'cli_joao',
      barberId: 'bar_walison',
      status: 'aberta',
      items: [
        {
          id: 'itm_2',
          kind: 'service',
          refId: 'srv_combo',
          nameSnapshot: 'Corte + Barba',
          qty: 1,
          unitPriceCents: 7000,
          barberId: 'bar_walison',
          commissionPercentSnapshot: 0,
          commissionCents: 0,
        },
      ],
      discountCents: 0,
      subtotalCents: 7000,
      totalCents: 7000,
      payments: [],
      openedAt: zonedLocalToUtcIso(today, '09:30'),
      paidAt: null,
      refund: null,
    },
    {
      id: 'cmd_ontem_1',
      appointmentId: 'apt_ontem_1',
      clientId: 'cli_marcos',
      barberId: 'bar_rafael',
      status: 'fechada',
      items: [
        {
          id: 'itm_3',
          kind: 'service',
          refId: 'srv_corte',
          nameSnapshot: 'Corte',
          qty: 1,
          unitPriceCents: 4500,
          barberId: 'bar_rafael',
          commissionPercentSnapshot: 45,
          commissionCents: 2025,
        },
        {
          id: 'itm_4',
          kind: 'product',
          refId: 'prd_pomada',
          nameSnapshot: 'Pomada modeladora',
          qty: 1,
          unitPriceCents: 3500,
          barberId: 'bar_rafael',
          commissionPercentSnapshot: 10,
          commissionCents: 350,
        },
      ],
      discountCents: 0,
      subtotalCents: 8000,
      totalCents: 8000,
      payments: [
        {
          id: 'pay_2',
          method: 'dinheiro',
          amountCents: 3000,
          tenderedCents: 5000,
          changeCents: 2000,
          paidAt: zonedLocalToUtcIso(yesterday, '16:40'),
        },
        {
          id: 'pay_3',
          method: 'pix',
          amountCents: 5000,
          tenderedCents: 5000,
          changeCents: 0,
          paidAt: zonedLocalToUtcIso(yesterday, '16:40'),
        },
      ],
      openedAt: zonedLocalToUtcIso(yesterday, '16:00'),
      paidAt: zonedLocalToUtcIso(yesterday, '16:40'),
      refund: null,
    },
  ]

  return {
    version: 1,
    demo: true,
    shop: {
      name: 'Barbearia Santos',
      phone: '85999990000',
      whatsapp: '85999990000',
      address: 'Rua das Flores, 120 — Fortaleza/CE',
      instagram: '@barbeariasantos',
      timezone: 'America/Fortaleza',
      slotStepMin: 15,
      minNoticeMin: 30,
      bookingWindowDays: 21,
      cancelDeadlineHours: 2,
      dailyGoalCents: 80000,
      meiMode: false,
    },
    services: SERVICES,
    products: [
      { id: 'prd_pomada', name: 'Pomada modeladora', priceCents: 3500, costCents: 1600, stock: 12, lowStock: 4, active: true },
      { id: 'prd_oleo', name: 'Óleo para barba', priceCents: 2800, costCents: 1200, stock: 8, lowStock: 3, active: true },
      { id: 'prd_shampoo', name: 'Shampoo mentolado', priceCents: 3200, costCents: 1400, stock: 3, lowStock: 4, active: true },
    ],
    barbers,
    clients,
    appointments,
    comandas,
    expenses: [
      {
        id: 'exp_1',
        category: 'Insumos',
        description: 'Lâminas e toalhas',
        amountCents: 8500,
        date: today,
        createdAt: zonedLocalToUtcIso(today, '08:10'),
      },
    ],
    clubPlans: [
      { id: 'plan_corte', name: 'Só Corte', priceCents: 9900, monthlyLimit: 4, serviceIds: ['srv_corte'], active: true },
      { id: 'plan_combo', name: 'Corte + Barba', priceCents: 14900, monthlyLimit: 4, serviceIds: ['srv_combo'], active: true },
      { id: 'plan_terqui', name: 'Ter–Qui dias ociosos', priceCents: 7900, monthlyLimit: 4, serviceIds: ['srv_corte'], active: true },
    ],
    clubSubscriptions: [
      {
        id: 'sub_joao',
        planId: 'plan_combo',
        clientId: 'cli_joao',
        status: 'ativo',
        startedAt: '2026-10-01T12:00:00.000Z',
        nextDueDate: addDaysYmd(today, 6),
        usesThisMonth: 2,
      },
      {
        id: 'sub_andre',
        planId: 'plan_corte',
        clientId: 'cli_andre',
        status: 'atrasado',
        startedAt: '2026-09-12T12:00:00.000Z',
        nextDueDate: addDaysYmd(today, -3),
        usesThisMonth: 1,
      },
    ],
    blocks: [
      {
        id: 'blk_almoco_w',
        barberId: 'bar_walison',
        startsAt: zonedLocalToUtcIso(today, '12:00'),
        endsAt: zonedLocalToUtcIso(today, '13:00'),
        reason: 'Almoço',
      },
    ],
    audit: [
      {
        id: createId('aud'),
        at: now.toISOString(),
        kind: 'seed',
        detail: 'Dados de demonstração carregados.',
      },
    ],
  }
}

export function createCleanState(): AppState {
  const seed = createSeedState()
  return {
    ...seed,
    demo: false,
    clients: [],
    appointments: [],
    comandas: [],
    expenses: [],
    clubSubscriptions: [],
    blocks: [],
    audit: [],
    barbers: seed.barbers.filter((b) => b.id === 'bar_walison').map((b) => ({ ...b, commissionPercent: 100 })),
    shop: { ...seed.shop, meiMode: true },
  }
}
