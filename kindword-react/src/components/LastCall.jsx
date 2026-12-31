import { useEffect, useRef } from 'react'
import { flyOnScroll } from '../lib/scrollEffects'

/** The end of Home: the paper plane arrives, and both kinds of visitor get their next step. */
export function LastCall() {
  const sky = useRef()
  useEffect(() => flyOnScroll(sky.current), [])
  return (
    <section className="band lastCall">
      <svg className="sky" ref={sky} aria-hidden="true">
        <mask id="flown" maskUnits="userSpaceOnUse" x="-100" y="-100" width="4000" height="2000"><path className="way" /></mask>
        <g mask="url(#flown)"><path className="way dots" /></g>
        <g className="flyer"><path d="M17 0L-13-12L-6 0L-13 12Z M17 0H-6" /></g>
      </svg>
      <div className="words">
        <h2>One kind word can open a door.</h2>
        <p>Ask someone for a referral, or give one to a person you believe in.</p>
        <div className="doors">
          <a className="btn sun" href="#jobs">Find jobs</a>
          <a className="btn ghost" href="#refer">Post a job</a>
        </div>
      </div>
    </section>
  )
}
