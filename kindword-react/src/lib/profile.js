import { doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from '@firebase/firestore'
import { db } from '../firebase'
import { getAccount, onAccount } from './account'
import { createStore } from './createStore'
import { addResume, readResume, removeResume } from './resume'

/* What people write about themselves, in profiles/{uid}. Only they can read it. */
export const MAX_PROFILE_SKILLS = 12
const EMPTY = { name: '', title: '', city: '', skills: [], work: '', place: '', course: '', subject: '', file: '' }

const store = createStore({ ready: false, failed: false, profile: EMPTY })
export const useProfile = store.use

const profileRef = (uid) => doc(db, 'profiles', uid)
const myUid = () => getAccount().user.uid

let current = null
let stop = () => {}
onAccount(() => {
  const { user } = getAccount()
  if ((user?.uid ?? null) === current) return
  current = user?.uid ?? null
  stop()
  stop = () => {}
  // Google already told us the name. People can change it.
  const start = { ...EMPTY, name: user?.name || '' }
  store.set({ ready: false, failed: false, profile: start })
  if (!user) return
  stop = onSnapshot(
    profileRef(user.uid),
    (d) => store.set({ ready: true, failed: d.metadata.fromCache && !d.exists(), profile: { ...start, ...d.data() } }),
    (error) => {
      console.error('Could not read profile:', error.code)
      store.set({ ready: true, failed: true, profile: start })
    },
  )
})

/** Firestore waits quietly when there is no connection, so give up waiting after a while. */
const inTime = (promise) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 20000))])

/** Changes only the given details. Throws when they could not be saved. */
export const saveProfile = (changes) => inTime(setDoc(profileRef(myUid()), { ...changes, at: serverTimestamp() }, { merge: true }))

/** Saves a résumé PDF in place of the old one. Without a file, removes it. */
export async function saveProfileResume(file) {
  const uid = myUid()
  const batch = writeBatch(db)
  batch.set(profileRef(uid), { file: file ? file.name.slice(-200) : '', at: serverTimestamp() }, { merge: true })
  removeResume(batch, uid, 'profiles')
  if (file) await addResume(batch, uid, file, 'profiles')
  await inTime(batch.commit())
}

/** The saved résumé as a file for the apply form, or null. */
export async function profileResume(name) {
  const pdf = await readResume(myUid(), 'profiles')
  return pdf && new File([pdf], name, { type: 'application/pdf' })
}
