// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { COBFirstActions } from './COBFirstActions'

afterEach(cleanup)

const clockOf = () => {
  let t = 0
  return { now: () => t, advance: (ms: number) => (t += ms) }
}
const violations = async (el: Element) => (await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)

describe('COBFirstActions (#415)', () => {
  it('runs a drill: alarm, name the roles, then the debrief shows what slipped', () => {
    const c = clockOf()
    render(<COBFirstActions now={c.now} pick={() => 2} />)
    // nothing can be named before the alarm
    expect((screen.getByRole('button', { name: /^Ash/ }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Sound the alarm' }))
    expect(screen.getByText(/Cal saw them go/)).toBeTruthy()
    // helm first, so the spotter is late
    fireEvent.click(screen.getByRole('button', { name: /^Helm/ }))
    c.advance(3000)
    fireEvent.click(screen.getByRole('button', { name: /^Bea/ }))
    expect(screen.getByText(/Bea is the helm/)).toBeTruthy()
    // the active role moved on to the next open one: spotter
    c.advance(3400)
    fireEvent.click(screen.getByRole('button', { name: /^Ash/ }))
    expect(screen.getByText(/Ash is the spotter/)).toBeTruthy()
    c.advance(600)
    fireEvent.click(screen.getByRole('button', { name: /^Cal/ }))
    expect(screen.getByText(/Cal is crew\. Everyone has a role, in 7.0 seconds/)).toBeTruthy()
    expect(screen.getByText(/No spotter for 6.4 s/)).toBeTruthy()
    expect(screen.getByText(/Cal saw the person go/)).toBeTruthy()
    expect(screen.getByRole('table', { name: 'When each person was given a role' })).toBeTruthy()
  })

  it('a good drill has no slips, and with 5 on deck everyone after the helm is crew', () => {
    const c = clockOf()
    render(<COBFirstActions now={c.now} pick={() => 0} />)
    fireEvent.click(screen.getByRole('radio', { name: '5 crew' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sound the alarm' }))
    for (const n of ['Ash', 'Bea', 'Cal', 'Dev', 'Eli']) {
      c.advance(1000)
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${n}`) }))
    }
    expect(screen.getByText(/Eli is crew\. Everyone has a role/)).toBeTruthy()
    expect(screen.getByText(/Spotter named first, after 1.0 s/)).toBeTruthy()
    expect(screen.queryByText(/No spotter/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Drill again' }))
    expect(screen.getByRole('button', { name: 'Sound the alarm' })).toBeTruthy()
  })

  it('keeps focus when the alarm button goes and when the last role disables every button', async () => {
    const c = clockOf()
    render(<COBFirstActions now={c.now} pick={() => 0} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sound the alarm' }))
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Ash/ })), { timeout: 5000 })
    for (const n of ['Ash', 'Bea', 'Cal']) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${n}`) }))
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'What happened' })), { timeout: 5000 })
  })

  it('lets spare crew be extra spotters without a slip', () => {
    const c = clockOf()
    render(<COBFirstActions now={c.now} pick={() => 0} />)
    fireEvent.click(screen.getByRole('radio', { name: '4 crew' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sound the alarm' }))
    fireEvent.click(screen.getByRole('button', { name: /^Ash/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Bea/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Spotter/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Cal/ }))
    expect(screen.getByText(/Cal is an extra spotter/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Dev/ }))
    expect(screen.getByText(/Dev is crew\. Everyone has a role/)).toBeTruthy()
    expect(screen.queryByText(/first spotter, was moved/)).toBeNull()
    expect(screen.getByText(/Ash saw them go and became the spotter/)).toBeTruthy()
  })

  it('has no axe violations before, during and after the drill', async () => {
    const c = clockOf()
    const { container } = render(<COBFirstActions now={c.now} pick={() => 0} />)
    expect(await violations(container)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Sound the alarm' }))
    expect(await violations(container)).toEqual([])
    for (const n of ['Ash', 'Bea', 'Cal']) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${n}`) }))
    expect(await violations(container)).toEqual([])
  })
})
