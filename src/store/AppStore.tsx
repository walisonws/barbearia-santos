import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { serializeBackup, restoreBackup } from '../domain/backup'
import { createAppointment, rescheduleAppointment, type BookingInput } from '../domain/booking'
import { closeComanda, recalcComanda, refundComanda, updateOpenComanda } from '../domain/comanda'
import { nowIso } from '../domain/datetime'
import { createId } from '../domain/ids'
import { transitionStatus } from '../domain/status'
import type {
  AppState,
  AppointmentStatus,
  Barber,
  Client,
  ClubPlan,
  ClubSubscription,
  Comanda,
  ComandaItem,
  Expense,
  PaymentDraft,
  Product,
  Result,
  Service,
  Shop,
  TimeBlock,
} from '../domain/types'
import { createCleanState, createSeedState } from './seed'
import { loadState, saveState } from './storage'

interface StoreApi {
  state: AppState
  error: string | null
  clearError: () => void
  book: (input: BookingInput) => Result<string>
  setAppointmentStatus: (id: string, status: AppointmentStatus, reason?: string) => Result<true>
  reschedule: (id: string, startsAt: string, barberId?: string) => Result<true>
  openComandaFromAppointment: (appointmentId: string) => Result<string>
  openWalkInComanda: (barberId: string, clientId?: string) => Result<string>
  addComandaItem: (comandaId: string, item: Omit<ComandaItem, 'id' | 'commissionPercentSnapshot' | 'commissionCents'>) => Result<true>
  removeComandaItem: (comandaId: string, itemId: string) => Result<true>
  setComandaDiscount: (comandaId: string, discountCents: number) => Result<true>
  payComanda: (comandaId: string, payments: PaymentDraft[]) => Result<true>
  estornarComanda: (comandaId: string, reason: string) => Result<true>
  saveClient: (client: Client) => void
  saveService: (service: Service) => void
  saveProduct: (product: Product) => void
  saveBarber: (barber: Barber) => void
  saveShop: (shop: Shop) => void
  saveExpense: (expense: Expense) => void
  savePlan: (plan: ClubPlan) => void
  saveSubscription: (sub: ClubSubscription) => void
  addBlock: (block: Omit<TimeBlock, 'id'>) => Result<true>
  exportJson: () => string
  importJson: (raw: string) => Result<true>
  resetDemo: () => void
  clearDemo: () => void
}

const StoreContext = createContext<StoreApi | null>(null)

function persist(next: AppState): AppState {
  saveState(next)
  return next
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [error, setError] = useState<string | null>(null)

  const commit = useCallback((result: Result<AppState>): Result<true> => {
    if (!result.ok) {
      setError(result.error)
      return result
    }
    setError(null)
    setState(persist(result.value))
    return { ok: true, value: true }
  }, [])

  const api = useMemo<StoreApi>(() => {
    return {
      state,
      error,
      clearError: () => setError(null),
      book: (input) => {
        const result = createAppointment(state, input)
        if (!result.ok) {
          setError(result.error)
          return result
        }
        setError(null)
        setState(persist(result.value.state))
        return { ok: true, value: result.value.appointment.id }
      },
      setAppointmentStatus: (id, status, reason) => {
        const appointment = state.appointments.find((a) => a.id === id)
        if (!appointment) return { ok: false, error: 'Agendamento não encontrado.' }
        const transition = transitionStatus(appointment.status, status)
        if (!transition.ok) {
          setError(transition.error)
          return transition
        }
        const updatedAt = nowIso()
        return commit({
          ok: true,
          value: {
            ...state,
            appointments: state.appointments.map((a) =>
              a.id === id
                ? {
                    ...a,
                    status,
                    updatedAt,
                    cancelledAt: status === 'cancelado' ? updatedAt : a.cancelledAt,
                    cancelReason: status === 'cancelado' ? reason ?? 'Cancelado no painel' : a.cancelReason,
                  }
                : a,
            ),
          },
        })
      },
      reschedule: (id, startsAt, barberId) => commit(rescheduleAppointment(state, id, startsAt, barberId)),
      openComandaFromAppointment: (appointmentId) => {
        const existing = state.comandas.find((c) => c.appointmentId === appointmentId && c.status === 'aberta')
        if (existing) return { ok: true, value: existing.id }
        const appointment = state.appointments.find((a) => a.id === appointmentId)
        if (!appointment) return { ok: false, error: 'Agendamento não encontrado.' }
        const comanda: Comanda = recalcComanda({
          id: createId('cmd'),
          appointmentId,
          clientId: appointment.clientId,
          barberId: appointment.barberId,
          status: 'aberta',
          items: appointment.services.map((service) => ({
            id: createId('itm'),
            kind: 'service',
            refId: service.serviceId,
            nameSnapshot: service.name,
            qty: 1,
            unitPriceCents: service.priceCents,
            barberId: appointment.barberId,
            commissionPercentSnapshot: 0,
            commissionCents: 0,
          })),
          discountCents: 0,
          subtotalCents: 0,
          totalCents: 0,
          payments: [],
          openedAt: nowIso(),
          paidAt: null,
          refund: null,
        })
        setState(persist({ ...state, comandas: [comanda, ...state.comandas] }))
        return { ok: true, value: comanda.id }
      },
      openWalkInComanda: (barberId, clientId) => {
        const comanda: Comanda = {
          id: createId('cmd'),
          appointmentId: null,
          clientId: clientId ?? null,
          barberId,
          status: 'aberta',
          items: [],
          discountCents: 0,
          subtotalCents: 0,
          totalCents: 0,
          payments: [],
          openedAt: nowIso(),
          paidAt: null,
          refund: null,
        }
        setState(persist({ ...state, comandas: [comanda, ...state.comandas] }))
        return { ok: true, value: comanda.id }
      },
      addComandaItem: (comandaId, item) => {
        const comanda = state.comandas.find((c) => c.id === comandaId)
        if (!comanda) return { ok: false, error: 'Comanda não encontrada.' }
        const nextItem: ComandaItem = {
          ...item,
          id: createId('itm'),
          commissionPercentSnapshot: 0,
          commissionCents: 0,
        }
        const updated = updateOpenComanda(comanda, { items: [...comanda.items, nextItem] })
        if (!updated.ok) {
          setError(updated.error)
          return updated
        }
        return commit({
          ok: true,
          value: { ...state, comandas: state.comandas.map((c) => (c.id === comandaId ? updated.value : c)) },
        })
      },
      removeComandaItem: (comandaId, itemId) => {
        const comanda = state.comandas.find((c) => c.id === comandaId)
        if (!comanda) return { ok: false, error: 'Comanda não encontrada.' }
        const updated = updateOpenComanda(comanda, { items: comanda.items.filter((i) => i.id !== itemId) })
        if (!updated.ok) {
          setError(updated.error)
          return updated
        }
        return commit({
          ok: true,
          value: { ...state, comandas: state.comandas.map((c) => (c.id === comandaId ? updated.value : c)) },
        })
      },
      setComandaDiscount: (comandaId, discountCents) => {
        const comanda = state.comandas.find((c) => c.id === comandaId)
        if (!comanda) return { ok: false, error: 'Comanda não encontrada.' }
        const updated = updateOpenComanda(comanda, { discountCents })
        if (!updated.ok) {
          setError(updated.error)
          return updated
        }
        return commit({
          ok: true,
          value: { ...state, comandas: state.comandas.map((c) => (c.id === comandaId ? updated.value : c)) },
        })
      },
      payComanda: (comandaId, payments) => commit(closeComanda(state, comandaId, payments)),
      estornarComanda: (comandaId, reason) => commit(refundComanda(state, comandaId, reason, 'Walison')),
      saveClient: (client) => {
        const exists = state.clients.some((c) => c.id === client.id)
        setState(
          persist({
            ...state,
            clients: exists ? state.clients.map((c) => (c.id === client.id ? client : c)) : [client, ...state.clients],
          }),
        )
      },
      saveService: (service) => {
        const exists = state.services.some((s) => s.id === service.id)
        setState(
          persist({
            ...state,
            services: exists ? state.services.map((s) => (s.id === service.id ? service : s)) : [...state.services, service],
          }),
        )
      },
      saveProduct: (product) => {
        const exists = state.products.some((p) => p.id === product.id)
        setState(
          persist({
            ...state,
            products: exists ? state.products.map((p) => (p.id === product.id ? product : p)) : [...state.products, product],
          }),
        )
      },
      saveBarber: (barber) => {
        const exists = state.barbers.some((b) => b.id === barber.id)
        setState(
          persist({
            ...state,
            barbers: exists ? state.barbers.map((b) => (b.id === barber.id ? barber : b)) : [...state.barbers, barber],
          }),
        )
      },
      saveShop: (shop) => setState(persist({ ...state, shop })),
      saveExpense: (expense) => {
        const exists = state.expenses.some((e) => e.id === expense.id)
        setState(
          persist({
            ...state,
            expenses: exists ? state.expenses.map((e) => (e.id === expense.id ? expense : e)) : [expense, ...state.expenses],
          }),
        )
      },
      savePlan: (plan) => {
        const exists = state.clubPlans.some((p) => p.id === plan.id)
        setState(
          persist({
            ...state,
            clubPlans: exists ? state.clubPlans.map((p) => (p.id === plan.id ? plan : p)) : [...state.clubPlans, plan],
          }),
        )
      },
      saveSubscription: (sub) => {
        const exists = state.clubSubscriptions.some((s) => s.id === sub.id)
        setState(
          persist({
            ...state,
            clubSubscriptions: exists
              ? state.clubSubscriptions.map((s) => (s.id === sub.id ? sub : s))
              : [...state.clubSubscriptions, sub],
          }),
        )
      },
      addBlock: (block) => {
        const created: TimeBlock = { ...block, id: createId('blk') }
        return commit({ ok: true, value: { ...state, blocks: [...state.blocks, created] } })
      },
      exportJson: () => serializeBackup(state),
      importJson: (raw) => {
        const parsed = restoreBackup(raw)
        if (!parsed.ok) {
          setError(parsed.error)
          return parsed
        }
        setState(persist(parsed.value))
        return { ok: true, value: true }
      },
      resetDemo: () => setState(persist(createSeedState())),
      clearDemo: () => setState(persist(createCleanState())),
    }
  }, [state, error, commit])

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('Store indisponível')
  return ctx
}
