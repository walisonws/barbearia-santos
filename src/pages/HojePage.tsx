import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { todayYmd, ymdInShop, hmInShop, daysBetweenYmd } from '../domain/datetime'
import { comandasOnDay, revenueCents, ticketMedioCents } from '../domain/finance'
import { formatBRL } from '../domain/money'
import { appointmentWhatsAppMessage, waMeLink } from '../domain/whatsapp'
import { nextAction, STATUS_COLOR, STATUS_LABEL } from '../domain/status'
import { useStore } from '../store/AppStore'
import { barberName, clientById, clientName } from '../ui/format'
import { BookingSheet } from '../ui/BookingSheet'
import { Button, Card, Empty, PageTitle, StatusPill } from '../ui/kit'

export function HojePage() {
  const { state, setAppointmentStatus, openComandaFromAppointment } = useStore()
  const navigate = useNavigate()
  const [bookOpen, setBookOpen] = useState(false)
  const today = todayYmd()
  const todays = state.appointments
    .filter((a) => ymdInShop(a.startsAt) === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const closedToday = comandasOnDay(state.comandas, today)
  const billed = revenueCents(closedToday)
  const done = todays.filter((a) => a.status === 'concluido').length
  const openComandas = state.comandas.filter((c) => c.status === 'aberta').length
  const next = todays.find((a) => ['agendado', 'confirmado', 'chegou', 'em_atendimento'].includes(a.status))
  const goal = Math.min(100, Math.round((billed / Math.max(state.shop.dailyGoalCents, 1)) * 100))
  const inactive = state.clients.filter((c) => {
    if (!c.lastVisitAt) return false
    return daysBetweenYmd(ymdInShop(c.lastVisitAt), today) >= 21
  })
  const firstRun = state.clients.length === 0 && state.appointments.length === 0

  return (
    <div className="space-y-4">
      <PageTitle title="Hoje" subtitle="Painel do dia na Barbearia Santos" />

      {firstRun ? (
        <Empty
          title="Sua agenda está pronta"
          description="Cadastre o primeiro cliente e marque o horário. Os serviços Corte, Barba, Corte + Barba e Sobrancelha já estão no catálogo."
          action={<Button onClick={() => setBookOpen(true)}>Agendar primeiro cliente</Button>}
        />
      ) : next ? (
        <Card className="border-gold">
          <p className="text-xs uppercase tracking-wide text-gold">Próximo na cadeira</p>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-xl font-semibold">{clientName(state, next.clientId)}</p>
              <p className="text-sm text-muted">
                {next.services.map((s) => s.name).join(' + ')} · {barberName(state, next.barberId)}
              </p>
              <p className="mt-1 tabular text-gold">
                {hmInShop(next.startsAt)} · {formatBRL(next.totalPriceCents)}
              </p>
            </div>
            <StatusPill label={STATUS_LABEL[next.status]} color={STATUS_COLOR[next.status]} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              onClick={() => {
                const action = nextAction(next.status)
                if (!action) return
                if (action.to === 'concluido') {
                  const opened = openComandaFromAppointment(next.id)
                  if (opened.ok) navigate(`/caixa/${opened.value}`)
                  return
                }
                setAppointmentStatus(next.id, action.to)
              }}
            >
              {nextAction(next.status)?.label ?? 'Abrir'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                const client = clientById(state, next.clientId)
                if (!client) return
                const href = waMeLink(
                  client.phone,
                  appointmentWhatsAppMessage({
                    kind: 'confirmacao',
                    clientName: client.name,
                    shopName: state.shop.name,
                    dateLabel: today,
                    timeLabel: hmInShop(next.startsAt),
                    services: next.services.map((s) => s.name).join(', '),
                    barberName: barberName(state, next.barberId),
                    totalCents: next.totalPriceCents,
                  }),
                )
                if (href) window.open(href, '_blank')
              }}
            >
              <MessageCircle size={16} /> WhatsApp
            </Button>
          </div>
        </Card>
      ) : (
        <Empty
          title="Nenhum horário pendente agora"
          description="Quando chegar o próximo cliente, o atendimento aparece aqui."
          action={<Button onClick={() => setBookOpen(true)}>Novo agendamento</Button>}
        />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-muted">Faturado hoje</p>
          <p className="mt-1 font-display text-xl font-bold tabular">{formatBRL(billed)}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
            <div className="h-full bg-gold" style={{ width: `${goal}%` }} />
          </div>
        </Card>
        <Card>
          <p className="text-xs text-muted">Atendimentos</p>
          <p className="mt-1 font-display text-xl font-bold tabular">
            {done}/{todays.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted">Ticket médio</p>
          <p className="mt-1 font-display text-xl font-bold tabular">{formatBRL(ticketMedioCents(closedToday))}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">Comandas abertas</p>
          <p className="mt-1 font-display text-xl font-bold tabular">{openComandas}</p>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display font-semibold">Próximos horários</h2>
          <Link to="/agenda" className="text-sm text-gold">
            Ver agenda
          </Link>
        </div>
        {todays.length === 0 ? (
          <p className="text-sm text-muted">Nenhum horário marcado para hoje.</p>
        ) : (
          <div className="space-y-2">
            {todays.slice(0, 6).map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between rounded-xl bg-elevated px-3 py-3">
                <div>
                  <p className="font-medium">{clientName(state, appointment.clientId)}</p>
                  <p className="text-xs text-muted">
                    {hmInShop(appointment.startsAt)} · {appointment.services.map((s) => s.name).join(', ')}
                  </p>
                </div>
                <StatusPill label={STATUS_LABEL[appointment.status]} color={STATUS_COLOR[appointment.status]} />
              </div>
            ))}
          </div>
        )}
      </Card>

      {inactive.length > 0 ? (
        <Card>
          <h2 className="font-display font-semibold">Clientes sumidos</h2>
          <p className="mt-1 text-sm text-muted">Sem visita há 21 dias ou mais.</p>
          <div className="mt-3 space-y-2">
            {inactive.map((client) => (
              <div key={client.id} className="flex items-center justify-between gap-2 rounded-xl bg-elevated px-3 py-3">
                <div>
                  <p className="font-medium">{client.name}</p>
                  <p className="text-xs text-muted">Última visita {client.lastVisitAt ? ymdInShop(client.lastVisitAt) : '—'}</p>
                </div>
                <Button
                  variant="goldline"
                  onClick={() => {
                    const href = waMeLink(
                      client.phone,
                      appointmentWhatsAppMessage({
                        kind: 'retorno',
                        clientName: client.name,
                        shopName: state.shop.name,
                        dateLabel: '',
                        timeLabel: '',
                        services: '',
                        barberName: '',
                      }),
                    )
                    if (href) window.open(href, '_blank')
                  }}
                >
                  Convidar
                </Button>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <BookingSheet open={bookOpen} onClose={() => setBookOpen(false)} />
    </div>
  )
}
