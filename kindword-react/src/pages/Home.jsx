import hero from '../assets/hero.webp'
import { Icon } from '../components/Icon'
import { JobCard } from '../components/JobParts'
import { Figure, Options } from '../components/Small'
import { useData } from '../lib/data'
import { FIELDS, citiesOf, liveJobs, newestFirst, openJobs, referralsLeft } from '../lib/jobs'
import { go } from '../lib/router'
import { NO_FILTERS, setUi, useUi } from '../lib/ui'
import HowItWorks from './HowItWorks'
import Questions from './Questions'

/* Button label and the field it shows */
const CATEGORIES = [
  ['All jobs', ''],
  ['Technology', FIELDS[1]],
  ['Finance', FIELDS[0]],
  ['Design', FIELDS[2]],
  ['Sales & marketing', FIELDS[3]],
  ['Education', FIELDS[4]],
  ['HR', FIELDS[5]],
  ['Operations', FIELDS[6]],
]

export default function Home() {
  const data = useData()
  const ui = useUi()
  const live = liveJobs(data)
  const open = openJobs(data)
  const hasField = (field) => open.some((j) => j.field === field)
  const category = hasField(ui.category) ? ui.category : ''
  const latest = open.filter((j) => !category || j.field === category).sort(newestFirst).slice(0, 6)

  const search = (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setUi((s) => ({ filters: { ...NO_FILTERS, sort: s.filters.sort, q: form.get('q'), city: form.get('city') } }))
    go('jobs')
  }
  return (
    <>
      <div data-view="home">
        <section className="band hero">
          <div>
            <h1>Your next job,<br />with a <em>referral.</em></h1>
            <p>Discover openings shared by employees and ask for a referral directly from the people who work there.</p>
            <form className="find" id="heroForm" onSubmit={search}>
              <Icon name="search" />
              <input id="heroQ" name="q" type="search" aria-label="Job title, skill or company" placeholder="Role, company or skill" />
              <label>
                <Icon name="pin" />
                <select id="place" name="city" aria-label="Location"><Options first="All locations" list={citiesOf(live)} /></select>
              </label>
              <button className="btn">Search</button>
            </form>
          </div>
          <img className="art" src={hero} alt="Two professionals discussing a job opportunity" />
        </section>
        {open.length > 0 && (
          <section className="band openings">
            <div className="sums" id="homeSums">
              <Figure icon="bag" label="Open jobs" value={live.length} />
              <Figure icon="building" label="Companies" value={new Set(live.map((j) => j.company.trim().toLowerCase())).size} />
              <Figure icon="people" label="Referrals" value={live.reduce((n, j) => n + referralsLeft(data, j), 0)} />
            </div>
            <div className="head">
              <h2>Latest openings</h2>
              <a href="#jobs" id="allJobs" onClick={() => setUi((s) => ({ filters: { ...NO_FILTERS, sort: s.filters.sort } }))}>View all jobs <span>→</span></a>
            </div>
            <div className="fields" id="fields">
              {CATEGORIES.filter(([, field]) => !field || hasField(field)).map(([label, field]) => (
                <button key={label} data-cat={FIELDS.indexOf(field)} aria-pressed={category === field} onClick={() => setUi({ category: field })}>{label}</button>
              ))}
            </div>
            <div className="list cards" id="latest">{latest.map((job) => <JobCard key={job.id} job={job} />)}</div>
          </section>
        )}
      </div>
      <HowItWorks level={2} />
      <Questions level={2} />
    </>
  )
}
