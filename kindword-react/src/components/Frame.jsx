import { useEffect, useRef } from 'react'
import { useAccount } from '../lib/account'
import { update, useData } from '../lib/data'
import { myApplications, myJobs } from '../lib/jobs'
import { menuPage, toTopIfHere, useRoute } from '../lib/router'
import { setUi, useUi } from '../lib/ui'
import { Icon, Logo } from './Icon'

const here = (yes) => (yes ? 'page' : undefined)

function toSettings() {
  const settings = document.getElementById('settings')
  settings.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  settings.focus({ preventScroll: true })
}

export function Header({ onMenu }) {
  const page = menuPage(useRoute())
  const { user } = useAccount()
  const link = (to, label, className) => <a href={`#${to}`} className={className} aria-current={here(to === page)}>{label}</a>
  return (
    <header>
      <Logo />
      <nav aria-label="Main">
        {link('home', 'Home')}
        {link('jobs', 'Find jobs')}
        {link('activity', 'My activity')}
        {link('how', 'How it works', 'wideOnly')}
      </nav>
      <div className="actions">
        <a href="#activity-saved" aria-label="Saved jobs"><Icon name="bookmark" /><span>Saved jobs</span></a>
        <a href="#account" id="accountLink" aria-label={user ? 'Your profile' : 'Log in'} aria-current={here(page === 'account')}><Icon name="person" /><span>{user ? 'Profile' : 'Log in'}</span></a>
        <a href="#refer" className="btn"><span aria-hidden="true" style={{ fontSize: 22 }}>+</span> Post a job</a>
      </div>
      {page === 'account' && user && <button id="gearBtn" type="button" aria-label="Account settings" onClick={toSettings}><Icon name="gear" /></button>}
      <button id="menuBtn" type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={onMenu}><Icon name="menu" /></button>
    </header>
  )
}

const FOOTER = [
  ['For job seekers', [['jobs', 'Find jobs'], ['activity', 'My requests'], ['activity-saved', 'Saved jobs']]],
  ['For employees', [['refer', 'Post a job'], ['activity-mine', 'My openings']]],
  ['Learn more', [['how', 'How a referral works'], ['questions', 'Common questions'], ['privacy', 'Privacy and cookies']]],
]

export function Footer() {
  return (
    <footer onClick={toTopIfHere}>
      <div className="foot">
        <div>
          <Logo size={40} color="#2f63f2" />
          <p className="say">Job referrals from people who work there.</p>
          <div className="safe">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8 3v6q0 7-8 10-8-3-8-10v-6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
            <p><b>Finding jobs and asking for a referral are free.</b> If anyone asks you for money, do not pay and stop talking to them.</p>
          </div>
        </div>
        {FOOTER.map(([title, links], i) => (
          <nav key={title} aria-labelledby={`f${i + 1}`} style={{ display: 'block' }}>
            <h2 id={`f${i + 1}`}>{title}</h2>
            <ul>{links.map(([to, label]) => <li key={to}><a href={`#${to}`}>{label}</a></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="fine">
        <p>Your applications are seen only by the person who posted the job and by Kindword.</p>
        <p>© 2026 Kindword</p>
      </div>
    </footer>
  )
}

/** The menu that slides in on phones. */
export function SideMenu({ ref }) {
  const data = useData()
  const { user } = useAccount()
  const route = useRoute()
  const page = route.kind === 'edit' ? 'activity-mine' : ['job', 'application'].includes(route.page) ? menuPage(route) : route.hash
  const counts = { activity: myApplications(data).length, 'activity-saved': data.saved.length, 'activity-mine': myJobs(data).length }

  useEffect(() => {
    const wide = matchMedia('(min-width:761px)')
    const close = () => wide.matches && ref.current.close()
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [ref])

  const onClick = (e) => {
    if (e.target === ref.current || e.target.closest('a,button')) ref.current.close()
    toTopIfHere(e)
  }
  const link = (to, icon, label, n) => (
    <a href={`#${to}`} aria-current={here(to === page)}><Icon name={icon} />{label} {counts[to] > 0 && <b data-n={n}>{counts[to]}</b>}</a>
  )
  return (
    <dialog id="side" aria-label="Menu" ref={ref} onClick={onClick}>
      <div className="sideTop">Menu<button type="button" aria-label="Close menu"><Icon name="close" /></button></div>
      <nav aria-label="All pages">
        <a className="btn" href="#refer" aria-current={here(page === 'refer')}><Icon name="plus" />Post a job</a>
        {link('home', 'home', 'Home')}
        {link('jobs', 'searchFill', 'Find jobs')}
        <h2>My activity</h2>
        {link('activity', 'plane', 'My requests', 'sent')}
        {link('activity-saved', 'bookmark', 'Saved jobs', 'saved')}
        {link('activity-mine', 'bag', 'My openings', 'mine')}
        {link('account', 'person', user ? 'Your profile' : 'Log in')}
        <h2>Help</h2>
        {link('how', 'route', 'How a referral works')}
        {link('questions', 'question', 'Common questions')}
        {link('privacy', 'shield', 'Privacy and cookies')}
      </nav>
    </dialog>
  )
}

/** The bar at the bottom of the screen on phones. */
export function Dock() {
  const page = menuPage(useRoute())
  const { user } = useAccount()
  const link = (to, icon, label, className) => <a href={`#${to}`} className={className} aria-current={here(to === page)}><Icon name={icon} />{label}</a>
  return (
    <nav id="dock" aria-label="Menu" onClick={(e) => toTopIfHere(e, true)}>
      {link('home', 'home', 'Home')}
      {link('jobs', 'searchFill', 'Find jobs')}
      {link('refer', 'plusBig', 'Post', 'add')}
      {link('activity', 'clipboard', 'My activity')}
      {link('account', 'personFill', user ? 'Profile' : 'Log in')}
    </nav>
  )
}

export function Toast() {
  const { toast, storageBlocked } = useUi()
  const timer = useRef()
  useEffect(() => {
    if (!toast) return
    timer.current = setTimeout(() => setUi({ toast: null }), 6000)
    return () => clearTimeout(timer.current)
  }, [toast])

  const undo = () => {
    update(toast.undo)
    setUi({ toast: null })
  }
  return (
    <div id="toast" role="status" hidden={!toast}>
      {toast?.text}
      {toast && storageBlocked && ' This browser is blocking storage, so it will be lost when you leave.'}
      {toast?.undo && <button type="button" onClick={undo}>Undo</button>}
    </div>
  )
}
