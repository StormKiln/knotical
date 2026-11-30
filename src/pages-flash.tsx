import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from 'react'
import { useParams } from 'react-router-dom'
import { Link, useNav } from './components/transitionLinks'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from './lib/motion'
import { SECTION_META as SECTIONS, metaIndex } from './content/meta'
import { Segmented } from './components/ui'
import { getItemHistory, recordAnswer } from './lib/history'
import { NotFound } from './pages'
import { allCards, deckFor, defaultSize, drawCards, sectionDeck, sizeOptions, type Card } from './flash/decks'
import { CardHorn } from './flash/CardHorn'
import { FlashCard, faceText, type Direction, type Exit } from './flash/FlashCard'
import { answerCard, currentCard, isDone, settledCount, startSession, summarize, type Session } from './flash/session'

const DIR_KEY = 'knotical.cards.direction'
const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: 'term', label: 'Term → meaning' },
  { value: 'meaning', label: 'Meaning → term' },
]

/** The chosen direction is a habit, not progress: keep it on this device, and cope with storage being unavailable. */
function useDirection(): [Direction, (d: Direction) => void] {
  const [dir, setDir] = useState<Direction>(() => {
    try {
      return localStorage.getItem(DIR_KEY) === 'meaning' ? 'meaning' : 'term'
    } catch {
      return 'term'
    }
  })
  const set = useCallback((d: Direction) => {
    setDir(d)
    try {
      localStorage.setItem(DIR_KEY, d)
    } catch {
      /* private mode or storage blocked: the choice just doesn't persist */
    }
  }, [])
  return [dir, set]
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/* ---------- /cards: choose a deck ---------- */

export default function FlashHome() {
  const [dir, setDir] = useDirection()
  const reduce = useReducedMotion()
  const total = useMemo(() => allCards().length, [])
  useEffect(() => {
    document.title = 'Flashcards: Knotical'
  }, [])
  return (
    <div className="page-narrow quiz-page flash-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1>Flashcards</h1>
        <p className="lede">Terms, symbols and first actions, a card at a time. Flip it, say what you remember, then mark it. Cards you miss come back a few cards later.</p>
      </div>
      <div className="fc-dir-row">
        <span id="dir-label" className="fc-dir-label">
          Show me
        </span>
        <Segmented label="Direction" value={dir} options={DIRECTIONS} onChange={setDir} />
      </div>
      <p className="fine fc-dir-note">{dir === 'term' ? 'You see the term (or the picture) and recall what it means.' : 'You see the meaning and recall the term. Harder, and the way the exam asks.'}</p>
      <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link to="/cards/all" className="fc-all">
          <span className="fc-all-title">All sections</span>
          <span className="fc-all-sub">A mixed deck from every lesson</span>
          <span className="fc-all-count">{total}</span>
          <span className="fc-all-unit">cards</span>
        </Link>
      </motion.div>
      <h2 className="fc-h2">By section</h2>
      <ul className="fc-grid">
        {SECTIONS.map((s, i) => (
          <motion.li key={s.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : Math.min(i * 0.025, 0.4) }}>
            <Link to={`/cards/${s.id}`} className="fc-tile">
              <span className="fc-tile-num" aria-hidden>
                {i + 1}
              </span>
              <span className="fc-tile-name">{s.short}</span>
              <span className="fc-tile-count">{plural(sectionDeck(s.id).length, 'card')}</span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- /cards/:id: set up, study, summary ---------- */

/** Keyed by deck id: React Router reuses this component when only `:id` changes, which would keep the old session. */
export function FlashDeckPage() {
  const { id = '' } = useParams()
  return <FlashDeck key={id} id={id} />
}

type Phase = { kind: 'setup' } | { kind: 'run'; round: number; dealt: Card[]; session: Session } | { kind: 'done'; dealt: Card[]; session: Session }

function FlashDeck({ id }: { id: string }) {
  const deck = useMemo(() => deckFor(id), [id])
  const meta = SECTIONS[metaIndex(id)]
  const [dir, setDir] = useDirection()
  const [size, setSize] = useState(() => defaultSize(deck?.length ?? 0))
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' })
  const title = id === 'all' ? 'All sections' : meta?.short
  const study = useRef<HTMLElement>(null)
  useEffect(() => {
    if (title) document.title = `${title} flashcards: Knotical`
    window.scrollTo({ top: 0 })
    // on a short screen the deck title would push the answer buttons off the bottom: start with the card in view (#291)
    const buttons = study.current?.querySelector('.fc-actions')
    if (phase.kind === 'run' && buttons && buttons.getBoundingClientRect().bottom > window.innerHeight) study.current!.scrollIntoView({ block: 'start' })
  }, [title, phase.kind])
  if (!deck || deck.length === 0) return <NotFound />

  const begin = (cards: Card[]) => setPhase(p => ({ kind: 'run', round: (p.kind === 'run' ? p.round : 0) + 1, dealt: cards, session: startSession(cards) }))
  const deal = () => begin(drawCards(deck, size, cid => getItemHistory(cid)?.lastOk, cid => getItemHistory(cid)?.last))

  return (
    <div className="page-narrow quiz-page flash-page">
      <div className="quiz-head">
        <Link to={phase.kind === 'setup' ? '/cards' : `/cards/${id}`} className="back" onClick={() => phase.kind !== 'setup' && setPhase({ kind: 'setup' })}>
          ← {phase.kind === 'setup' ? 'Flashcards' : 'Deck options'}
        </Link>
        <h1>{title} flashcards</h1>
      </div>
      {phase.kind === 'setup' && <Setup id={id} total={deck.length} size={size} setSize={setSize} dir={dir} setDir={setDir} onStart={deal} />}
      {phase.kind === 'run' && (
        <Study
          key={phase.round}
          ref={study}
          session={phase.session}
          dir={dir}
          setDir={setDir}
          onFinish={session => setPhase(p => (p.kind === 'run' ? { kind: 'done', dealt: p.dealt, session } : p))}
          onQuit={() => setPhase({ kind: 'setup' })}
        />
      )}
      {phase.kind === 'done' && <Summary id={id} dealt={phase.dealt} session={phase.session} onAgain={deal} onDrill={cards => begin(cards)} />}
    </div>
  )
}

function Setup({ id, total, size, setSize, dir, setDir, onStart }: { id: string; total: number; size: number; setSize: (n: number) => void; dir: Direction; setDir: (d: Direction) => void; onStart: () => void }) {
  const reduce = useReducedMotion()
  const sizes = sizeOptions(total)
  const meta = SECTIONS[metaIndex(id)]
  return (
    <motion.section className="fc-setup q-card" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} aria-label="Deck options">
      <p className="fc-setup-count">
        <strong>{total}</strong> {total === 1 ? 'card' : 'cards'} in this deck
      </p>
      <p className="fine">{meta ? meta.summary : 'Every lesson’s terms, symbols and first actions, mixed.'}</p>
      <div className="fc-field">
        <span className="fc-field-label">Cards this time</span>
        <Segmented label="Cards this time" value={String(size)} options={sizes.map(n => ({ value: String(n), label: n === total ? `All ${n}` : String(n) }))} onChange={v => setSize(Number(v))} />
      </div>
      <div className="fc-field">
        <span className="fc-field-label">Show me</span>
        <Segmented label="Direction" value={dir} options={DIRECTIONS} onChange={setDir} />
      </div>
      <p className="fine">{dir === 'term' ? 'You see the term (or the picture) and recall what it means.' : 'You see the meaning and recall the term. Harder, and the way the exam asks.'} Cards you got wrong last time come first.</p>
      <div className="home-actions">
        <button className="btn" onClick={onStart}>
          Start {size} {size === 1 ? 'card' : 'cards'}
        </button>
      </div>
    </motion.section>
  )
}

/* ---------- the study loop ---------- */

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
const isControl = (t: EventTarget | null) => t instanceof HTMLElement && ['BUTTON', 'A', 'SUMMARY'].includes(t.tagName)
/** Widgets that use the arrow keys themselves (the Direction switch is a radio group): ←/→ there must not grade the card (#306). */
const ownsArrows = (t: EventTarget | null) => t instanceof Element && !!t.closest('[role="radiogroup"], [role="tablist"], [role="slider"], [role="listbox"], [role="menu"]')

function Study({ session: initial, dir, setDir, onFinish, onQuit, ref }: { session: Session; dir: Direction; setDir: (d: Direction) => void; onFinish: (s: Session) => void; onQuit: () => void; ref?: Ref<HTMLElement> }) {
  const reduce = useReducedMotion()
  const [session, setSession] = useState(initial)
  const [flipped, setFlipped] = useState(false)
  const [leave, setLeave] = useState<1 | -1>(1)
  const [shown, setShown] = useState(0)
  const card = currentCard(session)
  const busy = useRef(false)

  const answer = useCallback(
    (knew: boolean) => {
      const c = currentCard(session)
      if (!c || busy.current) return
      busy.current = true
      recordAnswer(c.id, { sec: c.sec, ...(c.lesson ? { lesson: c.lesson } : {}), kind: 'card' }, knew)
      const next = answerCard(session, knew)
      setLeave(knew ? 1 : -1)
      setSession(next)
      setFlipped(false)
      setShown(n => n + 1)
      window.setTimeout(() => (busy.current = false), 60)
      if (isDone(next)) onFinish(next)
    },
    [session, onFinish],
  )
  const flip = useCallback(() => setFlipped(f => !f), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      if (e.key === ' ' || e.key === 'Spacebar') {
        // a focused button (the card itself, an answer button) handles Space natively
        if (isControl(e.target)) return
        e.preventDefault()
        flip()
      } else if (e.defaultPrevented || ownsArrows(e.target)) {
        return
      } else if (e.key === 'ArrowLeft' || e.key === '1') {
        e.preventDefault()
        answer(false)
      } else if (e.key === 'ArrowRight' || e.key === '2') {
        e.preventDefault()
        answer(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [answer, flip])

  if (!card) return null
  const settled = settledCount(session)
  const left = new Set(session.queue.map(q => q.card.id)).size
  const retry = session.queue[0].retries > 0
  const announce = flipped ? `Answer. ${faceText(card, dir, dir === 'term' ? 'back' : 'front')}` : `Card ${settled + 1} of ${session.total}${retry ? ', coming back' : ''}. ${faceText(card, dir, 'front')}`
  const exit: Exit = { reduce: !!reduce, dir: leave }
  return (
    <section className="fc-study" aria-label="Flashcards" ref={ref}>
      <div className="fc-top">
        <p className="q-count" aria-hidden>
          {settled} of {session.total} done{retry ? ' · back again' : ''}
        </p>
        <div className="fc-dir-mini">
          <Segmented label="Direction" value={dir} options={DIRECTIONS} onChange={d => { setDir(d); setFlipped(false) }} />
        </div>
      </div>
      <div className="fc-progress" role="progressbar" aria-label="Cards finished" aria-valuemin={0} aria-valuemax={session.total} aria-valuenow={settled}>
        <motion.span className="fc-progress-bar" animate={{ width: `${(settled / session.total) * 100}%` }} transition={{ duration: reduce ? 0 : 0.4 }} />
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      <div className="fc-stage">
        <AnimatePresence mode="popLayout" custom={exit} initial={false}>
          <FlashCard key={`${card.id}#${shown}`} card={card} dir={dir} flipped={flipped} onFlip={flip} onAnswer={answer} />
        </AnimatePresence>
      </div>
      <CardHorn card={card} dir={dir} flipped={flipped} />
      <div className="fc-actions">
        <button className="fc-btn fc-btn-no" onClick={() => answer(false)}>
          <span aria-hidden className="fc-ico">
            ↺
          </span>
          Not yet<kbd aria-hidden>←</kbd>
        </button>
        <button className="fc-btn fc-btn-flip" onClick={flip} aria-pressed={flipped}>
          Flip<kbd aria-hidden>Space</kbd>
        </button>
        <button className="fc-btn fc-btn-yes" onClick={() => answer(true)}>
          <span aria-hidden className="fc-ico">
            ✓
          </span>
          Knew it<kbd aria-hidden>→</kbd>
        </button>
      </div>
      <p className="fine fc-hint">
        <span className="fc-hint-touch">Swipe the card right if you knew it, left if not yet. </span>
        <span className="fc-hint-keys">Space flips. ← or 1 is not yet; → or 2 is knew it. P plays a sound card. </span>
        {left} {left === 1 ? 'card' : 'cards'} to go.
      </p>
      <p>
        <button className="btn-text" onClick={onQuit}>
          End this session
        </button>
      </p>
    </section>
  )
}

/* ---------- summary ---------- */

function Summary({ id, dealt, session, onAgain, onDrill }: { id: string; dealt: Card[]; session: Session; onAgain: () => void; onDrill: (cards: Card[]) => void }) {
  const reduce = useReducedMotion()
  const nav = useNav()
  const { known, notYet } = summarize(session, dealt)
  const total = known.length + notYet.length
  const pct = total ? known.length / total : 1
  const R = 44
  const C = 2 * Math.PI * R
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [])
  return (
    <motion.section className="fc-summary q-card" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="fc-sum-title">
      <div className="fc-sum-head">
        <svg viewBox="0 0 110 110" width="110" height="110" className="fc-ring" aria-hidden>
          <circle cx="55" cy="55" r={R} fill="none" stroke="var(--shallow)" strokeWidth="11" />
          <motion.circle
            cx="55"
            cy="55"
            r={R}
            fill="none"
            stroke="var(--port)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: reduce ? C * (1 - pct) : C }}
            animate={{ strokeDashoffset: C * (1 - pct) }}
            transition={{ duration: reduce ? 0 : 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            transform="rotate(-90 55 55)"
          />
          <text x="55" y="62" textAnchor="middle" className="fc-ring-text">
            {Math.round(pct * 100)}%
          </text>
        </svg>
        <div>
          <h2 id="fc-sum-title" tabIndex={-1} ref={headingRef}>
            {notYet.length === 0 ? 'Every card known' : 'Session complete'}
          </h2>
          <p className="fc-sum-counts">
            <span className="fc-count fc-count-yes">
              <strong>{known.length}</strong> known
            </span>
            <span className="fc-count fc-count-no">
              <strong>{notYet.length}</strong> to revisit
            </span>
          </p>
        </div>
      </div>
      {notYet.length > 0 && (
        <>
          <h3 className="fc-pile-title">To revisit</h3>
          <ul className="fc-pile">
            {notYet.map(c => (
              <li key={c.id}>{c.term}</li>
            ))}
          </ul>
        </>
      )}
      <div className="home-actions">
        {notYet.length > 0 && (
          <button className="btn" onClick={() => onDrill(notYet)}>
            Drill the {notYet.length} not-yet {notYet.length === 1 ? 'card' : 'cards'}
          </button>
        )}
        <button className={notYet.length > 0 ? 'btn-ghost' : 'btn'} onClick={onAgain}>
          Deal a new set
        </button>
        <button className="btn-ghost" onClick={() => nav(id === 'all' ? '/cards' : `/s/${id}`)}>
          {id === 'all' ? 'Back to the decks' : 'Back to the lessons'}
        </button>
      </div>
    </motion.section>
  )
}
