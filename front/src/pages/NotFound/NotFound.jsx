import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import './NotFound.css'

export default function NotFound() {
  return <div className="not-found surface"><span>404</span><h2 className="page-title">Página no encontrada</h2><p className="page-subtitle">La dirección que buscas no existe.</p><Link to="/">Volver al inicio <ArrowRight size={19} /></Link></div>
}
