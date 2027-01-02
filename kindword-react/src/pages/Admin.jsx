import { AuthForm } from '../components/AuthForm'
import { Icon } from '../components/Icon'
import { Loading } from '../components/Loading'
import { ADMIN_EMAIL, logOut, useAccount } from '../lib/account'
import { useData } from '../lib/data'
import { NO_ADMIN_FILTERS, setAdminFilters } from '../lib/ui'
import AdminApplications from './AdminApplications'
import AdminJobs from './AdminJobs'
import AdminOverview from './AdminOverview'

/** Asks only for the admin password, also when someone is already logged in with their own account. */
function AdminLogin({ user }) {
  // The password was right, or there is no account to check it with, so asking again does not help.
  const problem = !ADMIN_EMAIL
    ? 'The admin account is not set. Add VITE_ADMIN_EMAIL to the website settings.'
    : user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && 'The password is right, but this account is not an admin in the Firestore rules.'
  if (problem)
    return (
      <div className="card login" id="notAdmin">
        <h1>Admin login</h1>
        <p className="soft">{problem}</p>
        {user && <button type="button" className="btn" onClick={logOut}>Log out</button>}
      </div>
    )
  return <AuthForm title="Admin login" text={`Enter the admin password.${user ? ' This logs you out of your own account on this device.' : ''}`} email={ADMIN_EMAIL} />
}

export default function Admin({ tab }) {
  const data = useData()
  const { user, isAdmin } = useAccount()
  const link = (name, icon, label, n) => (
    <a href={name ? `#admin-${name}` : '#admin'} aria-current={name === tab ? 'page' : undefined}><Icon name={icon} />{label} {n != null && <b>{n}</b>}</a>
  )
  if (user && isAdmin === null) return <Loading />
  if (!isAdmin) return <section data-view="admin"><AdminLogin user={user} /></section>
  return (
    <section data-view="admin">
      <div className="admin">
        <nav id="admNav" aria-label="Admin" onClick={(e) => e.target.closest('a') && setAdminFilters(NO_ADMIN_FILTERS)}>
          <strong>Admin</strong>
          {link('', 'chart', 'Overview')}
          {link('jobs', 'suitcase', 'Jobs', data.posts.length)}
          {link('applications', 'form', 'Applications', data.asks.length)}
          <button type="button" id="admOut" onClick={logOut}>Log out</button>
        </nav>
        <div id="adm">{tab === 'jobs' ? <AdminJobs /> : tab === 'applications' ? <AdminApplications /> : <AdminOverview />}</div>
      </div>
    </section>
  )
}
