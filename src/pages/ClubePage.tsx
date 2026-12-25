import { Link } from 'react-router-dom'
import { formatBRL } from '../domain/money'
import { appointmentWhatsAppMessage, waMeLink } from '../domain/whatsapp'
import { useStore } from '../store/AppStore'
import { Button, Card, Empty, PageTitle } from '../ui/kit'

export function ClubePage() {
  const { state } = useStore()
  return (
    <div className="space-y-4">
      <PageTitle title="Clube do Corte" subtitle="Planos recorrentes e vencimentos" />
      {state.clubPlans.map((plan) => (
        <Card key={plan.id}>
          <p className="font-medium">{plan.name}</p>
          <p className="text-sm text-muted">
            {formatBRL(plan.priceCents)} · até {plan.monthlyLimit} usos/mês
          </p>
        </Card>
      ))}
      <h2 className="font-display font-semibold">Assinantes</h2>
      {state.clubSubscriptions.length === 0 ? (
        <Empty
          title="Nenhum assinante ainda"
          description="Cadastre um cliente real e depois vincule o plano. Não há mensalistas de exemplo."
          action={
            <Link to="/clientes">
              <Button>Cadastrar cliente</Button>
            </Link>
          }
        />
      ) : null}
      {state.clubSubscriptions.map((sub) => {
        const client = state.clients.find((c) => c.id === sub.clientId)
        const plan = state.clubPlans.find((p) => p.id === sub.planId)
        return (
          <Card key={sub.id} className="flex items-center justify-between gap-2">
            <div>
              <p className="font-medium">{client?.name ?? 'Cliente'}</p>
              <p className="text-sm text-muted">
                {plan?.name} · {sub.status} · vence {sub.nextDueDate} · {sub.usesThisMonth} usos
              </p>
            </div>
            {client ? (
              <Button
                variant="goldline"
                onClick={() => {
                  const href = waMeLink(
                    client.phone,
                    appointmentWhatsAppMessage({
                      kind: 'cobranca',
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
                Cobrar
              </Button>
            ) : null}
          </Card>
        )
      })}
    </div>
  )
}
