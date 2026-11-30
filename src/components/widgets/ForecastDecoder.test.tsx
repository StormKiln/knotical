// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import ForecastDecoder from './ForecastDecoder'
import { FORECAST_LINES, OPTIONS, PHRASES, forecastText, phraseById } from '../../lib/forecastDecoder'

/** The Basic Cruising scope the lesson uses: winds under 15 knots. */
const SCOPE_KNOTS = 15

/** The highest speed (in knots) any "N to M knots" or "M knots" in the forecast gives: what the lesson says to expect. */
const topWindKnots = (): number => Math.max(...[...forecastText().matchAll(/(\d+) knots/g)].map(m => Number(m[1])))

afterEach(cleanup)

describe('forecast decoder logic (#422)', () => {
  it('uses every phrase exactly once, in the printed forecast', () => {
    const ids = FORECAST_LINES.flat()
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(PHRASES.map(p => p.id).sort())
    expect(forecastText().split('\n')).toHaveLength(FORECAST_LINES.length)
    expect(forecastText()).toContain('Strong wind warning in effect.')
  })

  it('reads the top of the wind ranges, which is what the lesson says to expect', () => {
    expect(topWindKnots()).toBe(25)
    expect(topWindKnots()).toBeGreaterThan(SCOPE_KNOTS)
    expect(phraseById('increasing').today).toContain('25 knots')
  })

  it('has one right call, and a reason for each option', () => {
    expect(OPTIONS.filter(o => o.ok)).toHaveLength(1)
    for (const o of OPTIONS) expect(o.why.length, o.id).toBeGreaterThan(20)
  })
})

describe('forecast decoder widget (#422)', () => {
  it('explains a phrase when it is tapped, and counts the ones read', async () => {
    const u = userEvent.setup()
    render(<ForecastDecoder />)
    expect(screen.getByText('0 of 10 read')).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Strong wind warning in effect.' }))
    expect(screen.getByText(/covers the whole forecast period/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'early this afternoon' }))
    expect(screen.getByText(/about noon to 3/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'early this afternoon' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Strong wind warning in effect.' }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText('2 of 10 read')).toBeTruthy()
  })

  it('judges the call: a wrong answer is explained, then the right one', async () => {
    const u = userEvent.setup()
    render(<ForecastDecoder />)
    const wrong = OPTIONS.find(o => !o.ok)!
    const right = OPTIONS.find(o => o.ok)!
    await u.click(screen.getByRole('radio', { name: wrong.label }))
    expect(screen.getByText(/Think again/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: right.label }))
    expect(screen.getByText(/Right\./)).toBeTruthy()
    expect(screen.getByText(/be back in before noon, or stay in/)).toBeTruthy()
  })

  it('works from the keyboard', async () => {
    const u = userEvent.setup()
    render(<ForecastDecoder />)
    const b = screen.getByRole('button', { name: 'Visibility fair in showers.' })
    b.focus()
    await u.keyboard('{Enter}')
    expect(within(document.body).getByText(/such as showers or fog/)).toBeTruthy()
  })

  it('has no axe violations, before and after a choice', async () => {
    const u = userEvent.setup()
    const { container } = render(<ForecastDecoder />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    await u.click(screen.getByRole('button', { name: 'Wind southwest 5 to 10 knots' }))
    await u.click(screen.getByRole('radio', { name: OPTIONS[1].label }))
    expect(await run()).toEqual([])
  })
})
