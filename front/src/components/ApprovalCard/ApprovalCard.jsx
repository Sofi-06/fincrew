import { Link } from 'react-router-dom'
import { ArrowRight, Check, CreditCard, Info, X } from 'lucide-react'
import './ApprovalCard.css'

export default function ApprovalCard({ proposal, onDecide, showLink = true, ready = true }) {
  return (
    <section className="approval-card surface" aria-labelledby="approval-title">
      <div className="approval-card__heading"><span className="approval-card__count">{proposal ? '1' : '0'}</span><h2 className="section-heading" id="approval-title">Pendientes de aprobación</h2>{showLink && <Link className="text-link" to="/aprobaciones">Ver todas <ArrowRight size={20} /></Link>}</div>
      {!ready ? <p className="approval-card__empty">Cargando la propuesta del agente…</p> : proposal ? (
        <div className="approval-card__body">
          <span className="approval-card__icon"><CreditCard size={43} strokeWidth={2.3} /></span>
          <div className="approval-card__copy"><h3>{proposal.title}</h3><strong>{proposal.amount}</strong><p>{proposal.description}</p><small><Info size={16} fill="currentColor" />Regla aplicada: {proposal.rule}</small></div>
          <div className="approval-card__actions"><button type="button" className="approval-card__approve" onClick={() => onDecide?.('approved')}><Check size={17} />Aprobar</button><button type="button" className="approval-card__reject" onClick={() => onDecide?.('rejected')}><X size={17} />Rechazar</button></div>
        </div>
      ) : <p className="approval-card__empty">No tienes aprobaciones pendientes.</p>}
    </section>
  )
}
