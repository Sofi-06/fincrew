const TOKEN_KEY = 'fincrew_token'
const configuredApi = import.meta.env.VITE_API_URL || ''
const API_ORIGIN = configuredApi
  ? configuredApi.replace(/\/api\/front\/?$/, '').replace(/\/$/, '')
  : import.meta.env.DEV ? '' : 'https://fincrew-b4u7.onrender.com'

export const getAuthToken = () => sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY)

export function saveAuthToken(token, remember) {
  clearAuthToken()
  ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

export async function api(path, options = {}) {
  const route = path.startsWith('/auth/') ? `/api/front${path}` : path
  const url = `${API_ORIGIN}${route}`
  const body = options.body === undefined ? undefined : typeof options.body === 'string' ? options.body : JSON.stringify(options.body)
  const token = getAuthToken()
  const response = await fetch(url, {
    ...options,
    body,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 && !route.endsWith('/auth/login')) {
      clearAuthToken()
      window.dispatchEvent(new Event('fincrew:session-expired'))
    }
    throw new Error(typeof data.error === 'string' ? data.error : `Error ${response.status}`)
  }
  return data
}

export const cop = (amount) => '$' + Math.round(Number(amount) || 0).toLocaleString('es-CO')
