import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'

const features = [
  { title: 'Courses', text: 'Keep all your courses in one place, each with its own color and progress bar.' },
  { title: 'Tasks & deadlines', text: 'Add assignments, set priorities and due dates, and tick them off when done.' },
  { title: 'Dashboard', text: 'See what is overdue, what is due this week and how much you have completed.' },
  { title: 'REST API', text: 'Everything in the UI goes through a JWT-protected Express API you can call yourself.' },
]

export default function Home() {
  const { user } = useAuth()
  const [health, setHealth] = useState(null)

  useEffect(() => {
    api('/health', { auth: false })
      .then(setHealth)
      .catch(() => setHealth({ status: 'error', database: 'down' }))
  }, [])

  return (
    <>
      <section className="hero">
        <div>
          <h1>Stay on top of your semester. <span className="muted">Now on Kubernetes</span></h1>
          <p className="lead">
            StudyPlanner helps university students organize courses, assignments and deadlines,
            so nothing slips through the cracks before exam season.
          </p>
          <div className="hero-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">Go to my dashboard</Link>
            ) : (
              <>
                <Link to="/login?mode=register" className="btn btn-primary">Create an account</Link>
                <Link to="/login" className="btn btn-outline">Log in</Link>
              </>
            )}
          </div>
          {!user && (
            <p className="muted small">
              Just looking? Log in with <code>demo@studyplanner.com</code> / <code>demo1234</code>
            </p>
          )}
        </div>

        <div className="card status-card">
          <h3>System status</h3>
          {!health ? (
            <p className="muted">Checking...</p>
          ) : (
            <ul className="status-list">
              <li>
                <span className={`dot ${health.status === 'ok' ? 'green' : 'red'}`} /> Backend API
                <strong>{health.status === 'ok' ? 'online' : 'unreachable'}</strong>
              </li>
              <li>
                <span className={`dot ${health.database === 'up' ? 'green' : 'red'}`} /> MySQL database
                <strong>{health.database}</strong>
              </li>
              {health.version && (
                <li>
                  <span className="dot gray" /> API version <strong>{health.version}</strong>
                </li>
              )}
              {health.pod && (
                <li>
                  <span className="dot gray" /> Served by pod <strong>{health.pod}</strong>
                </li>
              )}
            </ul>
          )}
          <p className="muted small">Live result of <code>GET /api/health</code></p>
        </div>
      </section>

      <section className="features">
        {features.map((f) => (
          <div className="card" key={f.title}>
            <h3>{f.title}</h3>
            <p className="muted">{f.text}</p>
          </div>
        ))}
      </section>
    </>
  )
}
