import './StatusBadge.css'

export default function StatusBadge({ children, tone = 'active' }) {
  return <span className={`status-badge status-badge--${tone}`}><span className="status-badge__dot" aria-hidden="true" />{children}</span>
}
