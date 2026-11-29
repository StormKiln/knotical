import { useRef, type ReactNode, type Ref } from 'react'
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { BoatProfile } from '../visuals/BoatProfile'
import { Visual } from '../visuals/Visual'
import { BlastBars } from '../visuals/HornButton'
import { glyphs, patternText } from '../lib/horn'
import type { Card } from './decks'

export type Direction = 'term' | 'meaning'

/** How far (px) or how fast (px/s) a drag has to go to count as a swipe. */
const SWIPE_DISTANCE = 90
const SWIPE_VELOCITY = 520

export function CardPictureView({ card }: { card: Card }) {
  const p = card.picture
  if (!p) return null
  // a sound-signal card shows its blasts here; the Play button is outside the card (CardHorn), since a button can't sit in the flip button
  if (p.type === 'visual' && p.spec.type === 'horn')
    return (
      <div className="fc-picture fc-picture-horn" aria-hidden>
        <BlastBars pattern={p.spec.pattern} />
        <span className="horn-glyphs">{glyphs(p.spec.pattern)}</span>
      </div>
    )
  return (
    <div className={`fc-picture fc-picture-${p.type === 'part' ? 'part' : p.spec.type}`} aria-hidden>
      {p.type === 'part' ? <BoatProfile anonymous show={new Set([p.id])} reveal={{ correct: p.id }} /> : <Visual spec={p.spec} />}
    </div>
  )
}

/** Text size steps down as the text gets longer, so a long definition still fits the card without scrolling. */
const sizeClass = (text: string) => (text.length < 40 ? 'xl' : text.length < 110 ? 'lg' : text.length < 220 ? 'md' : text.length < 340 ? 'sm' : 'xs')

function Kicker({ children }: { children: ReactNode }) {
  return <span className="fc-kicker">{children}</span>
}

/** What a face shows, as plain text too, so the live region and the tests can read it. */
export function faceText(card: Card, dir: Direction, side: 'front' | 'back'): string {
  const termSide = dir === 'term' ? 'front' : 'back'
  if (side === termSide) {
    const horn = card.picture?.type === 'visual' && card.picture.spec.type === 'horn' ? card.picture.spec.pattern : undefined
    if (horn && side === 'front') return `${card.ask ?? 'Name this signal.'} The signal is ${patternText(horn)}. (Play it with the button or P, or flip for the answer.)`
    return card.picture && side === 'front' && card.pictureSide !== 'back' ? `${card.ask ?? 'Name what is pictured.'} (a picture card: flip to hear the answer, or switch to meaning first)` : card.term
  }
  return card.meaning + (card.more ? ` ${card.more}` : '')
}

function TermFace({ card, showPicture }: { card: Card; showPicture: boolean }) {
  // a card with a picture asks for the name from the picture alone on the front; the name is what is on the back
  return showPicture && card.picture && card.pictureSide !== 'back' ? (
    <>
      <Kicker>{card.termLabel ?? 'Term'}</Kicker>
      <CardPictureView card={card} />
      <span className="fc-ask">{card.ask}</span>
    </>
  ) : (
    <>
      <Kicker>{card.termLabel ?? 'Term'}</Kicker>
      <span className={`fc-text fc-${sizeClass(card.term)} fc-term`}>{card.term}</span>
    </>
  )
}

function MeaningFace({ card }: { card: Card }) {
  return (
    <>
      <Kicker>{card.meaningLabel ?? 'Meaning'}</Kicker>
      <span className={`fc-text fc-${sizeClass(card.meaning)}`}>{card.meaning}</span>
      {card.more && <span className="fc-more">{card.more}</span>}
    </>
  )
}

function faceContent(card: Card, dir: Direction): { front: ReactNode; back: ReactNode } {
  if (dir === 'term') {
    return {
      front: <TermFace card={card} showPicture />,
      back: (
        <>
          {card.picture && <CardPictureView card={card} />}
          <span className="fc-name">{card.term}</span>
          <MeaningFace card={card} />
        </>
      ),
    }
  }
  return {
    front: <MeaningFace card={card} />,
    back: (
      <>
        {card.picture && <CardPictureView card={card} />}
        <Kicker>{card.termLabel ?? 'Term'}</Kicker>
        <span className={`fc-text fc-${sizeClass(card.term)} fc-term`}>{card.term}</span>
      </>
    ),
  }
}

interface Props {
  card: Card
  dir: Direction
  flipped: boolean
  onFlip: () => void
  /** swipe or button: true = knew it, false = not yet */
  onAnswer: (knew: boolean) => void
  ref?: Ref<HTMLDivElement>
}

export interface Exit {
  reduce: boolean
  dir: 1 | -1
}

const variants = {
  enter: ({ reduce }: Exit) => (reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.94 }),
  rest: ({ reduce }: Exit) => ({ opacity: 1, y: 0, scale: 1, transition: { duration: reduce ? 0.15 : 0.32, ease: [0.2, 0.8, 0.2, 1] as const } }),
  // the direction comes from AnimatePresence's `custom`, since a leaving card can no longer be re-rendered with new props
  leave: ({ reduce, dir }: Exit) => (reduce ? { opacity: 0, transition: { duration: 0.12 } } : { x: dir * 380, opacity: 0, rotate: dir * 14, transition: { duration: 0.26, ease: 'easeIn' as const } }),
}

/**
 * The card: a 3D flip (a crossfade under reduced motion), draggable sideways to answer. The flip control is the card
 * itself, a real button, so Enter and Space work when it has focus; the page also binds the shortcut keys.
 */
export function FlashCard({ card, dir, flipped, onFlip, onAnswer, ref }: Props) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 0, 220], [-9, 0, 9])
  const notYetTint = useTransform(x, [-140, -20, 0], [1, 0, 0])
  const knewTint = useTransform(x, [0, 20, 140], [0, 0, 1])
  const dragged = useRef(false)
  const { front, back } = faceContent(card, dir)
  const end = (_: unknown, info: PanInfo) => {
    const far = Math.abs(info.offset.x) > SWIPE_DISTANCE || Math.abs(info.velocity.x) > SWIPE_VELOCITY
    // the click that follows a drag is not a flip
    window.setTimeout(() => (dragged.current = false), 0)
    if (far && info.offset.x !== 0) onAnswer(info.offset.x > 0)
  }
  return (
    <motion.div
      ref={ref}
      className="fc-swipe"
      style={{ x, rotate }}
      drag="x"
      dragSnapToOrigin
      dragElastic={0.85}
      dragMomentum={false}
      onDragStart={() => (dragged.current = true)}
      onDragEnd={end}
      variants={variants}
      custom={{ reduce: !!reduce, dir: 1 } satisfies Exit}
      initial="enter"
      animate="rest"
      exit="leave"
    >
      <button
        type="button"
        className={`fc-card${flipped ? ' flipped' : ''}${reduce ? ' fade' : ''}`}
        aria-pressed={flipped}
        onClick={() => {
          if (!dragged.current) onFlip()
        }}
      >
        <motion.span
          className="fc-inner"
          initial={false}
          animate={reduce ? { rotateY: 0 } : { rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 20, mass: 0.9 }}
        >
          <motion.span className="fc-face fc-front" aria-hidden={flipped} initial={false} animate={reduce ? { opacity: flipped ? 0 : 1 } : undefined} transition={{ duration: 0.18 }}>
            {front}
          </motion.span>
          <motion.span className="fc-face fc-back" aria-hidden={!flipped} initial={false} animate={reduce ? { opacity: flipped ? 1 : 0 } : undefined} transition={{ duration: 0.18 }}>
            {back}
          </motion.span>
        </motion.span>
        <motion.span className="fc-tint fc-tint-no" style={{ opacity: notYetTint }} aria-hidden>
          Not yet
        </motion.span>
        <motion.span className="fc-tint fc-tint-yes" style={{ opacity: knewTint }} aria-hidden>
          Knew it
        </motion.span>
      </button>
    </motion.div>
  )
}
