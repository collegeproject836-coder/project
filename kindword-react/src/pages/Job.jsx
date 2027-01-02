import { useEffect, useRef, useState } from 'react'
import { AuthForm } from '../components/AuthForm'
import { Icon } from '../components/Icon'
import { JobActions, JobDetails } from '../components/JobParts'
import { Loading } from '../components/Loading'
import { addApplication, problemSaving } from '../lib/actions'
import { useAccount } from '../lib/account'
import { getData, loadContact, useData } from '../lib/data'
import { getEmailService, recipients, sendAutomatically, useEmailService } from '../lib/email'
import { pay } from '../lib/format'
import { findJob, isClosed, isOpen, isRejected, myApplication, referralsLeft } from '../lib/jobs'
import { profileResume, useProfile } from '../lib/profile'
import { pdfProblem } from '../lib/resume'
import { go } from '../lib/router'
import { toast } from '../lib/ui'

/* What was typed, so it is still there after looking at another page. */
const typed = { name: '', email: '', cv: '', note: '', file: null }

function checkFile(input) {
  const file = input.files[0]
  input.setCustomValidity(pdfProblem(file))
  if (file) input.reportValidity()
  typed.file = file || null
}

function ApplyForm({ job }) {
  const form = useRef(), title = useRef(), file = useRef(), busy = useRef(false)
  const { profile } = useProfile()
  const [known] = useState(() => {
    const mine = profile.skills.map((s) => s.toLowerCase())
    return job.skills.filter((s) => mine.includes(s.toLowerCase()))
  })
  const [matched, setMatched] = useState(known.length)
  const [fromProfile, setFromProfile] = useState(false) // the résumé saved in the profile is attached
  const [problem, setProblem] = useState('')
  const [sending, setSending] = useState(false)
  const { user } = useAccount()
  const [length, setLength] = useState(typed.note.length)
  const automatic = !!useEmailService()
  const to = recipients(job)
  const people = to.map((r) => (r.kind === 'hr' ? 'the hiring team' : job.name)).join(' and ')
  const total = job.skills.length

  useEffect(() => loadContact(job.id), [job.id])
  useEffect(() => {
    const attach = (pdf) => {
      const files = new DataTransfer()
      files.items.add(pdf)
      file.current.files = files.files
    }
    if (typed.file) attach(typed.file)
    else if (profile.file) {
      profileResume(profile.file).then((pdf) => {
        if (!pdf || !file.current || file.current.files.length || typed.cv) return
        attach(pdf)
        setFromProfile(true)
      }, () => {}) // they can still choose a file
    }
    if (innerWidth <= 860) form.current.scrollIntoView()
    title.current.focus({ preventScroll: true })
  }, [])

  const remember = (e) => {
    if (e.target.name in typed && e.target.name !== 'file') typed[e.target.name] = e.target.value
    if (e.target.name === 'note') setLength(e.target.value.length)
    if (e.target.name === 'skills') setMatched(new FormData(form.current).getAll('skills').length)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy.current || myApplication(getData(), job.id)) return
    const values = new FormData(form.current)
    const text = (name) => values.get(name).trim()
    const details = { name: text('name'), email: text('email'), cv: text('cv'), note: text('note'), skills: values.getAll('skills') }
    if (!details.name) return setProblem('Enter your name.')
    if (details.note.length < 40) return setProblem('Write at least 40 characters in your note.')
    busy.current = true
    setProblem('')
    setSending(true)
    try {
      const id = await addApplication(job, details, file.current.files[0])
      Object.assign(typed, { name: details.name, email: details.email, cv: details.cv, note: '', file: null })
      go('application-' + id)
      if (to.length && getEmailService()) sendAutomatically(id)
      else toast(to.length ? 'Application sent. You can also email it.' : 'Application sent.')
    } catch (error) {
      setProblem(problemSaving(error))
      toast(problemSaving(error)) // the form may have been replaced while sending
      setSending(false)
      busy.current = false
    }
  }

  return (
    <form className="card" id="askForm" ref={form} onSubmit={submit} onChange={remember}>
      <h2 id="askTitle" ref={title} tabIndex={-1}>Apply for {job.title}</h2>
      <small id="askWhere">{job.name} and the Kindword admin can see your application.</small>
      {job.how && <p className="askHow"><b>{job.name} asks:</b> {job.how}</p>}
      <fieldset>
        <legend>Which of these skills do you have?</legend>
        <div className="chips" id="skillBox">
          {job.skills.map((s) => <label key={s}><input type="checkbox" name="skills" value={s} defaultChecked={known.includes(s)} />{s}</label>)}
        </div>
      </fieldset>
      <span className="fitBar" aria-hidden="true"><i style={{ scale: `${matched / total} 1` }} /></span>
      <p id="fit" role="status" className="soft">
        {matched
          ? `You match ${matched} of ${total} skills. ${matched === total ? 'Say in your note where you used them.' : 'Use your note to say how you are learning the rest.'}`
          : 'The employee will see which ones you tick.'}
      </p>
      <label>Full name<input id="aName" name="name" defaultValue={typed.name || profile.name} required maxLength={80} autoComplete="name" /></label>
      <label>Email<input id="aEmail" name="email" defaultValue={typed.email || user.email} type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" required maxLength={120} autoComplete="email" /></label>
      <label>Résumé PDF <span>(optional, up to 5 MB)</span><input id="aFile" ref={file} type="file" accept="application/pdf,.pdf" onChange={(e) => { checkFile(e.target); setFromProfile(false) }} /></label>
      {fromProfile && <p id="savedCv" role="status">The résumé from your profile is attached.</p>}
      <label>Or a résumé link <span>(optional)</span><input id="aCv" name="cv" defaultValue={typed.cv} type="url" pattern="https://.*" title="Start the link with https://" placeholder="https://" maxLength={300} /></label>
      <label>Your note<textarea id="aNote" name="note" defaultValue={typed.note} required minLength={40} maxLength={800} placeholder="Why this job, and one result you are proud of" /></label>
      <p className="soft" id="noteCount">{!length ? 'At least 40 characters' : length < 40 ? `${40 - length} more characters needed` : `${length} of 800 characters`}</p>
      {to.length > 0 && (
        <p className="byMail" id="byMail">
          <Icon name="mail" />
          <span>{automatic ? `When you submit, your details and résumé are emailed to ${people}.` : 'After you submit, you can email it from your own email.'}</span>
        </p>
      )}
      <p className="tag" id="askErr" role="alert" hidden={!problem}>{problem}</p>
      <div className="row"><button className="btn" aria-disabled={sending}>{sending ? 'Sending...' : 'Submit application'}</button><a className="btn line" id="askCancel" href={`#job-${job.id}`}>Cancel</a></div>
    </form>
  )
}

function NextStep({ job }) {
  const data = useData()
  const mine = myApplication(data, job.id)
  const box = useRef()
  const [below, setBelow] = useState(false) // this card is further down the screen
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0))
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  const canApply = !job.mine && !mine && !isRejected(data, job.id) && isOpen(job)
  const [title, text] = job.mine
    ? ['This is your opening', 'See who applied, or edit it, in My openings.']
    : mine
    ? ['You applied for this job', 'You can follow its progress, or withdraw it from your activity.']
    : isClosed(job)
      ? ['Applications are closed', 'The last day to apply has passed.']
    : job.hidden
      ? ['This opening is paused', 'It is not taking applications right now.']
      : isRejected(data, job.id)
        ? ['You rejected this job', 'Restore it if you want to apply.']
        : referralsLeft(job)
          ? ['Interested in this job?', 'Apply to fill in your details, or reject it to hide it from your list.']
          : ['No referrals left', 'This opening is not taking more applications.']
  return (
    <div id="asked" className="card" ref={box}>
      <h2>{title}</h2>
      <p>{text}</p>
      {canApply && (
        <ol className="path3">
          <li>Tick your skills and write a short note.</li>
          <li>{job.name} reads your request.</li>
          <li>If it is a good fit, {job.name} refers you at {job.company}.</li>
        </ol>
      )}
      {mine && !job.mine ? <a className="btn" href={`#application-${mine.id}`}>View application</a> : <JobActions job={job} onReject={() => go('jobs')} />}
      {canApply && (
        <div className={`quick${below ? ' in' : ''}`}>
          <p><b>{job.title}</b><span>{pay(job)}</span></p>
          <a className="btn" href={`#apply-${job.id}`}>Apply</a>
        </div>
      )}
    </div>
  )
}

export default function Job({ id, applying }) {
  const data = useData()
  const { user } = useAccount()
  const { ready } = useProfile()
  const job = findJob(data, id)
  useEffect(() => {
    if (!job) go('jobs')
  }, [job])
  if (!job) return null

  const canApply = applying && !job.mine && !myApplication(data, id) && !isRejected(data, id) && isOpen(job)
  return (
    <section className="band" data-view="job">
      <p><a href="#jobs">Back to all jobs</a></p>
      <div className="detail">
        <div id="jobInfo" className="jd"><JobDetails job={job} heading="h1" /></div>
        <div>{canApply && !user ? <AuthForm title="Log in to apply" text="Then you can fill in the form and follow your application." canSignUp level="h2" /> : canApply && !ready ? <Loading /> : canApply ? <ApplyForm job={job} /> : <NextStep job={job} />}</div>
      </div>
    </section>
  )
}
