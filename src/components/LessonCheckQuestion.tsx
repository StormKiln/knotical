import { QuestionView, answerText, type Answer } from '../quiz/QuestionView'
import type { Question } from '../quiz/types'

/**
 * One question of a lesson check, with its feedback. Loaded when the student starts a check (#295): the question
 * view draws every quiz diagram, and a section page should not download those just to show the Start button.
 */
export default function LessonCheckQuestion({ q, n, of, roundKey, answer, onAnswer, onNext }: { q: Question; n: number; of: number; roundKey: string; answer: Answer | null; onAnswer: (a: Answer) => void; onNext: () => void }) {
  const a = answer
  return (
    <div className="lesson-check-q">
      <p className="q-count">
        Question {n} of {of}
      </p>
      <QuestionView key={roundKey} q={q} locked={!!a} reveal={!!a} onAnswer={onAnswer} focusPrompt />
      <div role="status" aria-live="polite">
        {a && (
          <div className={`feedback ${a.correct ? 'ok' : 'no'}`}>
            <p className="verdict">{a.correct ? 'Correct.' : 'Not quite.'}</p>
            {!a.correct && q.kind !== 'mcq' && q.kind !== 'tf' && (
              <p>
                <strong>Answer:</strong> {answerText(q)}
              </p>
            )}
            {!a.correct && (q.kind === 'mcq' || q.kind === 'tf') && <p className="sr-only">Answer: {answerText(q)}</p>}
            {q.explain && (
              <p className="why">
                <span className="why-label">Why</span> {q.explain}
              </p>
            )}
          </div>
        )}
      </div>
      {a && (
        <button className="btn next" onClick={onNext} autoFocus>
          {n >= of ? 'Finish' : 'Next question'}
        </button>
      )}
    </div>
  )
}
