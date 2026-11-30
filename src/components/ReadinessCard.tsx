import { useEffect, useState } from 'react'
import { Link } from './transitionLinks'
import { animate, motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { useReadiness, type Readiness } from '../lib/readiness'
import { setExamDate, useNow } from '../lib/history'
import { formatDay } from '../lib/srs'
import { useProgress } from '../lib/progress'

const R = 50
const TICKS = Array.from({ length: 36 }, (_, k) => k)

/** The number counts up to its value (instantly under reduced motion). */
function useCount(to: number, reduce: boolean | null) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (reduce) return
    const c = animate(n, to, { duration: 1.1, ease: [0.22, 0.8, 0.3, 1], onUpdate: v => setN(Math.round(v)) })
    return () => c.stop()
    // restart from the value shown, only when the target moves
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduce])
  return reduce ? to : n
}

/** A compass-bezel dial: the ring fills to the score. */
function Dial({ r, reduce }: { r: Readiness; reduce: boolean | null }) {
  const n = useCount(r.score, reduce)
  return (
    <div className={`rd-dial lv-${r.level}`} role="meter" aria-label="Exam readiness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.score} aria-valuetext={`${r.score} out of 100, ${r.label}`}>
      <svg viewBox="-70 -70 140 140" aria-hidden focusable="false">
        {TICKS.map(k => (
          <line key={k} y1="-66" y2={k % 9 === 0 ? -57 : -62} className="rd-tick" transform={`rotate(${k * 10})`} />
        ))}
        <circle r={R} className="rd-track" />
        <motion.circle
          r={R}
          className="rd-fill"
          transform="rotate(-90)"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: r.score / 100 }}
          transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 0.8, 0.3, 1] }}
        />
      </svg>
      <div className="rd-dial-text" aria-hidden>
        <span className="rd-num">{n}</span>
        <span className="rd-of">of 100</span>
      </div>
    </div>
  )
}

/** Exam readiness: the score and what it is made of, the one next step, and the optional exam date. */
export function ReadinessCard() {
  const r = useReadiness()
  const reduce = useReducedMotion()
  const { examDate } = useProgress()
  const rec = r.recommendation
  const today = formatDay(useNow())
  return (
    <section className="readiness" aria-labelledby="rd-h">
      <div className="rd-top">
        <Dial r={r} reduce={reduce} />
        <div className="rd-head">
          <p className="rd-kicker">Exam readiness</p>
          <h2 id="rd-h" className="rd-level">
            {r.label}
          </h2>
          <p className="rd-blocker">{r.level === 'ready' ? 'Two recent mock exams at 70% or better.' : (r.blocker ?? '')}</p>
        </div>
      </div>

      <ul className="rd-parts">
        {r.components.map((c, i) => (
          <li key={c.id}>
            <div className="rd-row">
              <span className="rd-label">{c.label}</span>
              <span className="rd-val">{Math.round(c.value * 100)}%</span>
            </div>
            <div className="rd-bar" aria-hidden>
              <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: c.value }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.15 + i * 0.08, ease: [0.22, 0.8, 0.3, 1] }} />
            </div>
            <p className="rd-detail">
              {c.detail} <span className="rd-w">({Math.round(c.weight * 100)}% of the score)</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="rd-next">
        <p className="rd-kicker">Next buoy</p>
        <p className="rd-next-title">{rec.title}</p>
        <p className="rd-next-why">{rec.reason}</p>
        <Link className="btn" to={rec.to}>
          Set sail
          <span className="sr-only">: {rec.title}</span>
        </Link>
      </div>

      <div className="rd-exam">
        <label htmlFor="exam-date">Exam date (optional)</label>
        <div className="rd-exam-row">
          <input id="exam-date" type="date" min={today} value={examDate ?? ''} onChange={e => setExamDate(e.target.value || undefined)} />
          {examDate && (
            <button className="btn-text" onClick={() => setExamDate(undefined)}>
              Clear
            </button>
          )}
        </div>
        <p className="rd-detail">
          {r.daysToExam === undefined
            ? examDate
              ? 'That date has passed.'
              : 'Set one and reviews and the decay window tighten as it nears; without one, scores fade over about three weeks.'
            : r.daysToExam === 0
              ? 'Exam day. Good luck.'
              : `${r.daysToExam} ${r.daysToExam === 1 ? 'day' : 'days'} to go; the decay window is ${r.decayDays} days.`}
        </p>
      </div>
    </section>
  )
}
