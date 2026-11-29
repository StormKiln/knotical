// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { CardHorn } from './CardHorn'
import { sectionDeck } from './decks'

class FakeAudioContext {
  currentTime = 0
  destination = {}
  resume() {
    return Promise.resolve()
  }
  createGain() {
    return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n, disconnect() {} }
  }
  createOscillator() {
    return { type: '', frequency: { value: 0 }, connect: (n: unknown) => n, start() {}, stop() {} }
  }
}
beforeEach(() => vi.stubGlobal('AudioContext', FakeAudioContext))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('sound-signal card (#382)', () => {
  const card = sectionDeck('rules').find(c => c.term === 'One prolonged')!

  it('P toggles the same Play/Stop state as the button', () => {
    render(<CardHorn card={card} dir="term" flipped={false} />)
    const btn = screen.getByRole('button', { name: /play the signal/i })
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    fireEvent.keyDown(document, { key: 'p' })
    expect(screen.getByRole('button', { name: /stop/i }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(document, { key: 'P' })
    expect(screen.getByRole('button', { name: /play the signal/i }).getAttribute('aria-pressed')).toBe('false')
  })

  it('waits for the flip when the card shows the meaning first', () => {
    const { container, rerender } = render(<CardHorn card={card} dir="meaning" flipped={false} />)
    expect(container.textContent).toBe('')
    rerender(<CardHorn card={card} dir="meaning" flipped />)
    expect(screen.getByRole('button', { name: /play the signal/i })).toBeTruthy()
  })

  it('there is a card for each of the eleven signals, the overtaking ones included', () => {
    const terms = sectionDeck('rules').filter(c => c.termLabel === 'Sound signal').map(c => c.term)
    expect(terms).toHaveLength(11)
    expect(terms).toContain('Two prolonged, one short')
  })
})
