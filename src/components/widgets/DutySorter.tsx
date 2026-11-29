import { useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { CREW_DUTIES, DUTY_PAIRS, SKIPPER_DUTIES, type Duty, type DutyOwner } from '../../content/terms'
import { sample, shuffle } from '../../lib/random'
import '../../dutySorter.css'

const ALL: Duty[] = [...SKIPPER_DUTIES, ...CREW_DUTIES]
const byId = (id: string) => {
  const d = ALL.find(x => x.id === id)
  if (!d) throw new Error(`No duty “${id}”`)
  return d
}
const OWNERS: DutyOwner[] = ['skipper', 'crew']
const WORD: Record<DutyOwner, string> = { skipper: 'Skipper', crew: 'Crew' }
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
 * person it belongs to, by tapping a pile, with the keyboard (S / C or the arrow keys) or by dragging the card (#226).
 */
export default function DutySorter({ deal = dealDuties }: { deal?: () => Duty[] }) {
  const reduce = useReducedMotion() ?? false
  const [cards, setCards] = useState<Duty[]>(deal)
  const [piles, setPiles] = useState<Piles>(EMPTY)
  const [missed, setMissed] = useState<Set<string>>(new Set())
  const [said, setSaid] = useState<Said>(null)
  const [hover, setHover] = useState<DutyOwner | null>(null)
  const shake = useAnimationControls()
  const skipperRef = useRef<HTMLDivElement>(null)
  const crewRef = useRef<HTMLDivElement>(null)
  const refs: Record<DutyOwner, RefObject<HTMLDivElement | null>> = { skipper: skipperRef, crew: crewRef }

  const sorted = piles.skipper.length + piles.crew.length
  const card: Duty | undefined = cards[sorted]
  const left = cards.length - sorted

  const sortTo = (to: DutyOwner) => {
    if (!card) return
    if (card.who === to) {
      setPiles(p => ({ ...p, [to]: [...p[to], card] }))
      setSaid({ ok: true, duty: card, to })
    } else {
      setMissed(m => new Set(m).add(card.id))
      setSaid({ ok: false, duty: card, to })
      if (!reduce) void shake.start({ x: [0, -14, 11, -7, 4, 0], transition: { duration: 0.45 } })
    }
  }
  const again = () => {
    setCards(deal())
    setPiles(EMPTY)
    setMissed(new Set())
    setSaid(null)
  }
  const pileAt = (x: number, y: number) =>
    OWNERS.find(w => {
      const r = refs[w].current?.getBoundingClientRect()
      return !!r && r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    }) ?? null
  const pointOf = (e: MouseEvent | TouchEvent | PointerEvent) => ('changedTouches' in e ? { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY } : { x: e.clientX, y: e.clientY })
  const onKey = (e: KeyboardEvent) => {
    if (!card || e.altKey || e.ctrlKey || e.metaKey) return
    const k = e.key.toLowerCase()
    const to = k === 's' || k === 'arrowleft' ? 'skipper' : k === 'c' || k === 'arrowright' ? 'crew' : null
    if (to) {
      e.preventDefault()
      sortTo(to)
    }
  }

  const pile = (who: DutyOwner) => (
    <div ref={refs[who]} className={`ds-pile ds-${who}${hover === who ? ' over' : ''}`}>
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
    </div>
  )

  return (
    <div className="widget ds" onKeyDown={onKey}>
      <p className="widget-sub">Skipper or crew? Sort each duty to the person it belongs to: tap a pile, press S or C, or drag the card.</p>
      <div className="ds-stage">
        {pile('skipper')}
        <div className="ds-deck">
          <div className="ds-stack" data-left={Math.min(left, 3)}>
            <AnimatePresence initial={false} mode="popLayout">
              {card ? (
                <motion.div
                  key={card.id}
                  layoutId={reduce ? undefined : `duty-${card.id}`}
                  className="ds-card-wrap"
                  initial={reduce ? false : { opacity: 0, y: -18, rotate: -2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  drag={!reduce}
                  dragSnapToOrigin
                  dragElastic={0.6}
                  whileDrag={{ scale: 1.04, rotate: 2, cursor: 'grabbing', zIndex: 5 }}
                  onDrag={(e: MouseEvent | TouchEvent | PointerEvent) => {
                    const p = pointOf(e)
                    setHover(pileAt(p.x, p.y))
                  }}
                  onDragEnd={(e: MouseEvent | TouchEvent | PointerEvent) => {
                    const p = pointOf(e)
                    const w = pileAt(p.x, p.y)
                    setHover(null)
                    if (w) sortTo(w)
                  }}
                >
                  <motion.div className={`ds-card${said && !said.ok && said.duty.id === card.id ? ' wrong' : ''}`} animate={shake}>
                    <span className="ds-card-n">
                      {sorted + 1} of {cards.length}
                    </span>
                    <span className="ds-card-text">{card.text}</span>
                    <span className="ds-card-q">Whose job?</span>
                  </motion.div>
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
  )
}
