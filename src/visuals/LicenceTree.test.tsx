// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { LicenceTree } from './LicenceTree'
import { ActMatcher } from '../components/widgets/ActMatcher'
import { PAIRS } from './actMatch'

afterEach(cleanup)

const click = (name: RegExp | string) => userEvent.click(screen.getByRole('button', { name }))
const axeClean = async (el: HTMLElement) => {
  const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })
  return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
}

async function through(type: string, length: string, power: string) {
  await click(type)
  await userEvent.type(await screen.findByLabelText('Length (m)'), length)
  await click('Next')
  await userEvent.type(await screen.findByLabelText(/Engine power/), power)
  await click('Next')
}

describe('LicenceTree (#421)', () => {
  it('walks to a licence for a 15 hp auxiliary, with its citation', async () => {
    render(<LicenceTree />)
    await through('Sailboat', '8', '15')
    await click('No')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'Licence required' })).toBeTruthy()
    expect(document.body.textContent).toContain('Small Vessel Regulations ss. 100–105')
    expect(document.body.textContent).toMatch(/PCOC/)
  })

  it('9.9 hp is under the line and 10 hp is on it', async () => {
    render(<LicenceTree />)
    await through('Powerboat', '5', '9.9')
    await click('No')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'No licence required' })).toBeTruthy()
    await click(/Change: 9.9 hp/)
    await userEvent.clear(await screen.findByLabelText(/Engine power/))
    await userEvent.type(screen.getByLabelText(/Engine power/), '10')
    await click('Next')
    await click('No')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'Licence required' })).toBeTruthy()
  })

  it('asks the date only for an unregistered sailboat over 6 m under 10 hp', async () => {
    render(<LicenceTree />)
    await through('Sailboat', '7', '0')
    await click('No')
    expect(await screen.findByText(/Which day are you asking about/)).toBeTruthy()
    await click('From 31 December 2027')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'Licence required' })).toBeTruthy()
    expect(document.body.textContent).toContain('SOR/2025-272')
  })

  it('a registered boat lands on registered, and Back and Start over work', async () => {
    render(<LicenceTree />)
    await through('Powerboat', '14', '400')
    await click('Yes, it is registered')
    await click('15 gross tons or more')
    expect(await screen.findByRole('heading', { name: 'Registered instead: no licence' })).toBeTruthy()
    expect(document.body.textContent).toContain('Canada Shipping Act, 2001 ss. 46–47')
    expect(document.body.textContent).toContain('Course answer')
    await click('Back')
    expect(await screen.findByText(/Is it 15 gross tons or more/)).toBeTruthy()
    await click('Start over')
    expect(await screen.findByText(/What kind of boat/)).toBeTruthy()
  })

  it('kilowatts: 7.5 kW is on the line', async () => {
    render(<LicenceTree />)
    await click('Powerboat')
    await userEvent.type(await screen.findByLabelText('Length (m)'), '5')
    await click('Next')
    await userEvent.click(await screen.findByRole('radio', { name: 'kW' }))
    await userEvent.type(screen.getByLabelText(/Engine power/), '7.5')
    await click('Next')
    await click('No')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'Licence required' })).toBeTruthy()
  })

  it('switching units relabels the typed figure, so 9.9 hp is never rounded onto the line', async () => {
    render(<LicenceTree />)
    await click('Powerboat')
    await userEvent.type(await screen.findByLabelText('Length (m)'), '5')
    await click('Next')
    await userEvent.type(await screen.findByLabelText(/Engine power/), '9.9')
    await userEvent.click(screen.getByRole('radio', { name: 'kW' }))
    await userEvent.click(screen.getByRole('radio', { name: 'hp' }))
    expect((screen.getByLabelText('Engine power (hp)') as HTMLInputElement).value).toBe('9.9')
    await click('Next')
    await click('No')
    await click('Under 15 gross tons')
    expect(await screen.findByRole('heading', { name: 'No licence required' })).toBeTruthy()
    expect(screen.getByText('Current law')).toBeTruthy()
  })

  it('refuses a non-number and has no axe violations at the question and the answer', async () => {
    const { container } = render(<LicenceTree />)
    expect(await axeClean(container)).toEqual([])
    await click('Powerboat')
    await userEvent.type(await screen.findByLabelText('Length (m)'), 'abc')
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true)
    expect(await axeClean(container)).toEqual([])
    await userEvent.clear(screen.getByLabelText('Length (m)'))
    await userEvent.type(screen.getByLabelText('Length (m)'), '5')
    await click('Next')
    await userEvent.type(await screen.findByLabelText(/Engine power/), '3')
    await click('Next')
    await click('No')
    await click('Under 15 gross tons')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No licence required' })).toBeTruthy())
    expect(await axeClean(container)).toEqual([])
  })
})

describe('ActMatcher (#421)', () => {
  const list = (name: string) => screen.getByRole('list', { name })

  it('locks a right pair and rejects a wrong one', async () => {
    render(<ActMatcher />)
    const [a, b] = PAIRS
    await userEvent.click(screen.getByRole('button', { name: new RegExp(a.governs.slice(0, 30)) }))
    await userEvent.click(screen.getByRole('button', { name: b.name }))
    expect(screen.getByRole('status').textContent).toContain(`Not ${b.name}`)
    await userEvent.click(screen.getByRole('button', { name: new RegExp(a.governs.slice(0, 30)) }))
    await userEvent.click(screen.getByRole('button', { name: a.name }))
    expect(screen.getByRole('status').textContent).toContain(`Right: ${a.name}`)
    expect((screen.getByRole('button', { name: a.name }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(`1 of ${PAIRS.length} matched.`, { exact: false })).toBeTruthy()
  })

  it('keeps keyboard focus in the matcher: on the next unmatched item after a match, then Start over, then the first item', async () => {
    render(<ActMatcher />)
    const covers = () => within(list('What it covers')).getAllByRole('button')
    for (const [i, p] of PAIRS.entries()) {
      covers()[i].focus()
      await userEvent.keyboard('{Enter}')
      within(list('Names')).getByRole('button', { name: p.name }).focus()
      await userEvent.keyboard('{Enter}')
      if (i < PAIRS.length - 1) expect(document.activeElement).toBe(covers()[i + 1])
    }
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Start over' }))
    await userEvent.keyboard('{Enter}')
    expect(document.activeElement).toBe(covers()[0])
  })

  it('matches all of them, and has no axe violations', async () => {
    const { container } = render(<ActMatcher />)
    expect(await axeClean(container)).toEqual([])
    for (const p of PAIRS) {
      await userEvent.click(within(list('What it covers')).getByRole('button', { name: new RegExp(p.governs.slice(0, 30).replace(/[()]/g, '.')) }))
      await userEvent.click(within(list('Names')).getByRole('button', { name: p.name }))
    }
    expect(screen.getByRole('status').textContent).toContain('All matched')
    expect(await axeClean(container)).toEqual([])
  })
})
