import { HashRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AppStoreProvider } from './store/AppStore'
import { AppShell } from './ui/AppShell'
import { AgendaPage } from './pages/AgendaPage'
import { AgendarPage, ReservaPage } from './pages/AgendarPage'
import { BarbeirosPage } from './pages/BarbeirosPage'
import { CaixaPage } from './pages/CaixaPage'
import { ClientesPage } from './pages/ClientesPage'
import { ClubePage } from './pages/ClubePage'
import { ConfigPage } from './pages/ConfigPage'
import { FinanceiroPage } from './pages/FinanceiroPage'
import { HojePage } from './pages/HojePage'
import { MaisPage } from './pages/MaisPage'
import { ServicosPage } from './pages/ServicosPage'

function ReservaRoute() {
  const { token } = useParams()
  return <ReservaPage token={token ?? ''} />
}

export default function App() {
  return (
    <AppStoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/agendar" element={<AgendarPage />} />
          <Route path="/reserva/:token" element={<ReservaRoute />} />
          <Route element={<AppShell />}>
            <Route path="/" element={<HojePage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/caixa" element={<CaixaPage />} />
            <Route path="/caixa/:id" element={<CaixaPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/clientes/:id" element={<ClientesPage />} />
            <Route path="/financeiro" element={<FinanceiroPage />} />
            <Route path="/servicos" element={<ServicosPage />} />
            <Route path="/barbeiros" element={<BarbeirosPage />} />
            <Route path="/clube" element={<ClubePage />} />
            <Route path="/configuracoes" element={<ConfigPage />} />
            <Route path="/mais" element={<MaisPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppStoreProvider>
  )
}
