import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, CreditCard, PiggyBank, ShieldCheck } from 'lucide-react'
import './AgentList.css'

const icons = { savings: PiggyBank, payment: CreditCard, audit: ShieldCheck, budget: BarChart3 }

export default function AgentList({ agents = [], full = false }) {
  return (
    <section className={`agent-list surface${full ? ' agent-list--full' : ''}`} aria-labelledby="agents-title">
      <div className="agent-list__heading"><h2 className="section-heading" id="agents-title">Tus agentes</h2>{!full && <Link className="text-link" to="/agentes">Ver todos <ArrowRight size={20} /></Link>}</div>
      <div className="agent-list__rows">
        {agents.map((agent) => {
          const Icon = icons[agent.icon]
          return <div className="agent-list__row" key={agent.name}>
            <span className={`agent-list__icon agent-list__icon--${agent.tone}`}><Icon size={31} strokeWidth={2.4} fill={agent.icon === 'savings' ? 'currentColor' : 'none'} /></span>
            <span className="agent-list__copy"><strong>{agent.name}</strong><small>{agent.description}</small></span>
            <span className={`agent-list__status${agent.status === 'Pendiente' ? ' agent-list__status--pending' : ''}`}><i aria-hidden="true" />{agent.status}</span>
          </div>
        })}
      </div>
    </section>
  )
}
