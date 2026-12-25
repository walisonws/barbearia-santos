export type AppointmentStatus =
  | 'agendado'
  | 'confirmado'
  | 'chegou'
  | 'em_atendimento'
  | 'concluido'
  | 'cancelado'
  | 'nao_compareceu'

export type AppointmentSource = 'online' | 'painel' | 'encaixe' | 'whatsapp'

export type PaymentMethod = 'pix' | 'dinheiro' | 'debito' | 'credito'

export type ComandaStatus = 'aberta' | 'fechada' | 'estornada'

export type ClubStatus = 'ativo' | 'atrasado' | 'cancelado'

export const BLOCKING_STATUSES: readonly AppointmentStatus[] = [
  'agendado',
  'confirmado',
  'chegou',
  'em_atendimento',
]

export const STATUS_FLOW: Record<AppointmentStatus, AppointmentStatus[]> = {
  agendado: ['confirmado', 'chegou', 'cancelado', 'nao_compareceu'],
  confirmado: ['chegou', 'em_atendimento', 'cancelado', 'nao_compareceu'],
  chegou: ['em_atendimento', 'cancelado', 'nao_compareceu'],
  em_atendimento: ['concluido', 'cancelado'],
  concluido: [],
  cancelado: [],
  nao_compareceu: [],
}

export interface Shop {
  name: string
  phone: string
  whatsapp: string
  address: string
  instagram: string
  timezone: 'America/Fortaleza'
  slotStepMin: number
  minNoticeMin: number
  bookingWindowDays: number
  cancelDeadlineHours: number
  dailyGoalCents: number
  meiMode: boolean
}

export interface Service {
  id: string
  name: string
  category: string
  durationMin: number
  priceCents: number
  active: boolean
  bump: boolean
}

export interface Product {
  id: string
  name: string
  priceCents: number
  costCents: number
  stock: number
  lowStock: number
  active: boolean
}

export interface BarberDay {
  weekday: number
  start: string
  end: string
  breakStart: string
  breakEnd: string
  off: boolean
}

export interface Barber {
  id: string
  name: string
  phone: string
  color: string
  commissionPercent: number
  productCommissionPercent: number
  active: boolean
  schedule: BarberDay[]
}

export interface Client {
  id: string
  name: string
  phone: string
  notes: string
  preferences: string
  tags: string[]
  createdAt: string
  lastVisitAt: string | null
}

export interface AppointmentServiceSnap {
  serviceId: string
  name: string
  priceCents: number
  durationMin: number
}

export interface Appointment {
  id: string
  clientId: string
  barberId: string
  startsAt: string
  endsAt: string
  status: AppointmentStatus
  source: AppointmentSource
  services: AppointmentServiceSnap[]
  totalPriceCents: number
  notes: string
  publicToken: string
  createdAt: string
  updatedAt: string
  cancelledAt: string | null
  cancelReason: string | null
}

export interface ComandaItem {
  id: string
  kind: 'service' | 'product'
  refId: string
  nameSnapshot: string
  qty: number
  unitPriceCents: number
  barberId: string
  commissionPercentSnapshot: number
  commissionCents: number
}

export interface Payment {
  id: string
  method: PaymentMethod
  amountCents: number
  tenderedCents: number
  changeCents: number
  paidAt: string
}

export interface RefundRecord {
  at: string
  reason: string
  by: string
}

export interface Comanda {
  id: string
  appointmentId: string | null
  clientId: string | null
  barberId: string | null
  status: ComandaStatus
  items: ComandaItem[]
  discountCents: number
  subtotalCents: number
  totalCents: number
  payments: Payment[]
  openedAt: string
  paidAt: string | null
  refund: RefundRecord | null
}

export interface Expense {
  id: string
  category: string
  description: string
  amountCents: number
  date: string
  createdAt: string
}

export interface ClubPlan {
  id: string
  name: string
  priceCents: number
  monthlyLimit: number
  serviceIds: string[]
  active: boolean
}

export interface ClubSubscription {
  id: string
  planId: string
  clientId: string
  status: ClubStatus
  startedAt: string
  nextDueDate: string
  usesThisMonth: number
}

export interface TimeBlock {
  id: string
  barberId: string
  startsAt: string
  endsAt: string
  reason: string
}

export interface AuditEntry {
  id: string
  at: string
  kind: string
  detail: string
}

export interface AppState {
  version: 1
  shop: Shop
  services: Service[]
  products: Product[]
  barbers: Barber[]
  clients: Client[]
  appointments: Appointment[]
  comandas: Comanda[]
  expenses: Expense[]
  clubPlans: ClubPlan[]
  clubSubscriptions: ClubSubscription[]
  blocks: TimeBlock[]
  audit: AuditEntry[]
  demo: boolean
}

export interface PaymentDraft {
  method: PaymentMethod
  amountCents: number
  tenderedCents?: number
}

export interface ResultOk<T> {
  ok: true
  value: T
}

export interface ResultErr {
  ok: false
  error: string
}

export type Result<T> = ResultOk<T> | ResultErr
