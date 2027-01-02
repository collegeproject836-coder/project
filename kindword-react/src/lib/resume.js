import { Bytes, collection, doc, getDocs } from '@firebase/firestore'
import { db } from '../firebase'
import { canOpenInApp, openInApp } from './app'
import { getData } from './data'
import { toast } from './ui'

/* A résumé PDF is kept in the database next to its application, or next to a person's profile, in pieces, because one record holds 1 MB at most. */
const PIECE = 900000
export const PIECES = ['0', '1', '2', '3', '4', '5']

/** What is wrong with a chosen file, or nothing. */
export const pdfProblem = (file) =>
  !file ? '' : !/\.pdf$/i.test(file.name) && file.type !== 'application/pdf' ? 'Choose a PDF file.' : file.size > 5 * 1024 * 1024 ? 'Choose a PDF smaller than 5 MB.' : ''

const pieceRef = (of, id, n) => doc(db, of, id, 'resume', n)

/** Adds the file to a batch of changes, so it is saved together with the application or profile. */
export async function addResume(batch, id, file, of = 'applications') {
  const bytes = new Uint8Array(await file.arrayBuffer())
  for (let i = 0; i * PIECE < bytes.length; i++) batch.set(pieceRef(of, id, PIECES[i]), { data: Bytes.fromUint8Array(bytes.slice(i * PIECE, (i + 1) * PIECE)) })
}
export const removeResume = (batch, id, of = 'applications') => PIECES.forEach((n) => batch.delete(pieceRef(of, id, n)))

/** The PDF, or null when there is none. */
export async function readResume(id, of = 'applications') {
  const pieces = await getDocs(collection(db, of, id, 'resume'))
  return pieces.empty ? null : new Blob(pieces.docs.map((d) => d.data().data.toUint8Array()), { type: 'application/pdf' })
}

export async function openResume(id, of, name) {
  const inApp = canOpenInApp()
  const tab = inApp ? null : window.open('', '_blank') // opened now, because browsers block it after waiting
  try {
    const file = await readResume(id, of)
    if (!file) throw new Error('missing')
    if (inApp) return await openInApp(file, name || getData().asks.find((a) => a.id === id)?.file || 'resume.pdf')
    const url = URL.createObjectURL(file)
    if (tab) tab.location = url
    else location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    tab?.close()
    toast('Could not open the résumé. Check your connection and try again.')
  }
}
