import { useEffect, useMemo, useState } from 'react'
import { Link, useNav } from './components/transitionLinks'
import { animate, motion } from 'framer-motion'
import { useReducedMotion } from './lib/motion'
import { SECTION_META as SECTIONS } from './content/meta'
import { BOX_GAPS_DAYS, formatDay, setExamDate, useReviewSummary, weakItems, dueItems } from './lib/history'
import type { Weakness } from './lib/history'
import { QuizRunner } from './quiz/QuizRunner'
import { buildReviewDeck } from './quiz/review'
import { useSections } from './content/load'

const SESSION = 10
const sectionOf = (id: string) => SECTIONS.find(s => s.id === id)

/** A number that counts up to its value (no counting when the student prefers reduced motion). */
function CountUp({ to }: { to: number }) {
  const reduce = useReducedMotion()
  const [counted, setV] = useState(0)
  const v = reduce ? to : counted
  useEffect(() => {
    if (reduce) return
    const c = animate(0, to, { duration: 0.8, ease: 'easeOut', onUpdate: x => setV(Math.round(x)) })
    return () => c.stop()
  }, [to, reduce])
  return (
    <>
      <span aria-hidden>{v}</span>
      <span className="sr-only">{to}</span>
    </>
  )
}

const label = (score: number) => (score >= 0.6 ? 'Needs work' : score >= 0.3 ? 'Getting there' : 'Solid')

/** One section's weakness as a depth-sounding bar: the fuller the bar, the weaker the section. */
function WeakRow({ w, i }: { w: Weakness; i: number }) {
  const sec = sectionOf(w.section)
  const reduce = useReducedMotion()
  if (!sec) return null
  const score = w.score ?? 0
  const tone = score >= 0.6 ? 'bad' : score >= 0.3 ? 'mid' : 'good'
  return (
    <li className="weak-row">
      <Link to={`/s/${sec.id}`} className="weak-link">
        <span className="weak-name">{sec.short}</span>
        <span className={`weak-bar ${tone}`} aria-hidden>
          <motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${Math.max(6, Math.round(score * 100))}%` }} transition={{ duration: 0.7, delay: 0.05 * i, ease: 'easeOut' }} />
        </span>
        <span className="weak-meta">
          {label(score)}
          {w.due > 0 ? `, ${w.due} due` : ''}
          <span className="sr-only">
            {' '}
            ({w.seen} questions tracked)
          </span>
        </span>
      </Link>
    </li>
  )
}

/** The Leitner boxes as a harbour of piles: counts of questions per interval. */
function BoxLadder({ counts }: { counts: number[] }) {
  const reduce = useReducedMotion()
  const max = Math.max(1, ...counts)
  const names = ['Missed', ...BOX_GAPS_DAYS.map(d => `${d} d`)]
  const total = counts.reduce((a, b) => a + b, 0)
  const alt = counts.map((c, i) => `${c} ${i === 0 ? 'missed last time' : `on a ${BOX_GAPS_DAYS[i - 1]}-day gap`}`).join(', ')
  return (
    <figure className="box-ladder">
      <div className="box-cols" role="img" aria-label={`Where your ${total} tracked questions sit: ${alt}`}>
        {counts.map((c, i) => (
          <div key={i} className={`box-col${i === 0 ? ' missed' : ''}`} aria-hidden>
            <span className="box-n">{c}</span>
            <span className="box-stack">
              <motion.span initial={reduce ? false : { height: 0 }} animate={{ height: `${(c / max) * 100}%` }} transition={{ duration: 0.6, delay: 0.06 * i, ease: 'easeOut' }} />
            </span>
            <span className="box-name">{names[i]}</span>
          </div>
        ))}
      </div>
      <figcaption>A right answer moves a question one step right, to a longer wait. A miss sends it back to the start.</figcaption>
    </figure>
  )
}

function ExamDate({ examDate, days }: { examDate?: string; days?: number }) {
  const [today] = useState(() => formatDay(Date.now()))
  return (
    <div className="exam-date">
      <label htmlFor="exam-date" className="opt-label">
        Exam date <span className="fine">(optional, kept on this device)</span>
      </label>
      <div className="exam-date-row">
        <input id="exam-date" type="date" min={today} value={examDate ?? ''} onChange={e => setExamDate(e.target.value || undefined)} />
        {examDate && (
          <button className="btn-text" onClick={() => setExamDate(undefined)}>
            Clear
          </button>
        )}
      </div>
      <p className="fine" role="status">
        {examDate && days !== undefined
          ? days === 0
            ? 'The exam is today. Good luck.'
            : `${days} ${days === 1 ? 'day' : 'days'} to go. Waits between reviews are shortened so every question comes round before the exam.`
          : 'With a date, waits between reviews are shortened so every question comes round before the exam.'}
      </p>
    </div>
  )
}

export default function ReviewPage() {
  // the deck can hold questions from any section, so the page waits for every section's content
  useSections()
  const s = useReviewSummary()
  const nav = useNav()
  const [run, setRun] = useState<{ round: number; questions: ReturnType<typeof buildReviewDeck>['questions'] } | null>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    document.title = 'Review: Knotical'
    window.scrollTo({ top: 0 })
  }, [run])

  const start = (anyway: boolean) => {
    const source = anyway ? weakItems(SESSION * 3) : dueItems({ limit: SESSION * 3 })
    const deck = buildReviewDeck(source, SESSION)
    setRun(r => ({ round: (r?.round ?? 0) + 1, questions: deck.questions }))
  }

  const weak = useMemo(() => s.weakest.slice(0, 6), [s.weakest])
  const dueN = s.due.length
  const sessionN = Math.min(SESSION, dueN)

  if (run) {
    if (run.questions.length === 0) {
      return (
        <div className="page-narrow quiz-page">
          <div className="q-card">
            <h1>Nothing to ask</h1>
            <p>Those questions have been reworded since you last saw them, so they were cleared from your review.</p>
            <button className="btn" onClick={() => setRun(null)}>
              Back to review
            </button>
          </div>
        </div>
      )
    }
    return (
      <div className="page-narrow quiz-page">
        <div className="quiz-head">
          <Link to="/review" className="back" onClick={() => setRun(null)}>
            ← Review
          </Link>
          <h1>Review</h1>
        </div>
        <QuizRunner key={run.round} questions={run.questions} onFinish={() => {}} onRestart={() => start(dueN === 0)} backLabel="Back to review" onBack={() => setRun(null)} />
      </div>
    )
  }

  return (
    <div className="page-narrow quiz-page review-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1>Review</h1>
      </div>

      <motion.section className="review-hero" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="review-hero-title">
        {s.tracked === 0 ? (
          <>
            <h2 id="review-hero-title" className="review-big">
              Your deck is empty
            </h2>
            <p>
              Every question you answer in a quiz, a lesson check or the mock exam is remembered here. Ones you miss come back the next day; ones you get right come back after {BOX_GAPS_DAYS.slice(1).join(', ')} days, longer each time.
            </p>
            <div className="home-actions">
              <button className="btn" onClick={() => nav('/')}>
                Choose a buoy to start
              </button>
            </div>
          </>
        ) : dueN > 0 ? (
          <>
            <p className="review-count">
              <CountUp to={dueN} />
            </p>
            <h2 id="review-hero-title" className="review-big">
              {dueN === 1 ? 'question is due' : 'questions are due'}
            </h2>
            <p>
              {s.tracked} tracked in all. Questions you missed come first.
              {s.nextInDays !== undefined ? ` The next one after these comes up in ${s.nextInDays} ${s.nextInDays === 1 ? 'day' : 'days'}.` : ''}
            </p>
            <div className="home-actions">
              <button className="btn" onClick={() => start(false)}>
                Review {sessionN} now
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="review-hero-title" className="review-big">
              All caught up
            </h2>
            <p>
              Nothing is due today{s.nextInDays !== undefined ? `; the next review is in ${s.nextInDays} ${s.nextInDays === 1 ? 'day' : 'days'}` : ''}. {s.tracked} questions tracked.
            </p>
            <div className="home-actions">
              <button className="btn-ghost" onClick={() => start(true)}>
                Practise my {Math.min(SESSION, s.tracked)} shakiest anyway
              </button>
            </div>
          </>
        )}
      </motion.section>

      {s.tracked > 0 && (
        <>
          <section className="review-block" aria-labelledby="weak-title">
            <h2 id="weak-title">Weak areas</h2>
            {weak.length === 0 ? (
              <p className="fine">Answer a few more questions in a section and its strength shows up here.</p>
            ) : (
              <ul className="weak-list">
                {weak.map((w, i) => (
                  <WeakRow key={w.section} w={w} i={i} />
                ))}
              </ul>
            )}
          </section>
          <section className="review-block" aria-labelledby="ladder-title">
            <h2 id="ladder-title">Your review schedule</h2>
            <BoxLadder counts={s.boxCounts} />
          </section>
        </>
      )}

      <section className="review-block">
        <h2>Quick drill</h2>
        <p className="fine">Endless short questions on one skill, with the answer straight away.</p>
        <Link className="btn-ghost" to="/drill">
          Choose a drill
        </Link>
      </section>

      <section className="review-block">
        <ExamDate examDate={s.examDate} days={s.daysToExam} />
      </section>
    </div>
  )
}
