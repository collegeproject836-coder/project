import { AuthForm } from '../components/AuthForm'
import { useAccount } from '../lib/account'
import Profile from './Profile'

/** The login form, and the person's profile once they are logged in. */
export default function Account({ text = 'Post jobs, apply and follow your requests from any device.' }) {
  if (useAccount().user) return <Profile />
  return (
    <section className="band" data-view="account">
      <AuthForm title="Log in" text={text} canSignUp />
    </section>
  )
}
