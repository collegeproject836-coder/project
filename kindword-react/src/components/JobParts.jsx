import { useEffect, useRef, useState } from 'react'
import { rejectJob, restoreJob, shareJob, toggleSaved } from '../lib/actions'
import { useData } from '../lib/data'
import { ago, count, date, experience, pay } from '../lib/format'
import { isClosed, isRejected, myApplication, referralsLeft } from '../lib/jobs'
import { Icon } from './Icon'
import { Mark, Skills, toneOf } from './Small'

export function SaveButton({ job, canUndo }) {
  const saved = useData().saved.includes(job.id)
  return (
    <button className="btn line save bookmark" data-save={job.id} aria-pressed={saved} aria-label={`Save ${job.title}`} onClick={() => toggleSaved(job.id, canUndo)}>
      <Icon name="bookmark" />
    </button>
  )
}

/** Apply and Reject, or whatever is possible for this opening now. */
export function JobActions({ job, onReject }) {
  const data = useData()
  const { id, title } = job
  const mine = myApplication(data, id)
  const reject = () => {
    rejectJob(id)
    onReject?.()
  }

  if (job.mine) return <div className="row decide"><a className="btn line" href="#activity-mine">Your opening. See who applied</a></div>
  if (mine) return <div className="row decide"><a className="btn line" href={`#application-${mine.id}`}>Applied. View application</a></div>
  if (isClosed(job)) return <div className="row decide"><button className="btn line" disabled>Applications closed</button></div>
  if (job.hidden) return <div className="row decide"><button className="btn line" disabled>Not taking applications</button></div>
  if (isRejected(data, id))
    return <div className="row decide"><button className="btn line" data-restore={id} aria-label={`Restore ${title}`} onClick={() => restoreJob(id)}>Restore</button></div>
  return (
    <div className="row decide">
      {referralsLeft(job) ? (
        <a className="btn" href={`#apply-${id}`} aria-label={`Apply for ${title}`}>Apply</a>
      ) : (
        <button className="btn line" disabled>No referrals left</button>
      )}
      <button className="btn line reject" data-reject={id} aria-label={`Reject ${title}`} onClick={reject}>Reject</button>
    </div>
  )
}

export function JobMeta({ job }) {
  return (
    <div className="meta">
      <span><Icon name="pin" />{job.city}</span>
      <span><Icon name="bag" />{pay(job)}</span>
      <small>{ago(job.at)}</small>
    </div>
  )
}

/** The card used on Home and Saved jobs. */
export function JobCard({ job, canUndo }) {
  return (
    <article className="job">
      <div className="top">
        <Mark name={job.company} />
        <div>
          <h3><a href={`#job-${job.id}`}>{job.title}</a></h3>
          <p className="soft">{job.company}</p>
        </div>
        <SaveButton job={job} canUndo={canUndo} />
      </div>
      <JobMeta job={job} />
      <Skills list={job.skills.slice(0, 3)} />
      <div className="by">
        <Mark name={job.name} />
        <div><b>{job.name}</b><p className="soft">{job.role}</p></div>
        <small>{count(referralsLeft(job), 'referral')} left</small>
      </div>
      <JobActions job={job} />
    </article>
  )
}

/** One part of the job details. It gets the class "seen" when it comes on the screen, which starts its animation. */
function Part({ className = '', children }) {
  const box = useRef()
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: '0px 0px -5% 0px' })
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  return <section ref={box} className={`jobPart ${className}${seen ? ' seen' : ''}`}>{children}</section>
}

function Fact({ icon, label, children }) {
  return <div><dt><Icon name={icon} />{label}</dt><dd>{children}</dd></div>
}

/** Everything about one opening. A preview has nothing to save or share yet. */
export function JobDetails({ job, heading: Heading, preview }) {
  const left = referralsLeft(job)
  return (
    // The key starts the animations again when another job is picked.
    <div className="jobSheet" key={job.id} style={{ '--t': toneOf(job.company) }}>
      <div className="dTop">
        <Mark name={job.company} />
        <div>
          <Heading>{job.title}</Heading>
          <p>{job.company}</p>
        </div>
        {!preview && <div className="tools2">
          <SaveButton job={job} />
          <button className="btn line" data-share={job.id} aria-label={`Share ${job.title}`} onClick={() => shareJob(job)}><Icon name="share" /></button>
        </div>}
      </div>
      <dl className="keyFacts">
        <Fact icon="bag" label="Salary">{pay(job)}</Fact>
        <Fact icon="trend" label="Experience">{experience(job.exp)}</Fact>
        <Fact icon="pin" label="Location">{job.city}</Fact>
        <Fact icon="suitcase" label="Category">{job.field}</Fact>
        {!!job.until && <Fact icon="calendar" label={isClosed(job) ? 'Closed on' : 'Apply by'}>{date(job.until)}</Fact>}
      </dl>
      <Part>
        <h3>Job description</h3>
        <p className="about">{job.about}</p>
      </Part>
      <Part>
        <h3>Skills</h3>
        <Skills list={job.skills} />
      </Part>
      {job.how && (
        <Part>
          <h3>How to apply</h3>
          <p className="about">{job.how}</p>
        </Part>
      )}
      <Part className="vouch">
        <h3>Who can refer you</h3>
        <div className="refBy">
          <Mark name={job.name} />
          <div><b>{job.name}</b><p>{job.role} at {job.company}</p><small>Shared this opening {ago(job.at).toLowerCase()}</small></div>
        </div>
        <div className="seats">
          {job.slots <= 10 && <span aria-hidden="true">{Array.from({ length: job.slots }, (_, n) => <i key={n} className={n < left ? 'free' : undefined} style={{ '--n': n }}><Icon name="person" /></i>)}</span>}
          <p>{left ? <><b>{left}</b> of {count(job.slots, 'referral')} left</> : 'No referrals left'}</p>
        </div>
      </Part>
    </div>
  )
}
