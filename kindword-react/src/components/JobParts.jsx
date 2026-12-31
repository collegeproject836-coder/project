import { rejectJob, restoreJob, shareJob, toggleSaved } from '../lib/actions'
import { useData } from '../lib/data'
import { ago, count, experience, pay } from '../lib/format'
import { isRejected, myApplication, referralsLeft } from '../lib/jobs'
import { Icon } from './Icon'
import { Mark, Skills } from './Small'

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

/** Everything about one opening. */
export function JobDetails({ job, heading: Heading }) {
  const left = referralsLeft(job)
  return (
    <>
      <div className="dTop">
        <Mark name={job.company} />
        <div>
          <Heading>{job.title}</Heading>
          <p>{job.company}</p>
          <div className="meta">
            <span><Icon name="pin" />{job.city}</span>
            <span><Icon name="bag" />{pay(job)}</span>
            <span>{experience(job.exp)}</span>
            <span>{job.field}</span>
          </div>
        </div>
        <div className="tools2">
          <SaveButton job={job} />
          <button className="btn line" data-share={job.id} aria-label={`Share ${job.title}`} onClick={() => shareJob(job)}><Icon name="share" /></button>
        </div>
      </div>
      <h3>Skills</h3>
      <Skills list={job.skills} />
      <h3>Job description</h3>
      <p className="about">{job.about}</p>
      <hr />
      <h3>Employee referral</h3>
      <div className="refBy">
        <Mark name={job.name} />
        <div><b>{job.name}</b><p>{job.role} at {job.company}</p><small>Shared this opening {ago(job.at).toLowerCase()}</small></div>
      </div>
      <div className="remain"><Icon name="people" /><span><b>{left}</b> {left === 1 ? 'referral' : 'referrals'} remaining for this job</span></div>
    </>
  )
}
