// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChartMeasure } from './ChartMeasure'
import { UnderPower } from './UnderPower'
import { AnchorSequence } from './AnchorSequence'
import { TelltaleTrim } from './TelltaleTrim'
import { SECTIONS } from '../../content'
import { resolve } from '../../quiz/helpers'
import { gradeFill } from '../../quiz/grade'

afterEach(cleanup)

describe('chart measuring explainer', () => {
  it('reads the distance on the latitude scale, and warns off the longitude scale', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    await u.click(screen.getByRole('button', { name: 'Lay on the latitude scale' }))
    expect(screen.getByText(/of latitude = [\d.]+ nautical miles/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Try the longitude scale' }))
    expect(screen.getByText(/Never measure on the longitude scale/)).toBeTruthy()
  })

  it('moves a divider point with the arrow keys, a tenth of a minute at a time', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    const a = screen.getByRole('button', { name: /Divider point A at 45°25.6′N/ })
    a.focus()
    await u.keyboard('{ArrowUp}')
    expect(screen.getByRole('button', { name: /Divider point A at 45°25.7′N/ })).toBeTruthy()
  })

  it('plots a GNSS fix with “Show me”', async () => {
    const u = userEvent.setup()
    render(<ChartMeasure />)
    await u.click(screen.getByRole('radio', { name: 'Plot a position' }))
    await u.click(screen.getByRole('button', { name: 'Show me' }))
    expect(screen.getByText(/That’s the fix/)).toBeTruthy()
  })
})

describe('under power sandbox', () => {
  it('defaults to a right-hand prop and offers the left-hand toggle', async () => {
    const u = userEvent.setup()
    render(<UnderPower />)
    expect(screen.getByText(/in reverse the stern walks to port/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: 'Left-hand prop' }))
    expect(screen.getByText(/in reverse the stern walks to starboard/)).toBeTruthy()
  })

  it('explains prop walk when you go into reverse', async () => {
    const u = userEvent.setup()
    render(<UnderPower />)
    await u.click(screen.getByRole('radio', { name: 'Reverse' }))
    // the panel updates from the simulation tick, which can lag a click on slow CI runners
    expect(await screen.findByText(/Prop walk is pulling the stern to port/, undefined, { timeout: 3000 })).toBeTruthy()
  })
})

describe('anchoring sequence', () => {
  it('steps through to the bearings, then shows what to do if it drags', async () => {
    const u = userEvent.setup()
    render(<AnchorSequence />)
    expect(screen.getAllByText(/tide tables/).length).toBeGreaterThan(0)
    for (let i = 0; i < 6; i++) await u.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getAllByText(/^Take bearings\. /).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'What if it drags?' }))
    expect(screen.getAllByText(/First action: increase scope/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Increase scope' }))
    expect(screen.getAllByText(/holding again/).length).toBeGreaterThan(0)
  })

  it('shows the helm and crew calls, then weighs the anchor (Section IX, #265)', async () => {
    const u = userEvent.setup()
    render(<AnchorSequence />)
    await u.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getAllByText(/Ready to lower the anchor/).length).toBeGreaterThan(0)
    for (let i = 0; i < 5; i++) await u.click(screen.getByRole('button', { name: 'Next step' }))
    await u.click(screen.getByRole('button', { name: 'Weigh anchor' }))
    expect(await screen.findByText(/Weighing anchor: step 1 of 6/)).toBeTruthy()
    expect(screen.getAllByText(/Ready to weigh anchor/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/mainsheet fully eased/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getAllByText(/flaking it neatly/).length).toBeGreaterThan(0)
    for (let i = 0; i < 3; i++) await u.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getAllByText(/Anchor’s off the bottom!/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getAllByText(/Wash off any mud or clay/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getAllByText(/^It’s off the bottom\. /).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Next step' }))
    await u.click(screen.getByRole('button', { name: 'Start over' }))
    expect(await screen.findByText(/Setting: step 1 of 7/)).toBeTruthy()
  })
})

describe('telltale trim', () => {
  it('pinching lifts the windward telltale; the advice is to trim in or bear away', async () => {
    const u = userEvent.setup()
    render(<TelltaleTrim />)
    for (let i = 0; i < 3; i++) await u.click(screen.getByRole('button', { name: /Head up/ }))
    expect(screen.getByText(/Trim in, or bear away/)).toBeTruthy()
  })
})

describe('explainer quiz questions', () => {
  const section = (id: string) => SECTIONS.find(s => s.id === id)!
  const draws = (id: string, key: string) =>
    section(id)
      .bank.items.filter(i => typeof i === 'function')
      .flatMap(i => Array.from({ length: 30 }, () => resolve(i)))
      .filter(q => q.key === key)

  it('the divider reading matches the picture and is tagged to the position lesson', () => {
    const qs = draws('charts', 'divider-latscale')
    expect(qs.length).toBeGreaterThan(0)
    for (const q of qs) {
      if (q.kind !== 'fill' || q.visual?.type !== 'latscale') throw new Error('expected a typed latscale question')
      expect(q.lesson).toBe('position')
      expect(q.visual.from).toBeGreaterThanOrEqual(21)
      expect(q.visual.to).toBeLessThanOrEqual(26)
      expect(gradeFill(q, (q.visual.to - q.visual.from).toFixed(1))).toBe(true)
    }
  })

  it('prop walk: right-hand prop answers port, left-hand answers starboard', () => {
    for (const q of draws('power', 'propwalk-side')) {
      if (q.kind !== 'fill') throw new Error('expected fill')
      expect(q.lesson).toBe('manoeuvres')
      expect(gradeFill(q, /right-hand/.test(q.prompt) ? 'port' : 'starboard')).toBe(true)
      expect(gradeFill(q, /right-hand/.test(q.prompt) ? 'starboard' : 'port')).toBe(false)
    }
  })

  it('telltales: windward → trim in or bear away, leeward → ease or head up', () => {
    for (const q of draws('undersail', 'telltale-read')) {
      if (q.kind !== 'mcq' || q.visual?.type !== 'telltales') throw new Error('expected mcq with telltales')
      expect(q.lesson).toBe('sails')
      const right = q.options[q.answer]
      if (q.visual.state === 'windward') expect(right).toMatch(/Trim in, or bear away/)
      if (q.visual.state === 'leeward') expect(right).toMatch(/Ease the sheet, or head up/)
    }
  })
})

describe('rig explorer', () => {
  it('straightens the mast when you tighten the turnbuckle', async () => {
    const u = userEvent.setup()
    const { RigExplorer } = await import('./RigExplorer')
    render(<RigExplorer />)
    await u.click(screen.getByRole('button', { name: 'Tighten' }))
    await u.click(screen.getByRole('button', { name: 'Tighten' }))
    await u.click(screen.getByRole('button', { name: 'Tighten' }))
    expect(screen.getAllByText(/Tight: the shrouds are taut/).length).toBeGreaterThan(0)
  })

  it('compares the vang with the topping lift', async () => {
    const u = userEvent.setup()
    const { RigExplorer } = await import('./RigExplorer')
    render(<RigExplorer />)
    await u.click(screen.getByRole('radio', { name: 'Vang & topping lift' }))
    expect(screen.getAllByText(/Vang part-on/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('radio', { name: 'Main down' }))
    expect(screen.getAllByText(/so it drops/).length).toBeGreaterThan(0)
    await u.click(screen.getByRole('button', { name: 'Take up the topping lift' }))
    expect(screen.getAllByText(/topping lift carries the weight/).length).toBeGreaterThan(0)
  })
})
