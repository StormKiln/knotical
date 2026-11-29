import { useEffect, useRef, useState } from 'react'
import type { Section, Lesson } from '../content/types'
import { QuestionView, answerText, type Answer } from '../quiz/QuestionView'
import { buildLessonCheck, lessonCheckSize } from '../quiz/helpers'
import { recordCheck } from '../lib/progress'
import { recordQuestion } from '../quiz/itemId'
import type { Question } from '../quiz/types'

const COUNT = 3

/**
 * A short, unscored "check yourself" at the end of a lesson: a few questions from this lesson's tagged bank items,
 * with feedback after each. The result is kept per lesson (never added to the section quiz scores).
 * No animation, so there is nothing for prefers-reduced-motion to switch off.
 */
export function LessonCheck({ section, lesson }: { section: Section; lesson: Lesson }) {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(Answer | null)[]>([])
  // Built on Start, not on render: most students never start a check, and generating a lesson's questions
  // runs the bank's generators (#296). Each Start, including "Try new questions", draws a fresh set.
  const [questions, setQuestions] = useState<Question[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (phase === 'done') heading.current?.focus({ preventScroll: true })
  }, [phase])
  const size = lessonCheckSize(section.bank, lesson.id, COUNT)
  if (size === 0) return null

  const titleId = `check-${lesson.id}`
  const start = () => {
    const qs = buildLessonCheck(section.bank, lesson.id, COUNT)
    setQuestions(qs)
    setAnswers(qs.map(() => null))
    setI(0)
    setRound(r => r + 1)
    setPhase('running')
  }
  const a = answers[i]
  const score = answers.filter(x => x?.correct).length
  const next = () => {
    if (i + 1 < questions.length) return setI(i + 1)
    recordCheck(section.id, lesson.id, Math.round((score / questions.length) * 100))
    setPhase('done')
  }

  return (
    <aside className="lesson-check" aria-labelledby={titleId}>
      <h3 id={titleId} className="lesson-check-title box-title" ref={heading} tabIndex={-1}>
        Check yourself<span className="sr-only">: {lesson.title}</span>
      </h3>
      {phase === 'idle' && (
        <>
          <p>
            {size} quick {size === 1 ? 'question' : 'questions'} on this lesson. They are not scored toward your quiz results.
          </p>
          <button className="btn-ghost" onClick={start}>
            Start the check
          </button>
        </>
      )}
      {phase === 'running' && (
        <div className="lesson-check-q">
          <p className="q-count">
            Question {i + 1} of {questions.length}
          </p>
          <QuestionView key={`${round}-${i}`} q={questions[i]} locked={!!a} reveal={!!a} onAnswer={ans => {
              if (!a) recordQuestion(questions[i], ans.correct) // review signal only: the check itself stays unscored
              setAnswers(s => s.map((x, j) => (j === i ? (x ?? ans) : x)))
            }} focusPrompt />
          <div role="status" aria-live="polite">
            {a && (
              <div className={`feedback ${a.correct ? 'ok' : 'no'}`}>
                <p className="verdict">{a.correct ? 'Correct.' : 'Not quite.'}</p>
                {!a.correct && questions[i].kind !== 'mcq' && questions[i].kind !== 'tf' && (
                  <p>
                    <strong>Answer:</strong> {answerText(questions[i])}
                  </p>
                )}
                {!a.correct && (questions[i].kind === 'mcq' || questions[i].kind === 'tf') && <p className="sr-only">Answer: {answerText(questions[i])}</p>}
                {questions[i].explain && (
                  <p className="why">
                    <span className="why-label">Why</span> {questions[i].explain}
                  </p>
                )}
              </div>
            )}
          </div>
          {a && (
            <button className="btn next" onClick={next} autoFocus>
              {i + 1 >= questions.length ? 'Finish' : 'Next question'}
            </button>
          )}
        </div>
      )}
      {phase === 'done' && (
        <>
          <p className="lesson-check-score">
            {score} of {questions.length} correct.{' '}
            {score === questions.length ? 'You have this one.' : 'Reread the lesson above, then try again with fresh questions.'}
          </p>
          <button
            className="btn-ghost"
            onClick={() => setPhase('idle')}
          >
            Try new questions
          </button>
        </>
      )}
    </aside>
  )
}
