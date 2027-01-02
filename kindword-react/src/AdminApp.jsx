import { useEffect, useLayoutEffect } from 'react'
import { Toast } from './components/Frame'
import { Logo } from './components/Icon'
import { JobDetails } from './components/JobParts'
import { Loading } from './components/Loading'
import { NewsNotice } from './components/News'
import { useAccount } from './lib/account'
import { useData } from './lib/data'
import { findJob } from './lib/jobs'
import { useAddress, useRoute } from './lib/router'
import { setUi } from './lib/ui'
import Admin from './pages/Admin'
import Refer from './pages/Refer'

const Back = () => <p className="appBack"><a href="#admin-jobs">Back to jobs</a></p>

function Page({ route }) {
  const { ready, user, isAdmin } = useAccount()
  const data = useData()
  if (!ready) return <Loading />
  if (!user || !isAdmin) return <Admin tab="" /> // login
  if (!data.ready) return <Loading offline={data.offline} />

  if (route.page === 'refer') return <><Back /><Refer key={route.id || 'new'} id={route.id} /></>
  const job = route.kind === 'job' && findJob(data, route.id)
  if (job) return <><Back /><section className="band"><div className="jd"><JobDetails job={job} heading="h1" /></div></section></>
  return <Admin tab={route.page === 'admin' ? route.tab : ''} />
}

/** The Android app: the admin pages without the rest of the site. */
export default function AdminApp() {
  const route = useRoute()
  const address = useAddress()
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [address])
  useEffect(() => {
    document.title = 'Kindword Admin'
    document.body.classList.add('adminApp')
    setUi({ afterEdit: 'admin-jobs' })
  }, [])
  return (
    <>
      <header><Logo /></header>
      <main data-page={route.page}><Page route={route} /></main>
      <NewsNotice />
      <Toast />
    </>
  )
}
