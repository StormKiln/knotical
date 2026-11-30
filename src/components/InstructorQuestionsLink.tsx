import { Suspense, lazy } from 'react'
import { useLocation } from 'react-router-dom'
import { useNav } from './transitionLinks'
import { INSTRUCTOR_QUESTION_COUNT } from '../content/instructorQuestionCount'

const loadModal = () => import('./InstructorQuestions')
const InstructorQuestions = lazy(loadModal)

/** Navigation state marking a change that only opens or closes the window: pages leave their scroll alone. */
export const WINDOW_ONLY = { questionsOnly: true }

/** The address with `questions` set (to a question's id, or empty for the window alone) or removed. */
export function withQuestions(search: string, value: string | null) {
  const p = new URLSearchParams(search)
  if (value === null) p.delete('questions')
  else p.set('questions', value)
  const s = p.toString().replace(/questions=(?=&|$)/, 'questions')
  return s ? `?${s}` : ''
}

/**
 * Footer link to the "Questions for the instructor" window, and the window itself while the address carries
 * `?questions` (so `#/?questions` and `#/?questions=<id>` are deep links). The window and its questions are fetched
 * only when it is opened, or when the link is about to be used.
 */
export function InstructorQuestionsLink() {
  const { pathname, search } = useLocation()
  const navigate = useNav()
  const params = new URLSearchParams(search)
  const open = params.has('questions')
  const go = (value: string | null) => navigate({ pathname, search: withQuestions(search, value) }, { replace: true, state: WINDOW_ONLY })
  return (
    <>
      <a
        id="instructor-questions-link"
        className="inst-link"
        href={`#${pathname}${withQuestions(search, '')}`}
        onPointerEnter={() => void loadModal()}
        onFocus={() => void loadModal()}
        onClick={e => {
          e.preventDefault()
          go('')
        }}
      >
        Questions for the instructor ({INSTRUCTOR_QUESTION_COUNT})
      </a>
      {open && (
        <Suspense fallback={null}>
          <InstructorQuestions focusId={params.get('questions') || undefined} onClose={() => go(null)} />
        </Suspense>
      )}
    </>
  )
}
