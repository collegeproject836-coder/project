import { createStore } from './createStore'

/*
  A screen lock for the admin page. It runs in the browser, so it keeps ordinary visitors out
  but cannot protect private data. Once the site uses the online database, replace it with
  Firebase Authentication (see firestore.rules).

  Only a scrambled form of the password is kept here. To change it, run this and paste the result:
  node -e "console.log(require('crypto').pbkdf2Sync('NEW PASSWORD','kindword-admin',600000,32,'sha256').toString('hex'))"
*/
const PASSWORD_HASH = '7072b2d602b78e517a880ebd77d682781ff8f8240235e3540d487fe2be5a9628'
const KEY = 'kindword-admin'

const read = () => {
  try {
    return sessionStorage.getItem(KEY) === PASSWORD_HASH
  } catch {
    return false
  }
}
const store = createStore(read())
export const useIsAdmin = store.use

async function scramble(password) {
  const bytes = (text) => new TextEncoder().encode(text)
  const key = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('kindword-admin'), iterations: 600000 }, key, 256)
  return Array.from(new Uint8Array(bits), (n) => n.toString(16).padStart(2, '0')).join('')
}

/** Returns true when the password is right. The login lasts until the tab is closed. */
export async function logIn(password) {
  if ((await scramble(password)) !== PASSWORD_HASH) return false
  try {
    sessionStorage.setItem(KEY, PASSWORD_HASH)
  } catch {
    // Storage is blocked, so the login lasts until the page is refreshed.
  }
  store.set(true)
  return true
}

export function logOut() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was stored.
  }
  store.set(false)
}
