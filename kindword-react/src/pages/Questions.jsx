const QUESTIONS = [
  ['Does a referral guarantee a job?', 'No. A referral helps your application get noticed. The company still decides who to interview and hire.'],
  ['Do I have to pay?', 'No. Finding jobs and asking for a referral are free. If anyone asks you for money, do not pay and stop talking to them.'],
  ['What should I write in my note?', 'Name the job, give one result you are proud of, and say why this company interests you. Four or five sentences are enough.'],
  ['I am an employee. Must I accept every request?', 'No. Refer only people you are comfortable recommending. You can decline a request at any time.'],
]

/** Shown on its own page and on Home. `level` is the heading level there. */
export default function Questions({ level }) {
  return (
    <section className="band faq" data-view="questions">
      <div className="ask">
        <h2 className="part" aria-level={level}>Common questions</h2>
        <p>What job seekers and employees ask before their first referral.</p>
      </div>
      <div className="chat">
        {QUESTIONS.map(([question, answer], i) => (
          <details key={question} open={i === 0}>
            <summary>
              <span className="q">{question}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></span>
            </summary>
            <div className="a"><p>{answer}</p></div>
          </details>
        ))}
      </div>
    </section>
  )
}
