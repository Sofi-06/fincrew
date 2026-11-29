import { useEffect, useState } from 'react'
import { ArrowRight, ChevronRight, Settings2, X } from 'lucide-react'
import FinanceIcon from '../../components/FinanceIcon/FinanceIcon.jsx'
import { api, cop } from '../../api.js'
import './Presupuesto.css'

export default function Presupuesto() {
  const [categories, setCategories] = useState([])
  const [rules, setRules] = useState([])
  const [editing, setEditing] = useState(null)
  const [suggestions, setSuggestions] = useState(false)
  const [error, setError] = useState('')

  function load() {
    api('/api/front/budget').then((data) => { setCategories(data.categories || []); setRules(data.rules || []); setError('') }).catch((err) => setError(err.message))
  }

  useEffect(load, [])

  async function saveLimits(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = categories.filter((item) => editing === 'all' || item.name === editing)
    await Promise.all(next.map((item) => api('/api/front/budget/categories/' + encodeURIComponent(item.name), { method: 'PUT', body: JSON.stringify({ limit: Number(form.get(item.name)) }) })))
    setEditing(null)
    load()
  }

  async function toggleRule(rule) {
    if (rule.id === 'approval') return
    await api('/api/front/budget/rules/' + rule.id, { method: 'PATCH', body: JSON.stringify({ enabled: !rule.enabled }) })
    load()
  }

  return <div className="budget-screen">
    <div className="budget-screen__intro"><h2 className="page-title">Presupuesto y reglas</h2><p className="page-subtitle">{error || 'Define cuánto puede gastar y ahorrar cada agente.'}</p></div>
    <div className="budget-screen__columns">
      <div className="budget-screen__left"><div className="budget-screen__section-head"><h3 className="section-heading">Categorías de presupuesto</h3><button className="budget-screen__edit-link" type="button" onClick={() => setEditing('all')}>Editar todas <ArrowRight size={20} /></button></div>
        <div className="budget-screen__categories">{categories.map((category) => {
          const percent = category.limit > 0 ? Math.round(category.spent / category.limit * 100) : 0
          return <article className="budget-category surface" key={category.name}><FinanceIcon name={category.icon} tone={category.tone} /><div className="budget-category__content"><h4>{category.name}</h4><p><strong>{cop(category.spent)}</strong> <span>/ {cop(category.limit)}</span></p><div className="budget-category__track"><i className={`budget-category__fill budget-category__fill--${category.color}`} style={{ width: `${Math.min(percent, 100)}%` }} /></div></div><div className="budget-category__bottom"><span className={`budget-category__percent budget-category__percent--${category.color}`}>{percent}%</span><button type="button" aria-label={`Editar ${category.name}`} onClick={() => setEditing(category.name)}><ArrowRight size={21} /></button></div></article>
        })}</div>
        <div className="budget-screen__tip surface"><FinanceIcon name="budget" tone="green" size="sm" /><div><h3>Mejora tu planificación</h3><p>Ajusta tus presupuestos y deja que tus agentes se encarguen del resto.</p>{suggestions && <small>Revisa Comida y Transporte: son las categorías más cerca de su límite.</small>}</div><button type="button" onClick={() => setSuggestions(!suggestions)}>{suggestions ? 'Ocultar sugerencias' : 'Ver sugerencias'} <ArrowRight size={19} /></button></div>
      </div>
      <aside className="budget-rules surface"><div className="budget-rules__head"><div><h3 className="section-heading">Reglas</h3><p>Establece las reglas que seguirán todos tus agentes financieros.</p></div><Settings2 size={25} /></div><div className="budget-rules__list">{rules.map((rule) => <div className="budget-rule" key={rule.id}><FinanceIcon name={rule.icon} tone={rule.tone} size="sm" /><div><strong>{rule.title}</strong><p>{rule.description}</p></div><button className={`budget-rule__switch${rule.enabled ? ' budget-rule__switch--on' : ''}`} type="button" role="switch" aria-checked={rule.enabled} aria-label={rule.title} onClick={() => toggleRule(rule)}><span /></button></div>)}</div><div className="budget-rules__footer"><FinanceIcon name="audit" tone="green" size="sm" /><div><strong>Tus finanzas, bajo control</strong><small>Las reglas se aplican a todos tus agentes.</small></div><ChevronRight size={22} /></div></aside>
    </div>
    {editing && <div className="budget-modal__backdrop" onMouseDown={() => setEditing(null)}><div className="budget-modal surface" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title" onMouseDown={(event) => event.stopPropagation()}><button type="button" className="budget-modal__close" aria-label="Cerrar" onClick={() => setEditing(null)}><X size={20} /></button><h2 id="budget-modal-title">{editing === 'all' ? 'Editar presupuestos' : `Editar ${editing}`}</h2><p>Actualiza el límite mensual de tus categorías.</p><form onSubmit={saveLimits}>{categories.filter((item) => editing === 'all' || item.name === editing).map((item) => <label key={item.name}>{item.name}<input type="number" name={item.name} defaultValue={item.limit} min="1" /></label>)}<button type="submit">Guardar cambios <ArrowRight size={18} /></button></form></div></div>}
  </div>
}
