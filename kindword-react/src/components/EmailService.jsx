import { useState } from 'react'
import { BUILT_IN_SERVICE, callService, isServiceUrl, saveService, useEmailService } from '../lib/email'
import { toast } from '../lib/ui'

/** Admin: connects the Google Apps Script that emails applications. */
export function EmailService() {
  const url = useEmailService()
  const [message, setMessage] = useState('')
  const [checking, setChecking] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    const next = new FormData(e.currentTarget).get('url').trim()
    if (!isServiceUrl(next)) return setMessage('That is not a Web app URL. It starts with https://script.google.com/macros/s/ and ends with /exec.')
    setChecking(true)
    setMessage('Checking...')
    const answer = await callService({ action: 'check' }, next).catch(() => null)
    setChecking(false)
    if (!answer?.ok || answer.service !== 'kindword') return setMessage('No answer from that URL, so it was not saved. Check that access is set to Anyone.')
    try {
      saveService(next)
    } catch {
      return setMessage('This browser is blocking storage, so the URL was not saved.')
    }
    setMessage(
      answer.approved
        ? `Connected. ${answer.approved} ${answer.approved === 1 ? 'address or company is' : 'addresses or companies are'} approved to receive applications.`
        : 'Connected, but nobody is approved yet. Add emails to APPROVED in the script, then deploy a new version.',
    )
  }
  const turnOff = () => {
    saveService('')
    setMessage('')
    toast('Automatic email is off.')
  }
  return (
    <div className="sheet svc">
      <div className="admTop"><h2>Email service</h2><span className={`badge ${url ? '' : 'wait'}`}>{url ? 'On' : 'Off'}</span></div>
      <p>
        {url
          ? 'New applications are emailed automatically to the hiring team and referrer, with the résumé attached.'
          : 'Turn this on to email each application automatically, with the résumé attached. Follow the steps at the top of Kindword-Email-Service.gs, then paste your Web app URL here.'}
      </p>
      {!BUILT_IN_SERVICE && (
        <form id="svcForm" onSubmit={save}>
          <label>Web app URL<input id="svcUrl" key={url} name="url" type="url" required maxLength={300} placeholder="https://script.google.com/macros/s/.../exec" defaultValue={url} /></label>
          <button className="btn" disabled={checking}>Save and check</button>
          {url && <button type="button" className="btn line" id="svcOff" onClick={turnOff}>Turn off</button>}
        </form>
      )}
      <p id="svcMsg" role="status">{message}</p>
    </div>
  )
}
