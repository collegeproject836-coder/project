import { useEffect, useRef, useState } from 'react'
import { problemSaving } from '../lib/actions'
import { getAccount } from '../lib/account'
import { MAX_PROFILE_SKILLS, saveProfile, saveProfileResume } from '../lib/profile'
import { openResume, pdfProblem } from '../lib/resume'
import { toast } from '../lib/ui'
import { Icon } from './Icon'
import { SkillBox, splitSkills } from './PostParts'
import { Options } from './Small'

const WORK = ['Full-time', 'Part-time', 'Internship', 'Contract']
const PLACES = ['On-site', 'Hybrid', 'Remote']

const TITLES = { about: 'Edit profile', skills: 'Your skills', resume: 'Your résumé', work: 'Job preferences', study: 'Education' }

function Boxes({ part, profile }) {
  const box = (name, label, props) => <label>{label}<input id={`my-${name}`} name={name} defaultValue={profile[name]} maxLength={80} {...props} /></label>
  switch (part) {
    case 'about':
      return (
        <>
          {box('name', 'Full name', { required: true, autoComplete: 'name' })}
          {box('title', 'Job title', { placeholder: 'For example: Frontend developer', autoComplete: 'organization-title' })}
          {box('city', 'City', { placeholder: 'For example: Chennai, India' })}
        </>
      )
    case 'skills':
      return (
        <div>
          <label htmlFor="my-skills">Skills</label>
          <SkillBox id="my-skills" start={profile.skills.join(',')} onChange={() => {}} max={MAX_PROFILE_SKILLS} />
          <small id="skillHint">Up to {MAX_PROFILE_SKILLS}. Press Enter or a comma after each one.</small>
        </div>
      )
    case 'work':
      return (
        <>
          <label>Type of work<select id="my-work" name="work" defaultValue={profile.work}><Options list={WORK} first="Any" /></select></label>
          <label>Place of work<select id="my-place" name="place" defaultValue={profile.place}><Options list={PLACES} first="Any" /></select></label>
        </>
      )
    case 'study':
      return (
        <>
          {box('course', 'Course', { placeholder: 'For example: B.Com' })}
          {box('subject', 'Subject', { placeholder: 'For example: Computer Applications' })}
        </>
      )
    default:
      return (
        <label>{profile.file ? 'Choose a new PDF' : 'Choose a PDF'} <span>(up to 5 MB)</span>
          <input id="my-file" name="file" type="file" required accept="application/pdf,.pdf" onChange={(e) => {
            e.target.setCustomValidity(pdfProblem(e.target.files[0]))
            e.target.reportValidity()
          }} />
        </label>
      )
  }
}

/** The window where one part of the profile is changed. */
export function EditProfile({ part, profile, onClose }) {
  const window = useRef(), busy = useRef(false)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const resume = part === 'resume'

  useEffect(() => {
    window.current.showModal()
  }, [])

  const save = async (change, message) => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setProblem('')
    try {
      await change()
      toast(message)
      window.current?.close()
    } catch (error) {
      setProblem(problemSaving(error))
      setSaving(false)
      busy.current = false
    }
  }
  const submit = (e) => {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.target))
    if (resume) return save(() => saveProfileResume(values.file), 'Résumé saved.')
    const changes = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, k === 'skills' ? splitSkills(v) : v.trim()]))
    if (part === 'about' && !changes.name) return setProblem('Enter your name.')
    save(() => saveProfile(changes), 'Profile saved.')
  }

  return (
    <dialog id="editor" ref={window} aria-labelledby="editorTitle" onClose={onClose} onMouseDown={(e) => e.target === window.current && window.current.close()}>
      <form onSubmit={submit}>
        <div className="editorTop"><h2 id="editorTitle">{TITLES[part]}</h2><button type="button" className="round" aria-label="Close" onClick={() => window.current.close()}><Icon name="close" /></button></div>
        {resume && profile.file && (
          <div className="myFile">
            <p>{profile.file}</p>
            <button type="button" id="openMine" onClick={() => openResume(getAccount().user.uid, 'profiles', profile.file)}>Open</button>
            <button type="button" id="removeMine" onClick={() => save(() => saveProfileResume(null), 'Résumé removed.')}>Remove</button>
          </div>
        )}
        <Boxes part={part} profile={profile} />
        <p className="tag" role="alert" id="editorErr" hidden={!problem}>{problem}</p>
        <button className="btn" id="saveMine" aria-disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
      </form>
    </dialog>
  )
}
