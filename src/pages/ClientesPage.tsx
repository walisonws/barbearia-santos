import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ymdInShop } from '../domain/datetime'
import { formatBRL } from '../domain/money'
import { formatPhone, normalizePhone } from '../domain/phone'
import { appointmentWhatsAppMessage, waMeLink } from '../domain/whatsapp'
import { createId } from '../domain/ids'
import { nowIso } from '../domain/datetime'
import { useStore } from '../store/AppStore'
import { Button, Card, Empty, Field, Input, PageTitle, Textarea } from '../ui/kit'

export function ClientesPage() {
  const { id } = useParams()
  if (id) return <ClienteDetail id={id} />
  return <ClientesList />
}

function ClientesList() {
  const { state, saveClient } = useStore()
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return state.clients.filter((c) => c.name.toLowerCase().includes(query) || c.phone.includes(query.replace(/\D/g, '')))
  }, [q, state.clients])

  return (
    <div className="space-y-4">
      <PageTitle title="Clientes" subtitle="Ficha, histórico e WhatsApp" />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nome ou telefone" />
      <Card className="space-y-2">
        <Field label="Novo cliente">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" />
        </Field>
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp" />
        <Button
          className="w-full"
          onClick={() => {
            const normalized = normalizePhone(phone)
            if (!normalized || name.trim().length < 2) return
            saveClient({
              id: createId('cli'),
              name: name.trim(),
              phone: normalized,
              notes: '',
              preferences: '',
              tags: ['Novo'],
              createdAt: nowIso(),
              lastVisitAt: null,
            })
            setName('')
            setPhone('')
          }}
        >
          Cadastrar cliente
        </Button>
      </Card>
      {state.clients.length === 0 ? (
        <Empty
          title="Nenhum cliente ainda"
          description="Cadastre nome e WhatsApp. Depois o botão de mensagem abre só o número que você salvou."
        />
      ) : null}
      {filtered.map((client) => (
        <Link key={client.id} to={`/clientes/${client.id}`}>
          <Card className="mb-2">
            <p className="font-medium">{client.name}</p>
            <p className="text-sm text-muted">{formatPhone(client.phone)}</p>
          </Card>
        </Link>
      ))}
    </div>
  )
}

function ClienteDetail({ id }: { id: string }) {
  const { state, saveClient } = useStore()
  const client = state.clients.find((c) => c.id === id)
  const [prefs, setPrefs] = useState(client?.preferences ?? '')
  const [notes, setNotes] = useState(client?.notes ?? '')
  if (!client) return <Empty title="Cliente não encontrado." />
  const history = state.appointments.filter((a) => a.clientId === client.id).sort((a, b) => b.startsAt.localeCompare(a.startsAt))
  const spent = state.comandas
    .filter((c) => c.clientId === client.id && c.status === 'fechada')
    .reduce((sum, c) => sum + c.totalCents, 0)

  return (
    <div className="space-y-4">
      <PageTitle title={client.name} subtitle={formatPhone(client.phone)} />
      <div className="grid grid-cols-2 gap-2">
        <Button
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
          WhatsApp
        </Button>
        <Card>
          <p className="text-xs text-muted">Total gasto</p>
          <p className="tabular font-semibold">{formatBRL(spent)}</p>
        </Card>
      </div>
      <Card className="space-y-2">
        <Field label="Preferências de corte">
          <Textarea value={prefs} onChange={(e) => setPrefs(e.target.value)} />
        </Field>
        <Field label="Observações">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button className="w-full" onClick={() => saveClient({ ...client, preferences: prefs, notes })}>
          Salvar ficha
        </Button>
      </Card>
      <h2 className="font-display font-semibold">Histórico</h2>
      {history.map((appointment) => (
        <Card key={appointment.id}>
          <p className="text-sm text-muted">{ymdInShop(appointment.startsAt)}</p>
          <p>{appointment.services.map((s) => s.name).join(', ')}</p>
          <p className="tabular text-gold">{formatBRL(appointment.totalPriceCents)}</p>
        </Card>
      ))}
    </div>
  )
}
