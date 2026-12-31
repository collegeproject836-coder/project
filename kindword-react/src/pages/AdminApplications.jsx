import { NoRows, Pills, SearchBox, matches } from '../components/AdminParts'
import { Icon } from '../components/Icon'
import { Mark } from '../components/Small'
import { removeApplication, setStatus } from '../lib/actions'
import { downloadApplications } from '../lib/csv'
import { useData } from '../lib/data'
import { WHY_NOT_SENT, recipients } from '../lib/email'
import { openResume } from '../lib/resume'
import { ago, date, dateTime, isHttps, mailto } from '../lib/format'
import { STATUSES, findJob, jobOf, newestFirst, referralsLeft } from '../lib/jobs'
import { mark, setAdminFilters, setUi, toast, useUi } from '../lib/ui'

function emailState(a) {
  if (a.mailed) return `${a.auto ? 'Sent automatically' : 'Sent by applicant'}${a.mailedTo?.length ? ` to ${a.mailedTo.join(' and ')}` : ''}`
  return a.mailFail ? `Not confirmed. ${WHY_NOT_SENT[a.mailFail]}` : 'Not sent yet'
}

/** The form the person sent. */
function Form({ application: a, job }) {
  const missing = (job.skills || []).filter((s) => !a.skills.includes(s))
  return (
    <dl className="full">
      <div><dt>Their note</dt><dd className="say2">{a.note}</dd></div>
      <div>
        <dt>Skills{job.skills ? `, ${job.skills.length - missing.length} of ${job.skills.length} matched` : ' they have'}</dt>
        <dd>
          {a.skills.length || missing.length ? (
            <span className="skills">
              {a.skills.map((s) => <span key={s} className="has">{s}</span>)}
              {missing.map((s) => <span key={s}>{s}</span>)}
            </span>
          ) : 'None ticked'}
        </dd>
      </div>
      <div className="side3">
        <div>
          <dt>Résumé</dt>
          <dd className="cvs">
            {a.file && <button className="btn line" data-cv={a.id} onClick={() => openResume(a.id)}><Icon name="file" />{a.file}</button>}
            {isHttps(a.cv) && <a className="btn line" href={a.cv} target="_blank" rel="noopener noreferrer"><Icon name="file" />Open résumé link</a>}
            {!a.file && !a.cv && 'Not added'}
          </dd>
        </div>
        <div><dt>Referrer</dt><dd>{job.name}{job.role && `, ${job.role}`}</dd></div>
        {(a.mailed || recipients(job).length > 0) && <div><dt>Email</dt><dd>{emailState(a)}{a.mailed && <small>{dateTime(a.mailed)}</small>}</dd></div>}
        <div><dt>Application ID</dt><dd>REF-{a.ref}<small>Sent {dateTime(a.at)}</small></dd></div>
      </div>
    </dl>
  )
}

function Row({ application: a, open }) {
  const data = useData()
  const job = jobOf(data, a)
  const change = (e) => {
    const status = +e.target.value
    const live = findJob(data, a.job)
    if (status > 0 && a.status <= 0 && live && !referralsLeft(live)) return toast('No referrals left for this job.')
    setStatus(a.id, status, 'Status updated.')
  }
  return (
    <>
      <tr className="main">
        <td className="w"><div className="id"><Mark name={a.name} /><div><b>{a.name}</b><small><a href={mailto(a.email)}>{a.email}</a></small></div></div></td>
        <td><span>{job.title}<small>{job.company}</small></span></td>
        <td><span>{date(a.at)}<small>{ago(a.at)}</small></span></td>
        <td>
          <select className={a.status < 0 ? 'no' : a.status >= 2 ? 'go3' : ''} data-astatus={a.id} aria-label={`Status for ${a.name}`} value={a.status} onChange={change}>
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </td>
        <td className="acts">
          <button className="quiet" data-aview={a.id} aria-expanded={open} aria-label={`Details for ${a.name}`} onClick={() => mark('folded', a.id, open)}>{open ? 'Hide details' : 'Show details'}</button>
          <button className="quiet del" data-adrop={a.id} aria-label={`Delete application from ${a.name}`} onClick={() => removeApplication(a.id, 'Application deleted.', `Delete the application from ${a.name}? This cannot be undone.`)}>Delete</button>
        </td>
      </tr>
      {open && <tr className="more"><td colSpan={5}><Form application={a} job={job} /></td></tr>}
    </>
  )
}

export default function AdminApplications() {
  const data = useData()
  const { admin, folded } = useUi()
  const { asks } = data
  const list = asks
    .filter((a) => {
      const job = jobOf(data, a)
      return (admin.stage === '' || a.status === +admin.stage) && matches(admin.applications, [a.name, a.email, job.title, job.company, 'REF-' + a.ref])
    })
    .sort(newestFirst)
  const anyOpen = list.some((a) => !folded[a.id])
  const foldAll = () => setUi((s) => ({ folded: { ...s.folded, ...Object.fromEntries(list.map((a) => [a.id, anyOpen])) } }))

  return (
    <>
      <div className="admTop">
        <div><h1>Applications</h1><p>Every form people have sent, newest first.</p></div>
        <button className="btn line" id="admCsv" disabled={!asks.length} onClick={() => downloadApplications(data, list)}>Download CSV</button>
      </div>
      <div className="tools">
        <SearchBox label="Search person, email or job" value={admin.applications} onChange={(applications) => setAdminFilters({ applications })} />
        <Pills
          label="Show status"
          list={[['', 'All', asks.length], ...STATUSES.map(([k, label]) => [k, label, asks.filter((a) => a.status === k).length])]}
          value={admin.stage}
          onChange={(stage) => setAdminFilters({ stage })}
        />
        {list.length > 0 && <button className="quiet" id="admAll" onClick={foldAll}>{anyOpen ? 'Hide all details' : 'Show all details'}</button>}
      </div>
      <div className="sheet" id="admTable">
        {list.length ? (
          <table className="apps">
            <thead><tr><th>Applicant</th><th>Job</th><th>Applied</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>{list.map((a) => <Row key={a.id} application={a} open={!folded[a.id]} />)}</tbody>
          </table>
        ) : (
          <NoRows any={asks.length} text="No applications yet." />
        )}
      </div>
    </>
  )
}
