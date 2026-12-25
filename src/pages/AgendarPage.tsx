import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addDaysYmd, todayYmd } from '../domain/datetime'
import { durationOfServices, listAvailableSlots, priceOfServices } from '../domain/availability'
import { formatBRL } from '../domain/money'
import { bookingHandoffMessage, waMeLink } from '../domain/whatsapp'
import { useStore } from '../store/AppStore'
import { Button, Card, Field, Input } from '../ui/kit'

export function AgendarPage() {
  const { state, book } = useStore()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [serviceIds, setServiceIds] = useState<string[]>([])
  const [barberId, setBarberId] = useState<string>('any')
  const [ymd, setYmd] = useState(todayYmd())
  const [slot, setSlot] = useState<{ hm: string; startsAt: string; barberId: string } | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const duration = durationOfServices(state.services, serviceIds)
  const price = priceOfServices(state.services, serviceIds)
  const days = Array.from({ length: 10 }, (_, i) => addDaysYmd(todayYmd(), i))
  const slots = useMemo(() => {
    if (duration <= 0) return []
    return listAvailableSlots(state, { ymd, barberId, durationMin: duration })
  }, [state, ymd, barberId, duration])
  const bumps = state.services.filter((s) => s.bump && s.active)

  function toggle(id: string) {
    setServiceIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))
    setSlot(null)
  }

  function confirm() {
    if (!slot) return
    const result = book({
      clientName: name,
      clientPhone: phone,
      barberId: slot.barberId,
      serviceIds,
      startsAt: slot.startsAt,
      source: 'online',
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    const appointment = JSON.parse(localStorage.getItem('barbearia-santos:v1') ?? '{}').appointments?.find(
      (a: { id: string }) => a.id === result.value,
    )
    navigate(`/reserva/${appointment?.publicToken ?? ''}`)
  }

  return (
    <div className="safe-page mx-auto min-h-dvh max-w-lg bg-canvas px-4 text-ink">
      <p className="font-display text-sm text-gold">Barbearia Santos</p>
      <h1 className="font-display text-2xl font-bold">Agendar horário</h1>
      <p className="mt-1 text-sm text-muted">Sem cadastro. Só nome e WhatsApp.</p>

      {step === 1 ? (
        <div className="mt-4 space-y-3">
          {state.services.filter((s) => s.active && !s.bump).map((service) => (
            <button
              key={service.id}
              type="button"
              onClick={() => toggle(service.id)}
              className={`flex min-h-14 w-full items-center justify-between rounded-xl border px-4 ${serviceIds.includes(service.id) ? 'border-gold bg-gold/10' : 'border-line bg-card'}`}
            >
              <span>{service.name}</span>
              <span className="tabular text-gold">{formatBRL(service.priceCents)}</span>
            </button>
          ))}
          <p className="text-sm text-muted">Bump de cadeira</p>
          <div className="flex flex-wrap gap-2">
            {bumps.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => toggle(service.id)}
                className={`min-h-12 rounded-xl border px-3 text-sm ${serviceIds.includes(service.id) ? 'border-gold text-gold' : 'border-line'}`}
              >
                + {service.name}
              </button>
            ))}
          </div>
          <p className="tabular text-sm text-muted">
            {duration} min · {formatBRL(price)}
          </p>
          <Button className="w-full" disabled={serviceIds.length === 0} onClick={() => setStep(2)}>
            Escolher barbeiro
          </Button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => setBarberId('any')}
            className={`min-h-14 w-full rounded-xl border px-4 text-left ${barberId === 'any' ? 'border-gold' : 'border-line bg-card'}`}
          >
            Qualquer disponível
          </button>
          {state.barbers.filter((b) => b.active).map((barber) => (
            <button
              key={barber.id}
              type="button"
              onClick={() => setBarberId(barber.id)}
              className={`min-h-14 w-full rounded-xl border px-4 text-left ${barberId === barber.id ? 'border-gold' : 'border-line bg-card'}`}
            >
              {barber.name}
            </button>
          ))}
          <Button className="w-full" onClick={() => setStep(3)}>
            Ver horários
          </Button>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="mt-4 space-y-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {days.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setYmd(day)
                  setSlot(null)
                }}
                className={`min-h-12 min-w-16 rounded-xl border px-2 text-sm ${ymd === day ? 'border-gold text-gold' : 'border-line'}`}
              >
                {day.slice(8)}/{day.slice(5, 7)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {slots.map((item) => (
              <button
                key={`${item.barberId}-${item.hm}`}
                type="button"
                onClick={() => setSlot(item)}
                className={`min-h-12 rounded-xl border text-sm tabular ${slot?.startsAt === item.startsAt && slot.barberId === item.barberId ? 'border-gold bg-gold text-canvas' : 'border-line bg-card'}`}
              >
                {item.hm}
              </button>
            ))}
          </div>
          {slots.length === 0 ? <p className="text-sm text-muted">Sem horários livres neste dia.</p> : null}
          <Button className="w-full" disabled={!slot} onClick={() => setStep(4)}>
            Continuar
          </Button>
        </div>
      ) : null}

      {step === 4 ? (
        <Card className="mt-4 space-y-3">
          <Field label="Nome">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="WhatsApp">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
          </Field>
          {error ? <p className="text-sm text-red-300">{error}</p> : null}
          <Button className="w-full" onClick={confirm}>
            Confirmar agendamento
          </Button>
        </Card>
      ) : null}

      <p className="mt-6 text-center text-xs text-muted">
        <Link to="/" className="text-gold">
          Área da barbearia
        </Link>
      </p>
    </div>
  )
}

export function ReservaPage({ token }: { token: string }) {
  const { state } = useStore()
  const appointment = state.appointments.find((a) => a.publicToken === token)
  if (!appointment) {
    return (
      <div className="safe-page p-6 text-ink">
        <p>Reserva não encontrada.</p>
        <Link to="/agendar" className="text-gold">
          Agendar de novo
        </Link>
      </div>
    )
  }
  const client = state.clients.find((c) => c.id === appointment.clientId)
  const barber = state.barbers.find((b) => b.id === appointment.barberId)
  const message = bookingHandoffMessage({
    clientName: client?.name ?? 'Cliente',
    shopName: state.shop.name,
    startsAt: appointment.startsAt,
    services: appointment.services.map((s) => s.name).join(', '),
    barberName: barber?.name ?? 'Barbeiro',
    totalCents: appointment.totalPriceCents,
    token,
    origin: `${window.location.origin}${import.meta.env.BASE_URL}`,
  })
  const href = client ? waMeLink(state.shop.whatsapp, message) : null

  return (
    <div className="safe-page mx-auto min-h-dvh max-w-lg bg-canvas px-4 text-ink">
      <p className="text-gold">Barbearia Santos</p>
      <h1 className="font-display text-2xl font-bold">Horário confirmado</h1>
      <Card className="mt-4 space-y-1">
        <p>{client?.name}</p>
        <p className="text-sm text-muted">{appointment.services.map((s) => s.name).join(' + ')}</p>
        <p className="tabular text-gold">{formatBRL(appointment.totalPriceCents)}</p>
        <p className="text-sm">{barber?.name}</p>
      </Card>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-gold font-semibold text-canvas">
          Enviar no WhatsApp
        </a>
      ) : null}
    </div>
  )
}
