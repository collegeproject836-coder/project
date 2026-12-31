import { DAY } from './format'

export const FIELDS = ['Accounts and finance', 'Technology', 'Design', 'Sales and marketing', 'Education', 'People and HR', 'Operations']
export const STAGES = ['Submitted', 'Accepted', 'In review', 'Interview', 'Offer']
export const CLOSED = 'Not taken forward'
/** [status, label] for every status, in order. */
export const STATUSES = [...STAGES.map((label, i) => [i, label]), [-1, CLOSED]]

export const findJob = (data, id) => data.posts.find((j) => j.id === id)
export const liveJobs = (data) => data.posts.filter((j) => !j.hidden)
export const isRejected = (data, id) => data.rejected.includes(id)
export const openJobs = (data) => liveJobs(data).filter((j) => !isRejected(data, j.id))
export const applicationsFor = (data, id) => data.asks.filter((a) => a.job === id)
export const myApplication = (data, id) => data.asks.find((a) => a.job === id && a.me)
export const myApplications = (data) => data.asks.filter((a) => a.me)

/** The opening an application was for, or the copy kept with it if the opening was removed. */
export const jobOf = (data, a) => findJob(data, a.job) || a.copy || { title: 'Removed job', company: '', name: '' }

/** Referrals still available. An opening that was removed keeps its full number. */
export const referralsLeft = (data, job) =>
  Math.max(0, job.slots - (findJob(data, job.id) ? applicationsFor(data, job.id).filter((a) => a.status > 0).length : 0))

export const citiesOf = (jobs) => [...new Set(jobs.map((j) => j.city))].sort()
export const newestFirst = (a, b) => b.at - a.at

/** Applications per day for the last 7 days, oldest first. */
export const lastWeek = (asks) => [6, 5, 4, 3, 2, 1, 0].map((d) => asks.filter((a) => Math.floor((Date.now() - a.at) / DAY) === d).length)
