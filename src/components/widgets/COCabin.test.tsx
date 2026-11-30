// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { COCabin } from './COCabin'

let reduced = false
vi.mock('../../lib/motion', async orig => ({ ...(await orig<typeof import('../../lib/motion')>()), useReducedMotion: () => reduced }))

afterEach(() => {
  cleanup()
  reduced = false
  vi.useRealTimers()
})

const skip = () => screen.getByRole('button', { name: 'Skip to the end state' })

describe('CO cabin widget', () => {
  it('says it is an illustration, not a simulation', () => {
    render(<COCabin />)
    expect(screen.getByText(/not a physical simulation/)).toBeTruthy()
    expect(screen.getByText(/Nothing is burning fuel/)).toBeTruthy()
  })

  it('steps to the end state: a stove in a shut cabin sets the alarm off', async () => {
    reduced = true
    const u = userEvent.setup()
    render(<COCabin />)
    expect(screen.queryByRole('button', { name: /Run time|Pause/ })).toBeNull()
    await u.click(screen.getByRole('checkbox', { name: 'Stove' }))
    await u.click(skip())
    expect(screen.getByText(/The CO alarm is sounding/)).toBeTruthy()
    expect(screen.getByText(/Cabin: past the alarm level/)).toBeTruthy()
  })

  it('shows no alarm sounding without one fitted, and the seasickness warning instead', async () => {
    reduced = true
    const u = userEvent.setup()
    render(<COCabin />)
    await u.click(screen.getByRole('checkbox', { name: 'CO alarm fitted' }))
    await u.click(screen.getByRole('checkbox', { name: 'Heater' }))
    await u.click(skip())
    expect(screen.queryByText(/sounding/)).toBeNull()
    expect(screen.getByText(/No alarm is fitted/)).toBeTruthy()
  })

  it('ventilation lowers a small source below the alarm level, without calling it safe', async () => {
    reduced = true
    const u = userEvent.setup()
    render(<COCabin />)
    await u.click(screen.getByRole('checkbox', { name: 'Heater' }))
    await u.click(screen.getByRole('checkbox', { name: 'Hatch open' }))
    await u.click(screen.getByRole('checkbox', { name: 'Ventilation on' }))
    await u.click(skip())
    expect(screen.queryByText(/The CO alarm is sounding/)).toBeNull()
    expect(screen.getByText(/Cabin: building/)).toBeTruthy()
    expect(screen.getByText(/the gas is still there\. Ventilating lowers it; only an alarm detects it/)).toBeTruthy()
    await u.click(screen.getByRole('checkbox', { name: 'CO alarm fitted' }))
    expect(screen.getByText(/No alarm is fitted, so nothing would warn you/)).toBeTruthy()
  })

  it('the engine adds the station wagon effect in the cockpit', async () => {
    reduced = true
    const u = userEvent.setup()
    render(<COCabin />)
    expect(screen.queryByText(/station wagon effect/)).toBeNull()
    await u.click(screen.getByRole('checkbox', { name: 'Engine (motoring)' }))
    await u.click(screen.getByRole('button', { name: 'Step: a little later' }))
    expect(screen.getByText(/station wagon effect/)).toBeTruthy()
  })

  it('Reset clears the gas and the switches', async () => {
    reduced = true
    const u = userEvent.setup()
    render(<COCabin />)
    await u.click(screen.getByRole('checkbox', { name: 'Stove' }))
    await u.click(skip())
    await u.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText(/Nothing is burning fuel/)).toBeTruthy()
    expect((screen.getByRole('checkbox', { name: 'Stove' }) as HTMLInputElement).checked).toBe(false)
  })

  it('runs by itself when motion is allowed', async () => {
    vi.useFakeTimers()
    render(<COCabin />)
    await act(async () => {
      screen.getByRole('checkbox', { name: 'Stove' }).click()
    })
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    await act(async () => {
      vi.advanceTimersByTime(250 * 60)
    })
    expect(screen.getByText(/The CO alarm is sounding/)).toBeTruthy()
  })

  it('has no axe violations, shut or alarming', async () => {
    reduced = true
    const u = userEvent.setup()
    const { container } = render(<COCabin />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    await u.click(screen.getByRole('checkbox', { name: 'Engine (motoring)' }))
    await u.click(skip())
    expect(await run()).toEqual([])
  })
})
