import { collection, doc, serverTimestamp, updateDoc, writeBatch } from '@firebase/firestore'
import { db } from '../firebase'
import { getAccount } from './account'
import { IN_APP } from './app'
import { acceptedFor, getData, setContact, update } from './data'
import { pay } from './format'
import { findJob } from './jobs'
import { ping } from './ping'
import { addResume, removeResume } from './resume'
import { mark, toast } from './ui'

const jobRef = (id) => doc(db, 'jobs', id)
const contactRef = (id) => doc(db, 'jobs', id, 'private', 'contact')
const applicationRef = (id) => doc(db, 'applications', id)

/* ---------- saving to the database ---------- */

export const problemSaving = (error) =>
  error?.code === 'permission-denied'
    ? 'This change was not allowed. Refresh the page and try again.'
    : 'Could not save. Check your internet connection and try again.'

/** Firestore waits quietly when there is no connection, so give up waiting after a while. */
const inTime = (promise) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 20000))])

async function attempt(promise, message) {
  try {
    await inTime(promise)
    if (message) toast(message)
    return true
  } catch (error) {
    toast(problemSaving(error))
    return false
  }
}

/* ---------- saved and rejected jobs, kept in this browser ---------- */

const putBack = (list, index, item) => {
  if (index >= 0 && !list.includes(item)) list.splice(index, 0, item)
}
const without = (list, id) => list.filter((x) => x !== id)

export function toggleSaved(id, canUndo) {
  const index = getData().saved.indexOf(id)
  update((d) => (index < 0 ? d.saved.unshift(id) : (d.saved = without(d.saved, id))))
  if (index < 0) toast('Job saved')
  else toast('Removed from saved jobs', canUndo && ((d) => putBack(d.saved, index, id)))
}

export function rejectJob(id) {
  const index = getData().saved.indexOf(id)
  update((d) => {
    if (!d.rejected.includes(id)) d.rejected.push(id)
    d.saved = without(d.saved, id)
  })
  toast('Job rejected.', (d) => {
    d.rejected = without(d.rejected, id)
    putBack(d.saved, index, id)
  })
}

export function restoreJob(id) {
  update((d) => (d.rejected = without(d.rejected, id)))
  toast('Job restored.')
}

/* ---------- jobs ---------- */

export const newJobId = () => doc(collection(db, 'jobs')).id

/** Saves a new opening or changes an existing one. Throws when it could not be saved. */
export async function saveJob(id, { email, hr, ...job }, isNew) {
  // Optional details are left out when empty, unless that is the change.
  for (const k of ['how', 'until']) if (!job[k] && !findJob(getData(), id)?.[k]) delete job[k]
  const batch = writeBatch(db)
  if (isNew) batch.set(jobRef(id), { ...job, owner: getAccount().user.uid, hidden: false, taken: 0, at: serverTimestamp() })
  else batch.update(jobRef(id), job)
  batch.set(contactRef(id), { email, hr })
  await inTime(batch.commit())
  setContact(id, { email, hr })
  if (isNew) ping('jobs', id)
}

export function removeJob(id, message) {
  if (!confirm(`Remove “${findJob(getData(), id).title}”? This cannot be undone.`)) return
  const batch = writeBatch(db)
  batch.delete(contactRef(id))
  batch.delete(jobRef(id))
  attempt(batch.commit(), message)
}

export function toggleHidden(id) {
  const hidden = !findJob(getData(), id).hidden
  attempt(updateDoc(jobRef(id), { hidden }), hidden ? 'Job hidden from job seekers.' : 'Job is live again.')
}

/* ---------- applications ---------- */

/** Sends an application, with its résumé. Throws when it could not be saved. */
export async function addApplication(job, details, file) {
  const { uid } = getAccount().user
  const id = `${job.id}_${uid}`
  const batch = writeBatch(db)
  batch.set(applicationRef(id), {
    ...details,
    uid,
    jobId: job.id,
    jobOwner: job.owner,
    title: job.title,
    company: job.company,
    file: file ? file.name.slice(-200) : '',
    status: 0,
    at: serverTimestamp(),
  })
  if (file) await addResume(batch, id, file)
  await inTime(batch.commit())
  ping('applications', id)
  return id
}

export function removeApplication(id, message, question) {
  if (!confirm(question)) return
  const batch = writeBatch(db)
  if (getData().asks.find((a) => a.id === id).file) removeResume(batch, id)
  batch.delete(applicationRef(id))
  attempt(batch.commit(), message)
}

/** Moves an application to another status and remembers when each status was reached. */
export function setStatus(id, status, message) {
  const { asks, posts } = getData()
  const a = asks.find((x) => x.id === id)
  if (a.status === status) return
  const times = { ...a.times }
  if (status >= 0) for (const k in times) if (+k < 0 || +k >= status) delete times[k]
  times[status] = Date.now()

  const batch = writeBatch(db)
  batch.update(applicationRef(id), { status, times, stopped: status < 0 ? Math.max(0, a.status) : a.stopped || 0 })
  const job = findJob({ posts }, a.job)
  const taken = acceptedFor(asks.map((x) => (x === a ? { ...x, status } : x)), a.job)
  if (job && job.taken !== taken) batch.update(jobRef(job.id), { taken })
  attempt(batch.commit(), message).then((saved) => saved && ping('applications', id))
}

/** Accept, decline or move an applicant from My openings. */
export function decideApplicant(id, status) {
  setStatus(id, status)
  mark('opened', id, true)
}

/** Remembers whether an application was emailed. Values that are undefined are removed. */
export function saveMail(id, changes) {
  const a = getData().asks.find((x) => x.id === id)
  const mail = Object.fromEntries(Object.entries({ ...a?.mail, ...changes }).filter(([, v]) => v !== undefined))
  return updateDoc(applicationRef(id), { mail })
}

/* ---------- sharing ---------- */

export async function shareJob(job) {
  const text = `${job.title} at ${job.company}, ${job.city}. ${pay(job)}`
  const url = location.href.split('#')[0] + '#job-' + job.id
  if (IN_APP) return navigator.share?.({ text: `${text} ${url}` })
  if (navigator.share) return navigator.share({ title: job.title, text, url }).catch(() => {})
  try {
    await navigator.clipboard.writeText(`${text} ${url}`)
    toast('Job details copied. Paste them anywhere to share.')
  } catch {
    toast('Could not copy the job details.')
  }
}
