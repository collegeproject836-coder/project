import { useEffect, useRef, useState } from 'react'
import { Options } from '../components/Small'
import { Loading } from '../components/Loading'
import { getAccount } from '../lib/account'
import { ADMIN_APP } from '../lib/app'
import { newJobId, problemSaving, saveJob } from '../lib/actions'
import { getData, loadContact, useData } from '../lib/data'
import { FIELDS, findJob } from '../lib/jobs'
import { go } from '../lib/router'
import { NO_FILTERS, getUi, setUi, toast } from '../lib/ui'

const NUMBERS = ['exp', 'lo', 'hi', 'slots']
/* A new opening that is not posted yet, so it is still there after looking at another page. */
let draft = {}

function readJob(form) {
  const job = Object.fromEntries(Object.entries(Object.fromEntries(new FormData(form))).map(([k, v]) => [k, NUMBERS.includes(k) ? +v : v.trim()]))
  job.skills = [...new Set(job.skills.split(',').map((s) => s.trim()).filter(Boolean))]
  return job
}
function problemWith(job) {
  if (['title', 'company', 'city', 'name', 'role'].some((k) => !job[k])) return 'Fill in every box that is not optional.'
  if (job.about.length < 30) return 'Write at least 30 characters about the job.'
  if (job.hi < job.lo) return '“Pay up to” must be at least “Pay from”.'
  if (!job.skills.length) return 'Add at least one skill.'
  if (job.skills.length > 6) return 'List no more than 6 skills.'
  return ''
}

/** Post a new opening, or edit the one with this id. */
export default function Refer({ id }) {
  const job = findJob(useData(), id)
  const allowed = !id || job?.mine || (job && getAccount().isAdmin)
  useEffect(() => {
    if (!allowed) go('refer')
    else if (id) loadContact(id)
  }, [id, allowed])
  if (!allowed) return null
  if (id && !job.contactReady) return <Loading />
  return <JobForm id={id} />
}

function JobForm({ id }) {
  const form = useRef(), busy = useRef(false)
  const [newId] = useState(newJobId)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const [start] = useState(() => {
    const job = id && findJob(getData(), id)
    return job ? { ...job, skills: job.skills.join(', ') } : { exp: 0, slots: 3, email: getAccount().user.email, ...draft }
  })

  const submit = async (e) => {
    e.preventDefault()
    if (busy.current) return
    const job = readJob(form.current)
    const wrong = problemWith(job)
    setProblem(wrong)
    if (wrong) return
    busy.current = true
    setSaving(true)
    try {
      await saveJob(id || newId, job, !id)
    } catch (error) {
      setProblem(problemSaving(error))
      setSaving(false)
      busy.current = false
      return
    }
    if (!id) draft = {}
    const next = id || ADMIN_APP ? getUi().afterEdit : 'activity-mine'
    setUi({ filters: NO_FILTERS })
    go(next)
    if (next === 'activity-mine' && !getUi().storageBlocked) setUi({ notice: id ? 'Changes saved' : 'Job published successfully' })
    else toast(id ? 'Changes saved.' : 'Job published.')
  }
  const remember = () => {
    if (!id) draft = Object.fromEntries(new FormData(form.current))
  }
  const field = (name) => ({ name, defaultValue: start[name] ?? '' })

  return (
    <section className="band" data-view="refer">
      <div className="detail">
        <div>
          <h1 id="postTitle" style={{ marginTop: 0 }}>{id ? 'Edit your opening' : 'Share an opening at your company'}</h1>
          <p className="soft" style={{ fontSize: 18, marginTop: 14 }}>Good people are easier to find when the job is described clearly.</p>
          <div className="before">
            <h2>Before you share</h2>
            <ul>
              <li>Check that your company is hiring for this job now.</li>
              <li>List only the skills the job really needs. Job seekers tick these when they ask you.</li>
              <li>Choose a number of referrals you can handle well.</li>
              <li>Never ask for money in return for a referral.</li>
            </ul>
          </div>
        </div>
        <form className="card" id="postForm" ref={form} onSubmit={submit} onChange={remember}>
          <h2>Job details</h2>
          <small>Everyone can see your opening. Emails are shown only to people who log in.</small>
          <label>Job title<input id="pTitle" {...field('title')} required maxLength={80} /></label>
          <div className="g2">
            <label>Company<input id="pCompany" {...field('company')} required maxLength={60} /></label>
            <label>Location<input id="pCity" {...field('city')} required maxLength={40} placeholder="City or Remote" /></label>
            <label>Field<select id="pField" {...field('field')} defaultValue={start.field || FIELDS[0]}><Options list={FIELDS} /></select></label>
            <label>Minimum experience <span>(years)</span><input id="pExp" {...field('exp')} type="number" min="0" max="30" required /></label>
            <label>Pay from <span>(₹ lakh a year)</span><input id="pLo" {...field('lo')} type="number" min="0.5" max="500" step="0.5" required /></label>
            <label>Pay up to <span>(₹ lakh a year)</span><input id="pHi" {...field('hi')} type="number" min="0.5" max="500" step="0.5" required /></label>
          </div>
          <label>Skills needed <span>(separate with commas, up to 6)</span><input id="pSkills" {...field('skills')} required maxLength={200} placeholder="Excel, Tally, GST returns" /></label>
          <label>About the job<textarea id="pAbout" {...field('about')} required minLength={30} maxLength={1000} /></label>
          <label>Hiring team email <span>(optional, applicants can send their application here)</span><input id="pHr" {...field('hr')} type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" maxLength={120} placeholder="careers@company.com" /></label>
          <h3>About you</h3>
          <div className="g2">
            <label>Your name<input id="pName" {...field('name')} required maxLength={80} autoComplete="name" /></label>
            <label>Your job title<input id="pRole" {...field('role')} required maxLength={80} /></label>
          </div>
          <label>Your email <span>(shown to people who log in)</span><input id="pEmail" {...field('email')} type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" required maxLength={120} autoComplete="email" /></label>
          <label>How many people can you refer?<input id="pSlots" {...field('slots')} type="number" min="1" max="20" required /></label>
          <p className="tag" id="postErr" role="alert" hidden={!problem}>{problem}</p>
          <button className="btn" id="postBtn" aria-disabled={saving}>{saving ? 'Saving...' : id ? 'Save changes' : 'Post job'}</button>
        </form>
      </div>
    </section>
  )
}
