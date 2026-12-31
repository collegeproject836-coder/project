import { useEffect } from 'react'
import { Icon } from '../components/Icon'
import { JobCard } from '../components/JobParts'
import { Figure, Mark, Skills, StatusBadge } from '../components/Small'
import { decideApplicant, removeApplication, removeJob, setStatus } from '../lib/actions'
import { useData } from '../lib/data'
import { openResume } from '../lib/files'
import { ago, isHttps, mailto, pay } from '../lib/format'
import { STAGES, STATUSES, applicationsFor, findJob, jobOf, lastWeek, liveJobs, myApplications, referralsLeft } from '../lib/jobs'
import { go } from '../lib/router'
import { afterRender, mark, setUi, useUi } from '../lib/ui'

const ART = {
  sent: (
    <>
      <path fill="#b6dcff" d="M36 97l57-39 57 39v51H36z" />
      <rect fill="white" x="52" y="78" width="82" height="61" rx="5" />
      <path fill="#acd5ff" d="M36 95l57 34 57-34v50q0 6-6 6H42q-6 0-6-6z" />
      <path d="M39 149l41-28m27 0 40 28M77 99C41 86 67 47 100 55" strokeDasharray="6 7" />
      <path d="M39 149l41-28m27 0 40 28" />
      <path fill="white" d="M91 33l85-14-38 52-25-23z" />
      <path fill="#97caff" d="M113 48l-1 21 14-9-10-10 60-31z" />
    </>
  ),
  saved: (
    <g transform="rotate(-9 109 86)">
      <rect x="58" y="29" width="98" height="118" rx="10" fill="#c6e2ff" />
      <rect x="68" y="38" width="99" height="115" rx="10" fill="white" />
      <path d="M84 96h65M84 111h60M84 126h35" stroke="#92c2ff" strokeWidth="6" />
      <path fill="#ffd255" d="M112 32h32v52l-16-11-16 11z" />
    </g>
  ),
  mine: (
    <>
      <path d="M87 64V47q0-9 9-9h28q9 0 9 9v17" strokeWidth="7" />
      <rect x="40" y="59" width="140" height="92" rx="13" fill="#a7ceff" />
      <path d="M40 94Q110 126 180 94V72q0-13-13-13H53q-13 0-13 13Z" fill="#e6f3ff" />
      <rect x="99" y="98" width="22" height="24" rx="4" fill="#ffcb3e" />
    </>
  ),
}

function Empty({ tab, title, text, to, action }) {
  return (
    <div className="empty">
      <svg aria-hidden="true" viewBox="0 0 220 170">
        <ellipse cx="108" cy="152" rx="92" ry="10" fill="#c5e5ff" />
        <g fill="none" stroke="#1147cc" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
          {ART[tab]}
          <path d="M183 10l3-7m5 14 9-7m-5 17 11-1" stroke="#ffbf0b" strokeWidth="4" />
        </g>
        <path fill="#ffbf0b" d="M36 22q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12M184 64q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12" />
      </svg>
      <h3>{title}</h3>
      <p>{text}</p>
      <a className="btn" href={`#${to}`}>{action} <span aria-hidden="true">→</span></a>
    </div>
  )
}

/* ---------- My requests ---------- */

function Request({ application: a }) {
  const job = jobOf(useData(), a)
  const reached = a.status < 0 ? a.stopped || 0 : a.status
  const note =
    a.status < 0
      ? 'This request is closed.'
      : [
          `Waiting for ${job.name} to reply.`,
          `${job.name} accepted and will refer you next.`,
          'The hiring team is reviewing your application.',
          'You have reached the interview stage.',
          'You have an offer.',
        ][a.status]
  return (
    <article className="req">
      <Mark name={job.company} />
      <div>
        <h3><a href={`#application-${a.id}`}>{job.title}</a></h3>
        <p>{job.company} · Applied {ago(a.at).toLowerCase()}</p>
      </div>
      <StatusBadge status={a.status} />
      <div className={`bars${a.status < 0 ? ' no' : ''}`} aria-hidden="true">{STAGES.map((s, i) => <i key={s} className={i <= reached ? 'on' : undefined} />)}</div>
      <div className="rfoot">
        <p>{note}</p>
        <label htmlFor={`st-${a.id}`}>
          Status:{' '}
          <select id={`st-${a.id}`} value={a.status} onChange={(e) => setStatus(a.id, +e.target.value)}>
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="quiet del" data-drop={a.id} aria-label={`Withdraw from ${job.title}`} onClick={() => removeApplication(a.id, 'Request withdrawn.')}>Withdraw</button>
      </div>
    </article>
  )
}

/* ---------- My openings ---------- */

const APPLICANT_STATUS = ['New', 'Accepted', 'Referred', 'Interview', 'Offer']

function Applicant({ application: a, job }) {
  const opened = !!useUi().opened[a.id]
  const left = referralsLeft(useData(), job)
  const set = (e, status) => {
    const summary = e.currentTarget.closest('details').querySelector('summary')
    decideApplicant(a.id, status)
    afterRender(() => summary.focus({ preventScroll: true }))
  }
  return (
    <details className="ask" data-ask={a.id} open={opened} onToggle={(e) => mark('opened', a.id, e.currentTarget.open)}>
      <summary>
        <Mark name={a.name} />
        <div><b>{a.name}</b><small>{a.skills.length} of {job.skills.length} skills match</small></div>
        <span className={`badge ${a.status < 0 ? 'no' : a.status < 2 ? 'wait' : ''}`}>{a.status < 0 ? 'Declined' : APPLICANT_STATUS[a.status]}</span>
        <Icon name="chevronDown" />
      </summary>
      <div className="body">
        <Skills list={job.skills} has={a.skills} />
        <blockquote>{a.note}</blockquote>
        <div className="links">
          <a className="quiet" href={mailto(a.email)}>{a.email}</a>
          {a.file && <button className="quiet" data-cv={a.id} onClick={() => openResume(a.id)}>Open {a.file}</button>}
          {isHttps(a.cv) && <a className="quiet" href={a.cv} rel="noopener noreferrer" target="_blank">Open résumé link</a>}
        </div>
        <div className="row">
          {a.status === 0 && (
            <>
              <button className="btn" data-set={`${a.id},1`} disabled={!left} onClick={(e) => set(e, 1)}>{left ? 'Accept' : 'No referrals left'}</button>
              <button className="btn line" data-set={`${a.id},-1`} onClick={(e) => set(e, -1)}>Decline</button>
            </>
          )}
          {a.status === 1 && <button className="btn" data-set={`${a.id},2`} onClick={(e) => set(e, 2)}>Mark as referred</button>}
          {a.status !== 0 && <button className="btn line" data-set={`${a.id},${Math.max(0, a.status - 1)}`} onClick={(e) => set(e, Math.max(0, a.status - 1))}>Move back</button>}
        </div>
      </div>
    </details>
  )
}

function WeekBars({ applications }) {
  const days = lastWeek(applications)
  const top = Math.max(1, ...days)
  const text = `${days.reduce((a, b) => a + b, 0)} in the last 7 days`
  return (
    <span className="week" role="img" aria-label={text} title={text}>
      {days.map((n, i) => <i key={i} className={n ? undefined : 'zero'} style={n ? { height: Math.round((n / top) * 18) } : undefined} />)}
    </span>
  )
}

function Opening({ job }) {
  const data = useData()
  // New requests first, then the best skill match.
  const applications = applicationsFor(data, job.id).sort((a, b) => (b.status === 0) - (a.status === 0) || b.skills.length - a.skills.length)
  const total = applications.length
  const fresh = applications.filter((a) => a.status === 0).length
  const open = !!useUi().reviewing[job.id] && total > 0
  return (
    <tbody>
      <tr className={`main${open ? ' on' : ''}`}>
        <td>
          <div className="who2">
            <Mark name={job.company} />
            <div><h2><a href={`#job-${job.id}`}>{job.title}</a></h2><p>{job.company} · {job.city}</p><p>{pay(job)}</p></div>
          </div>
        </td>
        <td data-l="Status"><span className={`badge ${job.hidden ? 'no' : ''}`}>{job.hidden ? 'Hidden by admin' : 'Published'}</span></td>
        <td className="n" data-l="Applications">{total}{total > 0 && <WeekBars applications={applications} />}{fresh > 0 && <small>{fresh} new</small>}</td>
        <td className="n" data-l="Referred">{applications.filter((a) => a.status >= 2).length}</td>
        <td className="end">
          <details className="menu">
            <summary aria-label={`More options for ${job.title}`}><Icon name="dots" /></summary>
            <div>
              <a className="quiet" href={`#job-${job.id}`}>View job</a>
              <a className="quiet" href={`#edit-${job.id}`}>Edit</a>
              <button className="quiet del" data-del={job.id} onClick={() => removeJob(job.id, 'Opening removed.')}>Remove</button>
            </div>
          </details>
          <button className="btn" data-review={job.id} aria-expanded={open} disabled={!total} onClick={() => mark('reviewing', job.id, !open)}>
            {open ? 'Hide applicants' : total ? 'Review applicants' : 'No applicants yet'}
          </button>
        </td>
      </tr>
      {open && <tr className="people"><td colSpan={5}>{applications.map((a) => <Applicant key={a.id} application={a} job={job} />)}</td></tr>}
    </tbody>
  )
}

/** Closes an open "More options" menu when you click elsewhere or press Escape. */
function useMenuClosing() {
  useEffect(() => {
    const click = (e) => document.querySelectorAll('.menu[open]').forEach((m) => m.contains(e.target) || (m.open = false))
    const key = (e) => {
      const menu = e.key === 'Escape' && document.querySelector('.menu[open]')
      if (!menu) return
      menu.open = false
      menu.querySelector('summary').focus()
    }
    document.addEventListener('click', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('click', click)
      document.removeEventListener('keydown', key)
    }
  }, [])
}

function Openings() {
  const data = useData()
  useMenuClosing()
  if (!data.posts.length) return <Empty tab="mine" title="No openings posted yet" text="Post a job to manage it here." to="refer" action="Post a job" />
  const received = data.asks.filter((a) => findJob(data, a.job))
  return (
    <>
      <div className="sums">
        <Figure icon="bag" label="Active jobs" value={liveJobs(data).length} />
        <Figure icon="people" label="Applications" value={received.length} />
        <Figure icon="trend" label="Referred" value={received.filter((a) => a.status >= 2).length} />
      </div>
      <div className="opens">
        <table>
          <thead><tr><th>Opening</th><th>Status</th><th>Applications</th><th>Referred</th><th><span className="srOnly">Actions</span></th></tr></thead>
          {data.posts.map((job) => <Opening key={job.id} job={job} />)}
        </table>
      </div>
    </>
  )
}

/* ---------- the page ---------- */

const TITLES = { sent: 'My requests', saved: 'Saved jobs', mine: 'My openings' }

export default function Activity({ tab }) {
  const data = useData()
  const { notice } = useUi()
  const requests = myApplications(data)
  const saved = data.saved.map((id) => findJob(data, id)).filter(Boolean)
  const tabs = [['sent', 'activity', 'plane', requests.length], ['saved', 'activity-saved', 'bookmark', saved.length], ['mine', 'activity-mine', 'bag', data.posts.length]]

  return (
    <section data-view="activity">
      <div className="activityBody">
        <div className="cap">
          <div className="actHead">
            <h1 id="actTitle">{TITLES[tab]}</h1>
            <p>Track your referrals, saved jobs and openings.</p>
            <div id="actNote" role="status">
              {tab === 'mine' && notice && (
                <div className="good">
                  <Icon name="checkCircle" />
                  <span>{notice}</span>
                  <button data-close="note" aria-label="Close message" onClick={() => setUi({ notice: '' })}><Icon name="close" /></button>
                </div>
              )}
            </div>
          </div>
          <div id="tabs" role="group" aria-label="Activity views">
            {tabs.map(([name, page, icon, n]) => (
              <button key={name} data-tab={name} aria-controls="act" aria-pressed={name === tab} onClick={() => go(page)}><Icon name={icon} /><span>{TITLES[name]}</span><b>{n}</b></button>
            ))}
          </div>
        </div>
        <div id="act" className={tab === 'saved' ? 'cards' : undefined} aria-live="polite">
          {tab === 'sent' &&
            (requests.length
              ? requests.map((a) => <Request key={a.id} application={a} />)
              : <Empty tab="sent" title="No requests yet" text="Your referral requests will appear here." to="jobs" action="Find jobs" />)}
          {tab === 'saved' &&
            (saved.length
              ? saved.map((job) => <JobCard key={job.id} job={job} canUndo />)
              : <Empty tab="saved" title="No saved jobs yet" text="Bookmark a job to find it here later." to="jobs" action="Find jobs" />)}
          {tab === 'mine' && <Openings />}
        </div>
      </div>
    </section>
  )
}
