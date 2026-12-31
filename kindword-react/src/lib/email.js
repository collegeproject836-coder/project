import { createStore } from './createStore'
import { getData, update } from './data'
import { readResume } from './files'
import { isHttps } from './format'
import { jobOf } from './jobs'
import { getUi, mark, toast } from './ui'

const ADDRESS = /^[^\s@,;<>?&]+@[^\s@,;<>?&]+\.[^\s@,;<>?&]+$/

/* ---------- who the application goes to ---------- */

/** The people an application can be emailed to: the hiring team first, then the referrer. */
export function recipients(job) {
  const hiring = ADDRESS.test(job.hr || '') ? job.hr : ''
  const referrer = ADDRESS.test(job.email || '') ? job.email : ''
  const list = []
  if (hiring) list.push({ kind: 'hr', label: 'Hiring team', email: hiring })
  if (referrer && referrer.toLowerCase() !== hiring.toLowerCase()) list.push({ kind: 'ref', label: `${job.name || 'Referrer'}, referrer`, email: referrer })
  return list
}
export const chosenRecipients = (job, a, skipped) => recipients(job).filter((r) => !skipped[a.id]?.[r.kind])
export const canEmail = (job, a) => recipients(job).length > 0 && !job.hidden && a.status >= 0

/* ---------- sending it yourself ---------- */

export function emailText(job, a, to) {
  const toHiring = !to.length || to.some((r) => r.kind === 'hr')
  const toReferrer = to.some((r) => r.kind === 'ref')
  const position = `${job.title} position at ${job.company}${job.city ? ` (${job.city})` : ''}`
  const resume = [a.file && `${a.file} (attached)`, isHttps(a.cv) && a.cv].filter(Boolean).join(', ') || 'Not added'
  return [
    toHiring ? `Hello ${job.company} hiring team${toReferrer ? ` and ${job.name}` : ''},` : `Hello ${job.name},`,
    '',
    toHiring ? `I would like to apply for the ${position}.` : `Would you please refer me for the ${position}?`,
    '',
    'APPLICATION DETAILS',
    `Name: ${a.name}`,
    `Email: ${a.email}`,
    `Job: ${job.title}, ${job.company}`,
    `Application ID: REF-${a.ref}`,
    ...(toHiring && job.name ? [`Referrer: ${job.name}${job.role ? `, ${job.role}` : ''}`] : []),
    `Skills: ${a.skills.join(', ') || 'None ticked'}`,
    `Résumé: ${resume}`,
    '',
    'MY NOTE',
    a.note,
    '',
    'Thank you,',
    a.name,
  ].join('\n')
}

const PASTE = 'Paste your application here (press and hold, or Ctrl + V).'

/**
 * Links that open the email, ready to send. Windows and Gmail refuse very long links,
 * so then the link asks for the message to be pasted, and `mustPaste` is true.
 */
export function emailLinks(job, a, to, text) {
  const [first = '', cc] = to.map((r) => encodeURIComponent(r.email))
  const subject = encodeURIComponent(`Application for ${job.title} at ${job.company} (REF-${a.ref})`.replace(/\s+/g, ' '))
  const app = (body) => `mailto:${first.replace('%40', '@')}?${cc ? `cc=${cc.replace('%40', '@')}&` : ''}subject=${subject}&body=${body}`
  const gmail = (body) => `https://mail.google.com/mail/?view=cm&fs=1&to=${first}${cc ? `&cc=${cc}` : ''}&su=${subject}&body=${body}`
  const encode = (t) => encodeURIComponent(t.replace(/\r?\n/g, '\r\n'))
  const link = (make, limit) => {
    const url = make(encode(text))
    return url.length > limit ? { url: make(encode(PASTE)), mustPaste: true } : { url, mustPaste: false }
  }
  return { app: link(app, /Windows/.test(navigator.userAgent) ? 1900 : 12000), gmail: link(gmail, 7000) }
}

export const markEmailed = (id, to) =>
  update((d) => {
    const a = d.asks.find((x) => x.id === id)
    Object.assign(a, { mailed: Date.now(), mailedTo: to.map((r) => r.email), auto: false })
    delete a.mailFail
  })

export function emailAgain(id) {
  update((d) => {
    const a = d.asks.find((x) => x.id === id)
    for (const k of ['mailed', 'mailedTo', 'mailRefused', 'key', 'mailFail']) delete a[k]
  })
  mark('emailOpened', id, false)
}

/* ---------- the automatic email service ---------- */

/** Set VITE_MAIL_SERVICE in .env to turn the service on for every visitor. */
export const BUILT_IN_SERVICE = import.meta.env.VITE_MAIL_SERVICE || ''
const SERVICE_KEY = 'kindword-mail'

export const isServiceUrl = (url) => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(url)

function readService() {
  let url = BUILT_IN_SERVICE
  try {
    url ||= localStorage.getItem(SERVICE_KEY) || ''
  } catch {
    // Storage is blocked, so there is no saved URL.
  }
  return isServiceUrl(url) ? url : ''
}
const service = createStore(readService())
export const useEmailService = service.use
export const getEmailService = service.get
addEventListener('storage', (e) => (e.key === SERVICE_KEY || e.key === null) && service.set(readService()))

/** Saves the URL in this browser. An empty URL turns the service off. */
export function saveService(url) {
  if (url) localStorage.setItem(SERVICE_KEY, url)
  else localStorage.removeItem(SERVICE_KEY)
  service.set(readService())
}

export async function callService(message, url = service.get()) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // plain text avoids a check that Apps Script cannot answer
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(90000),
  })
  if (!response.ok) throw new Error('The service answered ' + response.status)
  return response.json()
}

export const WHY_NOT_SENT = {
  'not-approved': 'This job’s email addresses are not approved in the email service yet.',
  limit: 'The email service has reached its limit for today.',
  file: 'The email service could not accept the résumé file.',
  bad: 'The email service did not accept some of the details.',
  cv: 'The résumé file is no longer in this browser, so nothing was sent.',
  net: 'The email service did not answer, so we cannot confirm it was sent.',
  failed: 'The email service had a problem.',
}

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

const newKey = () =>
  crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')

async function deliver(job, a, to) {
  let file = null
  if (a.file) {
    const resume = await readResume(a.id).catch(() => null)
    if (!resume) return { error: 'cv' }
    file = { name: a.file, data: await toBase64(resume) }
  }
  return callService({
    key: a.key, // the service sends each key once, so trying again is safe
    to: to.map((r) => r.email),
    title: job.title,
    company: job.company,
    ref: 'REF-' + a.ref,
    referrer: job.name ? job.name + (job.role ? ', ' + job.role : '') : '',
    name: a.name,
    email: a.email,
    note: a.note,
    skills: a.skills,
    cv: a.cv,
    file,
  })
}

/** Emails an application through the service, with the résumé attached. */
export async function sendAutomatically(id) {
  const find = (d) => d.asks.find((a) => a.id === id)
  const start = find(getData())
  if (!start || start.mailed || getUi().sending[id] || !service.get()) return
  const job = jobOf(getData(), start)
  const to = chosenRecipients(job, start, getUi().skipped)
  if (!canEmail(job, start) || !to.length) return

  mark('sending', id, true)
  update((d) => {
    const a = find(d)
    a.key ??= newKey()
    a.mailFail = 'net' // stays if the page is closed before an answer comes
  })
  const result = await deliver(job, find(getData()), to).catch(() => ({ error: 'net' }))

  if (find(getData())) {
    const sent = result?.ok && Array.isArray(result.sent) && result.sent.length > 0
    update((d) => {
      const a = find(d)
      if (sent) {
        Object.assign(a, { mailed: Date.now(), mailedTo: result.sent, mailRefused: result.refused || [], auto: true })
        delete a.mailFail
      } else a.mailFail = WHY_NOT_SENT[result?.error] ? result.error : 'failed'
    })
    if (sent) toast('Application emailed.')
  }
  mark('sending', id, false)
}
