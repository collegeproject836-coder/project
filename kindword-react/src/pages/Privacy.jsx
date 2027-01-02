import { IN_APP } from '../lib/app'
import { chooseCookies, useCookieChoice } from '../lib/cookies'

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL

function Statistics() {
  const on = useCookieChoice() === 'yes'
  return (
    <div className="stats">
      <p role="status">Visit statistics are <b>{on ? 'on' : 'off'}</b> in this browser.</p>
      <button type="button" className="btn line" id="statsBtn" onClick={() => chooseCookies(on ? 'no' : 'yes')}>{on ? 'Turn off' : 'Turn on'}</button>
    </div>
  )
}

/** Keep this true: change it, and the date, whenever the site starts to collect or share something else. */
export default function Privacy() {
  return (
    <section className="band" data-view="privacy">
      <div className="policy">
        <h1>Privacy and cookies</h1>
        <p className="soft">Last updated 2 January 2027</p>

        <h2>What we keep</h2>
        <ul>
          <li><b>Your account:</b> your email address. Google Firebase handles your password, and we cannot see it. If you continue with Google, Google also gives us your name and profile picture address.</li>
          <li><b>Your profile, if you fill it in:</b> your name, job title, city, skills, job preferences, education and résumé.</li>
          <li><b>When you apply:</b> your name, email, note, skills, résumé, and the progress of your application.</li>
          <li><b>When you post a job:</b> the job details, your name and role, your email, and the hiring team’s email if you add one.</li>
        </ul>
        <p>We use these details only to run Kindword and connect job seekers with the people who refer them. We do not sell them.</p>

        <h2>Who can see it</h2>
        <ul>
          <li><b>Your profile</b> can be seen only by you. When you apply for a job, its details fill in the form, and you choose what to send.</li>
          <li><b>Your application</b> can be seen by the person who posted the job and by the Kindword admin.</li>
          <li><b>If your application is emailed,</b> the referrer or hiring team also receives your details. The apply form tells you when this happens automatically.</li>
          <li><b>A job you post</b> is public, with your name and role. Your email and the hiring team’s email are shown only to people who are logged in.</li>
          <li><b>Google</b> stores the data for us, in its Firebase service.</li>
        </ul>

        <h2>{IN_APP ? 'What stays on your phone' : 'Cookies and browser storage'}</h2>
        <p>{IN_APP ? 'The app' : 'The site'} needs to remember a few things to work: that you are logged in, the jobs you saved or rejected, and a job draft if you save one.{!IN_APP && ' It also remembers your cookie choice.'}</p>
        {IN_APP ? (
          <p>The app does not use statistics or advertising cookies. If you allow notifications, the app uses your login to look for news about your jobs and applications, also when it is closed. Google’s messaging service wakes it up, without seeing your details. You can turn this off in <a href="#account">your profile</a>.</p>
        ) : (
          <>
            <p>If you allow it, Google Analytics also sets cookies whose names start with <b>_ga</b>. Google then receives details such as the pages you open, your type of device and your approximate location. We do not use them for ads. Turning statistics off removes these cookies.</p>
            <Statistics />
          </>
        )}

        <h2>Removing your details</h2>
        <ul>
          <li><b>Your profile:</b> change or empty its details, and remove the résumé, in <a href="#account">your profile</a>.</li>
          <li><b>An application:</b> withdraw it in <a href="#activity">My requests</a>. This deletes it and the résumé file from Kindword, but not emails that were already sent.</li>
          <li><b>A job:</b> remove it in <a href="#activity-mine">My openings</a>. Applications for it stay until the applicant withdraws them or the admin deletes them.</li>
          {CONTACT && <li><b>Your account, or anything else:</b> email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</li>}
        </ul>
        <p>We keep your details until you or the admin removes them.</p>
      </div>
    </section>
  )
}
