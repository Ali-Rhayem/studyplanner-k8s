export function formatDate(d) {
  if (!d) return 'No due date'
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// days from today, negative = overdue
export function daysLeft(d) {
  if (!d) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(d + 'T00:00:00') - today) / 86400000)
}

export function dueLabel(d) {
  const n = daysLeft(d)
  if (n === null) return ''
  if (n < 0) return `${-n} day${n === -1 ? '' : 's'} overdue`
  if (n === 0) return 'Due today'
  if (n === 1) return 'Due tomorrow'
  return `In ${n} days`
}

export const statusLabels = { todo: 'To do', in_progress: 'In progress', done: 'Done' }
