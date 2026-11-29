import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, CheckSquare2, ChevronDown, Info } from 'lucide-react'
import FinanceIcon from '../../components/FinanceIcon/FinanceIcon.jsx'
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx'
import './Aprobaciones.css'

export default function Aprobaciones({ onPending }) {
  const [pending, setPending] = useState([])
  const [history, setHistory] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [sort, setSort] = useState('recent')
  const ordered = sort === 'oldest' ? [...pending].reverse() : pending
  const selected = pending.find((item) => item.id === selectedId) || pending[0]

  function load() {
    api('/api/front/approvals').then((data) => {
      const items = data.pending || []
      setPending(items)
      setHistory(data.history || [])
      setSelectedId((current) => items.some((item) => item.id === current) ? current : (items[0]?.id || ''))
      onPending?.(items.length)
    }).catch(() => {})
  }

  useEffect(load, [onPending])

  async function decide(item, decision) {
    await api(`/api/front/approvals/${item.id}/${decision === 'approved' ? 'approve' : 'reject'}`, { method: 'POST' })
    load()
  }

  return <div className="approvals-screen"><div className="approvals-screen__layout">
    <section className="approvals-screen__list surface" aria-labelledby="pending-title"><div className="approvals-screen__head"><h2 className="section-heading" id="pending-title">Pendientes de aprobación ({pending.length})</h2><label>Ordenar por <span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Más recientes</option><option value="oldest">Más antiguos</option></select><ChevronDown size={17} /></span></label></div>
      <div className="approvals-screen__items">{ordered.length ? ordered.map((item) => <article className={`approval-item${selected?.id === item.id ? ' approval-item--selected' : ''}`} key={item.id} onClick={() => setSelectedId(item.id)}><FinanceIcon name={item.icon} tone={item.tone} size="lg" /><div className="approval-item__main"><h3>{item.title}</h3><strong>{item.amount}</strong><div className="approval-item__agent"><FinanceIcon name={item.agentIcon} tone="sage" size="xs" /><span>{item.agent}<small><i />{item.reason}</small></span></div><p><Info size={18} fill="currentColor" /><span>Regla aplicada:<small>{item.rule}</small></span></p></div><div className="approval-item__actions"><time>{item.time}</time><button type="button" className="approval-item__approve" onClick={(event) => { event.stopPropagation(); decide(item, 'approved') }}>Aprobar</button><button type="button" className="approval-item__reject" onClick={(event) => { event.stopPropagation(); decide(item, 'rejected') }}>Rechazar</button></div></article>) : <div className="approvals-screen__empty"><Check size={28} /><strong>Todo al día</strong><p>No tienes solicitudes pendientes de aprobación.</p></div>}</div>
    </section>
    <aside className="approvals-screen__detail surface"><h2 className="section-heading">Detalle</h2>{selected ? <><div className="approval-detail__top"><FinanceIcon name={selected.icon} tone={selected.tone} size="lg" /><div><h3>{selected.title}</h3><strong>{selected.amount}</strong><div className="approval-detail__agent"><FinanceIcon name={selected.agentIcon} tone="sage" size="xs" /><span>{selected.agent}</span><StatusBadge tone="pending">Pendiente</StatusBadge></div></div></div><p className="approval-detail__description">{selected.description}</p><div className="approval-detail__facts"><div><CheckSquare2 size={22} /><span>Límite aplicable</span><strong>{selected.limit}</strong></div><div><Info size={22} /><span>Regla aplicada</span><strong>{selected.rule}</strong></div><div><FinanceIcon name="payment" tone="gray" size="xs" /><span>Cuenta destino</span><strong>{selected.account}</strong></div></div></> : <p className="approval-detail__none">Selecciona una solicitud para ver sus detalles.</p>}
      <div className="approval-detail__history"><div><h3>Historial reciente</h3><Link className="text-link" to="/actividad">Ver todos <ArrowRight size={18} /></Link></div>{history.slice(0, 3).map((entry, index) => <div className="approval-detail__history-row" key={`${entry.title}-${index}`}><span className="approval-detail__history-icon"><Check size={24} /></span><span>{entry.title}<strong>{entry.amount}</strong></span><span>{entry.date}<strong>{entry.decision === 'rejected' ? 'Rechazado' : 'Aprobado'}</strong></span></div>)}</div>
    </aside>
  </div></div>
}
