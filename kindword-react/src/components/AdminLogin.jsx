import { useRef, useState } from 'react'
import { logIn } from '../lib/adminLogin'
import { Icon } from './Icon'

export function AdminLogin() {
  const input = useRef()
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  const [checking, setChecking] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (checking) return
    setChecking(true)
    setMessage('')
    try {
      if (await logIn(input.current.value)) return
      setMessage('That password is not right. Try again.')
    } catch {
      setMessage('This page needs a secure address (https) to check the password.')
    }
    setChecking(false)
    input.current.select()
  }
  return (
    <form className="card" id="adminLogin" onSubmit={submit}>
      <h1>Admin login</h1>
      <p className="soft">Enter the admin password to manage jobs and applications.</p>
      <input type="text" name="username" defaultValue="admin" autoComplete="username" hidden readOnly />
      <label htmlFor="adminPassword">Password</label>
      <div className="secret">
        <input ref={input} id="adminPassword" type={visible ? 'text' : 'password'} required autoFocus autoComplete="current-password" autoCapitalize="none" spellCheck={false} aria-describedby="adminError" />
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          <Icon name={visible ? 'eyeOff' : 'eye'} />
        </button>
      </div>
      <p className="tag" id="adminError" role="alert">{message}</p>
      <button className="btn" aria-disabled={checking}>{checking ? 'Checking...' : 'Log in'}</button>
    </form>
  )
}
