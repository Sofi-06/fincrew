import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MoreHorizontal, Paperclip, Send, Sparkles, X } from 'lucide-react'
import FinanceIcon from '../../components/FinanceIcon/FinanceIcon.jsx'
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx'
import { api, cop } from '../../api.js'
import './ChatAgente.css'

const initialMessages = [
  { id: 1, from: 'user', text: 'Avísame cuando comida pase el 80% del tope', time: '09:14' },
  { id: 2, from: 'agent', text: 'Puedo proponerte pasar plata a la alcancía Viaje cuando comida o transporte pasen el 80% del tope. No la muevo hasta que tú apruebes.', time: '09:14' },
  { id: 3, from: 'agent', text: 'La meta de ahorro de este mes es $100.000. ¿La dejamos así?', time: '09:14' },
]

export default function ChatAgente() {
  const [messages, setMessages] = useState(initialMessages)
  const [message, setMessage] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [percent, setPercent] = useState(80)
  const [comida, setComida] = useState(null)
  const [proposalAmount, setProposalAmount] = useState('')
  const [goalText, setGoalText] = useState('')

  useEffect(() => {
    api('/api/front/chat').then((data) => {
      if (data.messages?.length) setMessages(data.messages)
      if (data.rule?.percent) setPercent(data.rule.percent)
    }).catch(() => {})
    api('/api/front/budget').then((data) => {
      setComida((data.categories || []).find((item) => item.name === 'Comida') || null)
      setGoalText((data.rules || []).find((item) => item.id === 'goal')?.description || '')
    }).catch(() => {})
    api('/api/front/approvals').then((data) => setProposalAmount(data.pending?.[0]?.amount || '')).catch(() => {})
  }, [])
  const [menu, setMenu] = useState(false)

  function sendMessage(event) {
    event.preventDefault()
    const text = message.trim()
    if (!text) return
    setMessage('')
    api('/api/front/chat', { method: 'POST', body: JSON.stringify({ text }) }).then((data) => setMessages((current) => [...current, data.user, data.agent])).catch((err) => setMessages((current) => [...current, { id: Date.now(), from: 'agent', text: err.message, time: '' }]))
  }

  return <div className="chat-screen"><section className="chat-screen__panel surface" aria-label="Conversación con Savings Agent"><div className="chat-screen__header"><Link className="chat-screen__back" to="/agentes" aria-label="Volver a mis agentes"><ArrowLeft size={23} /></Link><FinanceIcon name="savings" tone="sage" size="sm" /><div><h2>Savings Agent <StatusBadge>Activo</StatusBadge></h2><p>Propone apartar plata. Tú apruebas.</p></div><div className="chat-screen__menu-wrap"><button type="button" aria-label="Opciones de conversación" onClick={() => setMenu(!menu)}><MoreHorizontal size={23} /></button>{menu && <div className="chat-screen__menu"><Link to="/agentes">Ver mis agentes <ArrowRight size={16} /></Link></div>}</div></div>
      <div className="chat-screen__conversation">{messages.map((item) => item.from === 'user' ? <div className="chat-message chat-message--user" key={item.id}><p>{item.text}</p><time>{item.time} ✓✓</time></div> : <div className="chat-message chat-message--agent" key={item.id}><FinanceIcon name="savings" tone="sage" size="xs" /><div><p>{item.text}</p><time>{item.time}</time></div></div>)}
        <div className="chat-rule"><FinanceIcon name="payment" tone="peach" /><div><h3>{confirmed ? `Regla confirmada: aviso al ${percent}%` : `Regla: aviso al ${percent}%`}</h3><p>Si una categoría llega al {percent}% de su tope, te propongo apartar plata. Tú apruebas antes de que se mueva.</p><div><button type="button" onClick={() => setConfirmed(true)}>{confirmed ? 'Confirmada ✓' : 'Confirmar'}</button><button type="button" onClick={() => setEditing(true)}>Editar</button></div></div></div>
      </div>
      <div className="chat-screen__bottom"><div className="chat-screen__suggestions">{['¿Qué pasa si cambia mi ingreso?', 'Muéstrame mis reglas', 'Quiero una regla diferente'].map((suggestion) => <button key={suggestion} type="button" onClick={() => setMessage(suggestion)}>{suggestion}</button>)}</div><form className="chat-screen__composer" onSubmit={sendMessage}><button type="button" aria-label="Adjuntar archivo" title="Adjuntos disponibles al conectar el servicio"><Paperclip size={24} /></button><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Escribe un mensaje..." aria-label="Escribe un mensaje" /><button type="submit" aria-label="Enviar mensaje"><Send size={22} /></button></form></div>
    </section>
    <aside className="chat-screen__side"><section className="chat-agent surface"><h2 className="section-heading">Tu agente activo</h2><div className="chat-agent__profile"><FinanceIcon name="savings" tone="sage" size="lg" /><div><h3>Savings Agent</h3><StatusBadge>Activo</StatusBadge><p>Propone apartar plata. Tú apruebas.</p></div></div><div className="chat-agent__tags"><span>Ahorro</span><span>Metas</span><span>Rendimiento</span></div><div className="chat-agent__rules"><div><h3>Tus reglas (2)</h3><Link className="text-link" to="/presupuesto">Ver todas <ArrowRight size={18} /></Link></div><Link to="/presupuesto"><FinanceIcon name="payment" tone="peach" size="sm" /><span><strong>Aviso al {percent}%</strong><small>Propone apartar, no mueve solo</small></span><StatusBadge>Activa</StatusBadge><ArrowRight size={17} /></Link><Link to="/presupuesto"><FinanceIcon name="budget" tone="blue" size="sm" /><span><strong>Meta del mes</strong><small>{goalText || 'Entre todas las propuestas'}</small></span><StatusBadge>Activa</StatusBadge><ArrowRight size={17} /></Link></div></section>
      <section className="chat-stats surface"><div className="chat-stats__head"><h2 className="section-heading">Estadísticas de este agente</h2><span>Este mes ⌄</span></div><div className="chat-stats__row"><FinanceIcon name="up" tone="sage" size="sm" /><span><strong>{proposalAmount || 'Sin propuesta'}</strong><small>Propuesta pendiente hacia Viaje</small></span></div><div className="chat-stats__row"><FinanceIcon name="budget" tone="blue" size="sm" /><span><strong>{comida ? cop(comida.spent) : '—'}</strong><small>{comida ? `Gastados en comida, de ${cop(comida.limit)}` : 'Gasto de comida'}</small></span></div><div className="chat-stats__row"><FinanceIcon name="target" tone="peach" size="sm" /><span><strong>{percent}%</strong><small>Aviso sobre el tope de la categoría</small></span></div><div className="chat-stats__notice"><Sparkles size={27} /><span><strong>Espera tu aprobación</strong><small>No mueve plata hasta que confirmes.</small></span><span className="chat-stats__bars" aria-hidden="true"><i /><i /><i /></span></div></section></aside>
    {editing && <div className="chat-edit__backdrop" onMouseDown={() => setEditing(false)}><div className="chat-edit surface" role="dialog" aria-modal="true" aria-labelledby="chat-edit-title" onMouseDown={(event) => event.stopPropagation()}><button type="button" onClick={() => setEditing(false)} aria-label="Cerrar"><X size={20} /></button><h2 id="chat-edit-title">Editar el aviso</h2><p>Elige a qué porcentaje del tope quieres que el agente proponga apartar plata.</p><form onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const next = Number(form.get('percent')); api('/api/front/chat/rule', { method: 'PUT', body: JSON.stringify({ percent: next, confirmed: true }) }).then(() => { setPercent(next); setConfirmed(true); setEditing(false) }).catch(() => { setPercent(next); setEditing(false) }) }}><label>Porcentaje del tope<input type="number" name="percent" min="1" max="100" defaultValue={percent} /></label><button type="submit">Guardar regla</button></form></div></div>}
  </div>
}
