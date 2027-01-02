import { auth } from '../firebase'
import { getAccount, onAccount } from './account'
import { ADMIN_APP, IN_APP } from './app'
import { createStore } from './createStore'
import { getData, onData } from './data'

/* Notifications of the Android apps. The phone itself looks for news, also when the app is closed (News.java in kindword-android). */
const phone = window.KindwordApp
/** False on the website, and in apps from before version 2.1. */
export const CAN_NOTIFY = IN_APP && typeof phone?.askNotifications === 'function'

/** 'ask' until the person chose, then 'on' or 'off' */
const store = createStore(CAN_NOTIFY ? phone.notifications() : 'off')
export const useNews = store.use
export const allowNews = () => phone.askNotifications()
export const stopNews = () => phone.stopNotifications()

if (CAN_NOTIFY) {
  window.kindwordNews = store.set

  let told = null
  onAccount(() => {
    const { ready, user, isAdmin } = getAccount()
    // Without a connection an admin cannot be recognised, so then nothing changes.
    if (!ready || (ADMIN_APP && user && !isAdmin)) return
    const { apiKey: key, projectId: project } = auth.app.options
    const account = user ? JSON.stringify({ uid: user.uid, token: auth.currentUser.refreshToken, key, project, admin: ADMIN_APP }) : ''
    if (account !== told) phone.watchNews((told = account))
  })

  // While the app is open the database tells us about changes at once.
  let last = ''
  let soon
  onData(() => {
    const { ready, asks, posts } = getData()
    const now = asks.map((a) => a.id + a.status).join() + posts.length
    if (!ready || now === last) return
    last = now
    clearTimeout(soon)
    soon = setTimeout(() => phone.checkNews(), 1000)
  })
}
