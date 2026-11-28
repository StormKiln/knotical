import { useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { SECTIONS, sectionById, sectionIndex } from './content'
import { Buoy } from './visuals/Buoy'
import { PASS, checkKey, markVisited, useProgress } from './lib/progress'
import { LessonCheck } from './components/LessonCheck'
import { NotFound } from './pages'
import { deckSize } from './flash/decks'

export default function SectionPage() {
  const { id = '' } = useParams()
  const s = sectionById(id)
  const idx = sectionIndex(id)
  const p = useProgress()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (s) {
      markVisited(s.id)
      document.title = `${s.title}: Knotical`
    }
  }, [s])
  // "Review this lesson" links from a quiz arrive as /s/<id>?lesson=<lessonId>.
  const [params] = useSearchParams()
  const lesson = params.get('lesson')
  useEffect(() => {
    if (lesson) document.getElementById(`lesson-${lesson}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }, [s, lesson, reduce])
  if (!s) return <NotFound />
  const prev = SECTIONS[idx - 1]
  const next = SECTIONS[idx + 1]
  const best = p.best[s.id]
  const checked = s.lessons.filter(l => p.checks[checkKey(s.id, l.id)] !== undefined).length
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
            <Link className="btn-ghost" to={`/cards/${s.id}`}>
              Flashcards ({deckSize(s.id)})
            </Link>
            {best !== undefined && <span className="best-pill">Best {best}%</span>}
          </div>
        </div>
      </header>
      <div className="section-body">
        <nav className="toc" aria-label="Lessons in this section">
          <p className="toc-title">Lessons</p>
          <p className="toc-progress">
            {checked} of {s.lessons.length} checked
          </p>
          <ol>
            {s.lessons.map(l => {
              const c = p.checks[checkKey(s.id, l.id)]
              return (
                <li key={l.id}>
                  <Link to={{ pathname: `/s/${s.id}`, search: `?lesson=${l.id}` }} replace>
                    {l.title}
                    {c !== undefined && (
                      <span className="toc-done">
                        <span aria-hidden>✓</span>
                        <span className="sr-only"> Checked, best {c}%</span>
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ol>
          <Link className="toc-quiz" to={`/s/${s.id}/quiz`}>
            Quiz yourself
          </Link>
          <Link className="toc-quiz toc-cards" to={`/cards/${s.id}`}>
            Flashcards
          </Link>
        </nav>
        <div className="lessons">
          {s.lessons.map(l => (
            <section key={l.id} id={`lesson-${l.id}`} className="lesson">
              <h2>{l.title}</h2>
              {l.body}
              <LessonCheck section={s} lesson={l} />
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
