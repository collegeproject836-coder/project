import { useAccount } from '../lib/account'
import { ADMIN_APP } from '../lib/app'
import { CAN_NOTIFY, allowNews, stopNews, useNews } from '../lib/news'

/** Asks once, after logging in to the app. Android then shows its own question. It looks like the cookie question, which apps do not have. */
export function NewsNotice() {
  const state = useNews()
  const { user, isAdmin } = useAccount()
  if (!CAN_NOTIFY || state !== 'ask' || !user || (ADMIN_APP && !isAdmin)) return null
  return (
    <section id="cookies" aria-labelledby="newsTitle">
      <div>
        <h2 id="newsTitle">Turn on notifications?</h2>
        <p>{ADMIN_APP ? 'We tell you when someone posts a job or applies for one.' : 'We tell you when your application moves forward, and when someone applies to your job.'}</p>
      </div>
      <div className="choose">
        <button type="button" className="btn line" id="newsNo" onClick={stopNews}>Not now</button>
        <button type="button" className="btn" id="newsYes" onClick={allowNews}>Allow</button>
      </div>
    </section>
  )
}

/** The switch in Profile, and in Overview of the admin app. */
export function NewsSetting() {
  const on = useNews() === 'on'
  if (!CAN_NOTIFY) return null
  return (
    <div className="stats">
      <p role="status">Notifications are <b>{on ? 'on' : 'off'}</b>.</p>
      <button type="button" className="btn line" id="newsBtn" onClick={on ? stopNews : allowNews}>{on ? 'Turn off' : 'Turn on'}</button>
    </div>
  )
}
