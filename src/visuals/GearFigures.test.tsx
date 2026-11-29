// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FlareTypes, KIT, NUMBERED_KIT, SafetyKit } from './SafetyKit'
import { CapacityPlate, CapacityPlateExplorer, NOTICE_PARTS, PLATE_PARTS } from './CapacityPlate'
import { PfdTypes } from './PfdTypes'
import { LabelDiagram } from './LabelDiagram'
import { labelKit, labelNotice, labelPlate } from '../quiz/labels'

afterEach(cleanup)

describe('required kit figure (#155)', () => {
  it('numbers the deck’s ten pictures and names each one', () => {
    render(<SafetyKit />)
    const list = screen.getByRole('list', { name: /numbered as in the course/ })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(10)
    items.forEach((li, i) => expect(li.textContent).toContain(`${i + 1}. ${NUMBERED_KIT[i].name}`))
    expect(screen.getByRole('list', { name: 'Also required' }).textContent).toMatch(/Magnetic compass.*Radar reflector/)
  })

  it('compares the two lengths, flagging what changes over 9 m', async () => {
    render(<SafetyKit />)
    await userEvent.click(screen.getByRole('radio', { name: '6–9 m vs 9–12 m' }))
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(KIT.length)
    const changed = rows.filter(r => r.className.includes('diff')).map(r => within(r).getByRole('rowheader').querySelector('span')?.textContent)
    expect(changed).toEqual(['Heaving line or lifebuoy', 'Anchor or paddle', 'Bailer or bilge pump', 'Fire extinguisher', 'Flares', 'Navigation lights', 'Magnetic compass'])
    expect(table.textContent).toContain('12 approved flares')
    expect(table.textContent).toContain('10BC')
    expect(table.textContent).toContain('30 m of rode')
  })

  it('the flare figure shows the four types', () => {
    render(<FlareTypes />)
    expect(screen.getAllByRole('listitem').map(li => li.querySelector('strong')?.textContent)).toEqual(['Type A', 'Type B', 'Type C', 'Type D'])
  })
})

describe('capacity plate figure (#155)', () => {
  it('highlights each part from the list and says what it is', async () => {
    render(<CapacityPlateExplorer />)
    for (const p of PLATE_PARTS) {
      const btn = screen.getByRole('button', { name: new RegExp(p.name) })
      await userEvent.click(btn)
      expect(btn.getAttribute('aria-pressed')).toBe('true')
      expect(screen.getByRole('img').getAttribute('aria-label')).toContain(p.name)
    }
  })
  it('is a generic illustration: no real builder or regulator branding', () => {
    const { container } = render(<CapacityPlateExplorer />)
    expect(container.textContent).toContain('Example Boatworks')
    expect(container.textContent).not.toMatch(/Transport Canada|Coast Guard/)
  })
})

describe('stand-alone compliance notice (#199)', () => {
  it('switches to the larger boat’s label and walks its five items and the hull serial number', async () => {
    render(<CapacityPlateExplorer />)
    await userEvent.click(screen.getByRole('radio', { name: 'Larger boat' }))
    expect(screen.getByRole('radio', { name: 'Larger boat' }).getAttribute('aria-checked')).toBe('true')
    const list = await screen.findByRole('list', { name: /compliance notice/ })
    expect(within(list).getAllByRole('button').map(b => b.textContent?.replace(/^\d+/, ''))).toEqual([...NOTICE_PARTS.map(p => p.name), 'Hull serial number'])
    for (const p of NOTICE_PARTS) {
      await userEvent.click(within(list).getByRole('button', { name: new RegExp(p.name.replace(/[()]/g, '.')) }))
      expect(screen.getByRole('img').getAttribute('aria-label')).toContain(p.name)
    }
    // the drawing shows the deck's five items
    const text = screen.getByRole('img').textContent ?? ''
    for (const t of ['EXAMPLE BOATWORKS', 'XYZ', 'SAMPLE 30', '24-0417', 'certifies']) expect(text).toContain(t)
    // each tab keeps its own pick
    await userEvent.click(screen.getByRole('radio', { name: 'Boat up to 6 m' }))
    await waitFor(() => expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Showing: Capacity plate'))
  })

  it('the builder’s code on each label is the one in the hull serial number, and lights up with it', () => {
    for (const kind of ['capacity', 'notice'] as const) {
      const { container, unmount } = render(<CapacityPlate kind={kind} label="x" focus="hin" />)
      const codes = [...container.querySelectorAll('.cp-code, .cp-hin')].filter(t => t.textContent === 'XYZ')
      expect(codes).toHaveLength(2)
      for (const c of codes) expect(c.classList.contains('on')).toBe(true)
      expect(container.querySelector('svg')?.textContent).toContain('CA-XYZ12345K424')
      expect(container.querySelectorAll('.cp-link path')).toHaveLength(1)
      unmount()
    }
    const { container } = render(<CapacityPlate kind="notice" label="x" focus="model" />)
    expect(container.querySelector('.cp-link')).toBeNull()
  })

  it('the label question hides the printed field names and draws five pins', () => {
    const q = labelNotice(true)
    const { container } = render(<LabelDiagram q={q} states={q.pins.map(() => 'idle')} />)
    expect(container.querySelectorAll('.lp')).toHaveLength(5)
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/BUILDER|MODEL|MIC|LABEL NO|STATEMENT/)
    expect(text).toContain('EXAMPLE BOATWORKS')
  })
})

describe('PFD or lifejacket figure (#155)', () => {
  it('sets the three kinds side by side', () => {
    render(<PfdTypes />)
    const cards = screen.getAllByRole('listitem').filter(li => li.classList.contains('pfd-card'))
    expect(cards.map(c => c.querySelector('.pfd-name')?.textContent)).toEqual(['Lifejacket', 'PFD (personal flotation device)', 'Inflatable PFD'])
    expect(cards[0].textContent).toContain('face-up')
    expect(cards[2].textContent).toContain('16')
  })
})

describe('label diagrams for the kit and the plate', () => {
  it('draws one numbered tile per kit pin and pins on the plate', () => {
    const kit = labelKit(true)
    const { container, unmount } = render(<LabelDiagram q={kit} states={kit.pins.map(() => 'idle')} />)
    expect(container.querySelectorAll('.lsym .kit-icon')).toHaveLength(10)
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('10 numbered pins')
    unmount()
    const plate = labelPlate(true)
    const r = render(<LabelDiagram q={plate} states={plate.pins.map(() => 'idle')} />)
    expect(r.container.querySelectorAll('.lp')).toHaveLength(6)
    expect(r.container.querySelectorAll('.cp-call')).toHaveLength(0)
  })
})

describe('load it: can this boat take this load? (#200)', () => {
  it('opens under the plate, checks the presets and lights the plate field for what changes', async () => {
    render(<CapacityPlateExplorer />)
    const toggle = screen.getByRole('button', { name: /Load it/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    const verdict = () => document.querySelector('.load-verdict') as HTMLElement
    expect(verdict().getAttribute('aria-live')).toBe('polite')
    expect(verdict().textContent).toContain('Within all three limits')
    await userEvent.click(screen.getByRole('button', { name: 'Seven light friends' }))
    expect(verdict().textContent).toContain('7 people: over the 6-person limit even though their weight fits.')
    await userEvent.click(screen.getByRole('button', { name: /full tank/ }))
    expect(verdict().textContent).toMatch(/Gross load 695 kg: over 680 kg\. The engine, fuel and gear count too/)
    await userEvent.click(screen.getByRole('button', { name: 'More: Engine power' }))
    expect(verdict().textContent).toContain('Over 2 limits')
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Showing: Recommended safe limit of engine power')
    await userEvent.click(screen.getByRole('button', { name: 'Remove one' }))
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Showing: Maximum number of persons')
    await userEvent.click(screen.getByRole('button', { name: 'More: Gasoline' }))
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Showing: Recommended gross load capacity')
  })
})
