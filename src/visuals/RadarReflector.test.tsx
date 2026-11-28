// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BEAM, RadarReflector, beamEdgeX, echo, inBeam } from './RadarReflector'
import { FLARE_SPECS, FlareTypesFigure } from './SafetyKit'

afterEach(cleanup)

// jsdom has no IntersectionObserver; the flare figure animates in on scroll (whileInView).
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
} as unknown as typeof IntersectionObserver

describe('radar beam (Part B deck, slides 22 to 24)', () => {
  it('a boat farther off is in the beam; close to the ship the beam passes over', () => {
    expect(inBeam(beamEdgeX() - 10)).toBe(true)
    expect(inBeam(beamEdgeX() + 10)).toBe(false)
    expect(inBeam(BEAM.antennaX - 100)).toBe(false)
  })
  it('a wet sail and rough seas weaken the echo; no echo under the beam', () => {
    const x = beamEdgeX() - 50
    expect(echo(x, false, false)).toBe(1)
    expect(echo(x, true, false)).toBeLessThan(0.5)
    expect(echo(x, false, true)).toBeLessThan(1)
    expect(echo(beamEdgeX() + 50, false, false)).toBe(0)
  })
  it('renders the mounting figure and the beam, operable from the keyboard', async () => {
    const user = userEvent.setup()
    render(<RadarReflector />)
    expect(screen.getByRole('img', { name: /catch-rain position.*correct.*on a point: wrong.*tubular/i })).toBeTruthy()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '420' } })
    expect(screen.getByText(/the beam passes over you/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /no echo/ })).toBeTruthy()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '60' } })
    await user.click(screen.getByRole('checkbox', { name: 'Wet sail in the way' }))
    expect(screen.getByText(/wet sail between the reflector and the ship/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /faint echo/ })).toBeTruthy()
    expect(screen.getByText(/4 m off the water.*4 m above the deck/)).toBeTruthy()
  })
})

describe('flare heights and burn times (Part B deck, slides 17 to 20)', () => {
  it('has the deck’s numbers', () => {
    expect(FLARE_SPECS.map(f => [f.type, f.heightM, f.burnS])).toEqual([
      ['A', 300, 40],
      ['B', 100, 5],
      ['C', 0, 60],
      ['D', 0, 180],
    ])
  })
  it('the figure shows heights and burn times', () => {
    render(<FlareTypesFigure />)
    expect(screen.getByRole('img', { name: /type A, about 300 m; type B, about 100 m/ })).toBeTruthy()
    const burn = screen.getByRole('list', { name: 'How long each one burns' })
    expect(burn.textContent).toMatch(/at least 40 s.*4 to 5 s.*at least 1 min.*3 min/)
  })
})
