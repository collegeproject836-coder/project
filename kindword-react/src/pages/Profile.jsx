import { useRef, useState } from 'react'
import { EditProfile } from '../components/EditProfile'
import { NewsSetting } from '../components/News'
import { Icon } from '../components/Icon'
import { logOut, useAccount } from '../lib/account'
import { useData } from '../lib/data'
import { myApplications } from '../lib/jobs'
import { useProfile } from '../lib/profile'

const join = (...parts) => parts.filter(Boolean).join(' · ')
/** Requests that got at least this far, even if they were closed later. */
const reached = (requests, status) => requests.filter((a) => Math.max(a.status, a.stopped || 0) >= status).length

function Detail({ picture, title, text, onClick }) {
  return (
    <li>
      <button type="button" data-edit={title} onClick={onClick}>
        <span className="pic4" style={{ '--i': picture }} aria-hidden="true" />
        <span><b>{title}</b><small>{text}</small></span>
        <Icon name="chevronRight" />
      </button>
    </li>
  )
}

/** What people see after they log in or create an account. */
export default function Profile() {
  const { user, isAdmin } = useAccount()
  const { profile, ready, failed } = useProfile()
  const data = useData()
  const [part, setPart] = useState('')
  const opener = useRef()
  const edit = (name) => (e) => {
    opener.current = e.currentTarget
    setPart(name)
  }
  const requests = myApplications(data)
  const number = (n) => (data.ready ? n : '–')
  const isNew = !profile.name

  return (
    <section className="band" data-view="profile" aria-busy={!ready}>
      <div className="hello">
        <div className="helloText">
          <h1>{!ready ? 'Your profile' : isNew ? 'Welcome to Kindword' : profile.name}</h1>
          {profile.title ? <p>{profile.title}</p> : ready && <p>{isNew ? 'Add your name to start your profile.' : 'Add your job title'}</p>}
          {profile.city && <p className="from"><Icon name="pin" />{profile.city}</p>}
          <button type="button" className="btn" id="editProfile" disabled={!ready} onClick={edit('about')}>{isNew ? 'Complete profile' : 'Edit profile'}</button>
        </div>
        <span className="wave" aria-hidden="true" />
      </div>
      {failed && <p className="tag" role="alert">Your profile could not be loaded. Check your connection, then open this page again.</p>}

      <div className="mine2">
        <div>
          <div className="mineHead"><h2>Referral activity</h2><a href="#activity">View all</a></div>
          <dl className="three" id="myNumbers">
            <div><dt>Requests</dt><dd>{number(requests.length)}</dd></div>
            <div><dt>Referred</dt><dd>{number(reached(requests, 1))}</dd></div>
            <div><dt>Interviews</dt><dd>{number(reached(requests, 3))}</dd></div>
          </dl>
          <div className="mineHead"><h2>Skills</h2>{profile.skills.length > 0 && <button type="button" id="editSkills" onClick={edit('skills')}>Edit<span className="hush"> skills</span></button>}</div>
          <ul className="mySkills" id="mySkills">
            {profile.skills.map((s) => <li key={s}>{s}</li>)}
            {!profile.skills.length && <li><button type="button" id="addSkills" disabled={!ready} onClick={edit('skills')}><Icon name="plus" />Add skills</button></li>}
          </ul>
        </div>
        <div>
          <div className="mineHead"><h2>Career details</h2></div>
          <ul className="career">
            <Detail picture={0} title="Résumé" text={profile.file || 'Add a PDF to use when you apply'} onClick={edit('resume')} />
            <Detail picture={1} title="Job preferences" text={join(profile.work, profile.place) || 'Add the kind of work you want'} onClick={edit('work')} />
            <Detail picture={2} title="Education" text={join(profile.course, profile.subject) || 'Add your course'} onClick={edit('study')} />
          </ul>
          <p className="soft onlyYou">Only you can see this page. Your details fill in the form when you apply for a job.</p>
        </div>
      </div>

      <div className="settings" id="settings" tabIndex={-1}>
        <h2>Account</h2>
        <p>Logged in as <b>{user.email || 'the admin'}</b></p>
        <NewsSetting />
        <div className="row">
          {isAdmin && <a className="btn" href="#admin">Open admin</a>}
          <button type="button" className="btn line" id="logOut" onClick={logOut}>Log out</button>
        </div>
      </div>
      {part && <EditProfile part={part} profile={profile} onClose={() => { setPart(''); opener.current?.isConnected && opener.current.focus() }} />}
    </section>
  )
}
