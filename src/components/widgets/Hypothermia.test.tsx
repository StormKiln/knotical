// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { POSTURES, STAGES, STILL_IN_PFD, TREAD_FASTER, heatWisps, postureChoices, region, relativeSurvival, type InWater } from './hypothermiaFacts'
import { ColdWaterPositions, HypothermiaBody } from './Hypothermia'
import { PostureScene } from '../../visuals/Body'

afterEach(cleanup)

const ALL = Object.keys(POSTURES) as (keyof typeof POSTURES)[]
const GEARS: InWater[] = [true, false].flatMap(clothes => [true, false].flatMap(hat => [true, false].map(climb => ({ clothes, hat, climb }))))

describe('cold-water survival (course deck slides 13 to 20)', () => {
  it('orders huddle ≈ HELP > tread water > drownproofing, whatever you have on', () => {
    for (const g of GEARS) {
      expect(relativeSurvival('huddle', g)).toBeCloseTo(relativeSurvival('help', g), 1)
      expect(relativeSurvival('help', g)).toBeGreaterThan(relativeSurvival('tread', g))
      expect(relativeSurvival('tread', g)).toBeGreaterThan(relativeSurvival('drownproof', g))
    }
  })
  it('treading water cools about 35% faster than keeping still in a PFD', () => {
    expect(TREAD_FASTER).toBe(0.35)
    expect(relativeSurvival('still') / relativeSurvival('tread')).toBeCloseTo(1 + TREAD_FASTER, 5)
    expect(relativeSurvival('still')).toBe(STILL_IN_PFD)
    expect(relativeSurvival('help')).toBeGreaterThan(relativeSurvival('still'))
  })
  it('climbing out raises every choice; hat and clothes on help every choice', () => {
    for (const p of ALL)
      for (const g of GEARS) {
        if (!g.climb) {
          expect(relativeSurvival(p, { ...g, climb: true })).toBeGreaterThan(relativeSurvival(p, g))
          expect(heatWisps(p, { ...g, climb: true })).toBeLessThan(heatWisps(p, g))
        }
        if (g.hat) {
          expect(relativeSurvival(p, g)).toBeGreaterThan(relativeSurvival(p, { ...g, hat: false }))
          expect(heatWisps(p, { ...g, hat: false })).toBeGreaterThan(heatWisps(p, g))
        }
        expect(relativeSurvival(p, g)).toBeLessThanOrEqual(1)
      }
  })
  it('HELP and huddle need a PFD; tread and drownproof are the no-PFD choices', () => {
    expect(postureChoices(true).every(p => POSTURES[p].pfd)).toBe(true)
    expect(postureChoices(false)).toEqual(['tread', 'drownproof'])
    expect(postureChoices(false).some(p => POSTURES[p].pfd)).toBe(false)
  })
})

describe('hypothermia stages (deck slides 10 to 12)', () => {
  it('mild and severe carry the deck’s don’ts', () => {
    for (const s of ['mild', 'severe'] as const) {
      const d = STAGES[s].donts!.join(' ')
      expect(d).toMatch(/jolt/)
      expect(d).toMatch(/rub/)
      expect(d).toMatch(/alcohol/)
    }
    expect(STAGES.mild.donts!.join(' ')).toMatch(/caffeinated/)
    expect(STAGES.normal.donts).toBeUndefined()
  })
  it('severe warns they may appear dead and teaches current guidance over the deck’s steam and naked warming', () => {
    expect(STAGES.severe.warning).toMatch(/CPR/)
    expect(STAGES.severe.deckNote).toMatch(/steam/)
    expect(region('head').deckNote).toMatch(/course deck also lists the head/)
  })
})

describe('ColdWaterPositions', () => {
  it('with the PFD off, compares treading water and drownproofing and shows the 35% figure', async () => {
    const user = userEvent.setup()
    render(<ColdWaterPositions />)
    expect(screen.getByRole('radio', { name: 'HELP' })).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Wearing a PFD' }))
    expect(screen.queryByRole('radio', { name: 'HELP' })).toBeNull()
    expect(screen.getByRole('radio', { name: 'Tread water' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(/35% faster than keeping still in a PFD \(course deck\)/)).toBeTruthy()
    expect(screen.getByText(/HELP and the huddle need flotation/)).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Drownproof' }))
    expect(await screen.findByText(/express route to fatal hypothermia/)).toBeTruthy()
    const list = screen.getByRole('list', { name: 'Survival time, compared' })
    expect(within(list).getByText('Still, in a PFD')).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Wearing a PFD' }))
    expect(screen.getByRole('radio', { name: 'HELP' }).getAttribute('aria-checked')).toBe('true')
  })
  it('climb-out and hat toggles change the card and the scene', async () => {
    const user = userEvent.setup()
    render(<ColdWaterPositions />)
    expect(screen.getByRole('img', { name: /hat on/ })).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Hat on' }))
    expect(await screen.findByText(/Hat and shoes on/)).toBeTruthy()
    expect(screen.queryByRole('img', { name: /hat on/ })).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: 'Climb onto the hull' }))
    expect(await screen.findByText(/stay with the boat/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /capsized dinghy/ })).toBeTruthy()
  })
  it('every scene renders with and without motion', () => {
    for (const p of ALL)
      for (const climb of [false, true]) {
        const { unmount } = render(<PostureScene posture={p} climb={climb} hat={false} wisps={heatWisps(p, { hat: false, climb })} animate={false} />)
        expect(screen.getByRole('img').getAttribute('aria-label')).toBeTruthy()
        unmount()
      }
  })
})

describe('HypothermiaBody signs', () => {
  it('severe shows the don’ts, afterdrop and the may-appear-dead warning', async () => {
    render(<HypothermiaBody />)
    fireEvent.click(screen.getByRole('radio', { name: 'Signs' }))
    fireEvent.change(screen.getByRole('slider'), { target: { value: '90' } })
    expect(await screen.findByText('May appear dead:')).toBeTruthy()
    expect(screen.getByText(/^Afterdrop:/)).toBeTruthy()
    expect(screen.getByText(/drops the steam/)).toBeTruthy()
  })
})
