import { app } from '../firebase'
import { IN_APP } from './app'
import { createStore } from './createStore'

/*
  Visit statistics (Google Analytics) use cookies, so they only start after the visitor allows them.
  The choice is 'yes', 'no' or '' (not asked yet). The Android apps have no statistics.
*/
const KEY = 'kindword-cookies'
const known = (value) => (value === 'yes' || value === 'no' ? value : '')

function read() {
  try {
    return known(localStorage.getItem(KEY))
  } catch {
    return ''
  }
}

const choice = createStore(IN_APP ? 'no' : read())
export const useCookieChoice = choice.use

let analytics // the statistics, once they have been started

async function count() {
  try {
    const { initializeAnalytics, isSupported, setAnalyticsCollectionEnabled } = await import('@firebase/analytics')
    if (!(await isSupported()) || choice.get() !== 'yes') return
    analytics ||= {
      stats: initializeAnalytics(app, { config: { allow_google_signals: false, allow_ad_personalization_signals: false } }),
      setOn: setAnalyticsCollectionEnabled,
    }
    analytics.setOn(analytics.stats, true)
  } catch {
    // Some browsers block statistics, and the site must still work there.
  }
}

/** Stops counting and removes what the statistics kept in this browser. */
function forget() {
  analytics?.setOn(analytics.stats, false)
  const names = document.cookie.split('; ').map((c) => c.split('=')[0]).filter((name) => /^_ga(_|$)/.test(name))
  const host = location.hostname.split('.')
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    host.forEach((_, i) => (document.cookie = `${name}=; Max-Age=0; path=/; domain=${host.slice(i).join('.')}`))
  }
  try {
    indexedDB.deleteDatabase('firebase-installations-database')
  } catch {
    // Storage is blocked, so nothing was kept.
  }
}

function apply() {
  if (IN_APP) return
  if (choice.get() === 'yes') count()
  else forget()
}

export function chooseCookies(value) {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // Not remembered: the visitor is asked again next time.
  }
  choice.set(value)
  apply()
}

// The choice was changed in another tab.
addEventListener('storage', (e) => {
  if (IN_APP || e.key !== KEY) return
  choice.set(known(e.newValue))
  apply()
})

apply()
