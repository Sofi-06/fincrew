import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, CalendarDays, X } from 'lucide-react'
import './Topbar.css'

const today = new Date()
const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1).replace('.', '')
const weekday = new Intl.DateTimeFormat('es-CO', { weekday: 'short' }).format(today)
const month = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(today)
const date = `${capitalize(weekday)}, ${today.getDate()} de ${capitalize(month)}`

export default function Topbar({ pendingCount, user }) {
  const [showNotifications, setShowNotifications] = useState(false)
  const { pathname } = useLocation()
  const heading = pathname === '/aprobaciones'
    ? { title: 'Aprobaciones', subtitle: 'Tú decides qué se aprueba.' }
    : pathname === '/actividad'
      ? { title: 'Actividad', subtitle: 'Todo lo que hicieron tus agentes.' }
      : pathname === '/agentes'
        ? { title: `Hola, ${user.name.split(' ')[0]}`, subtitle: 'Aquí está tu equipo de agentes financieros.', greeting: true }
        : pathname === '/agentes/savings/chat'
          ? { title: `Hola, ${user.name.split(' ')[0]}`, subtitle: 'Habla con tu agente y alcanza tus metas más rápido.', greeting: true }
          : pathname === '/categorizar'
            ? { title: 'Categorizar', subtitle: 'Tú dices a qué categoría pertenece cada comercio.' }
          : pathname === '/presupuesto'
            ? { title: `Hola, ${user.name.split(' ')[0]}`, greeting: true }
            : { title: `Hola, ${user.name.split(' ')[0]}`, subtitle: 'Tu dinero, en buenas manos.', greeting: true }
  return (
    <div className="topbar">
      <div className="topbar__greeting"><h1>{heading.title} {heading.greeting && <span aria-hidden="true">👋</span>}</h1>{heading.subtitle && <p>{heading.subtitle}</p>}</div>
      <div className="topbar__controls">
        <div className="topbar__notification-wrap">
          <button className="topbar__icon-button" type="button" aria-label="Notificaciones" aria-expanded={showNotifications} onClick={() => setShowNotifications(!showNotifications)}><Bell size={24} strokeWidth={2.2} />{pendingCount > 0 && <span className="topbar__dot" />}</button>
          {showNotifications && <div className="topbar__popover surface"><div className="topbar__popover-title"><strong>Notificaciones</strong><button type="button" aria-label="Cerrar notificaciones" onClick={() => setShowNotifications(false)}><X size={17} /></button></div><p>{pendingCount ? 'Tienes una transferencia pendiente de aprobación.' : 'Estás al día. No tienes notificaciones pendientes.'}</p>{pendingCount > 0 && <Link to="/aprobaciones" onClick={() => setShowNotifications(false)}>Ver aprobación →</Link>}</div>}
        </div>
        <div className="topbar__date"><CalendarDays size={20} strokeWidth={2.2} /><span>{date}</span></div>
      </div>
    </div>
  )
}
