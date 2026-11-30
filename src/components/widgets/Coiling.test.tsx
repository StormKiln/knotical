// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { CoilingDemo, WinchPractice } from './Coiling'
import { LOOPS } from '../../visuals/coil'

afterEach(cleanup)

const violations = async (el: Element) => {
  const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })
  return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
}

describe('CoilingDemo', () => {
  it('lays loops, shows the lesson text for each coil, then the three ways to secure', () => {
    render(<CoilingDemo />)
    expect(screen.getByText(/0 of 5 loops laid/)).toBeTruthy()
    expect(screen.queryByText('Now secure it')).toBeNull()
    for (let i = 0; i < LOOPS; i++) fireEvent.click(screen.getByRole('button', { name: 'Lay the next loop' }))
    expect(screen.getByText(/5 of 5 loops laid/)).toBeTruthy()
    expect(screen.getByText(/Loops laid the same way round, each the same size/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Figure-eight coil' }))
    expect(screen.getByText(/keeps twists from building up/)).toBeTruthy()
    for (let i = 0; i < LOOPS; i++) fireEvent.click(screen.getByRole('button', { name: 'Lay the next loop' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Pull-through' }))
    expect(screen.getByText(/hang it over the cleat/)).toBeTruthy()
  })

  it('plays the loops on a timer', () => {
    vi.useFakeTimers()
    try {
      render(<CoilingDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Play' }))
      for (let i = 0; i < LOOPS; i++) act(() => vi.advanceTimersByTime(700))
      expect(screen.getByText(/5 of 5 loops laid/)).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('has no axe violations', async () => {
    const { container } = render(<CoilingDemo />)
    expect(await violations(container)).toEqual([])
    for (let i = 0; i < LOOPS; i++) fireEvent.click(screen.getByRole('button', { name: 'Lay the next loop' }))
    expect(await violations(container)).toEqual([])
  })
})

describe('WinchPractice', () => {
  it('shows an override with a slack tail and walks through the fix', () => {
    render(<WinchPractice />)
    const wrap = () => fireEvent.click(screen.getByRole('button', { name: 'Wrap one turn clockwise' }))
    wrap()
    fireEvent.click(screen.getByLabelText('Keep tension on the tail'))
    wrap()
    fireEvent.click(screen.getByRole('button', { name: 'Put the load on' }))
    expect(screen.getByText(/Override: a turn is trapped under another/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Fit the handle/ }).hasAttribute('disabled')).toBe(true)
    const free = screen.getByRole('button', { name: /2\. Free the turns/ })
    expect(free.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /1\. Take the load off/ }))
    expect(screen.getByText(/rolling hitch on a second winch is carrying the load/)).toBeTruthy()
    fireEvent.click(free)
    expect(screen.getByText(/No turns on the winch/)).toBeTruthy()
    expect(screen.getByText(/Turns free/)).toBeTruthy()
  })

  it('wrapping with tension, loading and fitting the handle works; anticlockwise is refused', () => {
    render(<WinchPractice />)
    fireEvent.click(screen.getByRole('button', { name: 'Wrap anticlockwise' }))
    expect(screen.getByText(/wraps go on clockwise/)).toBeTruthy()
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Wrap one turn clockwise' }))
    expect(screen.getByText(/3 turns on the winch/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Put the load on' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fit the handle' }))
    expect(screen.getByRole('button', { name: 'Take the handle out' })).toBeTruthy()
  })

  it('has no axe violations, including with an override showing', async () => {
    const { container } = render(<WinchPractice />)
    expect(await violations(container)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Wrap one turn clockwise' }))
    fireEvent.click(screen.getByLabelText('Keep tension on the tail'))
    fireEvent.click(screen.getByRole('button', { name: 'Wrap one turn clockwise' }))
    fireEvent.click(screen.getByRole('button', { name: 'Put the load on' }))
    expect(await violations(container)).toEqual([])
  })
})
