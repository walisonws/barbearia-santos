import { useMemo, useState } from 'react'
import { todayYmd, zonedLocalToUtcIso } from '../domain/datetime'
import { durationOfServices, listAvailableSlots, priceOfServices } from '../domain/availability'
import { formatBRL } from '../domain/money'
import { useStore } from '../store/AppStore'
import { Button, Field, Input, Select, Sheet } from './kit'

export function BookingSheet({
  open,
  onClose,
  source = 'painel',
  presetBarberId,
  presetHm,
  presetYmd,
}: {
  open: boolean
  onClose: () => void
  source?: 'painel' | 'encaixe' | 'online'
  presetBarberId?: string
  presetHm?: string
  presetYmd?: string
}) {
  const { state, book } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [barberId, setBarberId] = useState(presetBarberId ?? state.barbers.find((b) => b.active)?.id ?? '')
  const [ymd, setYmd] = useState(presetYmd ?? todayYmd())
  const [serviceIds, setServiceIds] = useState<string[]>([])
  const [hm, setHm] = useState(presetHm ?? '')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const duration = durationOfServices(state.services, serviceIds)
  const price = priceOfServices(state.services, serviceIds)
  const slots = useMemo(() => {
    if (!barberId || duration <= 0) return []
    return listAvailableSlots(state, {
      ymd,
      barberId,
      durationMin: duration,
      now: source === 'encaixe' ? new Date(0) : undefined,
    })
  }, [state, ymd, barberId, duration, source])

  function toggleService(id: string) {
    setServiceIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))
    setHm('')
  }

  function submit() {
    if (busy) return
    setBusy(true)
    setLocalError(null)
    const startsAt = zonedLocalToUtcIso(ymd, hm)
    const result = book({
      clientName: name,
      clientPhone: phone,
      barberId,
      serviceIds,
      startsAt,
      source,
      allowOverlap: source === 'encaixe',
    })
    setBusy(false)
    if (!result.ok) {
      setLocalError(result.error)
      return
    }
    setName('')
    setPhone('')
    setServiceIds([])
    setHm('')
    onClose()
  }

  return (
    <Sheet open={open} title={source === 'encaixe' ? 'Encaixe rápido' : 'Novo agendamento'} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Cliente">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" />
        </Field>
        <Field label="WhatsApp">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(85) 99999-9999" inputMode="tel" />
        </Field>
        <Field label="Barbeiro">
          <Select value={barberId} onChange={(e) => setBarberId(e.target.value)}>
            {state.barbers.filter((b) => b.active).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Data">
          <Input type="date" value={ymd} onChange={(e) => setYmd(e.target.value)} />
        </Field>
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Serviços</p>
          <div className="flex flex-wrap gap-2">
            {state.services.filter((s) => s.active).map((service) => {
              const active = serviceIds.includes(service.id)
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => toggleService(service.id)}
                  className={`min-h-12 rounded-xl border px-3 text-sm ${active ? 'border-gold bg-gold/15 text-gold' : 'border-line bg-elevated'}`}
                >
                  {service.name} · {formatBRL(service.priceCents)}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-sm text-muted tabular">
            {duration} min · {formatBRL(price)}
          </p>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Horário livre</p>
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot) => (
              <button
                key={`${slot.barberId}-${slot.hm}`}
                type="button"
                onClick={() => setHm(slot.hm)}
                className={`min-h-12 rounded-xl border text-sm tabular ${hm === slot.hm ? 'border-gold bg-gold text-canvas' : 'border-line bg-elevated'}`}
              >
                {slot.hm}
              </button>
            ))}
          </div>
          {duration > 0 && slots.length === 0 ? <p className="mt-2 text-sm text-muted">Nenhum horário livre neste dia.</p> : null}
        </div>
        {source === 'encaixe' ? (
          <p className="text-sm text-amber-300">Encaixe de balcão: o sistema avisa se houver sobreposição, mas permite o registro.</p>
        ) : null}
        {localError ? <p className="text-sm text-red-300">{localError}</p> : null}
        <Button className="w-full" disabled={busy || !name || !phone || !hm || serviceIds.length === 0} onClick={submit}>
          {busy ? 'Salvando…' : 'Confirmar horário'}
        </Button>
      </div>
    </Sheet>
  )
}
