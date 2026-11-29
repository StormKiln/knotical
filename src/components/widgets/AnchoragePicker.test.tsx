// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AnchoragePicker from './AnchoragePicker'
import { checkSpot, spotById } from '../../visuals/anchorage'
import { Visual } from '../../visuals/Visual'

afterEach(cleanup)

describe('AnchoragePicker (#241)', () => {
  it('gives each lettered spot the verdicts checkSpot gives, by keyboard-reachable buttons', async () => {
    const u = userEvent.setup()
    render(<AnchoragePicker />)
    expect(screen.getByText(/Pick a lettered spot/)).toBeTruthy()
    for (const id of ['A', 'B', 'C', 'D']) {
      await u.click(screen.getByRole('button', { name: `Spot ${id}` }))
      const r = checkSpot(spotById(id).at, { situation: 'overnight', anchor: 'plough', wind: 0, level: 'none' })
      const items = screen.getAllByRole('listitem')
      expect(items).toHaveLength(5)
      r.verdicts.forEach((v, i) => expect(items[i].textContent).toContain(v.text))
    }
  })

  it('changes the bottom verdict with the anchor and the shelter verdict with the wind', async () => {
    const u = userEvent.setup()
    render(<AnchoragePicker />)
    await u.click(screen.getByRole('button', { name: 'Spot D' }))
    expect(screen.getByText(/Weed: good holding for a plough/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: 'Fluke (Danforth)' }))
    expect(screen.getByText(/Weed: poor holding for a fluke/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Spot A' }))
    await u.click(screen.getByRole('radio', { name: 'Plough (CQR, Delta)' }))
    expect(screen.getByText(/a good spot/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: 'S' }))
    expect(screen.getByText(/Lee shore/)).toBeTruthy()
  })

  it('draws the quiz picture with an accessible name', () => {
    render(<Visual spec={{ type: 'anchorage', letters: ['A', 'B'], wind: 0, circle: { spot: 'B', situation: 'overnight', level: 'none' } }} />)
    expect(screen.getByRole('img', { name: /Spot B is shown with its swing circle/ })).toBeTruthy()
  })
})
