import { useState } from 'react'

const empty = { title: '', course_id: '', due_date: '', priority: 'medium', description: '' }

export default function TaskForm({ courses, onSubmit }) {
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return setError('Give the task a title')
    setSaving(true)
    setError('')
    try {
      await onSubmit({ ...form, course_id: form.course_id || null, due_date: form.due_date || null })
      setForm(empty)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form-grid" onSubmit={submit}>
      <h3 className="full">New task</h3>
      <label className="full">
        Title
        <input value={form.title} onChange={set('title')} placeholder="e.g. Finish lab report" maxLength={200} />
      </label>
      <label>
        Course
        <select value={form.course_id} onChange={set('course_id')}>
          <option value="">No course</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
          ))}
        </select>
      </label>
      <label>
        Due date
        <input type="date" value={form.due_date} onChange={set('due_date')} />
      </label>
      <label>
        Priority
        <select value={form.priority} onChange={set('priority')}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label className="full">
        Notes (optional)
        <textarea rows="2" value={form.description} onChange={set('description')} />
      </label>
      {error && <p className="error full">{error}</p>}
      <button className="btn btn-primary full" disabled={saving}>{saving ? 'Saving...' : 'Add task'}</button>
    </form>
  )
}
