// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HEADSAILS } from '../content/sails'
import { SAIL_DIAGRAMS, diagramBounds, sailPlan, type SailDiagramId } from './sailGeometry'
import { labelSailDiagram } from '../quiz/labels'
import { problems } from '../test/validate'
import { clash, fits } from './labelPins'
import { HIT_RADIUS } from '../content/parts'
import { seedRandom } from '../test/seed'
import { SailExplorer } from '../components/widgets/SailExplorer'

beforeEach(() => seedRandom())
afterEach(cleanup)

const IDS = Object.keys(SAIL_DIAGRAMS) as SailDiagramId[]
const area = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2

describe('headsail sizes', () => {
  for (const rig of ['masthead', 'fractional'] as const) {
    it(`${rig}: each headsail is drawn at its percentage of the foretriangle`, () => {
      const g = sailPlan(rig)
      const ft = area(g.hounds, g.bow, g.mastBase)
      for (const h of HEADSAILS) {
        const s = g.sails[h.id]
        expect(area(s.tack, s.head, s.clew) / ft).toBeCloseTo(h.pctValue / 100, 2)
      }
    })
  }
  it('a fractional rig has the smaller foretriangle', () => {
    const f = sailPlan('fractional')
    const m = sailPlan('masthead')
    expect(f.hounds.y).toBeGreaterThan(m.hounds.y)
  })
})

describe('sail close-ups', () => {
  for (const id of IDS) {
    it(`${id}: hotspots sit inside the picture and far enough apart to tap`, () => {
      const b = diagramBounds(id)
      const parts = SAIL_DIAGRAMS[id].parts
      for (const p of parts) {
        expect(p.x).toBeGreaterThanOrEqual(b.x0)
        expect(p.x).toBeLessThanOrEqual(b.x1)
        expect(p.y).toBeGreaterThanOrEqual(b.y0)
        expect(p.y).toBeLessThanOrEqual(b.y1)
      }
      parts.forEach((a, i) => {
        for (const c of parts.slice(i + 1)) expect(Math.hypot(a.x - c.x, a.y - c.y), `${a.id} vs ${c.id}`).toBeGreaterThan(HIT_RADIUS)
      })
    })

    it(`${id}: label questions are sound, and their pins fit and never overlap`, () => {
      for (let i = 0; i < 120; i++) {
        const q = labelSailDiagram(id)
        expect(problems(q)).toEqual([])
        expect(q.pins.length).toBeGreaterThanOrEqual(id === 'sheetlead' ? 4 : 6) // the sheet lead asks 4 to 6 of its parts (#369)
        expect(q.bank.length - q.pins.length).toBeGreaterThanOrEqual(3)
        const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
        placed.forEach((a, j) => {
          expect(fits(a, a.dir, diagramBounds(id))).toBe(true)
          for (const c of placed.slice(j + 1)) expect(clash(a, c)).toBe(false)
        })
        // no pin accepts another pin's display name
        for (const p of q.pins) for (const o of q.pins) if (o !== p) expect(p.accept.map(a => a.toLowerCase())).not.toContain(o.accept[0].toLowerCase())
      }
    })
  }

})

describe('SailExplorer', () => {
  it('names the part tapped, from the dot or the list', async () => {
    render(<SailExplorer id="furler" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Drum' })[0])
    expect(await screen.findByText(/The reel at the foot of the forestay/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Drum' }).every(b => b.getAttribute('aria-pressed') === 'true')).toBe(true)
  })
  it('shows one headsail at a time with its size', () => {
    render(<SailExplorer id="sailplan" />)
    fireEvent.click(screen.getByRole('radio', { name: '#1' }))
    expect(screen.getByText(/about 155% of the foretriangle/, { ignore: '.stable-sizer *' })).toBeTruthy()
  })
})

describe('reefed main on the sail plan (#216)', () => {
  it('brings the head down the mast by the reef depth and keeps the new clew on the boom', async () => {
    const { mainShape, PLAN_REEF_DEPTH } = await import('./SailDiagrams')
    const full = mainShape('full')
    const reefed = mainShape('reefed')
    expect(reefed.head.y - full.head.y).toBe(PLAN_REEF_DEPTH)
    expect(reefed.clew.y).toBeCloseTo(full.clew.y, 3)
    expect(reefed.clew.x).toBeGreaterThan(full.clew.x)
  })
})
