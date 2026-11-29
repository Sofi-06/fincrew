import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Eye, EyeOff, MessageSquareText, PiggyBank, Send, TrendingUp, Wallet, X } from 'lucide-react'
import AgentList from '../../components/AgentList/AgentList.jsx'
import ActivityList from '../../components/ActivityList/ActivityList.jsx'
import ApprovalCard from '../../components/ApprovalCard/ApprovalCard.jsx'
import { api, cop } from '../../api.js'
import './Home.css'

const actions = [
  { label: 'Hacer un pago', icon: Send, action: 'payment' },
  { label: 'Mover a ahorro', icon: PiggyBank, action: 'saving' },
  { label: 'Ver mi presupuesto', icon: BarChart3, to: '/presupuesto' },
  { label: 'Hablar con mi agente', icon: MessageSquareText, to: '/agentes/savings/chat' },
]

function QuickActionDialog({ action, onClose }) {
  const [done, setDone] = useState(false)
  const [message, setMessage] = useState('')
  const config = {
    payment: { title: 'Hacer un pago', intro: 'Prepara un pago desde tu cuenta.', button: 'Preparar pago' },
    saving: { title: 'Mover a ahorro', intro: 'Aparta dinero para tus metas.', button: 'Preparar ahorro' },
    chat: { title: 'Hablar con mi agente', intro: 'Cuéntale qué necesitas a tu equipo financiero.', button: 'Enviar mensaje' },
  }[action]

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  function handleSubmit(event) {
    event.preventDefault()
    setDone(true)
  }

  return (
    <div className="action-dialog__backdrop" onMouseDown={onClose}>
      <div className="action-dialog surface" role="dialog" aria-modal="true" aria-labelledby="action-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="action-dialog__close" type="button" aria-label="Cerrar" onClick={onClose}><X size={20} /></button>
        <span className="action-dialog__eyebrow">Vista de demostración</span>
        <h2 id="action-dialog-title">{config.title}</h2>
        <p>{config.intro}</p>
        {done ? <div className="action-dialog__result">{action === 'chat' ? `Mensaje preparado: “${message}”. Tu agente responderá cuando esté conectado.` : 'Tu solicitud quedó preparada en esta demostración. Conecta un servicio para procesarla de verdad.'}</div> : (
          <form onSubmit={handleSubmit}>
            {action === 'payment' && <label>Destinatario<input name="recipient" placeholder="Nombre del destinatario" required /></label>}
            {action === 'chat' ? <label>Mensaje<textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Quiero revisar mis finanzas..." required /></label> : <label>Monto en COP<input name="amount" type="number" min="1" placeholder="300000" required /></label>}
            <button type="submit">{config.button} <ArrowRight size={18} /></button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function Home({ onPending }) {
  const [showBalance, setShowBalance] = useState(true)
  const [action, setAction] = useState(null)
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')

  function load() {
    api('/api/front/home').then((data) => { setHome(data); setError(''); onPending?.(data.pendingApprovals || 0) }).catch((err) => setError(err.message))
  }

  useEffect(load, [onPending])

  async function decide(decision) {
    if (!home?.proposal) return
    await api(`/api/front/approvals/${home.proposal.id}/${decision === 'approved' ? 'approve' : 'reject'}`, { method: 'POST' })
    load()
  }

  return (
    <>
      <div className="dashboard">
        <div className="dashboard__left">
          <section className="balance-card surface" aria-label="Resumen de saldo">
            <div className="balance-card__main">
              <div className="balance-card__label"><h2>Saldo total</h2><button type="button" aria-label={showBalance ? 'Ocultar saldos' : 'Mostrar saldos'} onClick={() => setShowBalance(!showBalance)}>{showBalance ? <Eye size={24} /> : <EyeOff size={24} />}</button></div>
              <strong className="balance-card__amount">{showBalance ? cop(home?.total) : '••••••••'}</strong>
              <div className="balance-card__trend"><TrendingUp size={22} strokeWidth={2.8} /><strong>COP</strong><span>disponible más alcancías</span></div>
              <svg className="balance-card__chart" viewBox="0 0 340 83" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7e9d89" stopOpacity=".35" /><stop offset="1" stopColor="#7e9d89" stopOpacity="0" /></linearGradient></defs><path d="M0 68 C35 87 42 54 77 63 S112 72 146 51 S188 42 211 49 S250 38 279 23 S305 30 340 3 L340 83 L0 83 Z" fill="url(#chartFill)" /><path d="M0 68 C35 87 42 54 77 63 S112 72 146 51 S188 42 211 49 S250 38 279 23 S305 30 340 3" fill="none" stroke="#637f6d" strokeWidth="2.5" /><circle cx="340" cy="3" r="6" fill="#4d735e" /></svg>
            </div>
            <div className="balance-card__divider" />
            <div className="balance-card__metrics">
              <div className="balance-card__metric"><span className="balance-card__metric-icon"><PiggyBank size={34} fill="currentColor" /></span><span><small>Ahorrado</small><strong>{showBalance ? cop(home?.saved) : '••••••'}</strong></span></div>
              <div className="balance-card__metric"><span className="balance-card__metric-icon"><Wallet size={33} fill="currentColor" /></span><span><small>Disponible</small><strong>{showBalance ? cop(home?.available) : '••••••'}</strong></span></div>
            </div>
            <img className="balance-card__wallet" src="/images/wallet.png" alt="" />
          </section>

          <section className="quick-actions" aria-labelledby="quick-actions-title">
            <h2 className="section-heading" id="quick-actions-title">Acciones rápidas</h2>
            <div className="quick-actions__grid">{actions.map(({ label, icon: Icon, action: kind, to }) => to ? <Link key={label} className="quick-actions__item surface" to={to}><Icon size={34} strokeWidth={2} /><span>{label}</span><span className="quick-actions__arrow"><ArrowRight size={20} /></span></Link> : <button key={label} className="quick-actions__item surface" type="button" onClick={() => setAction(kind)}><Icon size={34} strokeWidth={2} /><span>{label}</span><span className="quick-actions__arrow"><ArrowRight size={20} /></span></button>)}</div>
          </section>

          {error && <p className="page-subtitle">{error}</p>}
          <ApprovalCard proposal={home?.proposal} ready={Boolean(home) || Boolean(error)} onDecide={decide} />
        </div>
        <div className="dashboard__right"><AgentList agents={home?.agents || []} /><ActivityList items={home?.activities || []} /></div>
      </div>
      {action && <QuickActionDialog key={action} action={action} onClose={() => setAction(null)} />}
    </>
  )
}
