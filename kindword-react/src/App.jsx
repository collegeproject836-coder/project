import { useEffect, useLayoutEffect, useRef } from 'react'
import { CookieNotice } from './components/CookieNotice'
import { Dock, Footer, Header, SideMenu, Toast } from './components/Frame'
import { NewsNotice } from './components/News'
import { getAccount, useAccount } from './lib/account'
import { getData, useData } from './lib/data'
import { findJob } from './lib/jobs'
import { useAddress, useRoute } from './lib/router'
import { setUi } from './lib/ui'
import { Loading } from './components/Loading'
import Account from './pages/Account'
import Activity from './pages/Activity'
import Admin from './pages/Admin'
import Application from './pages/Application'
import Home from './pages/Home'
import HowItWorks from './pages/HowItWorks'
import Job from './pages/Job'
import Jobs from './pages/Jobs'
import Privacy from './pages/Privacy'
import Questions from './pages/Questions'
import Refer from './pages/Refer'

/* Pages that ask people to log in first, and what the login form says. They come straight back afterwards. */
const LOGIN_TEXT = {
  jobs: 'Log in to find jobs. You will come straight back here.',
  refer: 'Log in to post a job. You will come straight back here.',
}
const needsAccount = (route) => route.page === 'jobs' || route.page === 'refer' || route.page === 'application' || (route.page === 'activity' && route.tab !== 'saved')
const needsData = (route) => ['jobs', 'job', 'application', 'refer', 'activity', 'admin'].includes(route.page)

function Page({ route }) {
  const { ready, user } = useAccount()
  const data = useData()
  if (needsAccount(route) && ready && !user) return <Account text={LOGIN_TEXT[route.page]} />
  if (route.page === 'admin' && ready && !user) return <Admin tab={route.tab} />
  if (needsData(route) && !(ready && data.ready)) return <Loading offline={data.offline} />

  switch (route.page) {
    case 'jobs': return <Jobs />
    case 'job': return <Job key={route.id} id={route.id} applying={route.kind === 'apply'} />
    case 'application': return <Application key={route.id} id={route.id} />
    case 'refer': return <Refer key={route.id || 'new'} id={route.id} />
    case 'activity': return <Activity tab={route.tab} />
    case 'admin': return <Admin tab={route.tab} />
    case 'account': return ready ? <Account /> : <Loading />
    case 'how': return <HowItWorks level={1} />
    case 'questions': return <Questions level={1} />
    case 'privacy': return <Privacy />
    default: return <Home />
  }
}

function titleOf(route) {
  switch (route.page) {
    case 'job': return findJob(getData(), route.id)?.title || 'Job'
    case 'refer': return route.id ? 'Edit job' : 'Post a job'
    case 'activity': return { mine: 'My openings', saved: 'Saved jobs', sent: 'My requests' }[route.tab]
    case 'admin': return { jobs: 'Admin jobs', applications: 'Admin applications' }[route.tab] || 'Admin'
    default: return { home: 'Home', jobs: 'Find jobs', account: getAccount().user ? 'Your profile' : 'Log in', how: 'How a referral works', questions: 'Common questions', privacy: 'Privacy and cookies', application: 'Application details' }[route.page]
  }
}

export default function App() {
  const route = useRoute()
  const address = useAddress()
  const menu = useRef()
  const { ready } = useData()
  const { user } = useAccount()

  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [address])
  useEffect(() => {
    document.title = `${titleOf(route)} | Kindword`
    if (route.hash !== 'activity-mine') setUi({ notice: '' })
    if (route.page === 'admin') setUi({ afterEdit: 'admin-jobs' })
    if (route.page === 'activity') setUi({ afterEdit: 'activity-mine' })
  }, [route.hash, ready, user])

  const openMenu = () => {
    menu.current.showModal()
    menu.current.scrollTop = 0
  }
  return (
    <>
      <CookieNotice />
      <NewsNotice />
      <Header onMenu={openMenu} />
      <main data-page={route.page}><Page route={route} /></main>
      <Footer />
      <SideMenu ref={menu} />
      <Dock />
      <Toast />
    </>
  )
}
