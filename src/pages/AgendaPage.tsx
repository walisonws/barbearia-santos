import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDaysYmd, hmInShop, startOfWeekYmd, todayYmd, ymdInShop } from '../domain/datetime'
import { formatBRL } from '../domain/money'
import { nextAction, STATUS_COLOR, STATUS_LABEL } from '../domain/status'
import { appointmentWhatsAppMessage, waMeLink } from '../domain/whatsapp'
import { useStore } from '../store/AppStore'
import { BookingSheet } from '../ui/BookingSheet'
import { barberName, clientById, clientName } from '../ui/format'
import { Button, Card, Empty, PageTitle, StatusPill } from '../ui/kit'

export function AgendaPage() {
  const { state, setAppointmentStatus, openComandaFromAppointment } = useStore()
  const navigate = useNavigate()
  const [ymd, setYmd] = useState(todayYmd())
  const [view, setView] = useState<'dia' | 'semana'>('dia')
  const [barberId, setBarberId] = useState<string>('todos')
  const [bookOpen, setBookOpen] = useState(false)
  const weekStart = startOfWeekYmd(ymd)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysYmd(weekStart, i))

  const items = useMemo(() => {
    return state.appointments
      .filter((a) => (view === 'dia' ? ymdInShop(a.startsAt) === ymd : weekDays.includes(ymdInShop(a.startsAt))))
      .filter((a) => barberId === 'todos' || a.barberId === barberId)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  }, [state.appointments, view, ymd, weekDays, barberId])

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Agenda" subtitle="Dia e semana por barbeiro" />
        <Button onClick={() => setBookOpen(true)}>Novo</Button>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {weekDays.map((day) => {
          const count = state.appointments.filter((a) => ymdInShop(a.startsAt) === day && a.status !== 'cancelado').length
          return (
            <button
              key={day}
              type="button"
              onClick={() => setYmd(day)}
              className={`min-h-14 min-w-14 rounded-xl border px-2 text-center ${ymd === day ? 'border-gold bg-gold/15 text-gold' : 'border-line bg-card'}`}
            >
              <div className="text-[11px]">{day.slice(8)}</div>
              <div className="text-xs tabular">{count}</div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant={view === 'dia' ? 'primary' : 'ghost'} onClick={() => setView('dia')}>
          Dia
        </Button>
        <Button variant={view === 'semana' ? 'primary' : 'ghost'} onClick={() => setView('semana')}>
          Semana
        </Button>
        <Button variant="ghost" onClick={() => setYmd(todayYmd())}>
          Hoje
        </Button>
        <select
          className="min-h-12 rounded-xl border border-line bg-elevated px-3"
          value={barberId}
          onChange={(e) => setBarberId(e.target.value)}
        >
          <option value="todos">Todos os barbeiros</option>
          {state.barbers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {items.map((appointment) => {
          const action = nextAction(appointment.status)
          const client = clientById(state, appointment.clientId)
          return (
            <Card key={appointment.id} className="relative overflow-hidden pl-5">
              <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: STATUS_COLOR[appointment.status] }} />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="whitespace-nowrap tabular text-sm text-gold">
                    {hmInShop(appointment.startsAt)}–{hmInShop(appointment.endsAt)}
                  </p>
                  <p className="font-display text-lg font-semibold">{clientName(state, appointment.clientId)}</p>
                  <p className="text-sm text-muted">
                    {appointment.services.map((s) => s.name).join(' + ')} · {formatBRL(appointment.totalPriceCents)}
                  </p>
                  <p className="text-xs text-muted">{barberName(state, appointment.barberId)}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {client?.tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
                        {tag}
                      </span>
                    ))}
                    {appointment.source === 'online' ? (
                      <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">Online</span>
                    ) : null}
                  </div>
                </div>
                <StatusPill label={STATUS_LABEL[appointment.status]} color={STATUS_COLOR[appointment.status]} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                {action ? (
                  <Button
                    onClick={() => {
                      if (action.to === 'concluido') {
                        const opened = openComandaFromAppointment(appointment.id)
                        if (opened.ok) navigate(`/caixa/${opened.value}`)
                        return
                      }
                      setAppointmentStatus(appointment.id, action.to)
                    }}
                  >
                    {action.label}
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (!client) return
                    const href = waMeLink(
                      client.phone,
                      appointmentWhatsAppMessage({
                        kind: appointment.status === 'agendado' ? 'confirmacao' : 'lembrete',
                        clientName: client.name,
                        shopName: state.shop.name,
                        dateLabel: ymdInShop(appointment.startsAt),
                        timeLabel: hmInShop(appointment.startsAt),
                        services: appointment.services.map((s) => s.name).join(', '),
                        barberName: barberName(state, appointment.barberId),
                        totalCents: appointment.totalPriceCents,
                      }),
                    )
                    if (href) window.open(href, '_blank')
                  }}
                >
                  WhatsApp
                </Button>
                {appointment.status !== 'cancelado' && appointment.status !== 'concluido' ? (
                  <Button variant="danger" onClick={() => setAppointmentStatus(appointment.id, 'cancelado')}>
                    Cancelar
                  </Button>
                ) : null}
                {appointment.status === 'confirmado' || appointment.status === 'agendado' ? (
                  <Button variant="ghost" onClick={() => setAppointmentStatus(appointment.id, 'nao_compareceu')}>
                    Faltou
                  </Button>
                ) : null}
              </div>
            </Card>
          )
        })}
        {items.length === 0 ? (
          <Empty
            title="Nenhum horário neste dia"
            description="Toque em Novo para marcar o primeiro cliente. Nome e WhatsApp bastam."
            action={<Button onClick={() => setBookOpen(true)}>Agendar primeiro cliente</Button>}
          />
        ) : null}
      </div>

      <BookingSheet open={bookOpen} onClose={() => setBookOpen(false)} presetYmd={ymd} />
    </div>
  )
}
