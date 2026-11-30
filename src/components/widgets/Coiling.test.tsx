// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import axe from 'axe-core'
import { CoilingDemo, WinchPractice } from './Coiling'
import { LOOPS, allSameSense, coilLoops } from '../../visuals/coil'
import { MAX_TURNS, freeTurns, hasOverride, initialWinch, loadLine, setTension, takeLoadOff, toggleHandle, wrapAnticlockwise, wrapClockwise } from '../../visuals/winch'

afterEach(cleanup)

const violations = async (el: Element) => {
  const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })
  return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
}

describe('winch logic', () => {
  it('clockwise turns with tension on the tail make no override and load cleanly', () => {
    let s = initialWinch()
    for (let i = 0; i < 3; i++) s = wrapClockwise(s)
    expect(s.turns).toHaveLength(3)
    expect(hasOverride(s)).toBe(false)
    s = loadLine(s)
    expect(s.loaded).toBe(true)
    expect(s.note).toBe('loaded')
  })

  it('a turn put on with a slack tail is trapped, and the load jams as an override', () => {
    let s = wrapClockwise(initialWinch())
    s = wrapClockwise(setTension(s, false))
    expect(hasOverride(s)).toBe(true)
    s = loadLine(s)
    expect(s.note).toBe('override')
  })

  it('clears an override by taking the load off first, then freeing the turns', () => {
    let s = loadLine(wrapClockwise(wrapClockwise(setTension(wrapClockwise(initialWinch()), false))))
    expect(freeTurns(s)).toBe(s) // not before the load is off
    s = takeLoadOff(s)
    expect(s.relieved).toBe(true)
    s = freeTurns(s)
    expect(s.turns).toEqual([])
    expect(hasOverride(s)).toBe(false)
  })

  it('refuses anticlockwise, an empty load and a handle before the load', () => {
    const s = initialWinch()
    expect(wrapAnticlockwise(s).turns).toHaveLength(0)
    expect(wrapAnticlockwise(s).note).toBe('wrong-way')
    expect(loadLine(s).note).toBe('no-turns')
    expect(toggleHandle(wrapClockwise(s)).handle).toBe(false)
    expect(toggleHandle(loadLine(wrapClockwise(s))).handle).toBe(true)
  })

  it('stops at the drawing limit', () => {
    let s = initialWinch()
    for (let i = 0; i < MAX_TURNS + 2; i++) s = wrapClockwise(s)
    expect(s.turns).toHaveLength(MAX_TURNS)
  })
})

describe('coil geometry', () => {
  it('a perfect coil turns one way with equal loops; a figure eight alternates', () => {
    expect(coilLoops('perfect')).toHaveLength(LOOPS)
    expect(allSameSense(coilLoops('perfect'))).toBe(true)
    expect(allSameSense(coilLoops('eight'))).toBe(false)
  })
})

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

  it('plays the loops on a timer', async () => {
    render(<CoilingDemo />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(screen.getByText(/5 of 5 loops laid/)).toBeTruthy(), { timeout: 5000 })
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
