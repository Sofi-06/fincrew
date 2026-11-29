import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { api, clearAuthToken, getAuthToken, saveAuthToken } from './api.js'
import AuthPage from './pages/Auth/AuthPage.jsx'
import Navbar from './components/Navbar/Navbar.jsx'
import Topbar from './components/Topbar/Topbar.jsx'
import Home from './pages/Home/Home.jsx'
import Agentes from './pages/Agentes/Agentes.jsx'
import Aprobaciones from './pages/Aprobaciones/Aprobaciones.jsx'
import Presupuesto from './pages/Presupuesto/Presupuesto.jsx'
import Actividad from './pages/Actividad/Actividad.jsx'
import Categorizar from './pages/Categorizar/Categorizar.jsx'
import Configuracion from './pages/Configuracion/Configuracion.jsx'
import ChatAgente from './pages/ChatAgente/ChatAgente.jsx'
import NotFound from './pages/NotFound/NotFound.jsx'

export default function App() {
  const [session, setSession] = useState({ loading: true, user: null })
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    const expired = () => setSession({ loading: false, user: null })
    window.addEventListener('fincrew:session-expired', expired)
    if (!getAuthToken()) setSession({ loading: false, user: null })
    else api('/auth/me').then(({ user }) => setSession({ loading: false, user }), expired)
    return () => window.removeEventListener('fincrew:session-expired', expired)
  }, [])

  const enter = ({ token, user }, remember) => {
    saveAuthToken(token, remember)
    setSession({ loading: false, user })
    navigate('/')
  }
  const leave = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* cerrar la sesión local si el servidor no responde */ } finally {
      clearAuthToken()
      setSession({ loading: false, user: null })
      navigate('/login')
    }
  }
  const saveProfile = async (avatarUrl) => {
    const { user } = await api('/auth/profile', { method: 'PATCH', body: { avatarUrl } })
    setSession({ loading: false, user })
  }

  if (session.loading) return <div className="auth-loading">Cargando fincrew…</div>
  if (!session.user || pathname === '/restablecer-contrasena') return <AuthPage onSuccess={enter} />
  if (['/login', '/registro', '/recuperar-contrasena'].includes(pathname)) return <Navigate to="/" replace />
  return <Dashboard user={session.user} onLogout={leave} onSaveProfile={saveProfile} />
}

function Dashboard({ user, onLogout, onSaveProfile }) {
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    api('/api/front/home').then((data) => setPendingCount(data.pendingApprovals || 0)).catch(() => setPendingCount(0))
  }, [])

  return <div className="app-shell">
    <Navbar pendingCount={pendingCount} user={user} onLogout={onLogout} />
    <div className="app-main">
      <Topbar pendingCount={pendingCount} user={user} />
      <main className="main-content" id="contenido">
        <Routes>
          <Route path="/" element={<Home onPending={setPendingCount} />} />
          <Route path="/agentes" element={<Agentes />} />
          <Route path="/agentes/savings/chat" element={<ChatAgente />} />
          <Route path="/aprobaciones" element={<Aprobaciones onPending={setPendingCount} />} />
          <Route path="/presupuesto" element={<Presupuesto />} />
          <Route path="/categorizar" element={<Categorizar />} />
          <Route path="/actividad" element={<Actividad />} />
          <Route path="/configuracion" element={<Configuracion user={user} onLogout={onLogout} onSaveProfile={onSaveProfile} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  </div>
}
