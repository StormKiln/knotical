// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import GrabBagPacker from './GrabBagPacker'
import { BAG_ITEMS } from '../../lib/grabBag'

afterEach(cleanup)

const chip = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}, takes`) })
const inBag = () => within(screen.getByRole('list', { name: 'In the grab bag' })).queryAllByRole('button')

describe('GrabBagPacker (#425)', () => {
  it('moves an item into the bag and back by tapping, and counts the space', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    await u.click(chip('Handheld VHF radio'))
    expect(inBag()).toHaveLength(1)
    expect(screen.getByRole('img', { name: '2 of 16 spaces used' })).toBeTruthy()
    await u.click(chip('Handheld VHF radio'))
    expect(inBag()).toHaveLength(0)
  })

  it('refuses an item when the bag is full', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    for (const l of ['Bosun’s chair', 'Tools and spare parts', 'Charts and publications', 'Ship’s logbook', 'Spare winch handle', 'Safety harness and tether']) await u.click(chip(l))
    expect(inBag()).toHaveLength(6)
    await u.click(chip('Spare impeller for the engine'))
    expect(inBag()).toHaveLength(6)
    expect(screen.getByText(/won’t fit/)).toBeTruthy()
  })

  it('names what is missing and what does not belong', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    await u.click(chip('Knife'))
    await u.click(chip('Ship’s logbook'))
    await u.click(screen.getByRole('button', { name: 'Check my bag' }))
    expect(screen.getByText(/1 of 10/)).toBeTruthy()
    expect(screen.getByText('Handheld VHF radio', { selector: 'li' })).toBeTruthy()
    expect(screen.getByText(/Doesn’t belong in the bag/)).toBeTruthy()
    expect(screen.getByText(/boat maintenance gear stays aboard/)).toBeTruthy()
  })

  it('praises a bag with exactly the listed items', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    for (const i of BAG_ITEMS.filter(x => x.belongs)) await u.click(chip(i.label))
    await u.click(screen.getByRole('button', { name: 'Check my bag' }))
    expect(screen.getByText(/nothing else/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Start again' }))
    expect(inBag()).toHaveLength(0)
  })

  it('has no axe violations', async () => {
    const u = userEvent.setup()
    const { container } = render(<GrabBagPacker />)
    await u.click(chip('Knife'))
    await u.click(screen.getByRole('button', { name: 'Check my bag' }))
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => v.id)).toEqual([])
  })
})
