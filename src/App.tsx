import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import ToastProvider from './components/ToastProvider'
import { useAuth } from './hooks/useAuth'
import { useMember } from './hooks/useHousehold'
import { useRealtimeTransactions } from './hooks/useTransactions'
import { isSupabaseConfigured } from './lib/supabase'
import Home from './pages/Home'
import Login from './pages/Login'
import NewTransaction from './pages/NewTransaction'
import Recurring from './pages/Recurring'
import Settings from './pages/Settings'
import Setup from './pages/Setup'

const loadReports = () => import('./pages/Reports')
const Reports = lazy(loadReports)
const Envelopes = lazy(() => import('./pages/Envelopes'))
const EnvelopeDetail = lazy(() => import('./pages/EnvelopeDetail'))
const EnvelopeForm = lazy(() => import('./pages/EnvelopeForm'))

// Baixa o chunk de relatórios em segundo plano para a troca de aba não passar por tela de carregamento.
setTimeout(loadReports, 1500)

const Splash = ({ children }: { children?: ReactNode }) => (
  <div className="flex min-h-screen animate-fade-in items-center justify-center p-6 text-center text-slate-500">
    {children ?? 'Carregando…'}
  </div>
)

function Guard() {
  const { session, loading } = useAuth()
  const { data: member, isLoading, error } = useMember()
  useRealtimeTransactions()

  if (loading) return <Splash />
  if (!session) return <Login />
  if (isLoading) return <Splash />
  if (error) return <Splash>Não foi possível carregar seus dados. Verifique a conexão e tente novamente.</Splash>
  if (!member) return <Setup />

  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  )
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <Splash>
        Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env (veja .env.example).
      </Splash>
    )
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
        <Route element={<Guard />}>
          <Route index element={<Home />} />
          <Route path="lancar" element={<NewTransaction />} />
          <Route path="lancar/:id" element={<NewTransaction />} />
          <Route path="fixas" element={<Recurring />} />
          <Route
            path="relatorios"
            element={
              <Suspense fallback={<Splash />}>
                <Reports />
              </Suspense>
            }
          />
          <Route
            path="caixinhas"
            element={
              <Suspense fallback={<Splash />}>
                <Outlet />
              </Suspense>
            }
          >
            <Route index element={<Envelopes />} />
            <Route path="nova" element={<EnvelopeForm />} />
            <Route path=":id" element={<EnvelopeDetail />} />
            <Route path=":id/editar" element={<EnvelopeForm />} />
          </Route>
          <Route path="configuracoes" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  )
}
