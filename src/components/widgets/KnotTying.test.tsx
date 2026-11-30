// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import KnotPractice, { DRAWN } from './KnotTying'
import { KNOT_DRAWINGS } from '../../visuals/knotShapes'
import { findCrossings, insideProp, sampleStrand } from '../../visuals/knotRope'
import { knot } from '../../content/knots'
import { Visual } from '../../visuals/Visual'

afterEach(cleanup)

describe('knot drawings', () => {
  it('cover every knot in the afloat test, each with at least four steps and text for every step', () => {
    for (const id of ['figure-eight', 'reef', 'sheet-bend', 'bowline', 'clove', 'rt2hh', 'cleat'] as const) {
      const d = KNOT_DRAWINGS[id]
      expect(d.steps.length, id).toBeGreaterThanOrEqual(4)
      expect(knot(id).steps?.length, id).toBe(d.steps.length)
    }
  })

  it('every crossing has a clear over and under (parts hidden behind a post or horn excepted)', () => {
    for (const [id, d] of Object.entries(KNOT_DRAWINGS)) {
      for (const shape of [d.shapes.loose, d.shapes.tight]) {
        const cs = findCrossings(shape.strands.map(st => sampleStrand(st.pts)))
        expect(cs.length, id).toBeGreaterThan(0)
        for (const c of cs) {
          const hidden = shape.prop && c.over.z < 0 && insideProp(shape.prop, c.x, c.y)
          if (!hidden) expect(Math.abs(c.over.z - c.under.z), `${id} at ${c.x.toFixed(0)},${c.y.toFixed(0)}`).toBeGreaterThanOrEqual(0.4)
        }
      }
    }
  })

  it('each step only adds rope: cuts never go backwards within a shape', () => {
    for (const [id, d] of Object.entries(KNOT_DRAWINGS)) {
      const loose = d.steps.filter(s => s.shape === 'loose')
      for (let i = 1; i < loose.length; i++) {
        const a = loose[i - 1].cuts ?? d.shapes.loose.strands.map(st => st.pts.length - 1)
        const b = loose[i].cuts ?? d.shapes.loose.strands.map(st => st.pts.length - 1)
        a.forEach((c, j) => expect(b[j], id).toBeGreaterThanOrEqual(c))
      }
    }
  })
})

describe('KnotPractice', () => {
  it('steps through a knot by keyboard, with the step text in a live region', async () => {
    const user = userEvent.setup()
    render(<KnotPractice />)
    await user.click(screen.getByRole('button', { name: 'Bowline' }))
    const steps = knot('bowline').steps!
    expect(screen.getByText(steps[0])).toBeTruthy()
    expect(screen.getByRole('img', { name: /Bowline, step 1 of 4/ })).toBeTruthy()
    const next = screen.getByRole('button', { name: /Next/ })
    next.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText(steps[1])).toBeTruthy()
    await user.keyboard('{Enter}{Enter}')
    expect(screen.getByText(steps[3])).toBeTruthy()
    expect((next as HTMLButtonElement).disabled).toBe(true)
    await user.click(screen.getByRole('button', { name: /Prev/ }))
    expect(screen.getByText(steps[2])).toBeTruthy()
  })

  it('“Show me” on a timer card opens that knot, and “Race the clock” starts its timer', async () => {
    const user = userEvent.setup()
    render(<KnotPractice />)
    await user.click(screen.getByRole('button', { name: /Show me how to tie the clove hitch/ }))
    expect(screen.getByRole('button', { name: 'Clove hitch' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(knot('clove').steps![0])).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Race the clock' }))
    expect(screen.getByRole('button', { name: 'Tied it' })).toBeTruthy()
  })

  it('without WebGL (as in jsdom) shows the drawing and no 3D controls', () => {
    render(<KnotPractice />)
    expect(screen.getByRole('img', { name: /Figure eight, step 1/ }).tagName.toLowerCase()).toBe('svg')
    expect(screen.queryByRole('radio', { name: '3D' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Turn right' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Mirror image' })).toBeTruthy()
  })

  it('offers every drawn knot', () => {
    render(<KnotPractice />)
    for (const k of DRAWN) expect(screen.getByRole('button', { name: k.name })).toBeTruthy()
  })
})

describe('knot quiz pictures', () => {
  it('render without naming the knot', () => {
    render(<Visual spec={{ type: 'knot', id: 'bowline' }} />)
    const img = screen.getByRole('img', { name: /finished knot/ })
    expect(img.getAttribute('aria-label')).not.toMatch(/bowline/i)
  })
})
