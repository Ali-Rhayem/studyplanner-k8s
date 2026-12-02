import { useState } from 'react'
import { getToken } from '../api'
import { useAuth } from '../context/AuthContext'

const examples = [
  { method: 'GET', path: '/api', body: '' },
  { method: 'GET', path: '/api/health', body: '' },
  { method: 'GET', path: '/api/auth/me', body: '' },
  { method: 'GET', path: '/api/stats', body: '' },
  { method: 'GET', path: '/api/courses', body: '' },
  { method: 'GET', path: '/api/tasks?status=todo', body: '' },
  { method: 'POST', path: '/api/tasks', body: '{\n  "title": "Task created from the API page",\n  "priority": "high",\n  "due_date": "2026-12-20"\n}' },
  { method: 'PATCH', path: '/api/tasks/1', body: '{\n  "status": "done"\n}' },
]

export default function ApiExplorer() {
  const { user } = useAuth()
  const [method, setMethod] = useState('GET')
  const [path, setPath] = useState('/api/health')
  const [body, setBody] = useState('')
  const [sendToken, setSendToken] = useState(true)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const pick = (ex) => {
    setMethod(ex.method)
    setPath(ex.path)
    setBody(ex.body)
    setResult(null)
  }

  const send = async () => {
    setBusy(true)
    const headers = {}
    const token = getToken()
    if (sendToken && token) headers.Authorization = `Bearer ${token}`
    if (body.trim() && method !== 'GET') headers['Content-Type'] = 'application/json'

    const started = performance.now()
    try {
      const res = await fetch(path, { method, headers, body: method !== 'GET' && body.trim() ? body : undefined })
      const text = await res.text()
      let pretty = text
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2)
      } catch {
        // not JSON, show raw
      }
      setResult({ status: res.status, ok: res.ok, time: Math.round(performance.now() - started), body: pretty || '(empty body)' })
    } catch (err) {
      setResult({ status: 0, ok: false, time: 0, body: err.message })
    } finally {
      setBusy(false)
    }
  }

  const token = getToken()
  const curl =
    `curl -X ${method} ${window.location.origin}${path}` +
    (sendToken && token ? ` \\\n  -H "Authorization: Bearer <token>"` : '') +
    (method !== 'GET' && body.trim() ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${body.replace(/\s+/g, ' ').trim()}'` : '')

  return (
    <>
      <div className="page-head">
        <div>
          <h1>API Explorer</h1>
          <p className="muted">
            Send real requests to the StudyPlanner REST API. Protected endpoints need the JWT you get when you log in,
            sent as <code>Authorization: Bearer &lt;token&gt;</code>.
          </p>
        </div>
      </div>

      <div className="two-col api-layout">
        <div className="card">
          <h3>Examples</h3>
          <ul className="example-list">
            {examples.map((ex) => (
              <li key={ex.method + ex.path}>
                <button onClick={() => pick(ex)}>
                  <span className={`method ${ex.method}`}>{ex.method}</span> {ex.path}
                </button>
              </li>
            ))}
          </ul>
          <p className="muted small">
            {user ? `Logged in as ${user.email} - your token will be attached.` : 'Log in first to call the protected endpoints (you will get 401 otherwise).'}
          </p>
        </div>

        <div className="card">
          <div className="request-line">
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m}>{m}</option>)}
            </select>
            <input value={path} onChange={(e) => setPath(e.target.value)} />
            <button className="btn btn-primary" onClick={send} disabled={busy || !path.startsWith('/api')}>
              {busy ? '...' : 'Send'}
            </button>
          </div>
          <label className="check">
            <input type="checkbox" checked={sendToken} onChange={(e) => setSendToken(e.target.checked)} /> Send Bearer token
          </label>
          {method !== 'GET' && (
            <label>
              JSON body
              <textarea rows="5" className="mono" value={body} onChange={(e) => setBody(e.target.value)} />
            </label>
          )}

          <h4>Same request with curl</h4>
          <pre className="code">{curl}</pre>

          {result && (
            <>
              <h4>
                Response <span className={`status-code ${result.ok ? 'ok' : 'bad'}`}>{result.status || 'network error'}</span>
                <span className="muted small"> {result.time} ms</span>
              </h4>
              <pre className="code response">{result.body}</pre>
            </>
          )}
        </div>
      </div>
    </>
  )
}
