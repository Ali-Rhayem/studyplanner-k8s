import { useEffect, useState } from 'react'
import { api } from '../api'

const colors = ['#4f46e5', '#0ea5e9', '#22c55e', '#f97316', '#e11d48', '#a855f7', '#eab308']
const blank = { code: '', title: '', instructor: '', color: colors[0] }

export default function Courses() {
  const [courses, setCourses] = useState([])
  const [form, setForm] = useState(blank)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () =>
    api('/courses')
      .then(setCourses)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (editingId) {
        await api(`/courses/${editingId}`, { method: 'PUT', body: form })
      } else {
        await api('/courses', { method: 'POST', body: form })
      }
      setForm(blank)
      setEditingId(null)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const startEdit = (c) => {
    setEditingId(c.id)
    setForm({ code: c.code, title: c.title, instructor: c.instructor || '', color: c.color })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = async (c) => {
    if (!confirm(`Delete ${c.code}? Its tasks will be kept without a course.`)) return
    try {
      await api(`/courses/${c.id}`, { method: 'DELETE' })
      setCourses(courses.filter((x) => x.id !== c.id))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Courses</h1>
          <p className="muted">Add the courses you are taking this semester.</p>
        </div>
      </div>

      <form className="card form-grid" onSubmit={submit}>
        <h3 className="full">{editingId ? 'Edit course' : 'Add a course'}</h3>
        <label>
          Code
          <input value={form.code} onChange={set('code')} placeholder="AIDE 501" maxLength={20} required />
        </label>
        <label>
          Title
          <input value={form.title} onChange={set('title')} placeholder="DevOps" maxLength={150} required />
        </label>
        <label>
          Instructor
          <input value={form.instructor} onChange={set('instructor')} placeholder="optional" />
        </label>
        <div className="color-field">
          <span>Color</span>
          <div className="swatches">
            {colors.map((c) => (
              <button
                type="button"
                key={c}
                className={form.color === c ? 'swatch selected' : 'swatch'}
                style={{ background: c }}
                onClick={() => setForm({ ...form, color: c })}
                aria-label={`color ${c}`}
              />
            ))}
          </div>
        </div>
        {error && <p className="error full">{error}</p>}
        <div className="full row">
          <button className="btn btn-primary">{editingId ? 'Save changes' : 'Add course'}</button>
          {editingId && (
            <button type="button" className="btn btn-outline" onClick={() => { setEditingId(null); setForm(blank) }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : courses.length === 0 ? (
        <p className="muted empty">No courses yet. Add your first one above.</p>
      ) : (
        <div className="course-grid">
          {courses.map((c) => {
            const pct = c.task_count ? Math.round((c.done_count / c.task_count) * 100) : 0
            return (
              <div className="card course-card" key={c.id} style={{ borderTopColor: c.color }}>
                <span className="course-code" style={{ color: c.color }}>{c.code}</span>
                <h3>{c.title}</h3>
                {c.instructor && <p className="muted small">{c.instructor}</p>}
                <div className="progress">
                  <div style={{ width: `${pct}%`, background: c.color }} />
                </div>
                <p className="muted small">
                  {c.done_count}/{c.task_count} tasks done
                </p>
                <div className="row">
                  <button className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(c)}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
