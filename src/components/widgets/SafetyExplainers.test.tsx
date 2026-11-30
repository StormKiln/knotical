// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CORE_SPOTS, REGIONS, REGION_CENTRES, heatWisps, nearestRegion, relativeSurvival, shiverAt, stageAt } from './hypothermiaFacts'
import { BURNING, GASES, REFUEL_STEPS, bcCovers } from './fireFacts'
import { ColdWaterPositions, HypothermiaBody, mix } from './Hypothermia'
import { FireClassSorter, FireTriangleExplorer, GasExplorer, RefuelSequence } from './Fire'

afterEach(cleanup)

describe('hypothermia facts', () => {
  it('the main heat-loss areas are the handout answer: groin, and armpits and sides of chest', () => {
    expect(REGIONS.filter(r => r.loss === 'main').map(r => r.id).sort()).toEqual(['armpits', 'groin'])
    expect(REGIONS.find(r => r.id === 'head')?.loss).toBe('also')
  })
  it('heat packs belong on the core only, never the limbs', () => {
    expect(REGIONS.filter(r => r.treat === 'core').map(r => r.id).sort()).toEqual([...CORE_SPOTS].sort())
    expect(REGIONS.filter(r => r.treat === 'limb').map(r => r.id).sort()).toEqual(['arms', 'legs'])
  })
  it('snaps a drop to the nearest region, and ignores drops off the body', () => {
    for (const [id, pts] of Object.entries(REGION_CENTRES)) for (const [x, y] of pts) expect(nearestRegion(x + 3, y - 3)).toBe(id)
    expect(nearestRegion(5, 5)).toBeNull()
    expect(nearestRegion(235, 415)).toBeNull()
  })
  it('the severity slider runs normal, mild, severe', () => {
    expect([0, 24, 25, 64, 65, 100].map(stageAt)).toEqual(['normal', 'normal', 'mild', 'mild', 'severe', 'severe'])
  })
  it('shivering builds in mild hypothermia and stops when severe', () => {
    expect(shiverAt(0)).toBe(0)
    expect(shiverAt(50)).toBe(1)
    expect(shiverAt(100)).toBe(0)
    expect(shiverAt(80)).toBeLessThan(shiverAt(66))
    for (let v = 0; v <= 100; v++) expect(shiverAt(v)).toBeGreaterThanOrEqual(0)
  })
  it('HELP and huddle beat swimming, and keeping clothes on helps every choice', () => {
    for (const c of [true, false]) {
      expect(relativeSurvival('help', { clothes: c })).toBeGreaterThan(relativeSurvival('swim', { clothes: c }))
      expect(relativeSurvival('huddle', { clothes: c })).toBeGreaterThan(relativeSurvival('swim', { clothes: c }))
    }
    for (const p of ['swim', 'help', 'huddle'] as const) {
      expect(relativeSurvival(p, { clothes: true })).toBeGreaterThan(relativeSurvival(p, { clothes: false }))
      expect(heatWisps(p, { clothes: false })).toBeGreaterThan(heatWisps(p, { clothes: true }))
    }
  })
  it('mixes colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mix('#102030', '#405060', 2)).toBe('#405060')
  })
})

describe('fire facts', () => {
  it('the often-overlooked gases are the handout answer: hydrogen and methane', () => {
    expect(Object.entries(GASES).filter(([, g]) => g.overlooked).map(([k]) => k).sort()).toEqual(['hydrogen', 'methane'])
  })
  it('propane and gasoline vapour sink; hydrogen and methane rise', () => {
    expect(GASES.propane.heavier && GASES.gasoline.heavier).toBe(true)
    expect(GASES.hydrogen.heavier || GASES.methane.heavier).toBe(false)
  })
  it('a BC extinguisher covers liquids, gases and electrical fires, not ordinary combustibles', () => {
    expect(bcCovers('A')).toBe(false)
    expect(bcCovers('B') && bcCovers('C')).toBe(true)
    expect(new Set(BURNING.map(b => b.cls))).toEqual(new Set(['A', 'B', 'C']))
  })
  it('refuelling ends with the blower (at least 4 minutes) and a check for vapour before starting', () => {
    const i = REFUEL_STEPS.findIndex(s => /blower for at least 4 minutes/.test(s.body))
    expect(i).toBe(REFUEL_STEPS.length - 2)
    expect(REFUEL_STEPS.at(-1)!.body).toMatch(/vapour/)
    expect(REFUEL_STEPS.findIndex(s => /Close all windows, ports, hatches/.test(s.body))).toBeLessThan(REFUEL_STEPS.findIndex(s => /nozzle/.test(s.body)))
  })
})

describe('widgets', () => {
  it('body map: keyboard can place heat packs; a limb is refused with the reason', async () => {
    const user = userEvent.setup()
    render(<HypothermiaBody />)
    await user.click(screen.getByRole('radio', { name: 'Warm them' }))
    const arms = screen.getByRole('button', { name: 'Arms and hands' })
    arms.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText(/sends cold blood back to the core/)).toBeTruthy()
    for (const n of ['Chest', 'Armpits and sides of chest', 'Groin']) {
      screen.getByRole('button', { name: n }).focus()
      await user.keyboard(' ')
    }
    expect(screen.getByRole('img', { name: 'Core warmed: 3 of 3' })).toBeTruthy()
    expect(await screen.findByText(/Core warmed\. Now keep them/)).toBeTruthy()
  })
  it('body map: the heat-loss view names the exam answer, and the signs slider changes the stage', async () => {
    const user = userEvent.setup()
    render(<HypothermiaBody />)
    await user.click(screen.getAllByRole('button', { name: 'Armpits and sides of chest' })[0])
    expect((await screen.findAllByText('Main heat-loss area (handout answer)')).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('radio', { name: 'Signs' }))
    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '90' } })
    expect(slider.getAttribute('aria-valuetext')).toBe('Moderate to severe hypothermia')
    expect(await screen.findByText('Shivering slows or stops')).toBeTruthy()
    expect(await screen.findByText('Be ready to start CPR')).toBeTruthy()
  })
  it('positions: swimming is marked shortest, and taking clothes off warns', async () => {
    const user = userEvent.setup()
    render(<ColdWaterPositions />)
    await user.click(screen.getByRole('radio', { name: 'Swim' }))
    expect(await screen.findByText(/pumps cold water past your skin/)).toBeTruthy()
    expect(screen.getByText('shortest')).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Clothes on' }))
    expect(await screen.findByText(/Keep your clothes on/)).toBeTruthy()
  })
  it('fire triangle: taking a side away puts the fire out, and it relights', async () => {
    const user = userEvent.setup()
    render(<FireTriangleExplorer />)
    await user.click(screen.getAllByRole('button', { name: 'Take away the fuel' })[0])
    expect(await screen.findByText('No fuel: the fire goes out')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Relight it' }))
    expect(await screen.findByText(/Burning: heat, fuel and oxygen/)).toBeTruthy()
  })
  it('fire classes: scores the sort', async () => {
    const user = userEvent.setup()
    render(<FireClassSorter />)
    for (const b of BURNING) {
      await user.click(screen.getByRole('button', { name: new RegExp(`^Class ${b.cls}:`) }))
      expect(screen.getByText('Right.')).toBeTruthy()
      await user.click(screen.getByRole('button', { name: /Next fire|See score/ }))
      if (b !== BURNING.at(-1)) await screen.findByText(BURNING[BURNING.indexOf(b) + 1].name)
    }
    expect(screen.getByText(`${BURNING.length} of ${BURNING.length} right`)).toBeTruthy()
  })
  it('keeps focus on the picked class, and a second pick changes nothing', async () => {
    const user = userEvent.setup()
    render(<FireClassSorter />)
    const wrongCls = (['A', 'B', 'C'] as const).find(c => c !== BURNING[0].cls)!
    const pick = screen.getByRole('button', { name: new RegExp(`^Class ${wrongCls}:`) })
    await user.click(pick)
    expect(document.activeElement).toBe(pick)
    expect(pick.getAttribute('aria-disabled')).toBe('true')
    await user.click(screen.getByRole('button', { name: new RegExp(`^Class ${BURNING[0].cls}:`) }))
    await user.keyboard('{Enter}')
    expect(screen.getByText(`Not quite: class ${BURNING[0].cls}.`)).toBeTruthy()
  })
  it('gases and refuelling step through', async () => {
    const user = userEvent.setup()
    render(
      <>
        <GasExplorer />
        <RefuelSequence />
      </>,
    )
    await user.click(screen.getByRole('radio', { name: 'Hydrogen' }))
    expect(await screen.findByText(/Often overlooked/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Step 12:/ }))
    expect(await screen.findByText(/blower for at least 4 minutes/)).toBeTruthy()
  })
})
