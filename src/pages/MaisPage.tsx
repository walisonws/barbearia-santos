import { Link } from 'react-router-dom'
import { Card, PageTitle } from '../ui/kit'
import { useStore } from '../store/AppStore'

const links = [
  { to: '/clientes', label: 'Clientes' },
  { to: '/clube', label: 'Clube do Corte' },
  { to: '/servicos', label: 'Serviços e produtos' },
  { to: '/barbeiros', label: 'Barbeiros e comissões' },
  { to: '/financeiro', label: 'Financeiro' },
  { to: '/agendar', label: 'Link público de agendamento' },
  { to: '/configuracoes', label: 'Configurações e backup' },
]

export function MaisPage() {
  const { state } = useStore()
  return (
    <div className="space-y-3">
      <PageTitle title="Mais" subtitle="Gestão da barbearia" />
      {links
        .filter((link) => !(state.shop.meiMode && link.to === '/barbeiros'))
        .map((link) => (
          <Link key={link.to} to={link.to}>
            <Card className="mb-2 font-medium">{link.label}</Card>
          </Link>
        ))}
    </div>
  )
}
