import { useEffect, useRef, useState } from 'react'
import { Link } from '../components/transitionLinks'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useOnScreen, useReducedMotion } from '../lib/motion'
import { RowCompare, Visual } from '../visuals/Visual'
import { pickedRowAnswer } from '../visuals/rowPick'
import { Given, Revealed } from '../visuals/reveal'
import { BoatProfile } from '../visuals/BoatProfile'
import { PARTS } from '../content/parts'
import confetti from 'canvas-confetti'
import type { Question } from './types'
import { QuestionView, answerText, type Answer } from './QuestionView'
import { LabelView } from './LabelView'
import { ListView } from './ListView'
import { QuizStreak } from './Streak'
import { SequenceReveal } from './SequenceReveal'
import { earnedMarks, isPerfect, listBlanks, marksOf } from './grade'
import { retryQuestions } from './helpers'
import { recordQuestion } from './itemId'
import { PASS } from '../lib/progress'
import { findLesson } from '../content/lessons'
import { loadedSections } from '../content/load'
import type { Section } from '../content/types'

interface Props {
  questions: Question[]
  /** exam mode hides right/wrong until the end */
  deferFeedback?: boolean
  onFinish: (pct: number) => void
  onRestart: () => void
  backLabel: string
  onBack: () => void
  /** a retry round of earlier misses: scores are not recorded */
  practice?: boolean
  /** focus the first question's prompt on mount (the button that started the round has just gone) */
  focusFirst?: boolean
  /** show the "N in a row" chip (default true); the mock exam turns it off */
  streak?: boolean
}

const RIGHT = ['Right on.', 'Nailed it.', 'Spot on.', 'Correct.', 'That’s it.', 'Well sailed.']
const WRONG = ['Not quite.', 'Close, but no.', 'Not this time.', 'Missed that one.']

/** Marks print whole when they are whole ("39 of 44") and to one decimal otherwise ("38.5 of 44"). */
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : (Math.round(n * 10) / 10).toFixed(1))

// a question's own section is always loaded: it was drawn from that section's bank
const sectionOf = (q: Question): Section | undefined => (q.source ? loadedSections().find(s => s.bank === q.source) : undefined)

function labelVerdict(pins: number, credit: number, marks: number) {
  const got = Math.round(credit * pins)
  const head = got === pins ? 'Every pin right.' : `${got} of ${pins} labels right.`
  return marks > 1 ? `${head} ${fmt(marks * credit)} of ${marks} marks.` : head
}

function listVerdict(blanks: number, credit: number) {
  const got = Math.round(credit * blanks)
  return got === blanks ? 'Every one right.' : `${got} of ${blanks} right.`
}

/** Select-all with some right picks but not a clean sheet: the net count that earned partial credit (right picks minus wrong ones). */
function multiVerdict(answers: number, credit: number) {
  return `Partly right: ${fmt(credit * answers)} of ${answers} counted.`
}

/** Where to send a student who missed `q`: its section, and the exact lesson when the question names one. */
function lessonTarget(q: Question) {
  const section = sectionOf(q)
  if (!section) return null
  const lesson = q.lesson ? findLesson(section, q.lesson) : undefined
  return { section, lesson, to: { pathname: `/s/${section.id}`, search: lesson ? `?lesson=${lesson.id}` : '' } }
}

function ReviewLink({ q, className = '' }: { q: Question; className?: string }) {
  const t = lessonTarget(q)
  if (!t) return null
  return (
    <Link className={`review-link ${className}`} to={t.to}>
      Review this lesson
      <span className="review-link-where">{t.lesson ? t.lesson.title : t.section.short}</span>
      <span aria-hidden>→</span>
    </Link>
  )
}

export function QuizRunner({ questions, deferFeedback, onFinish, onRestart, backLabel, onBack, practice, focusFirst, streak }: Props) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => questions.map(() => null))
  const [done, setDone] = useState(false)
  const [retry, setRetry] = useState<{ round: number; questions: Question[] } | null>(null)
  const reduce = useReducedMotion()
  const top = useRef<HTMLDivElement>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const recorded = useRef(new Set<number>())
  const q = questions[i]
  const a = answers[i]
  // each question is worth one mark, except a label-the-diagram question (the mock exam gives it several) which earns
  // its marks in proportion to the pins right
  const score = questions.reduce((t, qq, j) => t + earnedMarks(qq, answers[j]), 0)
  const total = questions.reduce((t, qq) => t + marksOf(qq), 0)
  const marked = questions.some(qq => marksOf(qq) !== 1)
  const pct = Math.round((score / total) * 100)

  // the first answer to a question stands, even if a second click lands before the UI locks
  const answer = (ans: Answer) => {
    setAnswers(s => s.map((x, j) => (j === i ? (x ?? ans) : x)))
    // every first answer feeds the review deck (quiz, exam and review alike); a practice retry would only re-test memory of the last minute
    if (!practice && !recorded.current.has(i)) {
      recorded.current.add(i)
      recordQuestion(q, ans.correct)
    }
  }
  const next = () => {
    if (i + 1 >= questions.length) {
      setDone(true)
      if (!practice) onFinish(pct)
    } else setI(i + 1)
  }

  useEffect(() => {
    const el = top.current
    if (!el) return
    // The results (and a retry round's first question) open at their top, with the score in view. Question to question,
    // 'nearest' is enough unless the runner's top has scrolled out of view: a tall runner that already overlaps the
    // viewport counts as "nearest" and would not move at all (#284). The html scroll-padding keeps it below the top bar.
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const block = done || el.getBoundingClientRect().top < pad ? 'start' : 'nearest'
    el.scrollIntoView({ block, behavior: reduce ? 'auto' : 'smooth' })
  }, [i, done, reduce])

  // "See results" unmounts with the question: move focus to the results heading, which reads out the score
  useEffect(() => {
    if (done) resultsHeading.current?.focus({ preventScroll: true })
  }, [done])

  useEffect(() => {
    if (done && pct >= PASS && !reduce) {
      confetti({ particleCount: 140, spread: 75, origin: { y: 0.3 }, colors: ['#0f3a5c', '#b0157a', '#1f8a4c', '#d2232a', '#f2c230'] })
    }
  }, [done, pct, reduce])

  if (done && retry) {
    return <QuizRunner key={retry.round} questions={retry.questions} practice focusFirst onFinish={() => {}} onRestart={onRestart} backLabel={backLabel} onBack={onBack} />
  }
  if (done) {
    // a label question with a pin wrong is shown for review even when enough pins were right to count as correct
    const missed = questions.map((qq, j) => ({ q: qq, a: answers[j] })).filter(x => !isPerfect(x.a))
    const pass = pct >= PASS
    // group misses by section (in course order) so students know what to reread
    const groups = loadedSections().map(sec => ({ sec, items: missed.filter(m => sectionOf(m.q) === sec) })).filter(g => g.items.length > 0)
    const loose = missed.filter(m => !sectionOf(m.q))
    return (
      <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
        <div className="results" ref={top}>
          <motion.div className={`results-head ${pass ? 'pass' : 'fail'}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <ScoreRing pct={pct} reduce={!!reduce} />
            <div>
              <h2 className="results-title" ref={resultsHeading} tabIndex={-1} aria-describedby="results-score">
                {practice && missed.length === 0 ? 'All fixed' : pass ? 'Passed' : 'Keep practising'}
              </h2>
              <p id="results-score">
                {fmt(score)} of {fmt(total)} {marked ? 'marks' : 'correct'}.{' '}
                {practice ? 'This was practice, so your best score is unchanged.' : `The written exam pass mark is ${PASS}%.`}
              </p>
            </div>
          </motion.div>
          {missed.length > 0 && (
            <div className="review">
              {groups.length > 0 && (
                <motion.div className="reread" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                  <h3 className="review-title">Reread these lessons</h3>
                  <ul className="reread-list">
                    {groups.map(({ sec, items }) => (
                      <li key={sec.id}>
                        <Link className="reread-chip" to={`/s/${sec.id}`}>
                          <span className="reread-n">{items.length}</span>
                          <span>
                            {sec.title}
                            <span className="reread-sub">
                              {items.length} missed
                            </span>
                          </span>
                          <span aria-hidden>→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
              <h3 className="review-title">Review what you missed</h3>
              {[...groups.map(g => ({ key: g.sec.id, title: groups.length > 1 || loose.length ? g.sec.title : null, items: g.items })), ...(loose.length ? [{ key: 'other', title: 'Other', items: loose }] : [])].map(g => (
                <section key={g.key} className="review-group">
                  {g.title && <h3 className="review-group-title">{g.title}</h3>}
                  {g.items.map(({ q: mq, a: ma }, k) => (
                    <motion.div key={k} className="review-item" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + Math.min(k, 6) * 0.05 }}>
                      <p className="review-q">{mq.prompt}</p>
                      <ReviewFigure q={mq} given={ma?.given} />
                      {mq.kind === 'label' && ma?.pins ? (
                        <LabelView q={mq} locked reveal initial={ma.pins} onAnswer={() => {}} />
                      ) : mq.kind === 'list' && ma?.entries ? (
                        <ListView q={mq} locked reveal initial={ma.entries} onAnswer={() => {}} />
                      ) : (
                        <>
                          <p className="review-a">
                            <span className="label-wrong">You said</span> {ma?.given ?? '(skipped)'}
                          </p>
                          <p className="review-a">
                            <span className="label-right">Answer</span> {answerText(mq)}
                          </p>
                        </>
                      )}
                      {mq.kind === 'order' && mq.frames && <SequenceReveal items={mq.items} frames={mq.frames} />}
                      {mq.explain && (
                        <p className="review-x">
                          <span className="why-label">Why</span> {mq.explain}
                        </p>
                      )}
                      <ReviewLink q={mq} />
                    </motion.div>
                  ))}
                </section>
              ))}
            </div>
          )}
          <div className="results-actions">
            {missed.length > 0 && (
              <button className="btn" onClick={() => setRetry({ round: (retry?.round ?? 0) + 1, questions: retryQuestions(missed.map(m => m.q)) })}>
                Retry the {missed.length} I missed
              </button>
            )}
            <button className={missed.length > 0 ? 'btn-ghost' : 'btn'} onClick={onRestart}>
              New quiz, fresh questions
            </button>
            <button className="btn-ghost" onClick={onBack}>
              {backLabel}
            </button>
          </div>
        </div>
      </MotionConfig>
    )
  }

  const showFeedback = !!a && !deferFeedback
  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      <div className="runner" ref={top}>
        {practice && <p className="practice-note">Practice round: the questions you missed, reshuffled. Your best score is unchanged.</p>}
        <Passage total={questions.length} index={i} answers={answers} deferFeedback={deferFeedback} />
        <QuizStreak answers={answers} deferFeedback={deferFeedback} streak={streak} />
        <AnimatePresence mode="wait">
          <motion.div key={i} className="q-card" initial={reduce ? false : { opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -30 }} transition={{ duration: 0.22 }}>
            <p className="q-count">
              Question {i + 1} of {questions.length}
            </p>
            <QuestionView key={i} q={q} locked={!!a} reveal={showFeedback} onAnswer={answer} focusPrompt={i > 0 || !!focusFirst} />
            {/* the live region exists before its content, so screen readers announce the verdict */}
            <div role="status" aria-live="polite">
              <AnimatePresence>
                {showFeedback && (
                  <motion.div className={`feedback ${a!.correct ? 'ok' : 'no'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <p className="verdict">{q.kind === 'label' ? labelVerdict(q.pins.length, a!.credit ?? 0, marksOf(q)) : q.kind === 'list' ? listVerdict(listBlanks(q), a!.credit ?? 0) : q.kind === 'multi' && !a!.correct && (a!.credit ?? 0) > 0 ? multiVerdict(q.answers.length, a!.credit!) : a!.correct ? RIGHT[i % RIGHT.length] : WRONG[i % WRONG.length]}</p>
                    {!a!.correct && q.kind !== 'mcq' && q.kind !== 'tf' && q.kind !== 'label' && q.kind !== 'list' && (
                      <p>
                        <strong>Answer:</strong> {answerText(q)}
                      </p>
                    )}
                    {/* the ✓ option shows it on screen; a screen reader hears it here (#302) */}
                    {!a!.correct && (q.kind === 'mcq' || q.kind === 'tf') && <p className="sr-only">Answer: {answerText(q)}</p>}
                    {q.explain && (
                      <motion.p className="why" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }}>
                        <span className="why-label">Why</span> {q.explain}
                      </motion.p>
                    )}
                    {!a!.correct && <ReviewLink q={q} className="in-feedback" />}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {a && (
              <button className="btn next" onClick={next} autoFocus>
                {i + 1 >= questions.length ? 'See results' : 'Next question'}
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

/**
 * Progress shown as a channel of buoys; the boat advances as you answer.
 * Buoys are neutral until answered, then show a tick or a cross as well as a colour.
 */
function Passage({ total, index, answers, deferFeedback }: { total: number; index: number; answers: (Answer | null)[]; deferFeedback?: boolean }) {
  const w = 100 / total
  const answered = answers.filter(Boolean).length
  const reduce = useReducedMotion()
  return (
    <div className="passage" role="img" aria-label={`Question ${index + 1} of ${total}, ${answered} answered`}>
      <div className="passage-track">
        {answers.map((a, j) => {
          const state = !a ? 'pending' : deferFeedback ? 'done' : a.correct ? 'ok' : 'no'
          return <span key={j} className={`passage-mark ${state}${j === index ? ' here' : ''}`} style={{ left: `${(j + 0.5) * w}%` }} />
        })}
        <motion.span className="passage-boat" animate={{ left: `${(index + 0.5) * w}%` }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 18 }}>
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

function ScoreRing({ pct, reduce }: { pct: number; reduce: boolean }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 100 100" width="110" height="110" className="score-ring" role="img" aria-label={`${pct} percent`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="#dbe6ee" strokeWidth="9" />
      <motion.circle cx="50" cy="50" r={r} fill="none" stroke={pct >= PASS ? '#1f8a4c' : '#d2232a'} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct / 100) }} transition={{ duration: reduce ? 0 : 1.1, ease: 'easeOut' }} transform="rotate(-90 50 50)" />
      <text x="50" y="57" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        {pct}%
      </text>
    </svg>
  )
}

/**
 * The picture of a missed question, kept in the review (#381). A figure that can show its answer plays it when the
 * item scrolls into view (drawn in its final state under reduced motion); a hotspot shows its boat with the keyed part
 * and the student's pick marked.
 */
function ReviewFigure({ q, given }: { q: Question; given?: string }) {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>()
  const [seen, setSeen] = useState(false)
  if (onScreen && !seen) setSeen(true)
  if (q.kind === 'hotspot')
    return (
      <div className="review-figure q-boat" ref={ref}>
        <BoatProfile anonymous reveal={{ correct: q.target, picked: PARTS.find(p => p.name === given)?.id ?? null }} />
      </div>
    )
  if (!q.visual || q.kind === 'label' || q.kind === 'list') return null
  const row = q.visual.type === 'row' && q.visual.avoid ? q.visual : null
  const picked = row && seen ? pickedRowAnswer(given, row.scenario.you) : undefined
  return (
    <div className="review-figure" ref={ref}>
      {row && picked && picked !== row.avoid!.answer ? (
        <RowCompare spec={row} picked={picked} />
      ) : (
        <Revealed.Provider value={seen}>
          <Given.Provider value={given}>
            <Visual spec={q.visual} />
          </Given.Provider>
        </Revealed.Provider>
      )}
    </div>
  )
}
