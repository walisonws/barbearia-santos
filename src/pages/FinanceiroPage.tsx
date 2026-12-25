import { useMemo, useState } from 'react'
import { addDaysYmd, monthRange, startOfWeekYmd, todayYmd, ymdInShop } from '../domain/datetime'
import { financeCsv, revenueByMethod, revenueCents, ticketMedioCents } from '../domain/finance'
import { commissionsByBarber } from '../domain/commission'
import { formatBRL, parseBRLToCents } from '../domain/money'
import { createId } from '../domain/ids'
import { nowIso } from '../domain/datetime'
import { useStore } from '../store/AppStore'
import { downloadText } from '../ui/format'
import { Button, Card, Empty, Field, Input, PageTitle, Select } from '../ui/kit'

export function FinanceiroPage() {
  const { state, saveExpense } = useStore()
  const today = todayYmd()
  const [period, setPeriod] = useState<'hoje' | 'semana' | 'mes'>('hoje')
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const range = useMemo(() => {
    if (period === 'hoje') return { start: today, end: today }
    if (period === 'semana') return { start: startOfWeekYmd(today), end: addDaysYmd(startOfWeekYmd(today), 6) }
    return monthRange(today)
  }, [period, today])

  const comandas = state.comandas.filter((c) => c.status === 'fechada' && c.paidAt && ymdInShop(c.paidAt) >= range.start && ymdInShop(c.paidAt) <= range.end)
  const expenses = state.expenses.filter((e) => e.date >= range.start && e.date <= range.end)
  const byMethod = revenueByMethod(comandas)
  const commissions = commissionsByBarber(comandas)
  const expenseTotal = expenses.reduce((sum, e) => sum + e.amountCents, 0)

  return (
    <div className="space-y-4">
      <PageTitle title="Financeiro" subtitle="Faturamento, comissões e saídas" />
      <div className="flex gap-2">
        {(['hoje', 'semana', 'mes'] as const).map((item) => (
          <Button key={item} variant={period === item ? 'primary' : 'ghost'} onClick={() => setPeriod(item)}>
            {item === 'hoje' ? 'Hoje' : item === 'semana' ? 'Semana' : 'Mês'}
          </Button>
        ))}
      </div>
      {comandas.length === 0 && expenses.length === 0 ? (
        <Empty
          title="Nenhuma movimentação neste período"
          description="O faturamento aparece quando uma comanda é fechada. Saídas podem ser lançadas abaixo."
        />
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs text-muted">Faturamento</p>
          <p className="font-display text-xl font-bold tabular">{formatBRL(revenueCents(comandas))}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">Ticket médio</p>
          <p className="font-display text-xl font-bold tabular">{formatBRL(ticketMedioCents(comandas))}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">Saídas</p>
          <p className="font-display text-xl font-bold tabular">{formatBRL(expenseTotal)}</p>
        </Card>
        <Card>
          <p className="text-xs text-muted">Líquido</p>
          <p className="font-display text-xl font-bold tabular">{formatBRL(revenueCents(comandas) - expenseTotal)}</p>
        </Card>
      </div>
      <Card>
        <h2 className="mb-2 font-display font-semibold">Por forma de pagamento</h2>
        <p className="text-sm tabular">PIX {formatBRL(byMethod.pix)}</p>
        <p className="text-sm tabular">Dinheiro {formatBRL(byMethod.dinheiro)}</p>
        <p className="text-sm tabular">Débito {formatBRL(byMethod.debito)}</p>
        <p className="text-sm tabular">Crédito {formatBRL(byMethod.credito)}</p>
      </Card>
      <Card>
        <h2 className="mb-2 font-display font-semibold">Comissões (snapshot)</h2>
        {state.barbers.map((barber) => (
          <div key={barber.id} className="flex justify-between text-sm">
            <span>{barber.name}</span>
            <span className="tabular">{formatBRL(commissions[barber.id] ?? 0)}</span>
          </div>
        ))}
      </Card>
      <Card className="space-y-2">
        <h2 className="font-display font-semibold">Nova saída</h2>
        <Field label="Descrição">
          <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
        <Field label="Valor">
          <Input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
        </Field>
        <Select defaultValue="Insumos" id="cat">
          <option>Insumos</option>
          <option>Aluguel</option>
          <option>Outros</option>
        </Select>
        <Button
          className="w-full"
          onClick={() => {
            const cents = parseBRLToCents(amount)
            if (!desc.trim() || cents == null) return
            saveExpense({
              id: createId('exp'),
              category: 'Insumos',
              description: desc.trim(),
              amountCents: cents,
              date: today,
              createdAt: nowIso(),
            })
            setDesc('')
            setAmount('')
          }}
        >
          Lançar saída
        </Button>
      </Card>
      <Button
        variant="ghost"
        className="w-full"
        onClick={() => {
          const rows = [
            ['data', 'cliente', 'total', 'pix', 'dinheiro', 'debito', 'credito'],
            ...comandas.map((c) => [
              c.paidAt ? ymdInShop(c.paidAt) : '',
              state.clients.find((cl) => cl.id === c.clientId)?.name ?? 'Balcão',
              String(c.totalCents),
              String(c.payments.filter((p) => p.method === 'pix').reduce((s, p) => s + p.amountCents, 0)),
              String(c.payments.filter((p) => p.method === 'dinheiro').reduce((s, p) => s + p.amountCents, 0)),
              String(c.payments.filter((p) => p.method === 'debito').reduce((s, p) => s + p.amountCents, 0)),
              String(c.payments.filter((p) => p.method === 'credito').reduce((s, p) => s + p.amountCents, 0)),
            ]),
          ]
          downloadText(`financeiro-${range.start}.csv`, financeCsv(rows), 'text/csv')
        }}
      >
        Exportar CSV
      </Button>
    </div>
  )
}
