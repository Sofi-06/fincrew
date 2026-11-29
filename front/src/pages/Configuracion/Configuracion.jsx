import { useEffect, useState } from 'react'
import { Bell, LogOut, ShieldCheck } from 'lucide-react'
import ProfileAvatar from '../../components/ProfileAvatar.jsx'
import './Configuracion.css'

export default function Configuracion({ user, onLogout, onSaveProfile }) {
  const [notifications, setNotifications] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => setAvatarUrl(user.avatarUrl || ''), [user.avatarUrl])

  const saveAvatar = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setSaving(true)
    try {
      await onSaveProfile(avatarUrl.trim() || null)
      setMessage(avatarUrl.trim() ? 'Foto de perfil actualizada.' : 'Se restauró la foto predeterminada.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  return <div className="page-layout settings-page">
    <div><h2 className="page-title">Configuración</h2><p className="page-subtitle">Ajusta tu experiencia en Fincrew.</p></div>
    <section className="surface page-card settings-page__card">
      <div className="settings-page__row settings-page__row--profile">
        <ProfileAvatar className="settings-page__avatar" avatarUrl={user.avatarUrl} />
        <div><strong>Perfil</strong><small>{user.name} · {user.email}</small></div>
      </div>
      <form className="settings-page__photo-form" onSubmit={saveAvatar}>
        <label htmlFor="avatar-url">URL de tu foto de perfil</label>
        <div className="settings-page__photo-controls">
          <input id="avatar-url" type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://ejemplo.com/mi-foto.jpg" maxLength={2048} />
          <button type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar foto'}</button>
        </div>
        <small>Deja el campo vacío para volver a la foto predeterminada.</small>
        {message && <p className="settings-page__message" role="status">{message}</p>}
        {error && <p className="settings-page__message settings-page__message--error" role="alert">{error}</p>}
      </form>
      <div className="settings-page__row"><span className="settings-page__icon"><Bell size={22} /></span><div><strong>Notificaciones</strong><small>Avisos sobre tu actividad y aprobaciones</small></div><button type="button" role="switch" aria-checked={notifications} aria-label="Notificaciones" className={`settings-page__switch${notifications ? ' settings-page__switch--on' : ''}`} onClick={() => setNotifications(!notifications)}><span /></button></div>
      <div className="settings-page__row"><span className="settings-page__icon"><ShieldCheck size={22} /></span><div><strong>Seguridad</strong><small>Tu sesión está protegida con contraseña</small></div></div>
      <button className="settings-page__logout" type="button" onClick={onLogout}><LogOut size={19} /> Cerrar sesión</button>
    </section>
  </div>
}
