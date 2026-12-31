import { Bytes, collection, doc, getDocs } from '@firebase/firestore'
import { db } from '../firebase'
import { canOpenInApp, openInApp } from './app'
import { getData } from './data'
import { toast } from './ui'

/* A résumé PDF is kept in the database next to its application, in pieces, because one record holds 1 MB at most. */
const PIECE = 900000
export const PIECES = ['0', '1', '2', '3', '4', '5']

const pieceRef = (id, n) => doc(db, 'applications', id, 'resume', n)

/** Adds the file to a batch of changes, so it is saved together with the application. */
export async function addResume(batch, id, file) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  for (let i = 0; i * PIECE < bytes.length; i++) batch.set(pieceRef(id, PIECES[i]), { data: Bytes.fromUint8Array(bytes.slice(i * PIECE, (i + 1) * PIECE)) })
}
export const removeResume = (batch, id) => PIECES.forEach((n) => batch.delete(pieceRef(id, n)))

/** The PDF, or null when there is none. */
export async function readResume(id) {
  const pieces = await getDocs(collection(db, 'applications', id, 'resume'))
  return pieces.empty ? null : new Blob(pieces.docs.map((d) => d.data().data.toUint8Array()), { type: 'application/pdf' })
}

export async function openResume(id) {
  const inApp = canOpenInApp()
  const tab = inApp ? null : window.open('', '_blank') // opened now, because browsers block it after waiting
  try {
    const file = await readResume(id)
    if (!file) throw new Error('missing')
    if (inApp) return await openInApp(file, getData().asks.find((a) => a.id === id)?.file || 'resume.pdf')
    const url = URL.createObjectURL(file)
    if (tab) tab.location = url
    else location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    tab?.close()
    toast('Could not open the résumé. Check your connection and try again.')
  }
}
