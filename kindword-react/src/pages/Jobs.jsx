import { useEffect, useRef } from 'react'
import { Icon } from '../components/Icon'
import { JobActions, JobDetails, JobMeta } from '../components/JobParts'
import { Mark, Options } from '../components/Small'
import { useData } from '../lib/data'
import { FIELDS, citiesOf, findJob, isRejected, liveJobs, newestFirst } from '../lib/jobs'
import { NO_FILTERS, afterRender, setFilters, setUi, useUi } from '../lib/ui'

const EXPERIENCE = [['0', 'Fresher'], ['1', '1 year'], ...['2', '3', '4', '5', '8', '10'].map((n) => [n, `${n} years`])]
const SALARIES = ['5', '10', '15', '20']

function search(jobs, filters, city) {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean)
  return jobs
    .filter((j) => {
      const text = [j.title, j.company, j.city, j.field, ...j.skills, j.exp ? '' : 'fresher'].join(' ').toLowerCase()
      return (
        words.every((w) => text.includes(w)) &&
        (!city || j.city === city) &&
        (!filters.field || j.field === filters.field) &&
        (filters.exp === '' || j.exp <= +filters.exp) &&
        j.hi >= +filters.minPay
      )
    })
    .sort(filters.sort === 'pay' ? (a, b) => b.hi - a.hi : newestFirst)
}

function EmptyBox() {
  return (
    <svg width="156" viewBox="0 0 210 176" aria-hidden="true">
      <ellipse cx="102" cy="160" rx="99" ry="9" fill="#d7edff" />
      <g fill="#e4f2ff" stroke="#0d3bb1" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 78L96 31Q102 26 108 31L174 78V148Q174 157 165 157H39Q30 157 30 148Z" />
        <rect x="48" y="45" width="108" height="94" rx="6" fill="white" />
        <path d="M68 65H136M68 78H136M68 91H104" stroke="#a9d6ff" strokeWidth="5" />
        <path d="M30 78L102 130 174 78V148Q174 157 165 157H39Q30 157 30 148Z" />
        <path d="M33 154L89 120 98 127Q102 130 106 127L115 120 171 154" fill="#bcdfff" />
        <path d="M166 23L174 7M181 31L195 20M186 46L203 44" stroke="#ffbf12" strokeWidth="6" />
      </g>
    </svg>
  )
}

export default function Jobs() {
  const data = useData()
  const { filters, ...ui } = useUi()
  const input = useRef(), title = useRef(), nothing = useRef(), panel = useRef()

  const live = liveJobs(data)
  const cities = citiesOf(live)
  const city = cities.includes(filters.city) ? filters.city : ''
  const rejectedCount = live.filter((j) => isRejected(data, j.id)).length
  const showRejected = ui.showRejected && rejectedCount > 0
  const results = search(live.filter((j) => isRejected(data, j.id) === showRejected), filters, city)
  const filtered = !!(filters.q.trim() || city || filters.exp || filters.field || filters.minPay)
  const allRejected = !filtered && !showRejected && rejectedCount > 0
  const picked = results.find((j) => j.id === ui.picked) || results[0]

  // Forget "show rejected" once there are none left, so it does not come back by itself.
  useEffect(() => {
    if (!rejectedCount) setUi({ showRejected: false })
  }, [rejectedCount])

  const focusResult = () => afterRender(() => (title.current || nothing.current)?.focus({ preventScroll: true }))
  const submit = (e) => {
    e.preventDefault()
    focusResult()
    afterRender(() => (title.current || nothing.current)?.scrollIntoView({ block: 'nearest' }))
  }
  const reset = () => {
    setUi({ filters: NO_FILTERS })
    input.current.focus()
  }
  // On wide screens a job opens beside the list. On phones the link opens its page.
  const pick = (e, id) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !matchMedia('(min-width:901px)').matches) return
    e.preventDefault()
    setUi({ picked: id })
    panel.current.scrollTop = 0
  }
  const change = (name) => (e) => setFilters({ [name]: e.target.value })

  return (
    <section data-view="jobs">
      <div className="desk">
        <div className="cap">
          <h1>Find jobs</h1>
          <p>Every opening is shared by someone who works there.</p>
          <form id="finder" role="search" onSubmit={submit}>
            <Icon name="search" />
            <input id="q" ref={input} type="search" enterKeyHint="search" placeholder="Search roles, companies or skills" aria-label="Search jobs" value={filters.q} onChange={change('q')} />
          </form>
        </div>
        <div className="resultHead">
          {results.length > 0 && <h2 id="count" ref={title} role="status" tabIndex={-1}>{results.length}{showRejected && ' rejected'} {results.length === 1 ? 'opening' : 'openings'}</h2>}
          {rejectedCount > 0 && (
            <button id="rejToggle" type="button" onClick={() => setUi({ showRejected: !showRejected })}>
              {showRejected ? 'Back to openings' : `Show rejected jobs (${rejectedCount})`}
            </button>
          )}
          {live.length > 0 && (
            <div id="filtersRow">
              {filtered && <button id="resetJobs" onClick={reset}>Clear all</button>}
              <select id="field" aria-label="Job category" value={filters.field} onChange={change('field')}><Options first="All categories" list={FIELDS} /></select>
              <select id="city" aria-label="Location" value={city} onChange={change('city')}><Options first="All locations" list={cities} /></select>
              <select id="exp" aria-label="Your experience" value={filters.exp} onChange={change('exp')}>
                <option value="">Experience</option>
                {EXPERIENCE.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select id="minPay" aria-label="Target salary" value={filters.minPay} onChange={change('minPay')}>
                <option value="">Salary</option>
                {SALARIES.map((n) => <option key={n} value={n}>₹{n} LPA+</option>)}
              </select>
              {results.length > 1 && (
                <label id="sortWrap">
                  <span>Sort by</span>{' '}
                  <select id="sort" aria-label="Sort jobs" value={filters.sort} onChange={change('sort')}><option value="new">Newest</option><option value="pay">Highest pay</option></select>
                </label>
              )}
            </div>
          )}
        </div>
        {picked ? (
          <div className="split" id="split">
            <div id="results">
              {results.map((job) => (
                <article key={job.id} className={`job pick${job === picked ? ' on' : ''}`}>
                  <div className="top">
                    <Mark name={job.company} />
                    <div>
                      <h3><a href={`#job-${job.id}`} aria-current={job === picked ? 'true' : undefined} onClick={(e) => pick(e, job.id)}>{job.title}</a></h3>
                      <p className="soft">{job.company}</p>
                    </div>
                  </div>
                  <JobMeta job={job} />
                </article>
              ))}
            </div>
            <div id="jobPanel" ref={panel} className="jd" role="region" aria-label="Job details" tabIndex={-1}>
              <JobDetails job={findJob(data, picked.id)} heading="h2" />
              <JobActions job={picked} onReject={focusResult} />
            </div>
          </div>
        ) : (
          <div id="vacant" ref={nothing} role="status" tabIndex={-1}>
            <EmptyBox />
            {live.length ? (
              <div id="noMatch">
                <h2>{allRejected ? 'No openings left to review' : 'No matching jobs'}</h2>
                <p>{allRejected ? 'You rejected every opening. You can still look at them and restore any you want back.' : 'Try a different keyword or broaden your filters.'}</p>
                {filtered && <button className="btn" id="clear" onClick={reset}>Clear search and filters</button>}
              </div>
            ) : (
              <div id="firstJob">
                <h2>No openings yet</h2>
                <p>{filters.q.trim() ? 'There are no jobs to search yet. Post an opening to get started.' : 'New jobs will appear here when you post them.'}</p>
                <a href="#refer" className="btn">Post the first job <span aria-hidden="true">→</span></a>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
