// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FurlExplainer, HeadsailWind, JiffyReef } from './FurlReef'

afterEach(cleanup)

describe('sail-area explainers', () => {
  it('furling: the line slider and buttons change how much sail is set', () => {
    render(<FurlExplainer />)
    expect(screen.getByText(/Fully unfurled/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Partly furl (reef)' }))
    expect(screen.getByText(/about 60% of the sail is still set/)).toBeTruthy()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '100' } })
    expect(screen.getByText(/Fully furled/)).toBeTruthy()
  })

  it('jiffy reef: steps through to loosely tied points, and warns when they are tied tight', () => {
    render(<JiffyReef />)
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: /Next/ }))
    expect(screen.getByText(/6\. Tie the reef points loosely/)).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Tie the points tight'))
    expect(screen.getByText(/Too tight/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(screen.getByText(/1\. Full sail, wind rising/)).toBeTruthy()
  })

  it('headsail for the wind: a genoa in light air, the storm jib in a gale', () => {
    render(<HeadsailWind />)
    expect(screen.getByText('#1 genoa')).toBeTruthy()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } })
    expect(screen.getByText('#4 storm jib')).toBeTruthy()
    expect(screen.getByText(/Beyond the course table/)).toBeTruthy()
  })

  it('reads the Section V course table at 5, 15, 22 and 30 knots, with both choices where it gives two (#216)', () => {
    render(<HeadsailWind />)
    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '5' } })
    expect(screen.getByText(/0–12 knots true: genoa and full main/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /#1 genoa and a full main/ })).toBeTruthy()
    fireEvent.change(slider, { target: { value: '15' } })
    expect(screen.getByText(/13–18 knots true: jib and full main, or genoa and reefed main/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /#3 working jib and a full main/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Genoa and reefed main' }))
    expect(screen.getByRole('img', { name: /#2 genoa and a reefed main/ })).toBeTruthy()
    fireEvent.change(slider, { target: { value: '22' } })
    expect(screen.getByText(/19–26 knots true: jib and reefed main/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /#3 working jib and a reefed main/ })).toBeTruthy()
    fireEvent.change(slider, { target: { value: '30' } })
    expect(screen.getByText(/27–34 knots true: jib or reefed main/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reefed main alone' }))
    expect(screen.getByRole('img', { name: /no headsail and a reefed main/ })).toBeTruthy()
  })
})
