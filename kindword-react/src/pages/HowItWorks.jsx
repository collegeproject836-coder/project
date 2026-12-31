import { useEffect, useRef } from 'react'
import { animateRoute } from '../lib/referralRoute'

const PLANE = (
  <svg className="plane" viewBox="0 0 32 30" aria-hidden="true">
    <path d="M2 12L30 4 19 26l-6-8z" />
    <path d="M30 4L13 18l-1 8 5-4" />
  </svg>
)

function Stop({ n, staff, arrives, title, children }) {
  return (
    <div className={`stop ${staff ? 'staff' : 'seek'}`}>
      <span className="num">{n}</span>
      {arrives && PLANE}
      <div className="who"><span className={`pic${staff ? '' : ' her'}`} />{staff ? 'An employee' : 'A job seeker'}</div>
      <h4>{title}</h4>
      <p>{children}</p>
    </div>
  )
}

/** Shown on its own page and on Home. `level` is the heading level there. */
export default function HowItWorks({ level }) {
  const route = useRef()
  useEffect(() => animateRoute(route.current), [])

  return (
    <section className="band how" data-view="how">
      <div className="intro">
        <div>
          <h2 className="part" aria-level={level}>How a referral works</h2>
          <p>A referral passes between two people three times: first an opening, then a request, then a recommendation.</p>
        </div>
      </div>
      <div className="route" ref={route}>
        <svg className="trail" aria-hidden="true">
          <path />
          <g><path style={{ fill: '#fff', stroke: 'inherit', strokeWidth: 'inherit' }} d="M17 0L-13-12L-6 0L-13 12Z M17 0H-6" /></g>
        </svg>
        <div className="lanes">
          <div><span className="pic" /><h3>If your company is hiring</h3></div>
          <div><span className="pic her" /><h3>If you want a job</h3></div>
        </div>
        <ol>
          <li className="leg">
            <Stop n={1} staff title="Share the opening">Say what the job needs and how many people you can refer.</Stop>
            <div className="pass" aria-hidden="true">
              <small>The opening</small>
              <b>Junior accountant</b>Chennai, 1+ year
              <div className="skills"><span>Excel</span><span>Tally</span><span>GST returns</span></div>
            </div>
            <Stop n={2} arrives title="Pick an opening">Each one is shared by an employee of that company.</Stop>
          </li>
          <li className="leg back">
            <Stop n={3} title="Show your fit">Tick the skills you have and write a short note.</Stop>
            <div className="pass" aria-hidden="true">
              <small>The request</small>
              <b>Matches 2 of 3 skills</b>
              <div className="skills"><span className="has">Excel</span><span className="has">Tally</span><span>GST returns</span></div>
              <q>I cut our month-end closing from six days to three.</q>
            </div>
            <Stop n={4} staff arrives title="Compare requests">See each person’s matching skills, note and résumé.</Stop>
          </li>
          <li className="leg">
            <Stop n={5} staff title="Refer who you believe in">Accept or decline, then refer them inside your company.</Stop>
            <div className="pass" aria-hidden="true">
              <small>The referral</small>
              <div className="track">
                <span className="on">Submitted</span><span className="on">Accepted</span><span className="on now">In review</span><span>Interview</span><span>Offer</span>
              </div>
            </div>
            <Stop n={6} arrives title="Follow the request">Keep track of it from submitted to offer.</Stop>
          </li>
        </ol>
        <div className="go">
          <div><a className="btn staff" href="#refer">Share an opening</a></div>
          <div><a className="btn" href="#jobs">Find jobs</a></div>
        </div>
      </div>
    </section>
  )
}
