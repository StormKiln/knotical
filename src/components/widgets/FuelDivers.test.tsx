// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DECK_REFUEL_ORDER, GASES, LEGACY_REFUEL_SCENE, REFUEL_STEPS, placedRight, refuelState } from './fireFacts'
import { GasExplorer, RefuelSequence } from './Fire'
import { COURSE_MAX, COURSE_MIN, DIVE_SITE, DiverFlags, SLOW_KN, WIDE_BERTH_M, boatToDivers, closestPass, judgePass } from './DiverFlags'
import { GasCutaway, RefuelScene } from '../../visuals/Fire'

afterEach(cleanup)

describe('refuelling: the course deck’s 13 steps (slides 35 to 37)', () => {
  it('lists the deck’s steps 1 to 13 in order, plus one marked Transport Canada step', () => {
    expect(REFUEL_STEPS.filter(s => s.n !== null).map(s => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(REFUEL_STEPS.filter(s => s.n === null)).toHaveLength(1)
    expect(DECK_REFUEL_ORDER).toHaveLength(13)
    expect(DECK_REFUEL_ORDER[0]).toMatch(/Moor/)
    expect(DECK_REFUEL_ORDER[1]).toMatch(/engines/)
    expect(DECK_REFUEL_ORDER[2]).toMatch(/Passengers/)
    expect(DECK_REFUEL_ORDER.at(-1)).toMatch(/Sniff/)
  })
  it('builds the scene step by step: engine off before passengers go, hatches shut while filling and open after', () => {
    expect(refuelState(0)).toMatchObject({ engine: true, aboard: true, flame: true, power: true, closed: false })
    expect(refuelState(1)).toMatchObject({ engine: false, aboard: true })
    expect(refuelState(2)).toMatchObject({ engine: false, aboard: false })
    const nozzle = REFUEL_STEPS.findIndex(s => s.show?.nozzle)
    expect(refuelState(nozzle)).toMatchObject({ closed: true, tankAshore: true, flame: false, power: false, noSmoking: true, nozzle: true })
    expect(refuelState(REFUEL_STEPS.length - 1)).toMatchObject({ closed: false, blower: true, sniff: true })
    expect(refuelState(REFUEL_STEPS.length - 1).nozzle).toBeUndefined()
  })
  it('keeps the old quiz scene numbers pointing at the same pictures', () => {
    expect(REFUEL_STEPS[LEGACY_REFUEL_SCENE[2]].title).toMatch(/Close/)
    expect(REFUEL_STEPS[LEGACY_REFUEL_SCENE[4]].show?.nozzle).toBe(true)
    expect(LEGACY_REFUEL_SCENE).toHaveLength(8)
  })
  it('counts items in the right place', () => {
    expect(placedRight(DECK_REFUEL_ORDER)).toBe(13)
    expect(placedRight([...DECK_REFUEL_ORDER].reverse())).toBe(1)
  })
  it('every scene renders, with and without legacy numbering', () => {
    for (let i = 0; i < REFUEL_STEPS.length; i++) {
      const { unmount } = render(<RefuelScene step={i} />)
      expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/Refuelling/)
      unmount()
    }
    render(<RefuelScene step={4} legacy />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/step 9/)
  })
})

describe('explosion hazards (slide 33)', () => {
  it('names the deck’s four hazards, with gasoline or diesel', () => {
    expect(Object.values(GASES).map(g => g.deck)).toEqual(['Gasoline or diesel fuel', 'Propane in the bilge area', 'Hydrogen from battery charging', 'Methane from the holding tank'])
    expect(GASES.gasoline.deckNote).toMatch(/diesel/i)
  })
  it('the sealed locker sends propane over the side, not into the bilge', () => {
    render(<GasCutaway gas="propane" locker />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/over the side.*bilge stays clear/)
  })
})

describe('diver pass', () => {
  it('measures the closest pass to any flag or diver', () => {
    for (const t of DIVE_SITE) expect(closestPass(t.y).metres).toBe(0)
    expect(closestPass(COURSE_MIN).metres).toBeGreaterThanOrEqual(WIDE_BERTH_M)
    expect(closestPass(COURSE_MAX).metres).toBeGreaterThanOrEqual(WIDE_BERTH_M)
    expect(boatToDivers()).toBeGreaterThan(WIDE_BERTH_M)
  })
  it('judges slow and wide as good, and anything else as a warning', () => {
    expect(judgePass(COURSE_MIN, SLOW_KN)).toBe('good')
    expect(judgePass(COURSE_MIN, 15)).toBe('fast')
    expect(judgePass(DIVE_SITE[1].y, 3)).toBe('close')
    expect(judgePass(DIVE_SITE[1].y, 15)).toBe('danger')
  })
})

describe('widgets', () => {
  it('refuelling: order mode grades the deck order', async () => {
    const user = userEvent.setup()
    render(<RefuelSequence />)
    expect(screen.getByRole('button', { name: /Extra step \(Transport Canada guide\)/ })).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Put them in order' }))
    await user.click(screen.getByRole('button', { name: 'Check order' }))
    expect(await screen.findByText(/in the right place|All 13/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('button', { name: 'Check order' })).toBeTruthy()
  })
  it('gases: lists the four hazards and offers the propane locker', async () => {
    const user = userEvent.setup()
    render(<GasExplorer />)
    const list = screen.getByRole('list', { name: 'Four explosion hazards (course deck)' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
    await user.click(screen.getByRole('checkbox', { name: 'Sealed propane locker' }))
    expect(await screen.findByText(/runs down the locker’s drain/)).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Gasoline vapour' }))
    expect(await screen.findByText(/gasoline or diesel fuel/)).toBeTruthy()
    expect(screen.queryByRole('checkbox', { name: 'Sealed propane locker' })).toBeNull()
  })
  it('divers: the course and speed sliders are keyboard-operable and describe the pass', async () => {
    const user = userEvent.setup()
    render(<DiverFlags />)
    const [course, speed] = screen.getAllByRole('slider')
    expect(course.getAttribute('aria-valuetext')).toMatch(/metres from/)
    course.focus()
    await user.keyboard('{ArrowRight}')
    expect(speed.getAttribute('aria-valuetext')).toBe('15 knots')
    expect(screen.getByRole('button', { name: 'Make the pass' })).toBeTruthy()
  })
  it('divers: the boat does not cover the course handle, and a touch on the handle does not scroll the page', () => {
    const { container } = render(<DiverFlags />)
    const handle = container.querySelector('.divers-handle')!
    // the boat sits on the handle before a pass: it must let presses through to it
    const boat = [...container.querySelectorAll('g')].find(g => g.querySelector('rect[fill="#b0157a"]'))!
    expect(boat.getAttribute('pointer-events')).toBe('none')
    // browsers ignore touch-action on SVG shapes, so the scene stops a touch that starts on the handle
    const t = new Event('touchstart', { bubbles: true, cancelable: true })
    handle.querySelector('circle')!.dispatchEvent(t)
    expect(t.defaultPrevented).toBe(true)
  })
})
