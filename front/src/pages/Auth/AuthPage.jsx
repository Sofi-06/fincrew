import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ChartNoAxesColumnIncreasing, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { api } from '../../api.js'
import './AuthPage.css'

const benefits = [
  { icon: ShieldCheck, title: 'Control total', text: 'Tú decides, siempre.' },
  { icon: Sparkles, title: 'Agentes inteligentes', text: 'Que actúan por ti.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Más tranquilidad', text: 'En cada decisión.' },
]

const slides = [
  { title: <>Tu equipo<br />financiero con IA.</>, description: <>Ahorra, paga y haz crecer tu dinero,<br />sin complicaciones.</>, background: '/images/auth-hero.png' },
  { title: <>Tú apruebas,<br />siempre.</>, description: 'Nada se mueve sin tu visto bueno.', background: '/images/auth-scene.png', object: '/images/auth-shield-dark.png', objectClass: 'shield' },
  { title: <>Tus metas,<br />más cerca.</>, description: 'Ahorra para lo que sueñas, paso a paso.', background: '/images/auth-scene.png', object: '/images/auth-piggy-dark.png', objectClass: 'piggy' },
]

export default function AuthPage({ onSuccess }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const mode = pathname === '/registro' ? 'register' : pathname === '/recuperar-contrasena' ? 'forgot' : pathname === '/restablecer-contrasena' ? 'reset' : 'login'
  const resetToken = new URLSearchParams(search).get('token') || ''
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState(false)
  const [resetStatus, setResetStatus] = useState('checking')
  const [slideIndex, setSlideIndex] = useState(0)
  const [carouselPaused, setCarouselPaused] = useState(false)
  const slide = slides[slideIndex]

  useEffect(() => {
    if (carouselPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => setSlideIndex((current) => (current + 1) % slides.length), 6500)
    return () => window.clearInterval(timer)
  }, [carouselPaused, slideIndex])

  useEffect(() => {
    if (mode !== 'reset' || completed) return undefined
    if (!resetToken) { setResetStatus('invalid'); return undefined }
    let active = true
    setResetStatus('checking')
    api(`/auth/reset-password/validate?token=${encodeURIComponent(resetToken)}`).then(
      ({ valid }) => { if (active) setResetStatus(valid ? 'valid' : 'invalid') },
      () => { if (active) setResetStatus('invalid') },
    )
    return () => { active = false }
  }, [mode, resetToken, completed])

  function changeMode(next) {
    setError(''); setCompleted(false); setVisible(false)
    navigate(next === 'register' ? '/registro' : '/login')
  }

  async function submit(event) {
    event.preventDefault()
    if (loading) return
    const form = new FormData(event.currentTarget)
    if (mode === 'forgot') {
      setError(''); setLoading(true)
      try {
        await api('/auth/forgot-password', { method: 'POST', body: { email: String(form.get('email')) } })
        setCompleted(true)
      } catch (err) { setError(err.message) } finally { setLoading(false) }
      return
    }
    const password = String(form.get('password'))
    if ((mode === 'register' || mode === 'reset') && password !== form.get('confirmPassword')) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setError(''); setLoading(true)
    if (mode === 'reset') {
      try {
        await api('/auth/reset-password', { method: 'POST', body: { token: resetToken, password } })
        setCompleted(true)
        window.dispatchEvent(new Event('fincrew:session-expired'))
      } catch (err) { setError(err.message) } finally { setLoading(false) }
      return
    }
    const remember = form.get('remember') === 'on'
    const body = { email: String(form.get('email')), password, remember }
    if (mode === 'register') body.name = String(form.get('name'))
    try {
      const session = await api(`/auth/${mode === 'register' ? 'register' : 'login'}`, { method: 'POST', body })
      onSuccess(session, remember)
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  return <div className="auth-page" data-mode={mode}><div className="auth-card">
    <section className="auth-visual" aria-label="Beneficios de Fincrew" onMouseEnter={() => setCarouselPaused(true)} onMouseLeave={() => setCarouselPaused(false)} onFocusCapture={() => setCarouselPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setCarouselPaused(false) }}>
      <div className="auth-visual__background" style={{ backgroundImage: `url(${slide.background})` }} />
      {slide.object && <img className={`auth-visual__object auth-visual__object--${slide.objectClass}`} src={slide.object} alt="" aria-hidden="true" />}
      <div className="auth-visual__content">
      <div className="auth-brand"><span className="auth-brand__mark" aria-hidden="true">✦</span><span>fincrew.</span></div>
      <div className="auth-visual__intro" key={slideIndex}><h1>{slide.title}</h1><p>{slide.description}</p></div>
      <div className="auth-benefits">{benefits.map(({ icon: Icon, title, text }) => <div className="auth-benefit" key={title}><span className="auth-benefit__icon"><Icon size={29} strokeWidth={1.9} /></span><span><strong>{title}</strong><small>{text}</small></span></div>)}</div>
      <div className="auth-visual__dots" aria-label="Diapositivas del carrusel">{slides.map((_, index) => <button type="button" key={index} className={index === slideIndex ? 'auth-visual__dot--active' : ''} aria-label={`Ver diapositiva ${index + 1} de ${slides.length}`} aria-current={index === slideIndex ? 'true' : undefined} onClick={() => setSlideIndex(index)} />)}</div>
    </div></section>
    <main className="auth-panel"><div className="auth-panel__inner">
      <header className="auth-panel__heading">
        <h2>{mode === 'forgot' ? 'Recupera tu ' : mode === 'reset' ? 'Nueva ' : mode === 'login' ? '¡Bienvenido a ' : 'Únete a '}<span className="auth-panel__word">{mode === 'forgot' ? 'acceso' : mode === 'reset' ? 'contraseña' : 'fincrew!'}<span className="auth-spark" aria-hidden="true"><i /><i /><i /></span></span></h2>
        <p>{mode === 'forgot' ? 'Te enviaremos un enlace para volver a entrar a tu cuenta.' : mode === 'reset' ? 'Elige una contraseña nueva para tu cuenta.' : mode === 'login' ? 'Inicia sesión y toma el control de tus finanzas.' : 'Crea tu cuenta y toma el control de tus finanzas.'}</p>
      </header>
      {(mode === 'login' || mode === 'register') && <div className="auth-tabs" role="tablist" aria-label="Acceso a Fincrew"><button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'auth-tabs__active' : ''} onClick={() => changeMode('login')}>Iniciar sesión</button><button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'auth-tabs__active' : ''} onClick={() => changeMode('register')}>Crear cuenta</button></div>}
      {completed ? <div className="auth-recovery__result" role="status"><span className="auth-recovery__result-icon"><ShieldCheck size={29} /></span><strong>{mode === 'forgot' ? 'Revisa tu correo' : 'Contraseña actualizada'}</strong><p>{mode === 'forgot' ? 'Si existe una cuenta con ese correo, recibirás un enlace. Revisa también la carpeta de spam.' : 'Ya puedes iniciar sesión con tu nueva contraseña.'}</p></div>
        : mode === 'reset' && resetStatus !== 'valid' ? <div className="auth-recovery__result" role="status"><span className="auth-recovery__result-icon"><LockKeyhole size={27} /></span><strong>{resetStatus === 'checking' ? 'Comprobando enlace…' : 'Enlace vencido o usado'}</strong><p>{resetStatus === 'checking' ? 'Espera un momento.' : 'Pide otro enlace para cambiar tu contraseña.'}</p>{resetStatus === 'invalid' && <button type="button" className="auth-recovery__inline" onClick={() => navigate('/recuperar-contrasena')}>Solicitar otro enlace <ArrowRight size={17} /></button>}</div>
          : <form className="auth-form" key={mode} onSubmit={submit}>
            {mode === 'register' && <label className="auth-field"><UserRound size={23} /><input name="name" type="text" autoComplete="name" placeholder="Nombre completo" aria-label="Nombre completo" required maxLength={80} /></label>}
            {(mode === 'login' || mode === 'register' || mode === 'forgot') && <label className="auth-field"><Mail size={24} /><input name="email" type="email" autoComplete="email" placeholder="Correo electrónico" aria-label="Correo electrónico" required /></label>}
            {mode !== 'forgot' && <label className="auth-field"><LockKeyhole size={24} /><input name="password" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'} aria-label={mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'} required minLength={6} /><button type="button" className="auth-field__eye" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>{visible ? <Eye size={22} /> : <EyeOff size={22} />}</button></label>}
            {(mode === 'register' || mode === 'reset') && <label className="auth-field"><LockKeyhole size={24} /><input name="confirmPassword" type={visible ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirmar contraseña" aria-label="Confirmar contraseña" required minLength={6} /></label>}
            {(mode === 'login' || mode === 'register') && <div className="auth-form__options"><label className="auth-remember"><input type="checkbox" name="remember" /><span>{mode === 'login' ? 'Recordar mi cuenta' : 'Mantener sesión iniciada'}</span></label>{mode === 'login' && <button type="button" className="auth-link" onClick={() => { setError(''); navigate('/recuperar-contrasena') }}>¿Olvidaste tu contraseña?</button>}</div>}
            {error && <p className="auth-form__message auth-form__message--error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Un momento…' : mode === 'forgot' ? 'Enviar enlace' : mode === 'reset' ? 'Guardar contraseña' : mode === 'login' ? 'Entrar' : 'Crear cuenta'} <ArrowRight size={20} /></button>
          </form>}
      {(mode === 'forgot' || mode === 'reset') && <button type="button" className="auth-recovery__back" onClick={() => changeMode('login')}>← Volver a iniciar sesión</button>}
      <p className="auth-protected"><ShieldCheck size={23} />Tu información está protegida</p>
    </div></main>
  </div></div>
}
