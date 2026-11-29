// Video: solo se incrusta si data-youtube tiene un ID.
const video = document.getElementById('video')
const id = video.dataset.youtube.trim()
if (id) {
  const frame = document.createElement('iframe')
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`
  frame.title = 'Video de Fincrew (3 minutos)'
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen'
  frame.allowFullscreen = true
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  video.replaceChildren(frame)
}

// Despierta el backend de Render mientras el juez lee la página.
const status = document.getElementById('status')
const show = (text) => { status.hidden = false; status.textContent = text }
show('Despertando el servidor del demo…')
fetch('https://fincrew-b4u7.onrender.com/health', { signal: AbortSignal.timeout(90000) })
  .then((res) => { if (!res.ok) throw new Error(res.status) })
  .then(() => show('Servidor del demo listo.'))
  .catch(() => show('El servidor aún no responde. Abre el demo y espera un momento.'))
