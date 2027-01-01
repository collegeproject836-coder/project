import { useState } from 'react'
import { useData } from '../lib/data'
import { DAY, count, experience, pay } from '../lib/format'
import { FIELDS, isClosed, isOpen, myApplication, referralsLeft } from '../lib/jobs'
import { afterRender } from '../lib/ui'
import { Icon } from './Icon'
import { SaveButton } from './JobParts'

/* The person on the card: 0 laptop, 1 tablet, 2 charts. One for each field, in the order of FIELDS. */
const PEOPLE = [2, 0, 1, 1, 1, 2, 0]

const dayNumber = (time) => Math.round(new Date(time).setHours(12, 0, 0, 0) / DAY)
/** Whole days until the last day to apply. 0 is today. */
const daysLeft = (job) => dayNumber(job.until) - dayNumber(Date.now())
const isRemote = (job) => /remote|work from home|wfh/i.test(job.city)
const isClosingSoon = (job) => !!job.until && isOpen(job) && daysLeft(job) <= 7

const FILTERS = [
  ['all', 'All', () => true, ''],
  ['soon', 'Closing soon', isClosingSoon, 'None of your saved jobs close in the next 7 days.'],
  ['remote', 'Remote', isRemote, 'None of your saved jobs are remote.'],
]

/** The most useful thing to know about a saved job: [icon, text]. */
function newsOf(data, job) {
  if (myApplication(data, job.id)) return ['check', 'Applied']
  if (job.hidden) return ['clock', 'Paused']
  if (isClosed(job)) return ['clock', 'Closed']
  if (!referralsLeft(job)) return ['people', 'No referrals left']
  if (!job.until) return ['people', `${count(referralsLeft(job), 'referral')} left`]
  const days = daysLeft(job)
  return ['clock', days < 1 ? 'Closes today' : days === 1 ? 'Closes tomorrow' : `${days} days left`]
}

function SavedCard({ job }) {
  const [icon, news] = newsOf(useData(), job)
  const person = PEOPLE[FIELDS.indexOf(job.field)] ?? 0
  return (
    <article className={`savedCard look${person}`}>
      <span className="person3" aria-hidden="true" />
      <div className="savedText">
        <h2><a href={`#job-${job.id}`}>{job.title}</a></h2>
        <p>{job.company} · {job.city}</p>
        <p className="fact3"><Icon name="suitcase" /><span>{experience(job.exp)} · {pay(job)}</span></p>
        <div className="savedEnd">
          <span className="news"><Icon name={icon} />{news}</span>
          <a className="btn" href={`#job-${job.id}`} aria-label={`View ${job.title}`}>View job</a>
        </div>
      </div>
      <SaveButton job={job} canUndo />
    </article>
  )
}

export function SavedJobs({ jobs, empty }) {
  const [filter, setFilter] = useState('all')
  const [words, setWords] = useState(null) // null while the search box is closed
  const [, , test, none] = FILTERS.find(([name]) => name === filter)
  const text = (words || '').trim().toLowerCase()
  const shown = jobs.filter((j) => test(j) && (!text || [j.title, j.company, j.city, j.field, ...j.skills].join(' ').toLowerCase().includes(text)))

  const toggleSearch = () => {
    setWords(words === null ? '' : null)
    if (words === null) afterRender(() => document.getElementById('savedQ').focus())
  }
  return (
    <section data-view="activity" className="savedPage">
      <div className="savedTop">
        <h1 id="actTitle">Saved jobs</h1>
        <p role="status">{jobs.length ? `${count(jobs.length, 'job')} saved` : 'Nothing saved yet'}</p>
        {jobs.length > 0 && (
          <div className="savedPills" role="group" aria-label="Show saved jobs">
            {FILTERS.map(([name, label]) => (
              <button key={name} type="button" aria-pressed={name === filter} onClick={() => setFilter(name)}>{label}{name === 'all' && ` (${jobs.length})`}</button>
            ))}
            <button type="button" className="find3" aria-label={words === null ? 'Search saved jobs' : 'Close search'} aria-expanded={words !== null} onClick={toggleSearch}><Icon name={words === null ? 'search' : 'close'} /></button>
          </div>
        )}
        <span className="stack3" aria-hidden="true" />
      </div>
      {words !== null && jobs.length > 0 && <input id="savedQ" type="search" value={words} onChange={(e) => setWords(e.target.value)} placeholder="Search your saved jobs" aria-label="Search your saved jobs" />}
      <div id="act" className="savedList" aria-live="polite">
        {!jobs.length ? empty : shown.length ? shown.map((job) => <SavedCard key={job.id} job={job} />) : (
          <p className="savedNone">{text ? 'No saved job matches your search.' : none} <button type="button" className="quiet" onClick={() => { setFilter('all'); setWords(null) }}>Show all saved jobs</button></p>
        )}
      </div>
    </section>
  )
}
