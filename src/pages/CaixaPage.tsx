import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { todayYmd, ymdInShop } from '../domain/datetime'
import { comandasOnDay, revenueByMethod, revenueCents } from '../domain/finance'
import { formatBRL, parseBRLToCents } from '../domain/money'
import { remainingCents } from '../domain/payment'
import type { PaymentDraft, PaymentMethod } from '../domain/types'
import { useStore } from '../store/AppStore'
import { clientName } from '../ui/format'
import { Button, Card, Empty, Field, Input, PageTitle } from '../ui/kit'

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'pix', label: 'PIX' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'debito', label: 'Débito' },
  { id: 'credito', label: 'Crédito' },
]

export function CaixaPage() {
  const { id } = useParams()
  if (id) return <ComandaDetail id={id} />
  return <CaixaHome />
}

function CaixaHome() {
  const { state, openWalkInComanda } = useStore()
  const navigate = useNavigate()
  const today = todayYmd()
  const open = state.comandas.filter((c) => c.status === 'aberta')
  const closed = comandasOnDay(state.comandas, today)
  const byMethod = revenueByMethod(closed)

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Caixa" subtitle="Comandas abertas e fechamento do dia" />
        <Button
          onClick={() => {
            const barberId = state.barbers.find((b) => b.active)?.id
            if (!barberId) return
            const result = openWalkInComanda(barberId)
            if (result.ok) navigate(`/caixa/${result.value}`)
          }}
        >
          Nova
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs text-muted">Faturado hoje</p>
          <p className="font-display text-xl font-bold tabular">{formatBRL(revenueCents(closed))}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">PIX / Dinheiro / Cartão</p>
          <p className="mt-1 text-sm tabular">
            {formatBRL(byMethod.pix)} · {formatBRL(byMethod.dinheiro)} · {formatBRL(byMethod.debito + byMethod.credito)}
          </p>
        </Card>
      </div>
      <h2 className="font-display font-semibold">Abertas</h2>
      {open.length === 0 && closed.length === 0 ? (
        <Empty
          title="Caixa zerado"
          description="Abra uma comanda de balcão ou finalize um atendimento na agenda para cobrar."
          action={
            <Button
              onClick={() => {
                const barberId = state.barbers.find((b) => b.active)?.id
                if (!barberId) return
                const result = openWalkInComanda(barberId)
                if (result.ok) navigate(`/caixa/${result.value}`)
              }}
            >
              Abrir primeira comanda
            </Button>
          }
        />
      ) : null}
      {open.length === 0 && closed.length > 0 ? <Empty title="Nenhuma comanda aberta." /> : null}
      {open.map((comanda) => (
        <Link key={comanda.id} to={`/caixa/${comanda.id}`} className="block">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{clientName(state, comanda.clientId)}</p>
                <p className="text-sm text-muted">{comanda.items.length} itens</p>
              </div>
              <p className="tabular text-gold">{formatBRL(comanda.totalCents)}</p>
            </div>
          </Card>
        </Link>
      ))}
      <h2 className="font-display font-semibold">Fechadas hoje</h2>
      {closed.map((comanda) => (
        <Link key={comanda.id} to={`/caixa/${comanda.id}`} className="block">
          <Card>
            <div className="flex items-center justify-between">
              <p>{clientName(state, comanda.clientId)}</p>
              <p className="tabular">{formatBRL(comanda.totalCents)}</p>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  )
}

function ComandaDetail({ id }: { id: string }) {
  const { state, addComandaItem, removeComandaItem, payComanda, estornarComanda } = useStore()
  const navigate = useNavigate()
  const comanda = state.comandas.find((c) => c.id === id)
  const [payments, setPayments] = useState<PaymentDraft[]>([])
  const [method, setMethod] = useState<PaymentMethod>('pix')
  const [amount, setAmount] = useState('')
  const [tendered, setTendered] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const bumps = useMemo(
    () => [
      ...state.services.filter((s) => s.bump && s.active).map((s) => ({ kind: 'service' as const, id: s.id, name: s.name, price: s.priceCents })),
      ...state.products.filter((p) => p.active).map((p) => ({ kind: 'product' as const, id: p.id, name: p.name, price: p.priceCents })),
    ],
    [state.services, state.products],
  )

  if (!comanda) {
    return <Empty title="Comanda não encontrada." action={<Button onClick={() => navigate('/caixa')}>Voltar</Button>} />
  }

  const remaining = remainingCents(comanda.totalCents, payments)
  const locked = comanda.status !== 'aberta'

  function addPayment() {
    const cents = parseBRLToCents(amount)
    if (cents == null || cents <= 0) {
      setLocalError('Informe um valor válido.')
      return
    }
    const draft: PaymentDraft = { method, amountCents: cents }
    if (method === 'dinheiro') {
      const tenderedCents = parseBRLToCents(tendered || amount) ?? cents
      draft.tenderedCents = tenderedCents
    }
    setPayments((current) => [...current, draft])
    setAmount('')
    setTendered('')
    setLocalError(null)
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Comanda" subtitle={clientName(state, comanda.clientId)} />
      <Card>
        <div className="space-y-2">
          {comanda.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2">
              <div>
                <p>{item.nameSnapshot}</p>
                <p className="text-xs text-muted">
                  {item.qty} × {formatBRL(item.unitPriceCents)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular">{formatBRL(item.unitPriceCents * item.qty)}</span>
                {!locked ? (
                  <button type="button" className="min-h-12 px-2 text-muted" onClick={() => removeComandaItem(comanda.id, item.id)}>
                    ✕
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-line pt-3 font-semibold">
          <span>Total</span>
          <span className="tabular text-gold">{formatBRL(comanda.totalCents)}</span>
        </div>
      </Card>

      {!locked ? (
        <Card>
          <p className="mb-2 text-sm text-muted">Bump de cadeira</p>
          <div className="flex flex-wrap gap-2">
            {bumps.map((bump) => (
              <button
                key={`${bump.kind}-${bump.id}`}
                type="button"
                className="min-h-12 rounded-xl border border-gold/40 px-3 text-sm text-gold"
                onClick={() =>
                  addComandaItem(comanda.id, {
                    kind: bump.kind,
                    refId: bump.id,
                    nameSnapshot: bump.name,
                    qty: 1,
                    unitPriceCents: bump.price,
                    barberId: comanda.barberId ?? state.barbers[0]?.id ?? '',
                  })
                }
              >
                + {bump.name}
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      {!locked ? (
        <Card className="space-y-3">
          <p className="font-display font-semibold">Pagamento dividido</p>
          <div className="grid grid-cols-4 gap-2">
            {METHODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethod(item.id)}
                className={`min-h-12 rounded-xl border text-sm ${method === item.id ? 'border-gold bg-gold/15 text-gold' : 'border-line'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Field label="Valor da parcela">
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" inputMode="decimal" />
          </Field>
          {method === 'dinheiro' ? (
            <Field label="Valor recebido">
              <Input value={tendered} onChange={(e) => setTendered(e.target.value)} placeholder="0,00" inputMode="decimal" />
            </Field>
          ) : null}
          <Button variant="ghost" className="w-full" onClick={addPayment}>
            Adicionar parcela
          </Button>
          {payments.map((payment, index) => (
            <div key={`${payment.method}-${index}`} className="flex justify-between text-sm">
              <span>{payment.method}</span>
              <span className="tabular">{formatBRL(payment.amountCents)}</span>
            </div>
          ))}
          <p className="text-sm text-muted tabular">Falta {formatBRL(Math.max(remaining, 0))}</p>
          {localError ? <p className="text-sm text-red-300">{localError}</p> : null}
          <Button
            className="w-full"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              const result = payComanda(comanda.id, payments)
              setBusy(false)
              if (!result.ok) setLocalError(result.error)
            }}
          >
            Fechar comanda
          </Button>
        </Card>
      ) : (
        <Card className="space-y-3">
          <p className="text-sm text-muted">
            Status: {comanda.status === 'fechada' ? 'Fechada' : 'Estornada'}
            {comanda.paidAt ? ` · ${ymdInShop(comanda.paidAt)}` : ''}
          </p>
          {comanda.payments.map((payment) => (
            <div key={payment.id} className="flex justify-between text-sm">
              <span>{payment.method}</span>
              <span className="tabular">{formatBRL(payment.amountCents)}</span>
            </div>
          ))}
          {comanda.status === 'fechada' ? (
            <>
              <Field label="Motivo do estorno">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <Button
                variant="danger"
                className="w-full"
                onClick={() => {
                  const result = estornarComanda(comanda.id, reason)
                  if (!result.ok) setLocalError(result.error)
                }}
              >
                Estornar
              </Button>
            </>
          ) : (
            <p className="text-sm text-red-300">Estorno registrado: {comanda.refund?.reason}</p>
          )}
          {localError ? <p className="text-sm text-red-300">{localError}</p> : null}
        </Card>
      )}
    </div>
  )
}
