import { collection, doc, getDoc, onSnapshot, query, updateDoc, where } from '@firebase/firestore'
import { db } from '../firebase'
import { getAccount, onAccount } from './account'
import { createStore } from './createStore'
import { setUi } from './ui'

/*
  Jobs and applications come live from Firestore. Saved and rejected jobs are personal lists
  kept in this browser. Every page reads them together:

  posts     openings this person can see, newest first
  asks      applications this person can see: their own, those for their openings, or all for an admin
  saved     ids of saved openings
  rejected  ids of rejected openings
  ready     false until the first answer from the database
  offline   true when the database could not be reached
*/

/* ---------- lists kept in this browser ---------- */

const KEY = 'kindword-lists'

function readLists() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY))
    return { saved: Array.isArray(o?.saved) ? o.saved : [], rejected: Array.isArray(o?.rejected) ? o.rejected : [] }
  } catch {
    return { saved: [], rejected: [] }
  }
}
let lists = readLists()

/** Changes the saved and rejected lists: update((draft) => { draft.saved.push(id) }) */
export function update(change) {
  const draft = structuredClone(lists)
  change(draft)
  lists = draft
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    setUi({ storageBlocked: true })
  }
  combine()
}
addEventListener('storage', (e) => {
  if (e.key !== KEY && e.key !== null) return
  lists = readLists()
  combine()
})

/* ---------- live data ---------- */

const jobs = collection(db, 'jobs')
const applications = collection(db, 'applications')

let parts = {} // the latest answer of each question below
let contacts = {} // job id: { email, hr }
let offline = false
let stops = []

const store = createStore({ ready: false, offline: false, posts: [], asks: [], ...lists })
export const useData = store.use
export const getData = store.get
export const onData = store.subscribe

const time = (value) => value?.toMillis?.() ?? Date.now()

/** A short number people can quote, always the same for one application. */
function reference(id) {
  let n = 7
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 900000
  return 100000 + n
}

const toJob = (d) => {
  const data = d.data({ serverTimestamps: 'estimate' })
  return { ...data, id: d.id, at: time(data.at) }
}
const toApplication = (d) => {
  const { mail, jobId, title, company, at, ...rest } = d.data({ serverTimestamps: 'estimate' })
  return {
    ...rest,
    ...mail,
    mail,
    id: d.id,
    job: jobId,
    at: time(at),
    ref: reference(d.id),
    me: rest.uid === getAccount().user?.uid,
    copy: { id: jobId, title, company, city: '', name: 'the referrer', role: '' }, // used if the opening is removed
  }
}

const newest = (a, b) => b.at - a.at
const together = (...groups) => [...new Map(groups.flatMap((g) => g || []).map((x) => [x.id, x])).values()].sort(newest)

/** Puts everything together for the pages. */
function combine() {
  const { user, isAdmin } = getAccount()
  const posts = together(parts.live, parts.own, parts.everyJob).map((j) => ({ ...j, ...contacts[j.id], mine: j.owner === user?.uid }))
  const byId = new Map(posts.map((j) => [j.id, j]))
  const asks = together(parts.sent, parts.received, parts.everyApplication).map((a) => {
    const job = byId.get(a.job)
    return job ? { ...a, skills: a.skills.filter((s) => job.skills.includes(s)) } : a
  })
  const ready = !!(parts.live && (!user || (parts.own && parts.sent && parts.received)) && (!isAdmin || (parts.everyJob && parts.everyApplication)))
  store.set({ ready, offline: offline && !ready, posts, asks, saved: lists.saved.filter((id) => byId.has(id)), rejected: lists.rejected })

  // Emails are kept apart from the public job, and only looked up for the jobs that need them.
  if (user) posts.filter((j) => j.mine || isAdmin || asks.some((a) => a.me && a.job === j.id)).forEach((j) => loadContact(j.id))
  if (ready) correctTaken()
}

function listen(name, question, convert) {
  const got = (snapshot) => {
    if (snapshot.metadata.fromCache && !parts[name]) {
      // Not an answer from the database yet.
      if (name === 'live' && snapshot.empty) {
        offline = true
        combine()
      }
      return
    }
    parts[name] = snapshot.docs.map(convert)
    combine()
  }
  const failed = (error) => {
    console.error(`Could not read ${name}:`, error.code)
    if (name === 'live') offline = true
    else parts[name] = []
    combine()
  }
  stops.push(onSnapshot(question, { includeMetadataChanges: true }, got, failed))
}

listen('live', query(jobs, where('hidden', '==', false)), toJob)
stops = [] // public jobs stay on whoever is logged in

let current = null
let watchingAll = false
onAccount(() => {
  const { user, isAdmin } = getAccount()
  if (user?.uid !== current) {
    stops.forEach((stop) => stop())
    stops = []
    parts = { live: parts.live }
    contacts = {}
    watchingAll = false
    current = user?.uid ?? null
    if (user) {
      listen('own', query(jobs, where('owner', '==', user.uid)), toJob)
      listen('sent', query(applications, where('uid', '==', user.uid)), toApplication)
      listen('received', query(applications, where('jobOwner', '==', user.uid)), toApplication)
    }
  }
  if (isAdmin && !watchingAll) {
    watchingAll = true
    listen('everyJob', jobs, toJob)
    listen('everyApplication', applications, toApplication)
  }
  combine()
})

/* ---------- emails of a job ---------- */

export const setContact = (id, contact) => {
  contacts = { ...contacts, [id]: { ...contact, contactReady: true } }
  combine()
}
/** Looks up the referrer and hiring team emails. Only works when logged in. */
export function loadContact(id) {
  if (contacts[id] || !getAccount().user) return
  contacts = { ...contacts, [id]: {} }
  const { uid } = getAccount().user
  getDoc(doc(db, 'jobs', id, 'private', 'contact')).then(
    (d) => getAccount().user?.uid === uid && setContact(id, d.data() || { email: '', hr: '' }),
    () =>
      setTimeout(() => {
        const { [id]: contact, ...others } = contacts
        if (!contact?.contactReady) contacts = others // allows another try
      }, 5000),
  )
}

/* ---------- referrals used ---------- */

/** How many people have been accepted for a job. */
export const acceptedFor = (asks, id) => asks.filter((a) => a.job === id && a.status > 0).length

// When someone accepted withdraws, the poster's browser gives that referral back.
let check
function correctTaken() {
  clearTimeout(check)
  check = setTimeout(() => {
    const { ready, posts, asks } = store.get()
    if (!ready) return
    for (const j of posts) {
      const accepted = acceptedFor(asks, j.id)
      if (j.mine && j.taken !== accepted) updateDoc(doc(db, 'jobs', j.id), { taken: accepted }).catch(() => {})
    }
  }, 3000)
}
