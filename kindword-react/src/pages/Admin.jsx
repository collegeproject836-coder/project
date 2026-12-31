import { AdminLogin } from '../components/AdminLogin'
import { Icon } from '../components/Icon'
import { logOut, useIsAdmin } from '../lib/adminLogin'
import { useData } from '../lib/data'
import { NO_ADMIN_FILTERS, setAdminFilters } from '../lib/ui'
import AdminApplications from './AdminApplications'
import AdminJobs from './AdminJobs'
import AdminOverview from './AdminOverview'

export default function Admin({ tab }) {
  const data = useData()
  const isAdmin = useIsAdmin()
  const link = (name, icon, label, n) => (
    <a href={name ? `#admin-${name}` : '#admin'} aria-current={name === tab ? 'page' : undefined}><Icon name={icon} />{label} {n != null && <b>{n}</b>}</a>
  )
  if (!isAdmin) return <section data-view="admin"><AdminLogin /></section>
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
