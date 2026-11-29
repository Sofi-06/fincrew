import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, CalendarDays, Check, ChevronRight, Clock3, MoreHorizontal, Plus, Settings2, Sparkles, X } from 'lucide-react'
import FinanceIcon from '../../components/FinanceIcon/FinanceIcon.jsx'
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx'
import './Agentes.css'

function AgentCard({ agent, selected, onSelect }) {
  return <article className={`agent-card surface${selected ? ' agent-card--selected' : ''}`}>
    <div className="agent-card__top"><FinanceIcon name={agent.icon} tone={agent.tone} /><div className="agent-card__controls"><StatusBadge tone={agent.status === 'Activo' ? 'active' : 'pending'}>{agent.status}</StatusBadge><button type="button" aria-label={`Ver configuración de ${agent.name}`} onClick={onSelect}><Settings2 size={21} /></button></div></div>
    <h3>{agent.name}</h3><p>{agent.description}</p>
    <div className="agent-card__bottom"><div className="agent-card__meta"><small>{agent.metaLabel}</small><strong>{agent.id === 'payment' && <CalendarDays size={18} />}{agent.id === 'audit' && <Clock3 size={18} />}{agent.metaValue} <span>{agent.metaTotal}</span></strong>{agent.progress != null && <div className="agent-card__track"><i style={{ width: `${agent.progress}%` }} /></div>}</div><button className="agent-card__arrow" type="button" aria-label={`Ver detalles de ${agent.name}`} onClick={onSelect}><ArrowRight size={21} /></button></div>
  </article>
}

export default function Agentes() {
  const [remote, setRemote] = useState([])
  const [customAgents, setCustomAgents] = useState([])
  const [selectedId, setSelectedId] = useState('savings')
  const [showCreate, setShowCreate] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [detailInfo, setDetailInfo] = useState('')
  useEffect(() => { api('/api/front/agents').then(setRemote).catch(() => setRemote([])) }, [])
  const agents = [...remote, ...customAgents]
  const selected = agents.find((item) => item.id === selectedId) || agents[0]
  if (!selected) return <div className="agents-screen"><h2 className="page-title">Mis Agentes</h2><p className="page-subtitle">Cargando el equipo…</p></div>

  function createAgent(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const objective = String(form.get('objective')).trim()
    const id = `custom-${Date.now()}`
    setCustomAgents((current) => [...current, { id, name, icon: 'bot', tone: 'sage', status: 'Pendiente', description: objective || 'Tu nuevo agente está listo para configurarse.', metaLabel: 'Estado', metaValue: 'Por configurar', tags: ['Personalizado'], detail: objective || 'Configura este agente para que te ayude con tus finanzas.' }])
    setSelectedId(id)
    setShowCreate(false)
  }

  return <div className="agents-screen">
    <div className="agents-screen__titlebar"><h2 className="page-title">Mis Agentes</h2><button className="agents-screen__create" type="button" onClick={() => setShowCreate(true)}><Plus size={20} /> Crear nuevo agente</button></div>
    <div className="agents-screen__layout">
      <div className="agents-screen__left"><div className="agents-screen__cards">{agents.map((agent) => <AgentCard key={agent.id} agent={agent} selected={selected.id === agent.id} onSelect={() => { setSelectedId(agent.id); setShowMenu(false) }} />)}</div>
        <div className="agents-screen__summary"><div className="agents-screen__summary-head"><h3>Resumen de tu equipo</h3><Link className="text-link" to="/actividad">Ver detalle <ArrowRight size={19} /></Link></div><div className="agents-screen__summary-pills"><span><Check size={18} /> {agents.filter((agent) => agent.status === 'Activo').length} activos</span><span><Clock3 size={18} /> {agents.filter((agent) => agent.status !== 'Activo').length} pendientes</span><span><FinanceIcon name="audit" tone="green" size="xs" /> Solo ahorro ejecuta reglas</span></div></div>
      </div>
      <aside className="agent-detail surface"><div className="agent-detail__top"><FinanceIcon name={selected.icon} tone={selected.tone} size="lg" /><div><h3>{selected.name}</h3><StatusBadge tone={selected.status === 'Activo' ? 'active' : 'pending'}>{selected.status}</StatusBadge></div><div className="agent-detail__menu-wrap"><button className="agent-detail__menu-button" type="button" aria-label="Opciones del agente" aria-expanded={showMenu} onClick={() => setShowMenu(!showMenu)}><MoreHorizontal size={23} /></button>{showMenu && <div className="agent-detail__menu">{selected.id === 'savings' ? <Link to="/agentes/savings/chat">Hablar con el agente <ArrowRight size={16} /></Link> : <span>El chat está en el agente de ahorro</span>}</div>}</div></div>
        <div className="agent-detail__tags">{(selected.tags || []).map((tag) => <span key={tag}>{tag}</span>)}</div><p className="agent-detail__description">{selected.detail}</p>
        <div className="agent-detail__config"><h4>Configuración</h4><button type="button" onClick={() => setDetailInfo(selected.alertDetail || 'Sin regla de aviso.')}><FinanceIcon name="target" tone="gray" size="xs" /><span>Aviso</span><strong>{selected.alertLabel || '—'}</strong><ChevronRight size={19} /></button><button type="button" onClick={() => setDetailInfo(selected.capDetail || 'Sin tope.')}><FinanceIcon name="budget" tone="gray" size="xs" /><span>Tope por propuesta</span><strong>{selected.capLabel || '—'}</strong><ChevronRight size={19} /></button><button type="button" onClick={() => setDetailInfo(selected.destinationDetail || 'Sin destino.')}><FinanceIcon name="payment" tone="gray" size="xs" /><span>Destino</span><strong>{selected.destination || '—'}</strong><ChevronRight size={19} /></button></div>
        <div className="agent-detail__notice"><Sparkles size={28} /><div><strong>Todo en orden ✦</strong><small>Tu agente está funcionando según tus reglas.</small></div><BarChart3 size={42} /></div>
        {detailInfo && <div className="agent-detail__info" role="status">{detailInfo}<button type="button" onClick={() => setDetailInfo('')} aria-label="Cerrar detalle"><X size={17} /></button></div>}
      </aside>
    </div>
    {showCreate && <div className="agent-modal__backdrop" onMouseDown={() => setShowCreate(false)}><div className="agent-modal surface" role="dialog" aria-modal="true" aria-labelledby="create-agent-title" onMouseDown={(event) => event.stopPropagation()}><button className="agent-modal__close" type="button" onClick={() => setShowCreate(false)} aria-label="Cerrar"><X size={20} /></button><FinanceIcon name="bot" tone="sage" size="sm" /><h2 id="create-agent-title">Crear nuevo agente</h2><p>Agrega un agente a tu equipo de demostración.</p><form onSubmit={createAgent}><label>Nombre<input name="name" placeholder="Mi agente" required /></label><label>Objetivo<textarea name="objective" placeholder="¿En qué te ayudará?" /></label><button type="submit">Crear agente <ArrowRight size={18} /></button></form></div></div>}
  </div>
}
