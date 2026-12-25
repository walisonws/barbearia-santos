import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CircleDollarSign,
  Home,
  Menu,
  Plus,
  Scissors,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { BookingSheet } from './BookingSheet'
import { Button, Sheet } from './kit'

const mobileTabs = [
  { to: '/', label: 'Hoje', icon: Home },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/caixa', label: 'Caixa', icon: Wallet },
  { to: '/mais', label: 'Mais', icon: Menu },
]

const desktopLinks = [
  { to: '/', label: 'Hoje', icon: Home, group: 'Operação' },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays, group: 'Operação' },
  { to: '/caixa', label: 'Comandas & Caixa', icon: Wallet, group: 'Operação' },
  { to: '/clientes', label: 'Clientes', icon: Users, group: 'Operação' },
  { to: '/clube', label: 'Clube do Corte', icon: Scissors, group: 'Gestão' },
  { to: '/servicos', label: 'Serviços & Produtos', icon: Scissors, group: 'Gestão' },
  { to: '/barbeiros', label: 'Equipe & Comissões', icon: Users, group: 'Gestão' },
  { to: '/financeiro', label: 'Financeiro', icon: CircleDollarSign, group: 'Gestão' },
  { to: '/configuracoes', label: 'Configurações', icon: Settings, group: 'Sistema' },
]

export function AppShell() {
  const { state, error, clearError, openWalkInComanda } = useStore()
  const [fabOpen, setFabOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState(false)
  const [encaixe, setEncaixe] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line bg-card md:flex md:flex-col">
        <div className="border-b border-line px-4 py-5">
          <p className="font-display text-lg font-bold text-gold">Barbearia Santos</p>
          <p className="text-xs text-muted">Gestão no celular e no balcão</p>
        </div>
        <div className="p-3">
          <Button className="w-full" onClick={() => setBookOpen(true)}>
            + Novo agendamento
          </Button>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {['Operação', 'Gestão', 'Sistema'].map((group) => (
            <div key={group}>
              <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-muted">{group}</p>
              {desktopLinks
                .filter((link) => link.group === group)
                .filter((link) => !(state.shop.meiMode && link.to === '/barbeiros'))
                .map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `mb-1 flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm ${isActive ? 'bg-gold/15 text-gold' : 'text-ink hover:bg-elevated'}`
                    }
                  >
                    <link.icon size={18} />
                    {link.label}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur md:hidden">
          <div>
            <p className="font-display text-base font-bold text-gold">Barbearia Santos</p>
            <p className="text-xs text-muted">{state.demo ? 'Modo demonstração' : 'Operação'}</p>
          </div>
          <NavLink to="/agendar" className="min-h-12 rounded-xl border border-line px-3 text-sm leading-[48px] text-gold">
            Link cliente
          </NavLink>
        </header>

        {error ? (
          <div className="mx-4 mt-3 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            <span>{error}</span>
            <button type="button" className="min-h-12 px-2" onClick={clearError}>
              Ok
            </button>
          </div>
        ) : null}

        <main className="safe-bottom mx-auto w-full max-w-6xl px-4 py-4">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur md:hidden">
        <div className="grid grid-cols-5 items-end">
          {mobileTabs.slice(0, 2).map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'text-gold' : 'text-muted'}`
              }
            >
              <tab.icon size={20} />
              {tab.label}
            </NavLink>
          ))}
          <div className="flex justify-center">
            <button
              type="button"
              aria-label="Ações rápidas"
              onClick={() => setFabOpen(true)}
              className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-canvas shadow-lg"
            >
              <Plus size={28} />
            </button>
          </div>
          {mobileTabs.slice(2).map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${
                  isActive || (tab.to === '/mais' && !['/', '/agenda', '/caixa'].includes(location.pathname))
                    ? 'text-gold'
                    : 'text-muted'
                }`
              }
            >
              <tab.icon size={20} />
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <Sheet open={fabOpen} title="Ações rápidas" onClose={() => setFabOpen(false)}>
        <div className="grid gap-2">
          <Button
            onClick={() => {
              setFabOpen(false)
              setEncaixe(false)
              setBookOpen(true)
            }}
          >
            Novo agendamento
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setFabOpen(false)
              setEncaixe(true)
              setBookOpen(true)
            }}
          >
            Encaixe rápido
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const barberId = state.barbers.find((b) => b.active)?.id
              if (!barberId) return
              const result = openWalkInComanda(barberId)
              setFabOpen(false)
              if (result.ok) navigate(`/caixa/${result.value}`)
            }}
          >
            Nova comanda / venda avulsa
          </Button>
        </div>
      </Sheet>

      <BookingSheet
        open={bookOpen}
        source={encaixe ? 'encaixe' : 'painel'}
        onClose={() => {
          setBookOpen(false)
          setEncaixe(false)
        }}
      />
    </div>
  )
}
