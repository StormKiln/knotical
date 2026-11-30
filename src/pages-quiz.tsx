import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Link, useNav } from './components/transitionLinks'
import { metaIndex } from './content/meta'
import { useSection, useSections } from './content/load'
import { PASS, recordExam, recordScore } from './lib/progress'
import { QuizRunner } from './quiz/QuizRunner'
import { EXAM_LABEL_MARKS, buildExam, buildQuiz } from './quiz/helpers'
import { examWeight } from './quiz/examWeights'
import { historyRank } from './quiz/seen'
import { Segmented } from './components/ui'
import { NotFound } from './pages'
import { DrillLink } from './components/DrillLink'

/** Keyed by section id: React Router reuses this component when only `:id` changes, which would keep the old answers. */
export function QuizPage() {
  const { id = '' } = useParams()
  return <SectionQuiz key={id} />
}

function SectionQuiz() {
  const { id = '' } = useParams()
  const s = useSection(id)
  const nav = useNav()
  const [round, setRound] = useState(0)
  // `round` is a deliberate dependency: bumping it draws a fresh set of questions.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => (s ? buildQuiz([s.bank], 10, { rank: historyRank }) : []), [s, round])
  useEffect(() => {
    if (s) document.title = `${s.short} quiz: Knotical`
    window.scrollTo({ top: 0 })
  }, [s, round])
  if (!s) return <NotFound />
  const idx = metaIndex(id)
  return (
    <div className="page-narrow quiz-page">
      <div className="quiz-head">
        <Link to={`/s/${s.id}`} className="back">
          ← {idx + 1}. {s.title}
        </Link>
        <h1>{s.short} quiz</h1>
        <DrillLink sectionId={s.id} />
      </div>
      <QuizRunner key={round} questions={questions} focusFirst={round > 0} onFinish={pct => recordScore(s.id, pct)} onRestart={() => setRound(r => r + 1)} backLabel="Back to the lessons" onBack={() => nav(`/s/${s.id}`)} />
    </div>
  )
}

export function ExamPage() {
  // the exam draws from every bank, so it waits for every section's content
  const sections = useSections()
  const nav = useNav()
  const [len, setLen] = useState<'20' | '40' | '60'>('40')
  const [defer, setDefer] = useState<'end' | 'each'>('end')
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)
  // `round` is a deliberate dependency: bumping it draws a fresh set of questions.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildExam(sections.map(s => s.bank), +len, sections.map(s => examWeight(s.id, s.lessons.length))), [sections, len, round])
  useEffect(() => {
    document.title = 'Mock exam: Knotical'
    window.scrollTo({ top: 0 })
  }, [started, round])
  if (!started)
    return (
      <div className="page-narrow quiz-page exam-intro">
        <div className="quiz-head">
          <Link to="/" className="back">
            ← Chart
          </Link>
          <h1>Mock exam</h1>
        </div>
        <div className="q-card">
          <p>Questions drawn from all twenty sections, weighted roughly by how much each section covers (its number of lessons; the real exam’s weighting is not published) and spread across each section’s lessons. The mix leans towards the paper: more naming, listing, ordering and matching than multiple choice. The real exam is closed book, and you need {PASS}% to pass. Exams of 40 or more questions include one label-the-diagram question, worth a mark for each pin (usually {EXAM_LABEL_MARKS} or more), as on the paper. Tap-the-part and set-the-figure questions stay in practice quizzes; the paper has none.</p>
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
    <div className="page-narrow quiz-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1>Mock exam</h1>
      </div>
      <QuizRunner key={round} questions={questions} focusFirst streak={false} deferFeedback={defer === 'end'} onFinish={recordExam} onRestart={() => setRound(r => r + 1)} backLabel="Back to the chart" onBack={() => nav('/')} />
    </div>
  )
}
