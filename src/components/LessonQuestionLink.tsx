import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Link } from './transitionLinks'
import { WINDOW_ONLY, withQuestions } from './InstructorQuestionsLink'

type Data = typeof import('../content/instructorQuestions')
let data: Promise<Data> | undefined
/** The questions, fetched once and only when a lesson page is shown (never on the home page). */
const loadData = () => (data ??= import('../content/instructorQuestions'))

/**
 * Under a lesson an open question affects: a small link that opens the "Questions for the instructor" window at that
 * question. Renders nothing for the many lessons no question touches, or until the questions have loaded.
 */
export function LessonQuestionLink({ sectionId, lessonId }: { sectionId: string; lessonId: string }) {
  const [ids, setIds] = useState<string[]>([])
  const { pathname, search } = useLocation()
  useEffect(() => {
    let live = true
    loadData()
      .then(d => live && setIds(d.questionsForLesson(`${sectionId}:${lessonId}`).map(q => q.id)))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [sectionId, lessonId])
  if (ids.length === 0) return null
  // only ?questions changes, so the page stays where it is behind the window
  const to = { pathname, search: withQuestions(search, ids[0]) }
  return (
    <p className="lesson-question">
      <Link to={to} replace state={WINDOW_ONLY}>
        {ids.length === 1 ? 'Open question for the instructor' : `${ids.length} open questions for the instructor`}
      </Link>
    </p>
  )
}
