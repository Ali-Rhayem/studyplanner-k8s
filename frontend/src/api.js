// All requests go to /api on the same origin.
// - dev: Vite proxies /api to http://localhost:5000
// - docker: nginx in the frontend container proxies /api to the backend container
const BASE = '/api'

export function getToken() {
  return localStorage.getItem('sp_token')
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 204) return null

  let data = null
  try {
    data = await res.json()
  } catch {
    // e.g. nginx 502 page when the backend is down
  }

  if (!res.ok) {
    if (res.status === 401 && auth && token) {
      window.dispatchEvent(new Event('sp:unauthorized'))
    }
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}
