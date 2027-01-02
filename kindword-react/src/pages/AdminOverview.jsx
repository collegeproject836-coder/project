import { EmailService } from '../components/EmailService'
import { Icon } from '../components/Icon'
import { Mark, StatusBadge } from '../components/Small'
import { NewsSetting } from '../components/News'
import { ADMIN_APP } from '../lib/app'
import { useData } from '../lib/data'
import { DAY, ago, shortDate } from '../lib/format'
import { STATUSES, jobOf, liveJobs, newestFirst } from '../lib/jobs'
import { go } from '../lib/router'
import { NO_ADMIN_FILTERS, mark, setAdminFilters } from '../lib/ui'

function Tile({ to, stage = '', icon, label, value, note, due }) {
  return (
    <a href={`#${to}`} className={due ? 'due' : undefined} onClick={() => setAdminFilters({ ...NO_ADMIN_FILTERS, stage })}>
      <span>{label}</span>
      <b>{value}</b>
      <small>{note}</small>
      <i aria-hidden="true"><Icon name={icon} /></i>
    </a>
  )
}

function DayChart({ asks }) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Array.from({ length: 15 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - 13 + i)
    return +d
  })
  const bars = days.slice(0, 14).map((start, i) => {
    const n = asks.filter((a) => a.at >= start && (i === 13 || a.at < days[i + 1])).length
    return { name: shortDate(start), n }
  })
  const most = Math.max(...bars.map((b) => b.n))
  const top = Math.max(2, most + (most % 2)) // even, so the middle line is a whole number
  const total = bars.reduce((sum, b) => sum + b.n, 0)
  const summary = `${total} in the last 14 days. ${bars.filter((b) => b.n).map((b) => `${b.name}: ${b.n}`).join(', ')}`
  return (
    <div className="sheet">
      <h2>Applications in the last 14 days</h2>
      <div className="days" role="img" aria-label={summary}>
        <em style={{ top: 0 }}>{top}</em>
        <em style={{ top: '50%' }}>{top / 2}</em>
        <em style={{ top: '100%' }}>0</em>
        {bars.map((b) => <div key={b.name}>{b.n > 0 && <i style={{ height: `${(b.n / top) * 100}%` }} />}<u>{b.name}: {b.n}</u></div>)}
      </div>
      <div className="dayAxis" aria-hidden="true"><span>{bars[0].name}</span><span>{bars[7].name}</span><span>Today</span></div>
    </div>
  )
}

function StageChart({ asks }) {
  const rows = STATUSES.map(([status, label]) => ({ status, label, n: asks.filter((a) => a.status === status).length }))
  const top = Math.max(1, ...rows.map((r) => r.n))
  const show = (stage) => {
    setAdminFilters({ stage, applications: '' })
    go('admin-applications')
  }
  return (
    <div className="sheet">
      <h2>Applications by status</h2>
      <div className="stages">
        {rows.map(({ status, label, n }) => (
          <button key={status} data-astage={status} title={`${label}: ${n} of ${asks.length}`} onClick={() => show(status)}>
            <span>{label}</span>
            <span><i className={n ? undefined : 'zero'} style={n ? { width: `${(n / top) * 100}%` } : undefined} /></span>
            <b>{n}</b>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function AdminOverview() {
  const data = useData()
  const { asks, posts } = data
  const live = liveJobs(data).length
  const hidden = posts.length - live
  const waiting = asks.filter((a) => a.status === 0).sort((a, b) => a.at - b.at)
  const latest = [...asks].sort(newestFirst).slice(0, 5)
  const thisWeek = asks.filter((a) => Date.now() - a.at < 7 * DAY).length

  const review = (a) => {
    mark('folded', a.id, false)
    setAdminFilters({ stage: '', applications: 'REF-' + a.ref })
    go('admin-applications')
  }
  return (
    <>
      <div className="admTop">
        <div>
          <h1>Overview</h1>
          <p>{waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'person is' : 'people are'} waiting for a reply.` : 'Everyone has had a reply.'}</p>
        </div>
      </div>
      <div className="tiles">
        <Tile to="admin-jobs" icon="bag" label="Live jobs" value={live} note={hidden ? `${hidden} hidden` : 'None hidden'} />
        <Tile to="admin-applications" icon="form" label="Applications" value={asks.length} note={`${thisWeek} in the last 7 days`} />
        <Tile to="admin-applications" stage={0} icon="clock" label="Need a reply" value={waiting.length} due={waiting.length > 0} note={waiting.length ? `Oldest: ${ago(waiting[0].at).toLowerCase()}` : 'All answered'} />
        <Tile to="admin-applications" stage={2} icon="trend" label="Referred" value={asks.filter((a) => a.status >= 2).length} note="In review or further" />
      </div>
      <div className="half wideL">
        <DayChart asks={asks} />
        <StageChart asks={asks} />
      </div>
      <div className="half wideL">
        {latest.length ? (
          <div className="sheet newest">
            <div className="admTop"><h2>Latest applications</h2><a className="quiet" href="#admin-applications" onClick={() => setAdminFilters(NO_ADMIN_FILTERS)}>See all</a></div>
            <ul className="waits">
              {latest.map((a) => (
                <li key={a.id}>
                  <Mark name={a.name} />
                  <div><b>{a.name}</b><small>{jobOf(data, a).title}, {ago(a.at).toLowerCase()}</small></div>
                  <StatusBadge status={a.status} />
                  <button className="quiet" aria-label={`View form from ${a.name}`} onClick={() => review(a)}>View form</button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="sheet"><h2>Latest applications</h2><p className="soft" style={{ marginTop: 10 }}>No applications yet.</p></div>
        )}
        <div className="sheet">
          <h2>Waiting longest</h2>
          {waiting.length ? (
            <ul className="waits">
              {waiting.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <div><b>{a.name}</b><small>Applied {ago(a.at).toLowerCase()}</small></div>
                  <button className="quiet" aria-label={`Review ${a.name}`} onClick={() => review(a)}>Review</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="soft" style={{ marginTop: 10 }}>Nobody is waiting for a reply.</p>
          )}
        </div>
      </div>
      <NewsSetting />
      {!ADMIN_APP && <EmailService />}
    </>
  )
}
