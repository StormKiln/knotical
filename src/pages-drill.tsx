import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Link } from './components/transitionLinks'
import { motion } from 'framer-motion'
import { useReducedMotion } from './lib/motion'
import { useSection } from './content/load'
import { QuestionView, answerText, type Answer } from './quiz/QuestionView'
import { DRILL_SKILLS, drillItems, drillSkill, nextDrillQuestion, remember } from './quiz/drillPool'
import { questionRef, recordQuestion } from './quiz/itemId'
import { StreakChip } from './quiz/Streak'
import { recordDrillAnswer, setHideStreaks, useDrillStats } from './lib/drill'
import { NotFound } from './pages'

/** The quick-drill chooser and the drill itself. One default export so the router can lazy-load it. */
export default function DrillPage() {
  const { skill = '' } = useParams()
  return skill ? <DrillRoute key={skill} skillId={skill} /> : <DrillChooser />
}

function DrillChooser() {
  const stats = useDrillStats()
  useEffect(() => {
    document.title = 'Quick drill: Knotical'
  }, [])
  return (
    <div className="page-narrow quiz-page">
      <div className="quiz-head">
        <Link to="/review" className="back">
          ← Review
        </Link>
        <h1>Quick drill</h1>
      </div>
      <p>Endless short questions on one skill, with the answer shown straight away. Stop whenever you like; there is no score to keep.</p>
      <ul className="qd-list">
        {DRILL_SKILLS.map(s => {
          const n = stats.answered[s.id] ?? 0
          return (
            <li key={s.id}>
              <Link className="qd-card" to={`/drill/${s.id}`}>
                <h2>{s.title}</h2>
                <p>{s.blurb}</p>
                <p className="fine qd-meta">{n > 0 ? `${stats.right[s.id] ?? 0} of ${n} right so far${stats.best[s.id] ? `, best run ${stats.best[s.id]}` : ''}` : 'Not tried yet'}</p>
              </Link>
            </li>
          )
        })}
      </ul>
      <label className="qd-pref">
        <input type="checkbox" checked={!stats.hideStreaks} onChange={e => setHideStreaks(!e.target.checked)} />
        Show “in a row” counts
      </label>
    </div>
  )
}

function DrillRoute({ skillId }: { skillId: string }) {
  const skill = drillSkill(skillId)
  if (!skill) return <NotFound />
  return <Drill skillId={skill.id} sectionId={skill.section} title={skill.title} />
}

function Drill({ skillId, sectionId, title }: { skillId: string; sectionId: string; title: string }) {
  const section = useSection(sectionId)
  const items = useMemo(() => (section ? drillItems(section) : []), [section])
  // the current question and the last few asked, so the next draw is a different scene
  const draw = (recent: string[]) => {
    const q = nextDrillQuestion(section!, items, recent)
    return { q, recent: remember(recent, q) }
  }
  const [{ q, recent }, setCur] = useState(() => draw([]))
  const [n, setN] = useState(0) // questions finished
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [tally, setTally] = useState({ asked: 0, right: 0, streak: 0, best: 0 })
  const [stopped, setStopped] = useState(false)
  const reviewed = useRef(new Set<string>())
  const reduce = useReducedMotion()
  const stats = useDrillStats()

  useEffect(() => {
    document.title = `${title} drill: Knotical`
  }, [title])

  if (!section || items.length === 0) return <NotFound />

  const onAnswer = (a: Answer) => {
    if (answer) return
    setAnswer(a)
    // a right answer climbs a review box, so count each scene once per sitting; a miss always counts
    const id = questionRef(q)?.id
    if (!a.correct || !id || !reviewed.current.has(id)) {
      if (id && a.correct) reviewed.current.add(id)
      recordQuestion(q, a.correct)
    }
    recordDrillAnswer(skillId, a.correct)
    setTally(t => {
      const streak = a.correct ? t.streak + 1 : 0
      return { asked: t.asked + 1, right: t.right + (a.correct ? 1 : 0), streak, best: Math.max(t.best, streak) }
    })
  }
  const next = () => {
    setCur(draw(recent))
    setAnswer(null)
    setN(k => k + 1)
  }
  const again = () => {
    setTally({ asked: 0, right: 0, streak: 0, best: 0 })
    setStopped(false)
    next()
  }

  if (stopped) {
    return (
      <div className="page-narrow quiz-page">
        <div className="quiz-head">
          <Link to="/drill" className="back">
            ← Quick drill
          </Link>
          <h1>{title} drill</h1>
        </div>
        <div className="q-card" role="status">
          <h2>Stopped</h2>
          <p>
            {tally.asked === 0 ? 'No questions answered this time.' : `${tally.right} of ${tally.asked} right.`}
            {tally.best >= 3 ? ` Longest run: ${tally.best} in a row.` : ''}
          </p>
          <p className="fine">Every answer is in your review schedule, like any quiz.</p>
          <div className="qd-actions">
            <button className="btn" onClick={again} autoFocus>
              Keep drilling
            </button>
            <Link className="btn-ghost" to="/drill">
              Other drills
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-narrow quiz-page">
      <div className="quiz-head">
        <Link to="/drill" className="back">
          ← Quick drill
        </Link>
        <h1>{title} drill</h1>
      </div>
      <div className="qd-bar">
        <p className="qd-tally">
          {tally.right} of {tally.asked} right
          <span className="sr-only">. Best run in this drill, {Math.max(stats.best[skillId] ?? 0, tally.best)}.</span>
        </p>
        <button className="btn-ghost" onClick={() => setStopped(true)}>
          Stop
        </button>
      </div>
      <StreakChip n={tally.streak} statKey={skillId} />
      <motion.div key={n} className="q-card" initial={reduce ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
        <QuestionView key={n} q={q} locked={!!answer} reveal onAnswer={onAnswer} focusPrompt={n > 0} />
        <div role="status" aria-live="polite">
          {answer && (
            <div className={`feedback ${answer.correct ? 'ok' : 'no'}`}>
              <p className="verdict">
                <span aria-hidden>{answer.correct ? '✓ ' : '✗ '}</span>
                {answer.correct ? 'Correct.' : 'Not quite.'}
              </p>
              {!answer.correct && q.kind !== 'mcq' && q.kind !== 'tf' && (
                <p>
                  <strong>Answer:</strong> {answerText(q)}
                </p>
              )}
              {!answer.correct && (q.kind === 'mcq' || q.kind === 'tf') && <p className="sr-only">Answer: {answerText(q)}</p>}
              {q.explain && (
                <p className="why">
                  <span className="why-label">Why</span> {q.explain}
                </p>
              )}
            </div>
          )}
        </div>
        {answer && (
          <button className="btn next" onClick={next} autoFocus>
            Next question
          </button>
        )}
      </motion.div>
    </div>
  )
}
