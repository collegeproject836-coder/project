import { auth } from '../firebase'

/** Tells the phones of the people it concerns to look for news now (api/ping.js). Nothing depends on it: phones also look from time to time. */
export async function ping(list, id) {
  try {
    const token = await auth.currentUser.getIdToken()
    await fetch('/api/ping', { method: 'POST', keepalive: true, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ list, id }) })
  } catch {
    // No connection, or the site runs somewhere without this server.
  }
}
