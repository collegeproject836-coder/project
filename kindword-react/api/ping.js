import { sign } from 'node:crypto'

/*
  Runs on Vercel. The website calls it after posting a job, applying, or changing an application, and it tells the phones
  of the people it concerns to look for news. The signal has no details: each phone asks Firestore itself, with its own login.

  Needs FIREBASE_SERVICE_ACCOUNT in the Vercel settings: the text of the service account file of the Firebase project.
*/
const DATABASE = process.env.KINDWORD_DATABASE || 'https://firestore.googleapis.com/v1' // another one for tests
const RECENT = 10 * 60 * 1000

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')

let access = { until: 0 }
async function accessToken(account) {
  if (Date.now() < access.until) return access.token
  const now = Math.floor(Date.now() / 1000)
  const text = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`
  const assertion = `${text}.${sign('RSA-SHA256', Buffer.from(text), account.private_key).toString('base64url')}`
  const answer = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) })
  if (!answer.ok) throw new Error('The service account was refused.')
  const { access_token } = await answer.json()
  access = { token: access_token, until: Date.now() + 50 * 60 * 1000 }
  return access_token
}

/** Who has to look for news. */
function groupsFor(list, { fields }, me) {
  const text = (name) => fields[name]?.stringValue || ''
  if (list === 'jobs') return text('owner') === me ? ['admins'] : []
  const applied = text('uid') === me
  return [...new Set([...(applied ? ['admins'] : []), ...[text('uid'), text('jobOwner')].filter((uid) => uid && uid !== me).map((uid) => `person-${uid}`)])]
}

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'POST only' })
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return response.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT is not set' })
  const login = String(request.headers.authorization || '').match(/^Bearer ([\w-]+\.([\w-]+)\.[\w-]*)$/)
  const { list, id } = request.body || {}
  if (!login || !['jobs', 'applications'].includes(list) || !/^\w{1,200}$/.test(id)) return response.status(400).json({ error: 'Not understood' })
  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    // Read with the login of the person who asks, so the security rules decide, and a false login is refused.
    const answer = await fetch(`${DATABASE}/projects/${account.project_id}/databases/(default)/documents/${list}/${id}`, { headers: { Authorization: `Bearer ${login[1]}` } })
    if (!answer.ok) return response.status(403).json({ error: 'Not allowed' })
    const record = await answer.json()
    const me = JSON.parse(Buffer.from(login[2], 'base64url')).sub
    const groups = Date.now() - Date.parse(record.updateTime) < RECENT ? groupsFor(list, record, me) : []
    if (!groups.length) return response.status(200).json({ sent: 0 })

    const token = await accessToken(account)
    // One message for each group. A single message for several groups can arrive much later.
    await Promise.all(groups.map(async (topic) => {
      const sent = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { topic, data: { check: '1' }, android: { priority: 'HIGH', ttl: '86400s', collapse_key: 'news' } } }),
      })
      if (!sent.ok) throw new Error(`Messaging answered ${sent.status}`)
    }))
    return response.status(200).json({ sent: groups.length })
  } catch (error) {
    console.error(error.message)
    return response.status(500).json({ error: 'Could not send' })
  }
}
