// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { ChartMeasure } from './ChartMeasure'

afterEach(cleanup)

const violations = async (el: Element) => {
  const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })
  return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
}

describe('chart plotting tools (#429)', () => {
  it('walks the dividers up the latitude scale by keyboard, a tenth of a minute at a time', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    await u.click(screen.getByRole('button', { name: 'Lay on the latitude scale' }))
    const span = () => screen.getByText(/They span/).textContent ?? ''
    const before = span()
    const dividers = screen.getByRole('button', { name: /Dividers, on the left latitude scale/ })
    dividers.focus()
    await u.keyboard('{ArrowUp}')
    expect(span()).not.toBe(before)
    // walking them doesn't change the spread: still the same distance
    expect(span()).toMatch(/of latitude = [\d.]+ nautical miles/)
    expect(span().match(/([\d.]+)′ of latitude/)?.[1]).toBe(before.match(/([\d.]+)′ of latitude/)?.[1])
  })

  it('tells you to read the scale level with the points when the dividers are walked far off', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    await u.click(screen.getByRole('button', { name: 'Lay on the latitude scale' }))
    screen.getByRole('button', { name: /Dividers, on the left latitude scale/ }).focus()
    await u.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    expect(screen.getByText(/read the scale beside the stretch you are measuring/)).toBeTruthy()
  })

  it('zooms in and out with the buttons and the keyboard', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    const out = screen.getByRole('button', { name: 'Zoom out' })
    expect(out.getAttribute('aria-disabled')).toBe('true')
    await u.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(out.getAttribute('aria-disabled')).toBeNull()
    const chart = screen.getByRole('group', { name: /zoomed in 1\.5 times/ })
    chart.focus()
    await u.keyboard('{ArrowRight}+')
    expect(screen.getByRole('group', { name: /zoomed in 2\.3 times/ })).toBeTruthy()
    await u.keyboard('0')
    expect(screen.queryByRole('group', { name: /zoomed in/ })).toBeNull()
  })

  it('keeps focus on a zoom button that reaches its end, and it then does nothing', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    const zin = screen.getByRole('button', { name: 'Zoom in' })
    zin.focus()
    for (let k = 0; k < 20 && zin.getAttribute('aria-disabled') !== 'true'; k++) await u.keyboard('{Enter}')
    expect(zin.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(zin)
    const label = screen.getByRole('group', { name: /zoomed in/ }).getAttribute('aria-label')
    await u.keyboard('{Enter}')
    expect(screen.getByRole('group', { name: /zoomed in/ }).getAttribute('aria-label')).toBe(label)
    const whole = screen.getByRole('button', { name: 'Whole chart' })
    whole.focus()
    await u.keyboard('{Enter}')
    expect(whole.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(whole)
    const zout = screen.getByRole('button', { name: 'Zoom out' })
    expect(zout.getAttribute('aria-disabled')).toBe('true')
  })

  it('reads a course by walking the parallel rules to the rose', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    await u.click(screen.getByRole('radio', { name: 'Read a course' }))
    expect(screen.getByText(/until one edge runs through its centre/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Walk them to the rose' }))
    // the light is north-east of P3, so the course from the light to P3 is a little west of south
    const course = screen.getByText(/the course is \d{3}° true/).textContent ?? ''
    const deg = Number(course.match(/(\d{3})° true/)?.[1])
    expect(deg).toBeGreaterThan(180)
    expect(deg).toBeLessThan(225)
    expect(screen.getByRole('button', { name: /Parallel rules, with an edge through the centre/ })).toBeTruthy()
    // walking them on by keyboard takes the edge off the centre
    screen.getByRole('button', { name: /Parallel rules/ }).focus()
    await u.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}')
    expect(screen.getByRole('button', { name: /Parallel rules, not yet on the compass rose/ })).toBeTruthy()
  })

  it('has no axe violations in any of its three tools', async () => {
    const u = userEvent.setup()
    const { container } = render(<ChartMeasure />)
    expect(await violations(container)).toEqual([])
    for (const tool of ['Plot a position', 'Read a course']) {
      await u.click(screen.getByRole('radio', { name: tool }))
      expect(await violations(container)).toEqual([])
    }
  })
})
