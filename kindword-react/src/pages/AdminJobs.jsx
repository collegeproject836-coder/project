import { NoRows, Pills, SearchBox, matches } from '../components/AdminParts'
import { Mark } from '../components/Small'
import { removeJob, toggleHidden } from '../lib/actions'
import { useData } from '../lib/data'
import { count, date } from '../lib/format'
import { applicationsFor, isClosed, newestFirst, referralsLeft } from '../lib/jobs'
import { go } from '../lib/router'
import { setAdminFilters, useUi } from '../lib/ui'

function ReferralsUsed({ used, slots }) {
  return (
    <span className="used">
      <i aria-hidden="true">{slots <= 5 && Array.from({ length: slots }, (_, i) => <s key={i} className={i < used ? 'on' : undefined} />)}</i>
      {used} of {slots}
    </span>
  )
}

function Row({ job }) {
  const data = useData()
  const { id, title } = job
  const applicants = applicationsFor(data, id).length
  const showApplicants = () => {
    setAdminFilters({ stage: '', applications: `${title} ${job.company}` })
    go('admin-applications')
  }
  return (
    <tr className="main">
      <td>
        <div className="id"><Mark name={job.company} /><div><b><a href={`#job-${id}`}>{title}</a></b><small>{job.company}, {job.city}</small></div></div>
      </td>
      <td className="w"><span>{job.name}<small>{date(job.at)}</small></span></td>
      <td>
        {applicants
          ? <button className="quiet" data-ajob={id} aria-label={`See ${applicants} for ${title}`} onClick={showApplicants}>{count(applicants, 'applicant')}</button>
          : <span className="soft">None yet</span>}
      </td>
      <td><ReferralsUsed used={Math.max(0, job.slots - referralsLeft(job))} slots={job.slots} /></td>
      <td className="st"><span className={`badge ${job.hidden || isClosed(job) ? 'no' : ''}`}>{job.hidden ? 'Hidden' : isClosed(job) ? 'Closed' : 'Live'}</span></td>
      <td className="acts">
        <button className="quiet" data-ahide={id} aria-label={`${job.hidden ? 'Show' : 'Hide'} ${title}`} onClick={() => toggleHidden(id)}>{job.hidden ? 'Show' : 'Hide'}</button>
        <a className="quiet" href={`#edit-${id}`} aria-label={`Edit ${title}`}>Edit</a>
        <button className="quiet del" data-adel={id} aria-label={`Remove ${title}`} onClick={() => removeJob(id, 'Job removed.')}>Remove</button>
      </td>
    </tr>
  )
}

export default function AdminJobs() {
  const data = useData()
  const { admin } = useUi()
  const tests = { '': () => true, live: (j) => !j.hidden && !isClosed(j), hidden: (j) => j.hidden, full: (j) => !referralsLeft(j) }
  const labels = { '': 'All', live: 'Live', hidden: 'Hidden', full: 'No referrals left' }
  const jobs = data.posts.filter((j) => tests[admin.jobState](j) && matches(admin.jobs, [j.title, j.company, j.name, j.city])).sort(newestFirst)
  return (
    <>
      <div className="admTop">
        <div><h1>Jobs</h1><p>Hide, edit or remove any opening.</p></div>
        <a className="btn" href="#refer">Post a job</a>
      </div>
      <div className="tools">
        <SearchBox label="Search title, company or person" value={admin.jobs} onChange={(jobs) => setAdminFilters({ jobs })} />
        <Pills label="Show jobs" list={Object.keys(tests).map((k) => [k, labels[k], data.posts.filter(tests[k]).length])} value={admin.jobState} onChange={(jobState) => setAdminFilters({ jobState })} />
      </div>
      <div className="sheet" id="admTable">
        {jobs.length ? (
          <table className="jobs">
            <thead><tr><th>Job</th><th>Posted by</th><th>Applications</th><th>Referrals used</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>{jobs.map((job) => <Row key={job.id} job={job} />)}</tbody>
          </table>
        ) : (
          <NoRows any={data.posts.length} text="No jobs have been posted yet." />
        )}
      </div>
    </>
  )
}
