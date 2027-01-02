import { useSyncExternalStore } from 'react'

/* Pages use # links, so the built site works on any host without extra settings. */
const subscribe = (listener) => {
  addEventListener('hashchange', listener)
  return () => removeEventListener('hashchange', listener)
}
const current = () => location.hash.slice(1)

export const go = (page) => {
  location.hash = page
}

export function parse(address) {
  const hash = address || 'home'
  const [, kind, id] = hash.match(/^(job|apply|edit|application)-(\w+)$/) || []
  if (kind) return { hash, id, kind, page: kind === 'edit' ? 'refer' : kind === 'application' ? 'application' : 'job' }
  if (hash.startsWith('activity')) return { hash, page: 'activity', tab: { 'activity-mine': 'mine', 'activity-saved': 'saved' }[hash] || 'sent' }
  if (/^admin(-|$)/.test(hash)) return { hash, page: 'admin', tab: { 'admin-jobs': 'jobs', 'admin-applications': 'applications' }[hash] || '' }
  if (hash === 'profile') return { hash: 'account', page: 'account' }
  return { hash, page: ['jobs', 'refer', 'how', 'questions', 'privacy', 'account'].includes(hash) ? hash : 'home' }
}

export const useAddress = () => useSyncExternalStore(subscribe, current)
export const useRoute = () => parse(useAddress())

/** The main menu entry that a page belongs to. */
export const menuPage = (route) => ({ job: 'jobs', application: 'activity' })[route.page] || route.page

/** For links to the page you are already on: go to the top instead of doing nothing. */
export const toTopIfHere = (e, smooth) => {
  const link = e.target.closest('a')
  if (!link || link.hash !== location.hash) return
  e.preventDefault()
  scrollTo({ top: 0, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
}
