import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { DndContext, useDraggable, useDroppable, type Announcements, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { CREW_DUTIES, DUTY_PAIRS, SKIPPER_DUTIES, type Duty, type DutyOwner } from '../../content/terms'
import { sample, shuffle } from '../../lib/random'
import { pointerOrRectCollision, targetKeyboardCoordinates, useDndSensors } from '../../lib/dnd'
import '../../dutySorter.css'

const ALL: Duty[] = [...SKIPPER_DUTIES, ...CREW_DUTIES]
const byId = (id: string) => {
  const d = ALL.find(x => x.id === id)
  if (!d) throw new Error(`No duty “${id}”`)
  return d
}
const WORD: Record<DutyOwner, string> = { skipper: 'Skipper', crew: 'Crew' }
const isOwner = (id: unknown): id is DutyOwner => id === 'skipper' || id === 'crew'
const KEY_TARGETS = { ArrowLeft: 'skipper', ArrowRight: 'crew' } as const
const INSTRUCTIONS = 'To sort this duty with the keyboard, press space to pick it up, the left arrow to move it to the skipper pile or the right arrow for the crew pile, then space to drop it there. Escape cancels.'
const POSSESSIVE: Record<DutyOwner, string> = { skipper: 'the skipper’s', crew: 'the crew’s' }

/** A round: every sound-alike pair (both halves), plus two more duties for each side, shuffled. */
export function dealDuties(): Duty[] {
  const paired = DUTY_PAIRS.flat()
  const more = (list: Duty[]) => sample(
    list.filter(d => !paired.includes(d.id)),
    2,
  )
  return shuffle([...paired.map(byId), ...more(SKIPPER_DUTIES), ...more(CREW_DUTIES)])
}

type Said = { ok: boolean; duty: Duty; to: DutyOwner } | null
type Piles = Record<DutyOwner, Duty[]>
const EMPTY: Piles = { skipper: [], crew: [] }

/** The card on top of the deck: draggable by mouse, finger (press and hold) or keyboard (space, then ← or →). */
function DragCard({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id, attributes: { roleDescription: 'duty card' } })
  return (
    <div ref={setNodeRef} data-duty={id} className={`ds-card-drag${isDragging ? ' dragging' : ''}`} style={{ transform: CSS.Translate.toString(transform) }} {...attributes} {...listeners}>
      {children}
    </div>
  )
}

/** A pile the card can be dropped on. (A separate component: dnd-kit's hooks must sit inside the DndContext.) */
function DropPile({ who, over, children }: { who: DutyOwner; over: boolean; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: who })
  return (
    <div ref={setNodeRef} className={`ds-pile ds-${who}${over ? ' over' : ''}`}>
      {children}
    </div>
  )
}

function Figure({ who }: { who: DutyOwner }) {
  return (
    <svg viewBox="0 0 48 48" className="ds-fig" aria-hidden="true">
      <circle cx="24" cy="15" r="7" className="ds-fig-head" />
      <path d="M11 44 C11 31 16 25 24 25 C32 25 37 31 37 44 Z" className="ds-fig-body" />
      {who === 'skipper' ? (
        // a peaked cap
        <path d="M15.5 11.5 Q24 3 32.5 11.5 L35 12.5 L15.5 12.5 Z" className="ds-fig-cap" />
      ) : (
        // a coil of line over the shoulder
        <g className="ds-fig-coil">
          <ellipse cx="31" cy="33" rx="6.5" ry="5" />
          <ellipse cx="31" cy="33" rx="3.6" ry="2.6" />
        </g>
      )}
    </svg>
  )
}

/**
 * “Skipper or crew?”: deal a stack of duties from the standard and the Section VI slides, and sort each one to the
 * person it belongs to, by tapping a pile, with the keyboard (S / C or the arrow keys) or by dragging the card (#226). Dragging uses dnd-kit, so
 * it also works from the keyboard (space to pick the card up, ← or → to choose a pile, space to drop) and is announced to screen readers (#434).
 */
export default function DutySorter({ deal = dealDuties }: { deal?: () => Duty[] }) {
  const reduce = useReducedMotion() ?? false
  const [cards, setCards] = useState<Duty[]>(deal)
  const [piles, setPiles] = useState<Piles>(EMPTY)
  const [missed, setMissed] = useState<Set<string>>(new Set())
  const [said, setSaid] = useState<Said>(null)
  const [hover, setHover] = useState<DutyOwner | null>(null)
  const [dragging, setDragging] = useState(false)
  const shake = useAnimationControls()
  const sensors = useDndSensors({ touch: 'surface', keyboard: targetKeyboardCoordinates(KEY_TARGETS) })
  const deck = useRef<HTMLDivElement>(null)
  /** the focused card (or Sort again) is about to go: focus what replaces it, so the keyboard keeps its place */
  const refocus = useRef(false)
  const keepFocus = () => {
    refocus.current = !!deck.current?.contains(document.activeElement)
  }

  const sorted = piles.skipper.length + piles.crew.length
  const card: Duty | undefined = cards[sorted]
  const left = cards.length - sorted
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    // after dnd-kit's own focus restore (a frame after a keyboard drop), which puts focus back on the card being removed
    const f = requestAnimationFrame(() => deck.current?.querySelector<HTMLElement>(card ? `[data-duty="${card.id}"]` : '.ds-done button')?.focus())
    return () => cancelAnimationFrame(f)
  }, [card])

  const sortTo = (to: DutyOwner) => {
    if (!card) return
    if (card.who === to) {
      keepFocus()
      setPiles(p => ({ ...p, [to]: [...p[to], card] }))
      setSaid({ ok: true, duty: card, to })
    } else {
      setMissed(m => new Set(m).add(card.id))
      setSaid({ ok: false, duty: card, to })
      if (!reduce) void shake.start({ x: [0, -14, 11, -7, 4, 0], transition: { duration: 0.45 } })
    }
  }
  const again = () => {
    keepFocus()
    setCards(deal())
    setPiles(EMPTY)
    setMissed(new Set())
    setSaid(null)
  }
  const onDragOver = ({ over }: DragOverEvent) => setHover(isOwner(over?.id) ? over.id : null)
  const onDragEnd = ({ over }: DragEndEvent) => {
    setDragging(false)
    setHover(null)
    if (isOwner(over?.id)) sortTo(over.id)
  }
  const announcements: Announcements = {
    onDragStart: () => `Picked up “${card?.text}”. Press the left arrow for the skipper pile or the right arrow for the crew pile, then space to drop it. Escape cancels.`,
    onDragOver: ({ over }) => (isOwner(over?.id) ? `Over the ${WORD[over.id]} pile.` : undefined),
    onDragEnd: ({ over }) => (isOwner(over?.id) ? `Dropped on the ${WORD[over.id]} pile.` : 'Dropped. Not on a pile, so the card stays in the deck.'),
    onDragCancel: () => 'Cancelled. The card is back in the deck.',
  }
  const onKey = (e: KeyboardEvent) => {
    if (!card || dragging || e.altKey || e.ctrlKey || e.metaKey) return
    const k = e.key.toLowerCase()
    const to = k === 's' || k === 'arrowleft' ? 'skipper' : k === 'c' || k === 'arrowright' ? 'crew' : null
    if (to) {
      e.preventDefault()
      sortTo(to)
    }
  }

  const pile = (who: DutyOwner) => (
    <DropPile who={who} over={hover === who}>
      <button type="button" className="ds-pile-head" onClick={() => sortTo(who)} disabled={!card} aria-keyshortcuts={who === 'skipper' ? 'S ArrowLeft' : 'C ArrowRight'}>
        <Figure who={who} />
        <span className="ds-pile-name">{WORD[who]}</span>
        <span className="ds-pile-n" aria-hidden="true">
          {piles[who].length}
        </span>
        {card && (
          <span className="ds-pile-hint">
            Tap to sort here <kbd>{who === 'skipper' ? 'S' : 'C'}</kbd>
          </span>
        )}
      </button>
      <ul className="ds-pile-list" aria-label={`${WORD[who]}’s pile: ${piles[who].length} ${piles[who].length === 1 ? 'duty' : 'duties'}`}>
        {piles[who].map(d => (
          <motion.li key={d.id} layoutId={reduce ? undefined : `duty-${d.id}`} className={`ds-placed${missed.has(d.id) ? ' retried' : ''}`} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
            <span>{d.text}</span>
            <small>
              {d.src}
              {missed.has(d.id) && ' · second try'}
            </small>
          </motion.li>
        ))}
      </ul>
    </DropPile>
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerOrRectCollision}
      onDragStart={() => setDragging(true)}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDragging(false)
        setHover(null)
      }}
      accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
    >
      <div className="widget ds" onKeyDown={onKey}>
        <p className="widget-sub">Skipper or crew? Sort each duty to the person it belongs to: tap a pile, press S or C, or drag the card (keyboard: space, then ← or →, then space).</p>
        <div className="ds-stage">
          {pile('skipper')}
          <div className="ds-deck" ref={deck}>
            <div className="ds-stack" data-left={Math.min(left, 3)}>
              <AnimatePresence initial={false} mode="popLayout">
                {card ? (
                  <motion.div
                    key={card.id}
                    layoutId={reduce ? undefined : `duty-${card.id}`}
                    className="ds-card-wrap"
                    initial={reduce ? false : { opacity: 0, y: -18, rotate: -2 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                  >
                    <DragCard id={card.id}>
                      <motion.div className={`ds-card${said && !said.ok && said.duty.id === card.id ? ' wrong' : ''}`} animate={shake}>
                        {/* the card is named by its visible text (with “Duty” for a screen reader), so voice control can say what it sees */}
                        <span className="sr-only">Duty </span>
                        <span className="ds-card-n">
                          {sorted + 1} of {cards.length}
                        </span>
                        <span className="ds-card-text">{card.text}</span>
                        <span className="ds-card-q">Whose job?</span>
                      </motion.div>
                    </DragCard>
                  </motion.div>
                ) : (
                  <motion.div key="done" className="ds-done" initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                    <p className="ds-score">
                      <strong>{cards.length - missed.size}</strong> of {cards.length} first time
                    </p>
                    <p className="ds-done-note">{missed.size === 0 ? 'Every one in the right pile at the first try.' : 'The ones marked “second try” are worth another look.'}</p>
                    <button type="button" className="btn" onClick={again}>
                      Sort again
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <p className={`ds-said${said ? (said.ok ? ' ok' : ' no') : ''}`} aria-live="polite">
              {said &&
                (said.ok ? (
                  <>
                    <strong>✓ {WORD[said.to]}.</strong> {said.duty.text} <span className="ds-src">({said.duty.src})</span>
                  </>
                ) : (
                  <>
                    <strong>✗ Not {POSSESSIVE[said.to]}.</strong> {said.duty.why} Try the other pile.
                  </>
                ))}
              {!said && 'Duties from the Basic Cruising standard (item 26) and your Section VI slides.'}
            </p>
          </div>
          {pile('crew')}
        </div>
      </div>
    </DndContext>
  )
}
