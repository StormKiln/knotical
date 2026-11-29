// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HeadUpBearAwayFigure, LeewayFigure, PointsStrip, SailingCircleFigure, WindSidesFigure } from './WindFigures'
import { LabelDiagram } from './LabelDiagram'
import { labelWind } from '../quiz/labels'
import { PointsOfSailDial } from '../components/widgets/Sailing'
import { WindExplorer } from '../components/widgets/WindExplorer'
import userEvent from '@testing-library/user-event'

afterEach(cleanup)

describe('wind figures', () => {
  it('each figure is one labelled image', () => {
    render(
      <>
        <WindSidesFigure />
        <LeewayFigure />
        <HeadUpBearAwayFigure />
        <SailingCircleFigure />
      </>,
    )
    expect(screen.getByRole('img', { name: /windward side.*leeward side/i })).toBeTruthy()
    expect(screen.getByRole('img', { name: /course over ground.*leeway/i })).toBeTruthy()
    expect(screen.getByRole('img', { name: /heading up.*bearing away/i })).toBeTruthy()
    const circle = screen.getByRole('img', { name: /sailing circle/i })
    expect(circle.getAttribute('aria-label')).toMatch(/Close-hauled on port tack.*Run on starboard tack/)
  })

  it('the strip lists six positions, ending wing on wing', () => {
    render(<PointsStrip />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(6)
    expect(items[5].textContent).toMatch(/wing on wing/)
  })

  it('the wind label diagram draws a numbered pin per blank', () => {
    const q = labelWind(true)
    const { container } = render(<LabelDiagram q={q} states={q.pins.map(() => 'idle')} />)
    expect(container.querySelectorAll('.lp')).toHaveLength(5)
    expect(screen.getByRole('img', { name: /5 numbered pins/ })).toBeTruthy()
  })

  it('the dial offers wing on wing only near a run, and reads out the tack and sail angle', async () => {
    const user = userEvent.setup()
    render(<PointsOfSailDial />)
    expect(screen.queryByRole('checkbox', { name: /wing on wing/i })).toBeNull()
    expect(screen.getByText(/Sails eased about \d+° off the centreline/)).toBeTruthy()
    expect(screen.getByText(/roughly 100–160° off the wind/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Run' }))
    expect(screen.getByText(/named opposite the boom/)).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: /wing on wing/i }))
    expect(screen.getByText(/jib out on the other side: wing on wing/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'In irons' }))
    expect(screen.queryByRole('checkbox', { name: /wing on wing/i })).toBeNull()
  })
})

describe('wind explorer', () => {
  it('turns the wind by keyboard and reads out its name, the sides and the tack', async () => {
    const user = userEvent.setup()
    render(<WindExplorer />)
    const ring = screen.getByRole('slider', { name: /wind direction/i })
    expect(ring.getAttribute('aria-valuetext')).toMatch(/Northerly wind, from the north/)
    expect(screen.getByText(/Windward side: port/)).toBeTruthy()
    ring.focus()
    for (let i = 0; i < 12; i++) await user.keyboard('{ArrowRight}')
    expect(ring.getAttribute('aria-valuetext')).toMatch(/Southerly wind, from the south/)
    expect(screen.getByText(/Windward side: starboard/)).toBeTruthy()
    expect(screen.getByText(/starboard tack/)).toBeTruthy()
  })

  it('head up stops at close-hauled and says so', async () => {
    const user = userEvent.setup()
    render(<WindExplorer />)
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'Head up' }))
    expect(screen.getByText(/Close-hauled, port tack/)).toBeTruthy()
    expect(screen.getByText(/as close to the wind as the boat will sail/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Bear away' }))
    expect(screen.getByText(/Bearing away \(bearing off\)/)).toBeTruthy()
  })

  it('shows leeway growing as the boat slows', async () => {
    const user = userEvent.setup()
    render(<WindExplorer />)
    await user.click(screen.getByRole('checkbox', { name: /show leeway/i }))
    const at = () => Number(/slides about (\d+)°/.exec(screen.getByText(/slides about/).textContent ?? '')![1])
    const fast = at()
    const slider = screen.getByRole('slider', { name: /boat speed/i })
    fireEvent.change(slider, { target: { value: '1.5' } })
    expect(at()).toBeGreaterThan(fast)
  })
})
