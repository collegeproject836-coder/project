import { canOpenInApp, openInApp } from './app'
import { date } from './format'
import { CLOSED, STAGES, jobOf } from './jobs'

const cell = (value) => {
  let text = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text // stops spreadsheets running it as a formula
  return '"' + text.replace(/"/g, '""') + '"'
}

export function downloadApplications(data, list) {
  const rows = [
    ['Reference', 'Name', 'Email', 'Job', 'Company', 'Referrer', 'Status', 'Applied', 'Skills', 'Note'],
    ...list.map((a) => {
      const job = jobOf(data, a)
      return ['REF-' + a.ref, a.name, a.email, job.title, job.company, job.name, a.status < 0 ? CLOSED : STAGES[a.status], date(a.at), a.skills.join('; '), a.note]
    }),
  ]
  const csv = '\ufeff' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
  const file = new Blob([csv], { type: 'text/csv' })
  if (canOpenInApp()) return openInApp(file, 'kindword-applications.csv')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'kindword-applications.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
