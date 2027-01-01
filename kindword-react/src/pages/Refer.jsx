import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { JobDetails } from '../components/JobParts'
import { MAX_SKILLS, PostRow, Shades, SkillBox, splitSkills } from '../components/PostParts'
import { Options } from '../components/Small'
import { Loading } from '../components/Loading'
import { getAccount } from '../lib/account'
import { ADMIN_APP } from '../lib/app'
import { newJobId, problemSaving, saveJob } from '../lib/actions'
import { getData, loadContact, useData } from '../lib/data'
import { FIELDS, findJob } from '../lib/jobs'
import { go } from '../lib/router'
import { NO_FILTERS, afterRender, getUi, setUi, toast } from '../lib/ui'

const NUMBERS = ['exp', 'lo', 'hi', 'slots']
const STEPS = ['Job details', 'Referral details']

/* A new opening that is not posted yet, so it is still there after looking at another page. */
let draft = null
/* "Save draft" keeps it in this browser, for the person who wrote it. */
const draftKey = () => `kindword-draft-${getAccount().user.uid}`
function savedDraft() {
  try {
    return JSON.parse(localStorage.getItem(draftKey())) || {}
  } catch {
    return {}
  }
}

const twoDigits = (n) => String(n).padStart(2, '0')
/** 1 Feb 2027 as 2027-02-01, the way a date box wants it. */
const dayOf = (time) => {
  const d = new Date(time)
  return `${d.getFullYear()}-${twoDigits(d.getMonth() + 1)}-${twoDigits(d.getDate())}`
}
/** The last moment of that day. 0 means no last day. */
const endOf = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  return d ? new Date(y, m - 1, d, 23, 59, 59).getTime() : 0
}

function readJob(form) {
  const job = Object.fromEntries(Object.entries(Object.fromEntries(new FormData(form))).map(([k, v]) => [k, NUMBERS.includes(k) ? +v : v.trim()]))
  return { ...job, skills: splitSkills(job.skills), until: endOf(job.until) }
}
/** What the boxes themselves cannot check. Returns [step, message]. */
function problemWith(job) {
  if (['title', 'company', 'city', 'name', 'role'].some((k) => !job[k])) return [0, 'Fill in every box that is not optional.']
  if (job.hi < job.lo) return [0, '“Up to” must be at least “From”.']
  if (!job.skills.length) return [1, 'Add at least one skill.']
  if (job.skills.length > MAX_SKILLS) return [1, `List no more than ${MAX_SKILLS} skills.`]
  if (job.about.length < 30) return [1, 'Write at least 30 characters about the role.']
  return []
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
  const form = useRef(), busy = useRef(false), preview = useRef(), top = useRef()
  const [newId] = useState(newJobId)
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const [shown, setShown] = useState(null) // the opening in the preview
  const [start] = useState(() => {
    const job = id && findJob(getData(), id)
    return job
      ? { ...job, skills: job.skills.join(', '), until: job.until ? dayOf(job.until) : '' }
      : { exp: 0, slots: 3, email: getAccount().user.email, ...(draft || savedDraft()) }
  })
  const today = dayOf(Date.now())

  const show = (next) => {
    setStep(next)
    setProblem('')
    afterRender(() => {
      top.current.focus({ preventScroll: true })
      scrollTo(0, 0)
    })
  }
  /** Shows the browser's own message at the first box of this step that is not right. */
  const isFilled = (n) => {
    const wrong = [...form.current.querySelectorAll(`[data-step="${n}"] :is(input,select,textarea)`)].find((box) => !box.validity.valid)
    if (!wrong) return true
    setStep(n)
    afterRender(() => wrong.reportValidity())
    return false
  }
  /** Returns the opening if everything up to this step is right. */
  const check = (upTo) => {
    setProblem('')
    for (let n = 0; n <= upTo; n++) if (!isFilled(n)) return null
    const job = readJob(form.current)
    const [where, message] = problemWith(job)
    if (!message || where > upTo) return job
    setStep(where)
    setProblem(message)
    return null
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy.current) return
    const job = check(step)
    if (!job) return
    if (step === 0) return show(1)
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
    if (!id) {
      draft = null
      try {
        localStorage.removeItem(draftKey())
      } catch {
        // Storage is blocked, so there was no saved draft.
      }
    }
    const next = id || ADMIN_APP ? getUi().afterEdit : 'activity-mine'
    setUi({ filters: NO_FILTERS })
    go(next)
    if (next === 'activity-mine' && !getUi().storageBlocked) setUi({ notice: id ? 'Changes saved' : 'Job published successfully' })
    else toast(id ? 'Changes saved.' : 'Job published.')
  }
  const remember = (skills) => {
    if (!id) draft = { ...Object.fromEntries(new FormData(form.current)), ...(Array.isArray(skills) && { skills: skills.join(', ') }) }
  }
  const saveDraft = () => {
    remember()
    try {
      localStorage.setItem(draftKey(), JSON.stringify(draft))
      toast('Draft saved on this device.')
    } catch {
      toast('This browser is blocking storage, so the draft was not saved.')
    }
  }
  const openPreview = () => {
    const job = check(1)
    if (!job) return
    setShown({ ...job, id: 'preview', taken: 0, at: Date.now() })
    preview.current.showModal()
    preview.current.scrollTop = 0
  }
  const field = (name) => ({ name, defaultValue: start[name] ?? '' })

  return (
    <section className="band" data-view="refer">
      <Shades />
      <div className="post">
        <div className="postBar">
          {step ? (
            <button type="button" className="round" aria-label="Back to step 1" onClick={() => show(0)}><Icon name="arrowLeft" /></button>
          ) : (
            <a className="round" href={`#${id ? getUi().afterEdit : 'home'}`} aria-label="Leave this page"><Icon name="arrowLeft" /></a>
          )}
          {!id && <button type="button" id="saveDraft" onClick={saveDraft}>Save draft</button>}
        </div>
        <div className="postTop">
          <h1 id="postTitle" ref={top} tabIndex={-1}>{id ? 'Edit job' : 'Post a job'}</h1>
          <p role="status">Step {step + 1} of 2 · {STEPS[step]}</p>
          <div className="two2" aria-hidden="true"><i className="on" /><i className={step ? 'on' : undefined} /></div>
          <span className="case" aria-hidden="true" />
        </div>

        <form id="postForm" ref={form} onSubmit={submit} onChange={() => remember()} noValidate>
          <div data-step="0" hidden={step !== 0}>
            <PostRow picture="badge">
              <label>Job title<input id="pTitle" {...field('title')} required maxLength={80} placeholder="Junior accountant" /></label>
            </PostRow>
            <PostRow picture="building">
              <div className="pair">
                <label>Company<input id="pCompany" {...field('company')} required maxLength={60} /></label>
                <label>Location<input id="pCity" {...field('city')} required maxLength={40} placeholder="City or Remote" /></label>
              </div>
            </PostRow>
            <PostRow picture="steps">
              <div className="pair">
                <label>Category<select id="pField" {...field('field')} defaultValue={start.field || FIELDS[0]}><Options list={FIELDS} /></select></label>
                <label>Experience <span>(years)</span><input id="pExp" {...field('exp')} type="number" inputMode="numeric" min="0" max="30" required /></label>
              </div>
            </PostRow>
            <PostRow picture="coins">
              <fieldset>
                <legend>Salary <span>(₹ lakh a year)</span></legend>
                <div className="pair">
                  <label className="sub">From<input id="pLo" {...field('lo')} type="number" inputMode="decimal" min="0.5" max="500" step="0.5" required /></label>
                  <label className="sub">Up to<input id="pHi" {...field('hi')} type="number" inputMode="decimal" min="0.5" max="500" step="0.5" required /></label>
                </div>
              </fieldset>
            </PostRow>
            <PostRow picture="person">
              <fieldset>
                <legend>About you</legend>
                <div className="pair">
                  <label className="sub">Your name<input id="pName" {...field('name')} required maxLength={80} autoComplete="name" /></label>
                  <label className="sub">Your job title<input id="pRole" {...field('role')} required maxLength={80} /></label>
                  <label className="sub">Your email<input id="pEmail" {...field('email')} type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" required maxLength={120} autoComplete="email" /></label>
                  <label className="sub">People you can refer<input id="pSlots" {...field('slots')} type="number" inputMode="numeric" min="1" max="20" required /></label>
                </div>
              </fieldset>
              <small>Your email is shown only to people who log in.</small>
            </PostRow>
          </div>

          <div data-step="1" hidden={step !== 1}>
            <PostRow picture="skills">
              <label htmlFor="pSkills">Required skills</label>
              <SkillBox id="pSkills" start={start.skills || ''} onChange={remember} />
              <small id="skillHint">Up to {MAX_SKILLS}. List only what the job really needs.</small>
            </PostRow>
            <PostRow picture="about">
              <label>About the role<textarea id="pAbout" {...field('about')} required minLength={30} maxLength={1000} placeholder="What will they do each day?" /></label>
            </PostRow>
            <PostRow picture="how">
              <label>How to apply <span>(optional)</span><input id="pHow" {...field('how')} maxLength={200} placeholder="Send your résumé and portfolio link." /></label>
            </PostRow>
            <PostRow picture="mail">
              <label>Hiring team email <span>(optional)</span><input id="pHr" {...field('hr')} type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" maxLength={120} placeholder="careers@company.com" /></label>
              <small>Applicants who log in can email their application here.</small>
            </PostRow>
            <PostRow picture="until">
              <label>Apply by <span>(optional)</span><input id="pUntil" {...field('until')} type="date" min={start.until && start.until < today ? start.until : today} max="2099-12-31" /></label>
            </PostRow>
          </div>

          <p className="tag" id="postErr" role="alert" hidden={!problem}>{problem}</p>
          <div className="postEnd">
            {step === 1 && <button type="button" className="btn line" id="previewBtn" onClick={openPreview}>Preview</button>}
            <button className="btn" id="postBtn" aria-disabled={saving}>{step === 0 ? 'Next' : saving ? 'Saving...' : id ? 'Save changes' : 'Post job'}</button>
          </div>
          <p className="promise">Never ask for money in return for a referral.</p>
        </form>
      </div>

      <dialog id="preview" ref={preview} aria-label="Preview of your job" onClose={() => setShown(null)} onClick={(e) => e.target === preview.current && preview.current.close()}>
        <div className="previewTop"><b>Preview</b><button type="button" className="round" aria-label="Close preview" onClick={() => preview.current.close()}><Icon name="close" /></button></div>
        {shown && <div className="jd"><JobDetails job={shown} heading="h2" preview /></div>}
      </dialog>
    </section>
  )
}
