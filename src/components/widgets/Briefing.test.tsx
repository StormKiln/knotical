// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import BriefingWalkthrough, { zoomTo } from './Briefing'
import { BRIEFING_STOPS, CHECKOUT, FORECAST } from '../../content/briefing'

afterEach(cleanup)

const setup = () => {
  const u = userEvent.setup()
  render(
    <MemoryRouter>
      <BriefingWalkthrough />
    </MemoryRouter>,
  )
  return u
}

describe('pre-departure walkthrough (#227)', () => {
  it('has a place on the deck plan for every stop, all inside the drawing and apart from each other', () => {
    expect(new Set(BRIEFING_STOPS.map(s => s.id)).size).toBe(BRIEFING_STOPS.length)
    for (const s of BRIEFING_STOPS) {
      expect(s.x, s.id).toBeGreaterThan(80)
      expect(s.x, s.id).toBeLessThan(770)
      expect(s.y, s.id).toBeGreaterThan(60)
      expect(s.y, s.id).toBeLessThan(300)
      for (const t of BRIEFING_STOPS) if (t !== s) expect(Math.hypot(s.x - t.x, s.y - t.y), `${s.id}–${t.id}`).toBeGreaterThan(44)
    }
    expect(FORECAST.options.filter(o => o.ok)).toHaveLength(1)
  })

  it('zooms the phone view onto a stop without showing past the plan’s edges', () => {
    expect(zoomTo(0.5, 0.5, 2)).toEqual({ scale: 2, x: '-50.00%', y: '-50.00%' })
    expect(zoomTo(0.02, 0.5, 2).x).toBe('0.00%')
    expect(zoomTo(0.98, 0.98, 2)).toMatchObject({ x: '-100.00%', y: '-100.00%' })
  })

  it('walks all four stages to the summary', async () => {
    const u = setup()
    // 1. gear
    for (const s of BRIEFING_STOPS) await u.click(screen.getByRole('checkbox', { name: new RegExp(s.gear.replace(/[()]/g, '.')) }))
    expect(screen.getByText(/all aboard, working and stowed/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Next: Brief the crew' }))
    // 2. briefing tour
    expect(await screen.findByText(BRIEFING_STOPS[0].line)).toBeTruthy()
    expect(screen.getByText(BRIEFING_STOPS[0].more)).toBeTruthy()
    for (let i = 1; i < BRIEFING_STOPS.length; i++) await u.click(screen.getByRole('button', { name: 'Next stop' }))
    expect(screen.getByText(BRIEFING_STOPS.at(-1)!.line)).toBeTruthy()
    expect(screen.getByText(/everyone knows where it all is/)).toBeTruthy()
    await u.click(screen.getByRole('checkbox', { name: /new to boats/ }))
    expect(screen.queryByText(BRIEFING_STOPS.at(-1)!.more)).toBeNull()
    await u.click(screen.getByRole('button', { name: 'Next: Get the forecast' }))
    // 3. forecast: a wrong call, then the right one
    const wrong = FORECAST.options.find(o => !o.ok)!
    const right = FORECAST.options.find(o => o.ok)!
    await screen.findByRole('radio', { name: wrong.label })
    await u.click(screen.getByRole('radio', { name: wrong.label }))
    expect(screen.getByText(/Think again/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: right.label }))
    expect(screen.getByText(/Good call/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Next: Pre-trip checkout' }))
    // 4. checkout
    await screen.findByRole('heading', { name: '4. Pre-trip checkout' })
    for (const c of CHECKOUT) await u.click(screen.getByRole('checkbox', { name: new RegExp(c.item.replace(/[()]/g, '.')) }))
    expect(screen.getByText(`${CHECKOUT.length} of ${CHECKOUT.length} done`)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Finish' }))
    expect(await screen.findByRole('heading', { name: 'Ready to cast off' })).toBeTruthy()
    const summary = screen.getByRole('list', { name: 'The four jobs' })
    expect(within(summary).queryByText(/not finished/)).toBeNull()
    await u.click(screen.getByRole('button', { name: 'Start again' }))
    expect(await screen.findByRole('heading', { name: '1. Gear check' })).toBeTruthy()
  })

  it('marks unfinished stages in the summary, and jumps between stages from the rail', async () => {
    const u = setup()
    await u.click(screen.getByRole('button', { name: /Checkout/ }))
    expect(await screen.findByRole('heading', { name: '4. Pre-trip checkout' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Checkout/ }).getAttribute('aria-current')).toBe('step')
    await u.click(screen.getByRole('button', { name: 'Finish' }))
    expect(await screen.findAllByText(/not finished/)).toHaveLength(4)
  })
})
