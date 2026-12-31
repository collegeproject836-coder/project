import { AuthForm } from '../components/AuthForm'
import { logOut, useAccount } from '../lib/account'

export default function Account({ text = 'Post jobs, apply and follow your requests from any device.' }) {
  const { user, isAdmin } = useAccount()
  return (
    <section className="band" data-view="account">
      {user ? (
        <div className="card login" id="account">
          <h1>Your account</h1>
          <p className="soft">You are logged in as <b>{user.email}</b>.</p>
          {isAdmin && <a className="btn" href="#admin">Open admin</a>}
          <button type="button" className="btn line" id="logOut" onClick={logOut}>Log out</button>
        </div>
      ) : (
        <AuthForm title="Log in" text={text} canSignUp />
      )}
    </section>
  )
}
