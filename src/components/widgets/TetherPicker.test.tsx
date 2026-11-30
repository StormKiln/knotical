// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { TetherPicker } from './TetherPicker'

afterEach(cleanup)

const verdict = () => screen.getByRole('status')

describe('TetherPicker (#419)', () => {
  it('starts on the windward jackline with a short tether, which keeps you aboard', () => {
    render(<TetherPicker />)
    expect(verdict().textContent).toMatch(/Keeps you aboard/)
    expect(verdict().textContent).toMatch(/Windward side/)
  })

  it('a long tether can take you over the side', () => {
    render(<TetherPicker />)
    fireEvent.click(screen.getByRole('radio', { name: 'Long tether' }))
    expect(verdict().textContent).toMatch(/Too long: you could go over the side/)
    expect(verdict().textContent).toMatch(/dragged alongside the hull/)
  })

  it('lifelines and the pulpit are refused as anchors', () => {
    render(<TetherPicker />)
    fireEvent.click(screen.getByRole('radio', { name: 'Lifeline' }))
    expect(verdict().textContent).toMatch(/Wrong anchor/)
    expect(verdict().textContent).toMatch(/aren’t strong enough to be a harness anchor/)
    fireEvent.click(screen.getByRole('radio', { name: 'Pulpit' }))
    expect(verdict().textContent).toMatch(/Wrong anchor/)
  })

  it('the leeward jackline is flagged, and the windward jackline follows the wind', () => {
    render(<TetherPicker />)
    fireEvent.click(screen.getByRole('radio', { name: 'Leeward jackline' }))
    expect(verdict().textContent).toMatch(/Prefer the windward side/)
    fireEvent.click(screen.getByRole('radio', { name: 'Windward jackline' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Wind on starboard' }))
    expect(verdict().textContent).toMatch(/Windward side/)
    expect(verdict().textContent).toMatch(/Keeps you aboard/)
  })

  it('walks along the deck by keyboard until the tether goes taut', () => {
    render(<TetherPicker />)
    const deck = screen.getByRole('group', { name: /Deck, plan view/ })
    for (let i = 0; i < 12; i++) fireEvent.keyDown(deck, { key: 'ArrowDown' })
    expect(verdict().textContent).toMatch(/tether has gone taut/)
    fireEvent.click(screen.getByRole('radio', { name: 'Long tether' }))
    fireEvent.keyDown(deck, { key: 'ArrowDown' })
    expect(verdict().textContent).not.toMatch(/taut/)
  })

  it('has movement buttons for touch', () => {
    render(<TetherPicker />)
    fireEvent.click(screen.getByRole('radio', { name: 'Strong point' }))
    expect(verdict().textContent).toMatch(/brought back to where it reaches/)
    for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    expect(verdict().textContent).toMatch(/taut/)
  })

  it('has no axe violations', async () => {
    const { container } = render(<TetherPicker />)
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
