// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { KitBuilder } from './KitBuilder'
import { CARE_CARDS, FAULTS, PfdCheck } from './PfdCheck'

afterEach(cleanup)

const rowFor = (re: RegExp) => within(screen.getByRole('list', { name: /required equipment/ })).getAllByRole('listitem').find(li => re.test(li.textContent ?? ''))!

describe('KitBuilder (#156)', () => {
  it('tailors the list live as the boat changes', async () => {
    render(<KitBuilder />)
    expect(rowFor(/Navigation lights/).textContent).toMatch(/^Not needed/)
    await userEvent.click(screen.getByRole('checkbox', { name: /after sunset/ }))
    expect(rowFor(/Navigation lights/).textContent).toMatch(/^Required/)
    await userEvent.click(screen.getByRole('checkbox', { name: /stove/ }))
    expect(rowFor(/extinguisher/).textContent).toContain('Two 5BC fire extinguishers')
    fireEvent.change(screen.getByRole('slider', { name: /Length/ }), { target: { value: '11' } })
    expect(rowFor(/extinguisher/).textContent).toContain('Two 10BC fire extinguishers')
    expect(rowFor(/^Required.*Lifebuoy attached/)).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: /navigation marks/ })).toHaveProperty('disabled', true)
  })

  it('test me: name items from memory, then see what was missed', async () => {
    render(<KitBuilder />)
    await userEvent.click(screen.getByRole('checkbox', { name: /Test me/ }))
    expect(screen.queryByRole('list', { name: /required equipment/ })).toBeNull()
    const box = screen.getByRole('textbox', { name: /Name a required item/ })
    await userEvent.type(box, 'life ring{Enter}')
    await userEvent.type(box, 'flares{Enter}')
    await userEvent.type(box, 'life raft{Enter}')
    expect(screen.getByText(/isn’t on this boat’s required list/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Check my list' }))
    expect(screen.getByText(/You named/).textContent).toMatch(/You named 2 of/)
    expect(rowFor(/heaving line/).textContent).toContain('you named it')
    expect(rowFor(/Watertight flashlight/).textContent).toContain('missed')
  })
})

describe('PfdCheck (#156)', () => {
  it('steps through inspect, fit, buoyancy and care', async () => {
    render(<PfdCheck />)
    const spots = screen.getAllByRole('button', { name: 'A spot to check' })
    expect(spots).toHaveLength(FAULTS.length)
    for (const s of spots) fireEvent.keyDown(s, { key: 'Enter' })
    expect(screen.getByText(/no longer counts as approved/)).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: /Fit/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Lift it by the shoulders' }))
    expect(screen.getByText(/rides up past the chin/)).toBeTruthy()
    await userEvent.click(screen.getByRole('checkbox', { name: /Fasten/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Lift it by the shoulders' }))
    expect(screen.getByText(/a good fit/)).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: /Buoyancy test/ }))
    expect(screen.getByText(/waist-deep/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Wade in' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bend your knees' }))
    expect(screen.getByText(/chin well above the water/)).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: /Care/ }))
    for (const c of CARE_CARDS) await userEvent.click(within(screen.getByRole('group', { name: c.text })).getByRole('button', { name: c.ok ? 'Do' : 'Don’t' }))
    expect(screen.getByText(`Sort each card: do, or don’t? ${CARE_CARDS.length} of ${CARE_CARDS.length} right.`)).toBeTruthy()
  })
})
