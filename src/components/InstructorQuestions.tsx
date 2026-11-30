import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from './transitionLinks'
import { CATEGORIES, INSTRUCTOR_QUESTIONS, inCategory, sectionLabel, type InstructorQuestion } from '../content/instructorQuestions'
import { SECTION_META } from '../content/meta'
import { useReducedMotion } from '../lib/motion'
import { Tabs } from './Tabs'
import '../instructorQuestions.css'

/** Not inside a closed disclosure (its summary is always shown). */
const shown = (el: HTMLElement) => el.tagName === 'SUMMARY' || !el.closest('details:not([open])')

const FOCUSABLE = 'a[href], button:not(:disabled), summary, [tabindex]:not([tabindex="-1"])'

/** The section link for a `<section id>:<lesson id>` key: the section's short name, opening that lesson. */
function lessonLinks(q: InstructorQuestion) {
  const seen = new Set<string>()
  const out: { key: string; to: string; label: string }[] = []
  for (const key of q.lessons ?? []) {
    const [sec, lesson] = key.split(':')
    if (seen.has(sec)) continue
    seen.add(sec)
    const meta = SECTION_META.find(m => m.id === sec)
    if (meta) out.push({ key, to: `/s/${sec}?lesson=${lesson}`, label: meta.short })
  }
  return out
}

/** "Section IV Part B slides · slide 16": the slide set already says its section, so it is not repeated. */
function where(q: InstructorQuestion) {
  const label = sectionLabel(q.section)
  const set = q.source ? (q.source.startsWith(label) ? q.source : `${label} · ${q.source}`) : label
  return q.slide ? `${set} · slide ${q.slide}` : set
}

function Entry({ q, target }: { q: InstructorQuestion; target: boolean }) {
  const links = lessonLinks(q)
  return (
    <li id={`iq-${q.id}`} className={`iq-entry${target ? ' iq-target' : ''}`}>
      <details open={target || undefined}>
        <summary>
          <span className="iq-where">
            {where(q)}
          </span>
          <span className="iq-question">{q.question}</span>
        </summary>
        <dl className="iq-fields">
          <dt>What the course says</dt>
          <dd>{q.course}</dd>
          <dt>What the regulation or source says</dt>
          <dd>
            {q.rule}
            {q.cite && <span className="iq-cite"> ({q.cite})</span>}
          </dd>
          <dt>What the app teaches meanwhile</dt>
          <dd>{q.app}</dd>
        </dl>
        {links.length > 0 && (
          <p className="iq-lessons">
            Lessons affected:{' '}
            {links.map((l, i) => (
              <span key={l.key}>
                {i > 0 && ', '}
                <Link to={l.to}>{l.label}</Link>
              </span>
            ))}
          </p>
        )}
      </details>
    </li>
  )
}

/**
 * "Questions for the instructor": a modal dialog with one tab per kind of question. Opened by the footer link or a
 * `?questions` (optionally `?questions=<id>`) link; `onClose` removes that from the address. Loaded on demand.
 */
export default function InstructorQuestions({ focusId, onClose }: { focusId?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const reduce = useReducedMotion()
  const targetQ = INSTRUCTOR_QUESTIONS.find(q => q.id === focusId)
  const [tab, setTab] = useState(() => Math.max(0, CATEGORIES.findIndex(c => c.id === targetQ?.category)))
  const lists = useMemo(() => CATEGORIES.map(c => inCategory(c.id)), [])

  // open as a modal, lock the page behind it, and hand focus back to whatever opened it when it closes
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal()
    } else d.setAttribute('open', '')
    document.documentElement.classList.add('iq-open')
    d.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
    return () => {
      document.documentElement.classList.remove('iq-open')
      if (typeof d.close === 'function' && d.open) d.close()
      else d.removeAttribute('open')
      const back = opener && opener.isConnected ? opener : document.getElementById('instructor-questions-link')
      back?.focus({ preventScroll: true })
    }
  }, [])

  // a link to one question scrolls to it
  useEffect(() => {
    if (!targetQ) return
    document.getElementById(`iq-${targetQ.id}`)?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [targetQ, reduce])

  const key = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key !== 'Tab') return
    // keep Tab inside the dialog (the browser does this for a modal; this also covers the fallback)
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(shown)
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    const here = document.activeElement
    if (e.shiftKey && (here === first || here === e.currentTarget || here?.tagName === 'H2')) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && here === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={ref}
      className="iq-dialog"
      aria-labelledby={titleId}
      onKeyDown={key}
      onCancel={e => {
        e.preventDefault() // Esc: close through the address, not behind React's back
        onClose()
      }}
      onClick={e => {
        if (e.target === ref.current) onClose() // a click on the backdrop
      }}
    >
      <div className="iq-head">
        <h2 id={titleId} tabIndex={-1}>
          Questions for the instructor
        </h2>
        <button type="button" className="iq-close" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="iq-scroll">
        <p className="iq-intro">
          These are points where the course material and the regulations or physics seem to disagree, or where the expected exam answer is unclear. Until the instructor answers, the app teaches the regulation where they conflict, and otherwise teaches the course material’s answer with a note.
        </p>
        <Tabs
          label="Kinds of question"
          value={tab}
          onChange={setTab}
          items={CATEGORIES.map((c, i) => ({
            id: c.id,
            label: (
              <>
                {c.tab} <span className="iq-count">({lists[i].length})</span>
              </>
            ),
          }))}
          panelClassName="iq-panel"
        >
          <h3 className="iq-cat">{CATEGORIES[tab].title}</h3>
          <p className="iq-blurb">{CATEGORIES[tab].blurb}</p>
          <ol className="iq-list">
            {lists[tab].map(q => (
              <Entry key={q.id} q={q} target={q.id === targetQ?.id} />
            ))}
          </ol>
        </Tabs>
      </div>
    </dialog>
  )
}
