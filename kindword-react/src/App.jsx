import { useEffect, useLayoutEffect, useRef } from 'react'
import { Dock, Footer, Header, SideMenu, Toast } from './components/Frame'
import { getData } from './lib/data'
import { findJob } from './lib/jobs'
import { useAddress, useRoute } from './lib/router'
import { setUi } from './lib/ui'
import Activity from './pages/Activity'
import Admin from './pages/Admin'
import Application from './pages/Application'
import Home from './pages/Home'
import HowItWorks from './pages/HowItWorks'
import Job from './pages/Job'
import Jobs from './pages/Jobs'
import Questions from './pages/Questions'
import Refer from './pages/Refer'

function Page({ route }) {
  switch (route.page) {
    case 'jobs': return <Jobs />
    case 'job': return <Job key={route.id} id={route.id} applying={route.kind === 'apply'} />
    case 'application': return <Application key={route.id} id={route.id} />
    case 'refer': return <Refer key={route.id || 'new'} id={route.id} />
    case 'activity': return <Activity tab={route.tab} />
    case 'admin': return <Admin tab={route.tab} />
    case 'how': return <HowItWorks level={1} />
    case 'questions': return <Questions level={1} />
    default: return <Home />
  }
}

function titleOf(route) {
  switch (route.page) {
    case 'job': return findJob(getData(), route.id)?.title || 'Job'
    case 'refer': return route.id ? 'Edit job' : 'Post a job'
    case 'activity': return { mine: 'My openings', saved: 'Saved jobs', sent: 'My requests' }[route.tab]
    case 'admin': return { jobs: 'Admin jobs', applications: 'Admin applications' }[route.tab] || 'Admin'
    default: return { home: 'Home', jobs: 'Find jobs', how: 'How a referral works', questions: 'Common questions', application: 'Application details' }[route.page]
  }
}

export default function App() {
  const route = useRoute()
  const address = useAddress()
  const menu = useRef()

  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [address])
  useEffect(() => {
    document.title = `${titleOf(route)} | Kindword`
    if (route.hash !== 'activity-mine') setUi({ notice: '' })
    if (route.page === 'admin') setUi({ afterEdit: 'admin-jobs' })
    if (route.page === 'activity') setUi({ afterEdit: 'activity-mine' })
  }, [route.hash])

  const openMenu = () => {
    menu.current.showModal()
    menu.current.scrollTop = 0
  }
  return (
    <>
      <Header onMenu={openMenu} />
      <main data-page={route.page}><Page route={route} /></main>
      <Footer />
      <SideMenu ref={menu} />
      <Dock />
      <Toast />
    </>
  )
}
