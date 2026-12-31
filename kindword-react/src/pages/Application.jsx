import { useEffect, useRef } from 'react'
import { EmailBox } from '../components/EmailBox'
import { Icon } from '../components/Icon'
import { Mark, StatusBadge } from '../components/Small'
import { useData } from '../lib/data'
import { canEmail } from '../lib/email'
import { openResume } from '../lib/resume'
import { date, dateTime, experience, isHttps, mailto } from '../lib/format'
import { findJob, jobOf } from '../lib/jobs'
import { go } from '../lib/router'

/** The steps of the progress list: [state, title, text]. */
function progress(a, name) {
  const who = name[0].toUpperCase() + name.slice(1)
  const { status: n, times = {} } = a
  const reached = n < 0 ? a.stopped || 0 : n
  const steps = [['ok', 'Application submitted', dateTime(a.at)]]

  if (reached >= 2) steps.push(['ok', 'Referral confirmed', dateTime(times[2])])
  else if (n === 1) steps.push(['now', 'Referral accepted', `${who} accepted your request and will refer you next.`])
  else if (n === 0) steps.push(['now', 'Waiting for referral', `${who} has not replied to your request yet.`])

  if (reached >= 3) steps.push(['ok', 'Under review'])
  else if (n === 2) steps.push(['now', 'Under review', 'Your application is being reviewed by the hiring team.'])
  else if (n >= 0) steps.push(['', 'Under review'])

  if (reached >= 4) steps.push(['ok', 'Interview', dateTime(times[3])])
  else if (n === 3) steps.push(['now', 'Interview', 'You have reached the interview stage.'])
  else if (n >= 0) steps.push(['', 'Interview'])

  if (n < 0) steps.push(['bad', 'Not taken forward', dateTime(times[-1])])
  else if (n === 4) steps.push(['ok', 'Decision: offer', dateTime(times[4])])
  else steps.push(['', 'Decision'])
  return steps
}

function PdfIcon() {
  return (
    <svg className="pdf" viewBox="0 0 38 44" aria-hidden="true">
      <path fill="#e94b4f" d="M4 0h22l12 12v28a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" />
      <path fill="#fbb9ba" d="M26 0l12 12H26z" />
      <text x="19" y="33" textAnchor="middle" fontFamily="Arial" fontWeight="700" fontSize="12" fill="#fff">PDF</text>
    </svg>
  )
}

export default function Application({ id }) {
  const data = useData()
  const title = useRef()
  const a = data.asks.find((x) => x.id === id && x.me)
  useEffect(() => {
    if (!a) go('activity')
  }, [a])
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])
  if (!a) return null

  const job = jobOf(data, a)
  return (
    <section data-view="application">
      <div id="app">
        <div className="bar">
          <a className="back" href="#activity" aria-label="Back to my requests"><Icon name="arrowLeft" /></a>
          <h1 ref={title} tabIndex={-1}>Application details</h1>
        </div>
        <div className="panel">
          <div className="role">
            <Mark name={job.company} />
            <div>
              <h2>{job.title}</h2>
              <p>{job.company}</p>
              <div className="meta">
                {job.city && <span><Icon name="pin" />{job.city}</span>}
                {job.exp != null && <span><Icon name="suitcase" />{experience(job.exp)}</span>}
              </div>
            </div>
            <StatusBadge status={a.status} />
          </div>
          <dl className="ids">
            <div><Icon name="id" /><dt>Application ID</dt><dd>REF-{a.ref}</dd></div>
            <div><Icon name="calendar" /><dt>Applied on</dt><dd>{date(a.at)}</dd></div>
          </dl>
        </div>
        <EmailBox job={job} application={a} />
        <div className="panel">
          <h2>Application progress</h2>
          <ol className="line">
            {progress(a, job.name).map(([state, name, text]) => (
              <li key={name} className={state} aria-current={state === 'now' ? 'step' : undefined}>
                <i>{state === 'ok' && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>}</i>
                <b>{name}</b>
                {text && <p>{text}</p>}
              </li>
            ))}
          </ol>
        </div>
        <div className="panel">
          <h2>Your referrer</h2>
          <div className="person"><Mark name={job.name} /><div><b>{job.name}</b>{job.role && <p>{job.role}</p>}</div></div>
        </div>
        <div className="panel">
          <h2>Submitted résumé</h2>
          {a.file && <button type="button" className="file" data-cv={a.id} onClick={() => openResume(a.id)}><PdfIcon /><span>{a.file}</span><Icon name="chevronRight" /></button>}
          {isHttps(a.cv) && <a className="file" style={a.file ? { marginTop: 10 } : undefined} href={a.cv} target="_blank" rel="noopener noreferrer"><span>{a.cv}</span><Icon name="chevronRight" /></a>}
          {!a.file && !isHttps(a.cv) && <p className="soft">You did not add a résumé.</p>}
        </div>
        <div className="go2">
          {findJob(data, a.job) ? <a className="btn" href={`#job-${job.id}`}>View job details</a> : <p>This opening has been removed.</p>}
          {(a.mailed || !canEmail(job, a)) &&
            (job.email
              ? <a className="btn plain" href={`${mailto(job.email)}?subject=${encodeURIComponent(`Referral request for ${job.title} (REF-${a.ref})`)}`}>Contact referrer</a>
              : <p>{job.name} has not added an email address.</p>)}
        </div>
      </div>
    </section>
  )
}
