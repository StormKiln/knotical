import { useEffect } from 'react'
import type { Card } from './decks'
import type { Direction } from './FlashCard'
import { PlayHorn } from '../visuals/HornButton'
import { playHorn, stopHorn } from '../lib/horn'

/** The sound a card teaches, if it is a sound-signal card. */
export const hornOf = (card: Card) => (card.picture?.type === 'visual' && card.picture.spec.type === 'horn' ? card.picture.spec.pattern : undefined)

/**
 * Play button for a sound-signal card, outside the flip button so it is a control of its own. `P` plays it too.
 * Nothing plays by itself: on a card that shows the meaning first the button waits until the card is flipped.
 */
export function CardHorn({ card, dir, flipped }: { card: Card; dir: Direction; flipped: boolean }) {
  const pattern = hornOf(card)
  const available = !!pattern && (dir === 'term' || flipped)
  useEffect(() => {
    if (!pattern || !available) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.key === 'p' || e.key === 'P') playHorn(pattern)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      stopHorn()
    }
  }, [pattern, available, card.id])
  if (!pattern || !available) return null
  return (
    <div className="fc-horn">
      <PlayHorn pattern={pattern} label="Play the signal" />
      <kbd aria-hidden>P</kbd>
      <span className="fine">No sound? Check the silent switch.</span>
    </div>
  )
}
