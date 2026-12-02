import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { formatDate, dueLabel, daysLeft } from '../utils'

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/stats').then(setStats).catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="error">{error}</p>
  if (!stats) return <p className="muted">Loading dashboard...</p>

  const cards = [
    { label: 'Courses', value: stats.courses },
    { label: 'Open tasks', value: stats.tasks.todo + stats.tasks.in_progress },
    { label: 'Completed', value: stats.tasks.done },
    { label: 'Overdue', value: stats.tasks.overdue, warn: stats.tasks.overdue > 0 },
  ]

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Good to see you, {user.name}.</p>
        </div>
        <Link to="/tasks" className="btn btn-primary">+ New task</Link>
      </div>

      <div className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className={`card stat ${c.warn ? 'warn' : ''}`}>
            <span className="stat-value">{c.value}</span>
            <span className="muted">{c.label}</span>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Overall progress</h3>
          <div className="progress big">
            <div style={{ width: `${stats.completion}%` }} />
          </div>
          <p className="muted">
            {stats.tasks.done} of {stats.tasks.total} tasks done ({stats.completion}%)
          </p>
          <ul className="breakdown">
            <li><span className="badge todo">To do</span> {stats.tasks.todo}</li>
            <li><span className="badge in_progress">In progress</span> {stats.tasks.in_progress}</li>
            <li><span className="badge done">Done</span> {stats.tasks.done}</li>
          </ul>
        </div>

        <div className="card">
          <h3>Upcoming deadlines</h3>
          {stats.upcoming.length === 0 ? (
            <p className="muted">Nothing due. Enjoy the break!</p>
          ) : (
            <ul className="upcoming">
              {stats.upcoming.map((t) => (
                <li key={t.id}>
                  <span className="course-dot" style={{ background: t.course_color || '#94a3b8' }} />
                  <div>
                    <strong>{t.title}</strong>
                    <span className="muted small">
                      {t.course_code || 'General'} &middot; {formatDate(t.due_date)}
                    </span>
                  </div>
                  <span className={`due ${daysLeft(t.due_date) < 0 ? 'late' : ''}`}>{dueLabel(t.due_date)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
