import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, ChevronRight, X } from 'lucide-react'
import FinanceIcon from '../../components/FinanceIcon/FinanceIcon.jsx'
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx'
import './Actividad.css'

const filters = ['Todo', 'Ahorro', 'Pagos', 'Auditoría']

export default function Actividad() {
  const [entries, setEntries] = useState([])
  const [summary, setSummary] = useState(null)
  const [activeAgents, setActiveAgents] = useState(0)
  const [filter, setFilter] = useState('Todo')
  const [sort, setSort] = useState('recent')
  const [selected, setSelected] = useState(null)
  const visible = entries.filter((entry) => filter === 'Todo' || entry.category === filter)

  useEffect(() => {
    api('/api/front/activity').then((data) => { setEntries(data.entries || []); setSummary(data.summary || null) }).catch(() => {})
    api('/api/front/agents').then((agents) => setActiveAgents(agents.filter((agent) => agent.status === 'Activo').length)).catch(() => {})
  }, [])
  const ordered = sort === 'oldest' ? [...visible].reverse() : visible

  return <div className="activity-screen"><div className="activity-screen__layout"><section className="activity-screen__feed surface" aria-label="Movimientos de tus agentes"><div className="activity-screen__toolbar"><div className="activity-screen__filters" role="group" aria-label="Filtrar actividad">{filters.map((item) => <button className={filter === item ? 'activity-screen__filter--active' : ''} type="button" key={item} onClick={() => setFilter(item)}>{item}</button>)}</div><label><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Ordenar movimientos"><option value="recent">Más reciente</option><option value="oldest">Más antiguo</option></select><ChevronDown size={18} /></label></div><div className="activity-screen__entries">{ordered.map((entry) => <article className="activity-entry" key={entry.id}><span className={`activity-entry__dot${entry.status === 'Pendiente' ? ' activity-entry__dot--pending' : ''}`} /><FinanceIcon name={entry.icon} tone={entry.tone} size="sm" /><div className="activity-entry__copy"><strong>{entry.agent}</strong><span>{entry.title}</span><p>{entry.description}</p></div><div className="activity-entry__amount"><strong>{entry.amount}</strong><time>{entry.time}</time></div><StatusBadge tone={entry.status === 'Pendiente' ? 'pending' : 'active'}>{entry.status}</StatusBadge><button type="button" aria-label={`Ver detalle de ${entry.title}`} onClick={() => setSelected(entry)}><ChevronRight size={21} /></button></article>)}</div></section>
    <aside className="activity-screen__side"><section className="activity-summary surface"><div className="activity-summary__head"><h2 className="section-heading">Resumen del mes</h2><span>Noviembre 2026 <ChevronDown size={16} /></span></div><div className="activity-summary__chart"><div className="activity-summary__axis"><span>4M</span><span>3M</span><span>2M</span><span>1M</span><span>0</span></div><div className="activity-summary__graph"><span className="activity-summary__value">{summary?.total || '—'}</span><svg viewBox="0 0 350 170" preserveAspectRatio="none" aria-label="Gráfico de ahorro durante noviembre" role="img"><defs><linearGradient id="activityArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#739984" stopOpacity=".45" /><stop offset="1" stopColor="#739984" stopOpacity="0" /></linearGradient></defs><path d="M0 145 C28 145 36 125 58 115 S91 126 108 124 S135 98 153 103 S184 120 202 91 S237 55 251 63 S278 90 295 75 S328 56 350 48 L350 170 L0 170 Z" fill="url(#activityArea)" /><path d="M0 145 C28 145 36 125 58 115 S91 126 108 124 S135 98 153 103 S184 120 202 91 S237 55 251 63 S278 90 295 75 S328 56 350 48" fill="none" stroke="#638b77" strokeWidth="2.2" /><circle cx="350" cy="48" r="6" fill="#2b6a4a" /></svg><div className="activity-summary__dates"><span>1 Nov</span><span>8 Nov</span><span>15 Nov</span><span>22 Nov</span><span>30 Nov</span></div></div></div><div className="activity-summary__rows">{(summary?.rows || []).map((row) => <div key={row.label}><FinanceIcon name={row.icon || 'budget'} tone={row.tone || 'sage'} size="sm" /><span>{row.label}</span><strong>{row.amount}<small>{row.delta}</small></strong><ChevronRight size={19} /></div>)}</div></section><Link className="activity-screen__cta surface" to="/agentes"><FinanceIcon name="idea" tone="sage" size="sm" /><span><strong>Tus agentes</strong><small>{activeAgents} activo</small></span><ArrowRight size={20} /></Link><p className="activity-screen__quote">“Pequeñas acciones, grandes resultados.”</p></aside>
  </div>{selected && <div className="activity-detail__backdrop" onMouseDown={() => setSelected(null)}><div className="activity-detail surface" role="dialog" aria-modal="true" aria-labelledby="activity-detail-title" onMouseDown={(event) => event.stopPropagation()}><button type="button" aria-label="Cerrar" onClick={() => setSelected(null)}><X size={20} /></button><FinanceIcon name={selected.icon} tone={selected.tone} size="sm" /><h2 id="activity-detail-title">{selected.title}</h2><p>{selected.description}</p><dl><div><dt>Agente</dt><dd>{selected.agent}</dd></div><div><dt>Monto</dt><dd>{selected.amount}</dd></div><div><dt>Fecha</dt><dd>{selected.time}</dd></div><div><dt>Estado</dt><dd>{selected.status}</dd></div></dl></div></div>}</div>
}
