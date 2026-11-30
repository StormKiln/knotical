import { useEffect, useRef, useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Link, useMorphName } from './components/transitionLinks'
import { useReducedMotion } from './lib/motion'
import { SECTION_META, metaIndex } from './content/meta'
import { findLesson, lessonIds } from './content/lessons'
import { useSection } from './content/load'
import { Buoy } from './visuals/Buoy'
import { PASS, checkKey, markVisited, useProgress } from './lib/progress'
import { LessonCheck } from './components/LessonCheck'
import { LessonQuestionLink } from './components/LessonQuestionLink'
import { NotFound } from './pages'
import { deckSize } from './flash/decks'
import { useCurrentLesson } from './lib/currentLesson'
import { DrillLink } from './components/DrillLink'
import './toc.css'

export default function SectionPage() {
  const { id = '' } = useParams()
  // suspends (route spinner) until this section's content file has loaded; only that file is fetched
  const s = useSection(id)
  const idx = metaIndex(id)
  const p = useProgress()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (s) {
      markVisited(s.id)
      document.title = `${s.title}: Knotical`
    }
  }, [s])
  // "Review this lesson" links from a quiz arrive as /s/<id>?lesson=<lessonId>.
  // TOC links replace the URL with the same ?lesson= on a repeat tap; every navigation gets a fresh location.key, so
  // keying on it makes a second tap scroll again. A fresh visit (key "default") scrolls but leaves focus alone; an
  // in-app jump also moves focus to the lesson heading so the next Tab lands inside the chosen lesson.
  const [params] = useSearchParams()
  const asked = params.get('lesson')
  // an old id (from before a lesson was split) scrolls to the lesson that took it over
  const lesson = s && asked ? (findLesson(s, asked)?.id ?? asked) : asked
  const { key, state } = useLocation()
  const windowOnly = !!(state as { questionsOnly?: boolean } | null)?.questionsOnly
  useEffect(() => {
    // opening or closing the instructor-questions window changes only the address, not where the page is
    if (!lesson || windowOnly) return
    const el = document.getElementById(`lesson-${lesson}`)
    if (!el) return
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    if (key !== 'default') el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }, [s, lesson, key, reduce, windowOnly])
  const morph = useMorphName(`/s/${id}`, 'section-morph')
  const current = useCurrentLesson(s ? s.lessons.map(l => `lesson-${l.id}`) : [])
  if (!s) return <NotFound />
  const prev = SECTION_META[idx - 1]
  const next = SECTION_META[idx + 1]
  const best = p.best[s.id]
  const checkOf = (id: string) => lessonIds(s.lessons.find(l => l.id === id)!).map(k => p.checks[checkKey(s.id, k)]).find(v => v !== undefined)
  const checked = s.lessons.filter(l => checkOf(l.id) !== undefined).length
  return (
    <article className="section-page">
      <header className="section-head" style={morph ? { viewTransitionName: morph } : undefined}>
        <div className="section-buoy">
          <Buoy kind={idx % 2 ? 'starboard' : 'port'} num={idx + 1} size={96} lit={(best ?? 0) >= PASS} />
        </div>
        <div>
          <p className="section-std">Sail Canada standard: {s.standard}</p>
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
              const c = checkOf(l.id)
              return (
                <li key={l.id}>
                  <Link to={{ pathname: `/s/${s.id}`, search: `?lesson=${l.id}` }} replace aria-current={current === `lesson-${l.id}` ? 'location' : undefined}>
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
        <LessonBar sectionId={s.id} lessons={s.lessons} current={current} checked={checked} />
        <div className="lessons">
          {s.lessons.map(l => (
            <section key={l.id} id={`lesson-${l.id}`} className="lesson">
              <h2 tabIndex={-1}>{l.title}</h2>
              {l.body}
              <LessonQuestionLink sectionId={s.id} lessonId={l.id} />
              <LessonCheck section={s} lesson={l} />
            </section>
          ))}
          <div className="section-end">
            <p>Ready? Ten questions, mixed styles, from every lesson in the section, a new set each time.</p>
            <Link className="btn" to={`/s/${s.id}/quiz`}>
              Take the {s.short.toLowerCase()} quiz
            </Link>
            <DrillLink sectionId={s.id} />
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

/**
 * Phones and narrow tablets: the TOC sits above the first lesson and scrolls away, so once it is off screen a slim
 * bar sticks under the top bar with the lesson in view and a one-tap jump list. It takes no layout space (the
 * wrapper is zero-height) and is hidden while the TOC itself is on screen or on wide layouts (CSS).
 */
function LessonBar({ sectionId, lessons, current, checked }: { sectionId: string; lessons: readonly { id: string; title: string }[]; current: string | null; checked: number }) {
  const [shown, setShown] = useState(false)
  const [openState, setOpen] = useState(false)
  // the list closes with the bar when the TOC scrolls back into view
  const open = openState && shown
  const wrap = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const toc = wrap.current?.parentElement?.querySelector('.toc')
    if (!toc || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(toc)
    return () => io.disconnect()
  }, [])
  // stick exactly under the top bar, whose height changes when its nav wraps on the narrowest phones
  const [top, setTop] = useState(58)
  useEffect(() => {
    const bar = document.querySelector('.topbar')
    if (!bar || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setTop(Math.round(bar.getBoundingClientRect().height)))
    ro.observe(bar)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])
  const i = lessons.findIndex(l => `lesson-${l.id}` === current)
  const here = i >= 0 ? lessons[i] : lessons[0]
  const n = i >= 0 ? i + 1 : 1
  return (
    <div ref={wrap} className="lesson-bar" style={{ top }}>
      <div className="lesson-bar-inner" hidden={!shown}>
        <button ref={toggle} type="button" className="lesson-bar-toggle" aria-expanded={open} aria-controls="lesson-bar-list" onClick={() => setOpen(o => !o)}>
          <span className="lesson-bar-count">
            Lesson {n} of {lessons.length}
          </span>
          <span className="lesson-bar-title">{here.title}</span>
          <span className="lesson-bar-caret" aria-hidden>
            ▾
          </span>
        </button>
        {open && (
          <div id="lesson-bar-list" className="lesson-bar-list">
            <p className="toc-progress">
              {checked} of {lessons.length} checked
            </p>
            <ol aria-label="Jump to a lesson">
              {lessons.map(l => (
                <li key={l.id}>
                  <Link to={{ pathname: `/s/${sectionId}`, search: `?lesson=${l.id}` }} replace aria-current={current === `lesson-${l.id}` ? 'location' : undefined} onClick={() => setOpen(false)}>
                    {l.title}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}
