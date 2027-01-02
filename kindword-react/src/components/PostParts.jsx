import { useState } from 'react'

/* Pictures for step 1, drawn to match the ones in post-icons.webp (step 2). */
const shade = (id, from, to) => <linearGradient id={id} x1="0" y1="0" x2=".7" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
const DRAWN = {
  badge: (
    <>
      <path d="M44 2L58 30M76 2L62 30" stroke="url(#pV)" strokeWidth="9" strokeLinecap="round" />
      <rect x="22" y="28" width="76" height="78" rx="15" fill="url(#pG)" /><rect x="30" y="40" width="60" height="58" rx="9" fill="url(#pW)" />
      <rect x="49" y="23" width="22" height="14" rx="6" fill="url(#pY)" />
      <circle cx="60" cy="57" r="9" fill="url(#pC)" /><path d="M44 79q2-12 16-12t16 12z" fill="url(#pC)" /><path d="M46 88h28" stroke="#9a9aae" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  building: (
    <>
      <rect x="62" y="48" width="40" height="58" rx="8" fill="url(#pV)" /><rect x="20" y="14" width="52" height="92" rx="10" fill="url(#pG)" />
      <g fill="url(#pW)"><rect x="30" y="26" width="12" height="13" rx="3.5" /><rect x="50" y="26" width="12" height="13" rx="3.5" /><rect x="30" y="47" width="12" height="13" rx="3.5" /><rect x="50" y="47" width="12" height="13" rx="3.5" /><rect x="81" y="59" width="11" height="11" rx="3" /><rect x="81" y="77" width="11" height="11" rx="3" /></g>
      <path d="M37 106V82q0-6 6-6h6q6 0 6 6v24z" fill="url(#pY)" />
    </>
  ),
  steps: (
    <>
      <rect x="16" y="72" width="26" height="34" rx="8" fill="url(#pV)" /><rect x="47" y="52" width="26" height="54" rx="8" fill="url(#pC)" /><rect x="78" y="30" width="26" height="76" rx="8" fill="url(#pG)" />
      <path d="M18 50L40 30 54 36 76 13" fill="none" stroke="url(#pY)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><path d="M64 11L79 9 78 25" fill="none" stroke="#e9b23c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  coins: (
    <>
      <g stroke="#c98d1f" strokeWidth="1.5" fill="url(#pY)"><rect x="14" y="88" width="54" height="17" rx="8.5" /><rect x="18" y="72" width="54" height="17" rx="8.5" /><rect x="13" y="56" width="54" height="17" rx="8.5" /></g>
      <circle cx="76" cy="44" r="31" fill="url(#pG)" /><circle cx="76" cy="44" r="23" fill="url(#pW)" />
      <path d="M67 33h18M67 41h18M70 33q11 0 11 6.500t-11 6.500h-2l12 12" fill="none" stroke="#0b8f74" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  person: (
    <>
      <path d="M18 104q0-38 42-38t42 38q0 3-4 3H22q-4 0-4-3z" fill="url(#pV)" /><path d="M48 66l12 15 12-15z" fill="url(#pW)" /><circle cx="60" cy="38" r="25" fill="url(#pC)" />
      <circle cx="91" cy="88" r="17" fill="url(#pG)" /><path d="M83 88l6 6 10-11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
}
const PHOTOS = ['skills', 'about', 'how', 'mail', 'until']

/** The colours that the drawn pictures share. */
export const Shades = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>{shade('pG', '#3ed0ab', '#078267')}{shade('pV', '#cbb2ff', '#8d66dc')}{shade('pC', '#ff9a8c', '#e0574f')}{shade('pY', '#ffdc7d', '#dd9d28')}{shade('pW', '#ffffff', '#ece8ee')}</defs>
  </svg>
)

/** One row of the form: a picture, a heading, and its boxes. */
export function PostRow({ picture, children }) {
  const photo = PHOTOS.indexOf(picture)
  return (
    <div className="postRow">
      {photo < 0
        ? <svg className="pic3" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="109" rx="42" ry="6" fill="#dfe2f0" /><g transform="rotate(-5 60 60)">{DRAWN[picture]}</g></svg>
        : <span className="pic3 photo" style={{ '--i': photo }} aria-hidden="true" />}
      <div>{children}</div>
    </div>
  )
}

export const MAX_SKILLS = 6
export const splitSkills = (text) => [...new Set(text.split(',').map((s) => s.trim()).filter(Boolean))]

/** Skills as tags: type one, then press Enter or a comma. The form gets them as "skills". */
export function SkillBox({ id, start, onChange, max = MAX_SKILLS }) {
  const [skills, setSkills] = useState(() => splitSkills(start))
  const [text, setText] = useState('')
  const change = (next, rest) => {
    setSkills(next)
    setText(rest)
    onChange(next)
  }
  const add = (typed, rest = '') => change(splitSkills([...skills, typed].join(',')).slice(0, max), rest)
  const type = (e) => {
    const { value } = e.target
    const cut = value.lastIndexOf(',')
    if (cut < 0) setText(value)
    else add(value.slice(0, cut), value.slice(cut + 1).trimStart())
  }
  const press = (e) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      if (text.trim()) add(text)
    } else if (e.key === 'Backspace' && !text && skills.length) change(skills.slice(0, -1), '')
  }
  const full = skills.length >= max
  return (
    <div className="tagBox" onClick={(e) => e.target === e.currentTarget && e.currentTarget.querySelector('input:not([type=hidden])').focus()}>
      {skills.map((s) => (
        <span key={s}>{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => change(skills.filter((x) => x !== s), text)}>×</button></span>
      ))}
      <input id={id} type="text" value={text} onChange={type} onKeyDown={press} onBlur={() => text.trim() && add(text)} readOnly={full} maxLength={60} enterKeyHint="enter" autoComplete="off"
        placeholder={full ? '' : skills.length ? 'Add another' : 'Type a skill, then press Enter'} aria-describedby="skillHint" />
      <input type="hidden" name="skills" value={splitSkills([...skills, text].join(',')).slice(0, max).join(', ')} />
    </div>
  )
}
