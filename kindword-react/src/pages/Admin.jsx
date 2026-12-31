import { AuthForm } from '../components/AuthForm'
import { Icon } from '../components/Icon'
import { Loading } from '../components/Loading'
import { ADMIN_EMAIL, logOut, useAccount } from '../lib/account'
import { useData } from '../lib/data'
import { NO_ADMIN_FILTERS, setAdminFilters } from '../lib/ui'
import AdminApplications from './AdminApplications'
import AdminJobs from './AdminJobs'
import AdminOverview from './AdminOverview'

export default function Admin({ tab }) {
  const data = useData()
  const { user, isAdmin } = useAccount()
  const link = (name, icon, label, n) => (
    <a href={name ? `#admin-${name}` : '#admin'} aria-current={name === tab ? 'page' : undefined}><Icon name={icon} />{label} {n != null && <b>{n}</b>}</a>
  )
  if (!user) return <section data-view="admin"><AuthForm title="Admin login" text={ADMIN_EMAIL ? 'Enter the admin password to manage jobs and applications.' : 'Use your admin email and password.'} email={ADMIN_EMAIL} /></section>
  if (isAdmin === null) return <Loading />
  if (!isAdmin)
    return (
      <section data-view="admin">
        <div className="card login" id="notAdmin">
          <h1>Not an admin</h1>
          <p className="soft">You are logged in as <b>{user.email}</b>, which cannot open this page.</p>
          <button type="button" className="btn" onClick={logOut}>Log out</button>
        </div>
      </section>
    )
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
