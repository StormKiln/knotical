import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { SECTIONS, sectionById, sectionIndex } from './content'
import { ChartMap } from './components/ChartMap'
import { Buoy } from './visuals/Buoy'
import { PASS, markVisited, recordExam, recordScore, resetProgress, useProgress } from './lib/progress'
import { QuizRunner } from './quiz/QuizRunner'
import { buildExam, buildQuiz } from './quiz/helpers'
import { Segmented } from './components/ui'

export function Home() {
  const p = useProgress()
  const passed = SECTIONS.filter(s => (p.best[s.id] ?? 0) >= PASS).length
  const next = SECTIONS.find(s => (p.best[s.id] ?? 0) < PASS) ?? SECTIONS[0]
  const nextIdx = sectionIndex(next.id)
  const started = Object.keys(p.visited).length > 0 || Object.keys(p.best).length > 0
  useEffect(() => {
    document.title = 'Knotical: Basic Cruising study guide'
  }, [])
  return (
    <div className="home">
      <aside className="home-side">
      <div className="home-intro">
        <h1 className="wordmark">Knotical</h1>
        <p className="lede">Everything in the Sail Canada Basic Cruising course, in twenty buoys. Read the lessons, play with the diagrams, then prove it with a quiz. Questions are reshuffled every time.</p>
        <div className="progress-card">
          <div className="progress-track" aria-hidden>
            {SECTIONS.map((s, i) => (
              <span key={s.id} className={`pt-dot ${i % 2 ? 'red' : 'green'}${(p.best[s.id] ?? 0) >= PASS ? ' on' : ''}`} />
            ))}
          </div>
          <p>
            <strong>{passed}</strong> of {SECTIONS.length} sections passed
            {p.examBest !== undefined && <>, mock exam best {p.examBest}%</>}
          </p>
          <div className="home-actions">
            <Link className="btn" to={`/s/${next.id}`}>
              {started ? 'Continue' : 'Start'} with {nextIdx + 1}. {next.short}
            </Link>
            <Link className="btn-ghost" to="/exam">
              Take a mock exam
            </Link>
          </div>
        </div>
      </div>
      <div className="home-about">
        <div className="course-facts">
          <p className="facts-title">About the course</p>
          <ul>
            <li>Skipper or crew a 6–10 m keelboat by day, in familiar waters, in winds under about 15 knots.</li>
            <li>At least 28 hours, 18 of them on the water.</li>
            <li>Closed-book written exam; you need {PASS}% to pass.</li>
            <li>Passing lets you apply for a Pleasure Craft Operator Card without another exam.</li>
          </ul>
          <p className="fine">Each section on the chart is a buoy. Tap one to open its lessons, or jump straight to its quiz. Passed sections light up.</p>
        </div>
        <p className="fine disclaimer">
          A study companion built from the Basic Cruising standard and course handout for a group of students. It isn’t affiliated with Sail Canada or Advantage Boating. Your instructor’s answer is the one that counts.{' '}
          {started && (
            <button
              className="btn-text"
              onClick={() => {
                if (window.confirm('Clear all your scores on this device?')) resetProgress()
              }}
            >
              Reset my progress
            </button>
          )}
        </p>
      </div>
      </aside>
      <div className="home-chart">
        <ChartMap />
      </div>
    </div>
  )
}

export function SectionPage() {
  const { id = '' } = useParams()
  const s = sectionById(id)
  const idx = sectionIndex(id)
  const p = useProgress()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (s) {
      markVisited(s.id)
      document.title = `${s.title}: Knotical`
      window.scrollTo({ top: 0 })
    }
  }, [s])
  if (!s) return <NotFound />
  const prev = SECTIONS[idx - 1]
  const next = SECTIONS[idx + 1]
  const best = p.best[s.id]
  return (
    <article className="section-page">
      <header className="section-head">
        <div className="section-buoy">
          <Buoy kind={idx % 2 ? 'starboard' : 'port'} num={idx + 1} size={96} lit={(best ?? 0) >= PASS} />
        </div>
        <div>
          <p className="section-std">{s.standard}</p>
          <h1>{s.title}</h1>
          <p className="section-summary">{s.summary}</p>
          <div className="section-actions">
            <Link className="btn" to={`/s/${s.id}/quiz`}>
              Take the quiz
            </Link>
            {best !== undefined && <span className="best-pill">Best {best}%</span>}
          </div>
        </div>
      </header>
      <div className="section-body">
        <nav className="toc" aria-label="Lessons in this section">
          <p className="toc-title">Lessons</p>
          <ol>
            {s.lessons.map(l => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={e => {
                  e.preventDefault()
                  document.getElementById(`lesson-${l.id}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
                }}>
                  {l.title}
                </a>
              </li>
            ))}
          </ol>
          <Link className="toc-quiz" to={`/s/${s.id}/quiz`}>
            Quiz yourself
          </Link>
        </nav>
        <div className="lessons">
          {s.lessons.map(l => (
            <section key={l.id} id={`lesson-${l.id}`} className="lesson">
              <h2>{l.title}</h2>
              {l.body}
            </section>
          ))}
          <div className="section-end">
            <p>Ready? Ten questions, mixed styles, a new set each time.</p>
            <Link className="btn" to={`/s/${s.id}/quiz`}>
              Take the {s.short.toLowerCase()} quiz
            </Link>
          </div>
          <nav className="pager" aria-label="Other sections">
            {prev ? (
              <Link to={`/s/${prev.id}`} className="pager-link">
                <span>Previous</span>
                {idx}. {prev.short}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/s/${next.id}`} className="pager-link right">
                <span>Next</span>
                {idx + 2}. {next.short}
              </Link>
            )}
          </nav>
        </div>
      </div>
    </article>
  )
}

export function QuizPage() {
  const { id = '' } = useParams()
  const s = sectionById(id)
  const nav = useNavigate()
  const [round, setRound] = useState(0)
  // `round` is a deliberate dependency: bumping it draws a fresh set of questions.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => (s ? buildQuiz([s.bank], 10) : []), [s, round])
  useEffect(() => {
    if (s) document.title = `${s.short} quiz: Knotical`
    window.scrollTo({ top: 0 })
  }, [s, round])
  if (!s) return <NotFound />
  const idx = sectionIndex(id)
  return (
    <div className="quiz-page">
      <div className="quiz-head">
        <Link to={`/s/${s.id}`} className="back">
          ← {idx + 1}. {s.title}
        </Link>
        <h1>{s.short} quiz</h1>
      </div>
      <QuizRunner key={round} questions={questions} onFinish={pct => recordScore(s.id, pct)} onRestart={() => setRound(r => r + 1)} backLabel="Back to the lessons" onBack={() => nav(`/s/${s.id}`)} />
    </div>
  )
}

export function ExamPage() {
  const nav = useNavigate()
  const [len, setLen] = useState<'20' | '40' | '60'>('40')
  const [defer, setDefer] = useState<'end' | 'each'>('end')
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)
  // `round` is a deliberate dependency: bumping it draws a fresh set of questions.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildExam(SECTIONS.map(s => s.bank), +len), [len, round])
  useEffect(() => {
    document.title = 'Mock exam: Knotical'
    window.scrollTo({ top: 0 })
  }, [started, round])
  if (!started)
    return (
      <div className="quiz-page exam-intro">
        <div className="quiz-head">
          <Link to="/" className="back">
            ← Chart
          </Link>
          <h1>Mock exam</h1>
        </div>
        <div className="q-card">
          <p>Questions drawn from all twenty sections, roughly evenly. The real exam is closed book, and you need {PASS}% to pass.</p>
          <div className="exam-opts">
            <div>
              <p className="opt-label">Length</p>
              <Segmented label="Number of questions" value={len} onChange={setLen} options={[{ value: '20', label: '20' }, { value: '40', label: '40' }, { value: '60', label: '60' }]} />
            </div>
            <div>
              <p className="opt-label">Show answers</p>
              <Segmented label="When to show answers" value={defer} onChange={setDefer} options={[{ value: 'end', label: 'At the end' }, { value: 'each', label: 'After each' }]} />
            </div>
          </div>
          <button className="btn" onClick={() => setStarted(true)}>
            Start the exam
          </button>
        </div>
      </div>
    )
  return (
    <div className="quiz-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1>Mock exam</h1>
      </div>
      <QuizRunner key={round} questions={questions} deferFeedback={defer === 'end'} onFinish={recordExam} onRestart={() => setRound(r => r + 1)} backLabel="Back to the chart" onBack={() => nav('/')} />
    </div>
  )
}

export function NotFound() {
  return (
    <div className="quiz-page">
      <div className="q-card">
        <h1>Off the chart</h1>
        <p>That page doesn’t exist.</p>
        <Link to="/" className="btn">
          Back to the chart
        </Link>
      </div>
    </div>
  )
}
