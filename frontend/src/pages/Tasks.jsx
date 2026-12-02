import { useEffect, useState } from 'react'
import { api } from '../api'
import TaskForm from '../components/TaskForm'
import { formatDate, dueLabel, daysLeft, statusLabels } from '../utils'

const nextStatus = { todo: 'in_progress', in_progress: 'done', done: 'todo' }

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [courses, setCourses] = useState([])
  const [filters, setFilters] = useState({ status: '', course: '', q: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/courses').then(setCourses).catch(() => {})
  }, [])

  useEffect(() => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))

    // small delay so we don't hit the API on every keystroke in the search box
    const t = setTimeout(() => {
      api(`/tasks?${params}`)
        .then(setTasks)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(t)
  }, [filters])

  const refresh = () => setFilters({ ...filters })

  const addTask = async (data) => {
    await api('/tasks', { method: 'POST', body: data })
    refresh()
  }

  const cycleStatus = async (task) => {
    try {
      const updated = await api(`/tasks/${task.id}`, { method: 'PATCH', body: { status: nextStatus[task.status] } })
      setTasks(tasks.map((t) => (t.id === task.id ? updated : t)))
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleDone = async (task) => {
    try {
      const status = task.status === 'done' ? 'todo' : 'done'
      const updated = await api(`/tasks/${task.id}`, { method: 'PATCH', body: { status } })
      setTasks(tasks.map((t) => (t.id === task.id ? updated : t)))
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (task) => {
    if (!confirm(`Delete "${task.title}"?`)) return
    try {
      await api(`/tasks/${task.id}`, { method: 'DELETE' })
      setTasks(tasks.filter((t) => t.id !== task.id))
    } catch (err) {
      setError(err.message)
    }
  }

  const setFilter = (field) => (e) => setFilters({ ...filters, [field]: e.target.value })

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="muted">Click a status badge to move a task forward.</p>
        </div>
      </div>

      <div className="tasks-layout">
        <TaskForm courses={courses} onSubmit={addTask} />

        <section>
          <div className="filters card">
            <input placeholder="Search tasks..." value={filters.q} onChange={setFilter('q')} />
            <select value={filters.status} onChange={setFilter('status')}>
              <option value="">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
            <select value={filters.course} onChange={setFilter('course')}>
              <option value="">All courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code}</option>
              ))}
            </select>
          </div>

          {error && <p className="error">{error}</p>}

          {loading ? (
            <p className="muted">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="muted empty">No tasks match these filters.</p>
          ) : (
            <ul className="task-list">
              {tasks.map((t) => (
                <li key={t.id} className={`card task ${t.status === 'done' ? 'is-done' : ''}`}>
                  <input
                    type="checkbox"
                    checked={t.status === 'done'}
                    onChange={() => toggleDone(t)}
                    aria-label="Mark as done"
                  />
                  <div className="task-body">
                    <div className="task-title">
                      <span className={`priority ${t.priority}`} title={`${t.priority} priority`} />
                      {t.title}
                    </div>
                    {t.description && <p className="muted small">{t.description}</p>}
                    <div className="task-meta">
                      {t.course_code && (
                        <span className="chip" style={{ borderColor: t.course_color, color: t.course_color }}>
                          {t.course_code}
                        </span>
                      )}
                      <span className="muted small">{formatDate(t.due_date)}</span>
                      {t.due_date && t.status !== 'done' && (
                        <span className={`due ${daysLeft(t.due_date) < 0 ? 'late' : ''}`}>{dueLabel(t.due_date)}</span>
                      )}
                    </div>
                  </div>
                  <div className="task-actions">
                    <button className={`badge ${t.status}`} onClick={() => cycleStatus(t)}>
                      {statusLabels[t.status]}
                    </button>
                    <button className="icon-btn" onClick={() => remove(t)} aria-label="Delete task">✕</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
