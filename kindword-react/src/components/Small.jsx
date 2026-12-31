import { CLOSED, STAGES } from '../lib/jobs'
import { Icon } from './Icon'

const TONES = ['#0a3cc9', '#5b3fc4', '#0b7253', '#a85a00', '#b53a2c']

/** The same name always gets the same colour. */
export function toneOf(name) {
  let sum = 0
  for (const c of name) sum += c.charCodeAt(0)
  return TONES[sum % 5]
}

/** Coloured initials for a company or a person. */
export function Mark({ name }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('') || '?'
  return <span className="mark" aria-hidden="true" style={{ '--t': toneOf(name) }}>{initials.toUpperCase()}</span>
}

export function StatusBadge({ status }) {
  return <span className={`badge ${status < 0 ? 'no' : status < 2 ? 'wait' : ''}`}>{status < 0 ? CLOSED : STAGES[status]}</span>
}

/** One number in the strip on Home and My openings. */
export function Figure({ icon, label, value }) {
  return (
    <div>
      <i><Icon name={icon} /></i>
      <p><span>{label}</span><b>{value}</b></p>
    </div>
  )
}

export function Skills({ list, has = [] }) {
  return <div className="skills">{list.map((s) => <span key={s} className={has.includes(s) ? 'has' : undefined}>{s}</span>)}</div>
}

export function Options({ list, first }) {
  return (
    <>
      {first && <option value="">{first}</option>}
      {list.map((x) => <option key={x}>{x}</option>)}
    </>
  )
}
