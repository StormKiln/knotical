// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PortStarboardDrill, PositionsDrill, TillerDemo } from './Positions'

afterEach(cleanup)
beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})

describe('positions drill', () => {
  it('names it: one answer is marked right, and the explanation separates on board from in the water', async () => {
    const u = userEvent.setup()
    render(<PositionsDrill />)
    await u.click(screen.getByRole('button', { name: 'Amidships' }))
    expect(document.querySelectorAll('.opt.correct')).toHaveLength(1)
    expect(screen.getByText(/on board|in the water/)).toBeTruthy()
    expect(screen.getByText(/\/1/)).toBeTruthy()
  })
  it('places it from the keyboard with numbered spots', async () => {
    const u = userEvent.setup()
    render(<PositionsDrill />)
    await u.click(screen.getByRole('radio', { name: 'Place it' }))
    const spots = screen.getAllByRole('button', { name: /^Spot \d+/ })
    expect(spots).toHaveLength(10)
    await u.click(spots[0])
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy()
  })
})

describe('port or starboard drill', () => {
  it('answers by day and by night', async () => {
    const u = userEvent.setup()
    render(<PortStarboardDrill />)
    await u.click(screen.getByRole('button', { name: 'Its port side' }))
    expect(screen.getByText(/side facing you is its (port|starboard) side/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: 'Night' }))
    await u.click(screen.getByRole('button', { name: 'Its starboard side' }))
    expect(screen.getByText(/Port is red, starboard is green/)).toBeTruthy()
  })
})

describe('tiller demo', () => {
  it('says the bow turns away from the tiller, and with the wheel', async () => {
    const u = userEvent.setup()
    render(<TillerDemo />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '10' } })
    expect(screen.getAllByText(/Tiller pushed to starboard: the blade swings to port and the bow turns to port/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('radio', { name: 'Wheel' }))
    fireEvent.change(screen.getByRole('slider'), { target: { value: '-10' } })
    expect(screen.getAllByText(/Wheel turned to port: .* bow turns to port/).length).toBeGreaterThan(0)
  })
})
