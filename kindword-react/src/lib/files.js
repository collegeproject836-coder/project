import { getData } from './data'
import { toast } from './ui'

/* Résumé files are kept in this browser's IndexedDB, under the application's id. */
function withFiles(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('kindword-files', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('cv')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('cv', mode)
      const request = run(tx.objectStore('cv'))
      tx.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      tx.onabort = tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}

export const saveResume = (id, file) => withFiles('readwrite', (store) => store.put(file, id))
export const readResume = (id) => withFiles('readonly', (store) => store.get(id))

export async function openResume(id) {
  try {
    const file = await readResume(id)
    if (!file) throw new Error('missing')
    const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }))
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    toast('This résumé file is no longer in this browser.')
  }
}

/** Deletes files whose application is gone. Runs once, when the site opens. */
export function clearOldResumes() {
  withFiles('readwrite', (store) => {
    const keys = store.getAllKeys()
    keys.onsuccess = () => keys.result.forEach((key) => getData().asks.some((a) => a.id === key) || store.delete(key))
    return keys
  }).catch(() => {})
}
