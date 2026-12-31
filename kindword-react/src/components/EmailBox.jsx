import { useRef } from 'react'
import { WHY_NOT_SENT, canEmail, chosenRecipients, emailAgain, emailLinks, emailText, markEmailed, recipients, sendAutomatically, useEmailService } from '../lib/email'
import { dateTime } from '../lib/format'
import { afterRender, mark, setUi, toast, useUi } from '../lib/ui'
import { Icon } from './Icon'

function Sending() {
  return (
    <div className="panel mailed busy3" role="status">
      <Icon name="spinner" />
      <div><h2>Sending your application</h2><p>Keep this page open for a moment.</p></div>
    </div>
  )
}

function Sent({ job, application: a }) {
  const again = () => {
    emailAgain(a.id)
    afterRender(() => document.getElementById('mailMsg')?.focus())
  }
  return (
    <div className="panel mailed">
      <Icon name="check" />
      <div>
        <h2>Application emailed</h2>
        <p>{a.mailedTo?.length > 0 && `To ${a.mailedTo.join(' and ')}, `}{dateTime(a.mailed)}</p>
        {a.auto && a.file && <p>{a.file} was attached.</p>}
        {a.mailRefused?.length > 0 && <p>Not sent to {a.mailRefused.join(', ')}, because that address is not approved.</p>}
      </div>
      {canEmail(job, a) && <button type="button" className="quiet" data-mail="undo" onClick={again}>Send again</button>}
    </div>
  )
}

/** Lets the applicant email the application, or shows that it was sent. */
export function EmailBox({ job, application: a }) {
  const { drafts, skipped, emailOpened, sending } = useUi()
  const automatic = !!useEmailService()
  const message = useRef()

  if (sending[a.id]) return <Sending />
  if (a.mailed) return <Sent job={job} application={a} />
  if (!canEmail(job, a)) return null

  const to = chosenRecipients(job, a, skipped)
  const ready = emailText(job, a, to)
  const text = drafts[a.id] ?? ready
  const links = emailLinks(job, a, to, text)
  const failed = automatic && a.mailFail
  const opened = emailOpened[a.id]
  const off = to.length ? {} : { 'aria-disabled': true, tabIndex: -1 }

  const choose = (kind, on) => setUi((s) => ({ skipped: { ...s.skipped, [a.id]: { ...s.skipped[a.id], [kind]: !on } } }))
  const edit = (value) => mark('drafts', a.id, value === ready ? undefined : value)
  const open = (link) => {
    mark('emailOpened', a.id, true)
    if (link.mustPaste)
      navigator.clipboard.writeText(text).then(
        () => toast('Your message was copied. Paste it into the email.'),
        () => toast('Copy your message from here and paste it into the email.'),
      )
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Message copied.')
    } catch {
      message.current.focus()
      message.current.select()
      toast('The message is selected. Copy it now.')
    }
  }
  const done = () => {
    markEmailed(a.id, to)
    toast('Marked as sent.')
    afterRender(() => document.querySelector('.mailed [data-mail]')?.focus())
  }

  return (
    <div className="panel mailer">
      <h2>Email your application</h2>
      {automatic && (
        <div className={`auto3${failed ? ' bad3' : ''}`} role="status">
          <p>{failed ? WHY_NOT_SENT[failed] : 'Send it for you now, with your résumé attached if you added one.'}</p>
          <button type="button" className="btn" data-mail="auto" disabled={!to.length} onClick={() => sendAutomatically(a.id)}>{failed ? 'Try again' : 'Send now'}</button>
        </div>
      )}
      <p>{automatic && 'Or send it yourself. '}Your email is ready. Open it, check it, then press Send.</p>
      <fieldset>
        <legend className="srOnly">Send to</legend>
        <div className="who3">
          {recipients(job).map((r) => (
            <label key={r.kind}>
              <input type="checkbox" data-mailto={r.kind} checked={to.some((x) => x.kind === r.kind)} onChange={(e) => choose(r.kind, e.target.checked)} />
              <span><small>{r.label}</small><b>{r.email}</b></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>Message<textarea id="mailMsg" ref={message} maxLength={3000} value={text} onChange={(e) => edit(e.target.value)} /></label>
      {a.file && <p className="pin2"><span>Attach your résumé before you send: <b>{a.file}</b>. Websites cannot attach files to an email for you.</span></p>}
      <div className="row">
        <a className="btn" id="mailApp" href={links.app.url} onClick={() => open(links.app)} {...off}>Open in email app</a>
        <a className="btn line" id="mailWeb" href={links.gmail.url} target="_blank" rel="noopener noreferrer" onClick={() => open(links.gmail)} {...off}>Open in Gmail</a>
        <button type="button" className="btn line" data-mail="copy" onClick={copy}>Copy message</button>
      </div>
      <p className="tag" role="status" id="mailNone">{!to.length && 'Choose at least one person to email.'}</p>
      <div className={`done2${opened ? ' ask3' : ''}`} id="mailDone" role="status">
        <p>{opened ? 'Did you press Send in your email?' : 'Already sent it?'}</p>
        <button type="button" className="quiet" data-mail="sent" onClick={done}>Yes, I sent it</button>
      </div>
    </div>
  )
}
