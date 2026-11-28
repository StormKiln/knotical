// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FlareTypes, KIT, NUMBERED_KIT, SafetyKit } from './SafetyKit'
import { CapacityPlateExplorer, PLATE_PARTS } from './CapacityPlate'
import { PfdTypes } from './PfdTypes'
import { LabelDiagram } from './LabelDiagram'
import { labelKit, labelPlate } from '../quiz/labels'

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
    const kit = labelKit()
    const { container, unmount } = render(<LabelDiagram q={kit} states={kit.pins.map(() => 'idle')} />)
    expect(container.querySelectorAll('.lsym .kit-icon')).toHaveLength(10)
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('10 numbered pins')
    unmount()
    const plate = labelPlate()
    const r = render(<LabelDiagram q={plate} states={plate.pins.map(() => 'idle')} />)
    expect(r.container.querySelectorAll('.lp')).toHaveLength(6)
    expect(r.container.querySelectorAll('.cp-call')).toHaveLength(0)
  })
})
