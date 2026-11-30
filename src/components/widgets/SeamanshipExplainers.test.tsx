// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { HeelHelm } from './HeelHelm'
import { LeeShore } from './LeeShore'
import { EmergencyDrill } from './EmergencyDrill'
import { SailSteer } from './SailSteer'
import { MaydayBuilder } from './Seamanship'
import { EMERGENCIES } from '../../content/seamanship'
import { Visual } from '../../visuals/Visual'
import { bestPlan, heelState, SAIL_PLANS } from '../../visuals/heel'

afterEach(cleanup)

describe('heel and helm model', () => {
  it('more wind means more heel, helm and leeway; less sail means less', () => {
    for (const p of SAIL_PLANS) {
      for (let kn = 1; kn < 30; kn++) {
        const a = heelState(kn, p.id)
        const b = heelState(kn + 1, p.id)
        expect(b.heel).toBeGreaterThan(a.heel)
        expect(b.helm).toBeGreaterThan(a.helm)
        expect(b.leeway).toBeGreaterThanOrEqual(a.leeway)
      }
    }
    for (let i = 1; i < SAIL_PLANS.length; i++) expect(heelState(20, SAIL_PLANS[i].id).heel).toBeLessThan(heelState(20, SAIL_PLANS[i - 1].id).heel)
  })

  it('light air needs no reef; a strong breeze is faster reefed than overpowered', () => {
    expect(bestPlan(10)).toBe('full')
    const over = heelState(24, 'full')
    expect(over.excessiveHeel && over.strongHelm).toBe(true)
    expect(heelState(24, bestPlan(24)).speed).toBeGreaterThan(over.speed)
  })
})

describe('HeelHelm', () => {
  it('names both reefing signs when overpowered, and calms down when reefed', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><HeelHelm /></MemoryRouter>)
    fireEvent.change(screen.getByRole('slider', { name: /wind speed/i }), { target: { value: '25' } })
    expect(screen.getByText(/excessive heel and strong weather helm/i)).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Second reef' }))
    expect(screen.queryByText(/excessive heel and strong weather helm/i)).toBeNull()
  })
})

describe('LeeShore', () => {
  it('turns the wind from the keyboard and names the lee shore downwind', async () => {
    const user = userEvent.setup()
    render(<LeeShore />)
    const dial = screen.getByRole('slider', { name: /wind direction/i })
    await user.click(screen.getByRole('button', { name: 'N' }))
    expect(screen.getByText(/lee shore is the south shore/i)).toBeTruthy()
    dial.focus()
    await user.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}')
    expect(dial.getAttribute('aria-valuenow')).toBe('90')
    expect(screen.getByText(/lee shore is the west shore/i)).toBeTruthy()
  })
})

describe('EmergencyDrill', () => {
  it('reveals the first action and the follow-up, and counts a right answer', async () => {
    const user = userEvent.setup()
    render(<EmergencyDrill />)
    const kicker = document.querySelector('.drill-kicker')!.textContent!
    const e = EMERGENCIES.find(x => x.what === kicker)!
    await user.click(screen.getByRole('button', { name: new RegExp(e.first) }))
    expect(screen.getByText('Right first move.')).toBeTruthy()
    for (const s of e.steps) expect(screen.getByText(s)).toBeTruthy()
    expect(within(document.querySelector('.drill-score') as HTMLElement).getByText(`1/${EMERGENCIES.length}`)).toBeTruthy()
  })
})

describe('SailSteer', () => {
  it('names the helm and the trim for each turn, from the keyboard', async () => {
    const user = userEvent.setup()
    render(<SailSteer />)
    expect(screen.getByText(/harden the jib and ease the main/i)).toBeTruthy()
    screen.getByRole('radio', { name: 'Bear away' }).focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Head up' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(/ease the jib and harden the main/i)).toBeTruthy()
    expect(screen.getByRole('img', { name: /Weather helm/ })).toBeTruthy()
  })
})

describe('quiz pictures', () => {
  it('render the heel, lee shore and emergency specs with text alternatives', () => {
    render(
      <>
        <Visual spec={{ type: 'heel', kn: 22, sail: 'full' }} />
        <Visual spec={{ type: 'leeshore', wind: 10 }} />
        <Visual spec={{ type: 'emergency', id: 'drag' }} />
        <Visual spec={{ type: 'emergency', id: 'halyard' }} />
        <Visual spec={{ type: 'emergency', id: 'backstay' }} />
      </>,
    )
    expect(screen.getByRole('img', { name: /tiller held \d+ degrees to windward/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /wind blowing from the north/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /the anchor drags/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /a halyard breaks/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /the backstay breaks/ })).toBeTruthy()
  })
})

describe('MaydayBuilder people aboard', () => {
  afterEach(cleanup)
  it('prints the same whole number the spoken script uses, and offers whole numbers from 1', () => {
    render(<MemoryRouter><MaydayBuilder /></MemoryRouter>)
    const input = screen.getByLabelText(/people aboard/i) as HTMLInputElement
    expect(input.min).toBe('1')
    expect(input.step).toBe('1')
    fireEvent.change(input, { target: { value: '2.5' } })
    expect(screen.getAllByText(/2 people on board\./).length).toBeGreaterThan(0)
    expect(screen.queryByText(/2\.5 people/)).toBeNull()
    fireEvent.change(input, { target: { value: '0' } })
    expect(screen.getAllByText(/1 person on board\./).length).toBeGreaterThan(0)
  })
})
