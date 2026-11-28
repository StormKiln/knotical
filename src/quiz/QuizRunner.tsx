import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import confetti from 'canvas-confetti'
import type { Question } from './types'
import { QuestionView, answerText, type Answer } from './QuestionView'
import { PASS } from '../lib/progress'

interface Props {
  questions: Question[]
  /** exam mode hides right/wrong until the end */
  deferFeedback?: boolean
  onFinish: (pct: number) => void
  onRestart: () => void
  backLabel: string
  onBack: () => void
}

const RIGHT = ['Right on.', 'Nailed it.', 'Spot on.', 'Correct.', 'That’s it.', 'Well sailed.']
const WRONG = ['Not quite.', 'Close, but no.', 'Not this time.', 'Missed that one.']

export function QuizRunner({ questions, deferFeedback, onFinish, onRestart, backLabel, onBack }: Props) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => questions.map(() => null))
  const [done, setDone] = useState(false)
  const reduce = useReducedMotion()
  const top = useRef<HTMLDivElement>(null)
  const q = questions[i]
  const a = answers[i]
  const score = answers.filter(x => x?.correct).length
  const pct = Math.round((score / questions.length) * 100)

  const answer = (ans: Answer) => setAnswers(s => s.map((x, j) => (j === i ? ans : x)))
  const next = () => {
    if (i + 1 >= questions.length) {
      setDone(true)
      onFinish(pct)
    } else setI(i + 1)
  }

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [i, done, reduce])

  useEffect(() => {
    if (done && pct >= PASS && !reduce) {
      confetti({ particleCount: 140, spread: 75, origin: { y: 0.3 }, colors: ['#0f3a5c', '#b0157a', '#1f8a4c', '#d2232a', '#f2c230'] })
    }
  }, [done, pct, reduce])

  if (done) {
    const missed = questions.map((qq, j) => ({ q: qq, a: answers[j] })).filter(x => !x.a?.correct)
    const pass = pct >= PASS
    return (
      <div className="results" ref={top}>
        <div className={`results-head ${pass ? 'pass' : 'fail'}`}>
          <ScoreRing pct={pct} />
          <div>
            <p className="results-title">{pass ? 'Passed' : 'Keep practising'}</p>
            <p>
              {score} of {questions.length} correct. The written exam pass mark is {PASS}%.
            </p>
          </div>
        </div>
        {missed.length > 0 && (
          <div className="review">
            <p className="review-title">Review what you missed</p>
            {missed.map(({ q: mq, a: ma }, k) => (
              <div key={k} className="review-item">
                <p className="review-q">{mq.prompt}</p>
                <p className="review-a">
                  <span className="label-wrong">You said</span> {ma?.given ?? '(skipped)'}
                </p>
                <p className="review-a">
                  <span className="label-right">Answer</span> {answerText(mq)}
                </p>
                {mq.explain && <p className="review-x">{mq.explain}</p>}
              </div>
            ))}
          </div>
        )}
        <div className="results-actions">
          <button className="btn" onClick={onRestart}>
            New quiz, fresh questions
          </button>
          <button className="btn-ghost" onClick={onBack}>
            {backLabel}
          </button>
        </div>
      </div>
    )
  }

  const showFeedback = !!a && !deferFeedback
  return (
    <div className="runner" ref={top}>
      <Passage total={questions.length} index={i} answers={answers} deferFeedback={deferFeedback} />
      <AnimatePresence mode="wait">
        <motion.div key={i} className="q-card" initial={reduce ? false : { opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -30 }} transition={{ duration: 0.22 }}>
          <p className="q-count">
            Question {i + 1} of {questions.length}
          </p>
          <QuestionView key={i} q={q} locked={!!a} reveal={showFeedback} onAnswer={answer} />
          <AnimatePresence>
            {showFeedback && (
              <motion.div className={`feedback ${a!.correct ? 'ok' : 'no'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} role="status">
                <p className="verdict">{a!.correct ? RIGHT[i % RIGHT.length] : WRONG[i % WRONG.length]}</p>
                {!a!.correct && q.kind !== 'mcq' && q.kind !== 'tf' && (
                  <p>
                    <strong>Answer:</strong> {answerText(q)}
                  </p>
                )}
                {q.explain && <p>{q.explain}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {a && (
            <button className="btn next" onClick={next} autoFocus>
              {i + 1 >= questions.length ? 'See results' : 'Next question'}
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/** Progress shown as a channel of buoys; the boat advances as you answer. */
function Passage({ total, index, answers, deferFeedback }: { total: number; index: number; answers: (Answer | null)[]; deferFeedback?: boolean }) {
  const w = 100 / total
  return (
    <div className="passage" aria-label={`Question ${index + 1} of ${total}`}>
      <div className="passage-track">
        {answers.map((a, j) => (
          <span key={j} className={`passage-mark ${j % 2 ? 'red' : 'green'}${a ? (deferFeedback ? ' done' : a.correct ? ' ok' : ' no') : ''}${j === index ? ' here' : ''}`} style={{ left: `${(j + 0.5) * w}%` }} />
        ))}
        <motion.span className="passage-boat" animate={{ left: `${(index + 0.5) * w}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }}>
          <svg viewBox="-12 -14 24 24" width="26" height="26" aria-hidden>
            <path d="M-10 4 L10 4 L7 9 L-7 9 Z" fill="#0f3a5c" />
            <path d="M-1 -12 L-1 3 L-9 3 Z" fill="#fff" stroke="#0f3a5c" strokeWidth="1.2" />
            <path d="M1 -9 L1 3 L8 3 Z" fill="#b0157a" />
          </svg>
        </motion.span>
      </div>
    </div>
  )
}

function ScoreRing({ pct }: { pct: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 100 100" width="110" height="110" className="score-ring" role="img" aria-label={`${pct} percent`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="#dbe6ee" strokeWidth="9" />
      <motion.circle cx="50" cy="50" r={r} fill="none" stroke={pct >= PASS ? '#1f8a4c' : '#d2232a'} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct / 100) }} transition={{ duration: 1.1, ease: 'easeOut' }} transform="rotate(-90 50 50)" />
      <text x="50" y="57" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        {pct}%
      </text>
    </svg>
  )
}
