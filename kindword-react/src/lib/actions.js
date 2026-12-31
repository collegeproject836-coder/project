import { getData, nextRef, update } from './data'
import { pay } from './format'
import { findJob, isRejected } from './jobs'
import { mark, toast } from './ui'

const putBack = (list, index, item) => {
  if (index >= 0 && !list.includes(item)) list.splice(index, 0, item)
}

export function toggleSaved(id, canUndo) {
  const index = getData().saved.indexOf(id)
  update((d) => (index < 0 ? d.saved.unshift(id) : d.saved.splice(index, 1)))
  if (index < 0) toast('Job saved')
  else toast('Removed from saved jobs', canUndo && ((d) => findJob(d, id) && putBack(d.saved, index, id)))
}

export function rejectJob(id) {
  const index = getData().saved.indexOf(id)
  update((d) => {
    if (!isRejected(d, id)) d.rejected.push(id)
    if (index >= 0) d.saved.splice(index, 1)
  })
  toast('Job rejected.', (d) => {
    d.rejected = d.rejected.filter((x) => x !== id)
    putBack(d.saved, index, id)
  })
}

export function restoreJob(id) {
  update((d) => (d.rejected = d.rejected.filter((x) => x !== id)))
  toast('Job restored.')
}

export function removeJob(id, message) {
  const { posts, saved } = getData()
  const index = posts.findIndex((p) => p.id === id)
  const savedIndex = saved.indexOf(id)
  const job = posts[index]
  update((d) => {
    d.posts.splice(index, 1)
    if (savedIndex >= 0) d.saved.splice(savedIndex, 1)
  })
  toast(message, (d) => {
    d.posts.splice(index, 0, job)
    putBack(d.saved, savedIndex, id)
  })
}

export function toggleHidden(id) {
  update((d) => {
    const job = findJob(d, id)
    job.hidden = !job.hidden
  })
  toast(findJob(getData(), id).hidden ? 'Job hidden from job seekers.' : 'Job is live again.')
}

/** Saves a new opening, or changes one when `id` is given. */
export function saveJob(job, id) {
  update((d) => {
    if (!id) return d.posts.unshift({ ...job, id: 'p' + Date.now(), at: Date.now() })
    Object.assign(findJob(d, id), job)
    d.asks.filter((a) => a.job === id).forEach((a) => (a.skills = a.skills.filter((s) => job.skills.includes(s))))
  })
}

export function addApplication(job, details, id) {
  const { title, company, name, city, exp, role, email } = job
  update((d) =>
    d.asks.unshift({ id, ref: nextRef(d), me: true, job: job.id, copy: { title, company, name, city, exp, role, email }, ...details, status: 0, at: Date.now() }),
  )
}

export function removeApplication(id, message) {
  const index = getData().asks.findIndex((a) => a.id === id)
  const application = getData().asks[index]
  update((d) => d.asks.splice(index, 1))
  toast(message, (d) => d.asks.splice(index, 0, application))
}

/** Moves an application to another status and remembers when each status was reached. */
export function setStatus(id, status) {
  update((d) => {
    const a = d.asks.find((x) => x.id === id)
    if (a.status === status) return
    const times = { ...a.times }
    if (status < 0) a.stopped = Math.max(0, a.status)
    else for (const k in times) if (+k < 0 || +k >= status) delete times[k]
    times[status] = Date.now()
    a.times = times
    a.status = status
  })
}

/** Accept, decline or move an applicant from My openings. */
export function decideApplicant(id, status) {
  setStatus(id, status)
  mark('opened', id, true)
}

export async function shareJob(job) {
  const text = `${job.title} at ${job.company}, ${job.city}. ${pay(job)}`
  const url = location.href.split('#')[0] + '#job-' + job.id
  if (navigator.share) return navigator.share({ title: job.title, text, url }).catch(() => {})
  try {
    await navigator.clipboard.writeText(`${text} ${url}`)
    toast('Job details copied. Paste them anywhere to share.')
  } catch {
    toast('Could not copy the job details.')
  }
}
