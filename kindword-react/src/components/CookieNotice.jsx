import { chooseCookies, useCookieChoice } from '../lib/cookies'
import { toast } from '../lib/ui'

/** Asks once whether visits may be counted. Nothing is counted before the answer. */
export function CookieNotice() {
  if (useCookieChoice()) return null
  const choose = (value) => {
    chooseCookies(value)
    toast('Choice saved. You can change it on the Privacy page.')
  }
  return (
    <section id="cookies" aria-labelledby="cookiesTitle">
      <div>
        <h2 id="cookiesTitle">Can we count your visit?</h2>
        <p>With your permission, Google Analytics cookies show us how the site is used. We do not use them for ads. <a href="#privacy">Privacy and cookies</a></p>
      </div>
      <div className="choose">
        <button type="button" className="btn line" onClick={() => choose('no')}>No, thanks</button>
        <button type="button" className="btn line" onClick={() => choose('yes')}>Allow</button>
      </div>
    </section>
  )
}
