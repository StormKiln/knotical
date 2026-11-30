// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import GrabBagPacker from './GrabBagPacker'
import { BAG_ITEMS } from '../../lib/grabBag'

afterEach(cleanup)

const chip = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}\\. (Put in|Take out of) the bag$`) })
const inBag = () => within(screen.getByRole('list', { name: 'In the grab bag' })).queryAllByRole('button')

describe('GrabBagPacker (#425)', () => {
  it('moves an item into the bag and back by tapping', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    await u.click(chip('Handheld VHF radio'))
    expect(inBag()).toHaveLength(1)
    expect(screen.getByText('Handheld VHF radio is in the bag.')).toBeTruthy()
    await u.click(chip('Handheld VHF radio'))
    expect(inBag()).toHaveLength(0)
    expect(screen.getByText('Handheld VHF radio is back on the boat.')).toBeTruthy()
  })

  it('works from the keyboard', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    chip('Knife').focus()
    await u.keyboard('{Enter}')
    expect(inBag()).toHaveLength(1)
    chip('Flares and a whistle').focus()
    await u.keyboard(' ')
    expect(inBag()).toHaveLength(2)
  })

  it('keeps keyboard focus in the widget when a tapped chip moves lists, and after Start again', async () => {
    const u = userEvent.setup()
    render(<GrabBagPacker />)
    chip('Knife').focus()
    await u.keyboard('{Enter}')
    // the chip that took the knife's place on the boat
    expect(document.activeElement).toBe(chip('Thermal or space blanket'))
    chip('Knife').focus()
    await u.keyboard('{Enter}')
    // the bag is now empty, so focus follows the knife back to the boat
    expect(document.activeElement).toBe(chip('Knife'))
    await u.keyboard('{Enter}')
    screen.getByRole('button', { name: 'Start again' }).focus()
    await u.keyboard('{Enter}')
    expect(document.activeElement).toBe(chip('Handheld VHF radio'))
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
    expect(screen.getByText(/survive a few hours off the boat\./)).toBeTruthy()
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
