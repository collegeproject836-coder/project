export const DAY = 864e5

/** "Today", "Yesterday" or "5 days ago" */
export const ago = (time) => {
  const days = Math.floor((Date.now() - time) / DAY)
  return days < 1 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`
}
/** "31 Dec 2026" */
export const date = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
/** "31 Dec" */
export const shortDate = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
/** "31 Dec 2026, 6:30 PM" */
export const dateTime = (time) =>
  time ? `${date(time)}, ${new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''

export const pay = (job) => `₹${job.lo}–${job.hi} LPA`
export const experience = (years) => (years ? `${years}+ year${years > 1 ? 's' : ''}` : 'Freshers welcome')
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const isHttps = (url) => /^https:\/\//.test(url || '')
export const mailto = (email) => `mailto:${encodeURIComponent(email).replace('%40', '@')}`
