import { useRef, useState } from 'react'
import { logIn, resetPassword, signUp, whyNot } from '../lib/account'
import { Icon } from './Icon'

/** Log in, or create an account when `canSignUp` is set. The page changes by itself once it works. */
export function AuthForm({ title, text, canSignUp, level: Heading = 'h1' }) {
  const form = useRef()
  const [joining, setJoining] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const { email, password } = Object.fromEntries(new FormData(form.current))
    setBusy(true)
    setMessage('')
    try {
      await (joining ? signUp : logIn)(email.trim(), password)
    } catch (error) {
      setMessage(whyNot(error))
      setBusy(false)
    }
  }
  const forgot = async () => {
    const { email } = form.current.elements
    if (!email.reportValidity()) return
    try {
      await resetPassword(email.value.trim())
      setMessage('If this email has an account, a link to choose a new password is on its way.')
    } catch (error) {
      setMessage(whyNot(error))
    }
  }
  const eye = visible ? 'Hide password' : 'Show password'
  return (
    <form className="card login" id="login" ref={form} onSubmit={submit}>
      <Heading>{joining ? 'Create an account' : title}</Heading>
      <p className="soft">{joining ? 'It is free. Use an email you can open.' : text}</p>
      <label>Email<input id="lEmail" name="email" type="email" required maxLength={120} autoComplete="username" /></label>
      <label htmlFor="lPassword">Password {joining && <span>(at least 8 characters)</span>}</label>
      <div className="secret">
        <input id="lPassword" name="password" type={visible ? 'text' : 'password'} required minLength={joining ? 8 : undefined} autoComplete={joining ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} />
        <button type="button" aria-label={eye} title={eye} onClick={() => setVisible(!visible)}><Icon name={visible ? 'eyeOff' : 'eye'} /></button>
      </div>
      <p className="note4" id="loginMsg" role="alert">{message}</p>
      <button className="btn" aria-disabled={busy}>{busy ? 'Please wait...' : joining ? 'Create account' : 'Log in'}</button>
      <div className="more4">
        {canSignUp && <button type="button" className="quiet" id="loginSwitch" onClick={() => { setJoining(!joining); setMessage('') }}>{joining ? 'I already have an account' : 'Create an account'}</button>}
        {!joining && <button type="button" className="quiet" onClick={forgot}>Forgot password?</button>}
      </div>
    </form>
  )
}
