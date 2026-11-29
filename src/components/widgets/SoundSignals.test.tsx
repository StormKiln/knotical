// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SoundSignals } from './Rules'

const made = { contexts: 0, oscs: [] as { stop: ReturnType<typeof vi.fn> }[], disconnected: 0 }

class FakeAudioContext {
  currentTime = 0
  destination = {}
  constructor() {
    made.contexts++
  }
  resume() {
    return Promise.resolve()
  }
  createGain() {
    const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
    return { gain: param, connect: (n: unknown) => n, disconnect: () => void made.disconnected++ }
  }
  createOscillator() {
    const o = { type: '', frequency: { value: 0 }, connect: (n: unknown) => n, start() {}, stop: vi.fn() }
    made.oscs.push(o)
    return o
  }
}

beforeEach(() => {
  made.contexts = 0
  made.oscs = []
  made.disconnected = 0
  vi.stubGlobal('AudioContext', FakeAudioContext)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SoundSignals', () => {
  it('shares one AudioContext across plays and mounts, and silences the previous signal before the next', async () => {
    const user = userEvent.setup()
    const first = render(<SoundSignals />)
    await user.click(screen.getByRole('button', { name: /^One short\b/ }))
    const firstOscs = [...made.oscs]
    expect(firstOscs.length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: /^Two prolonged In fog/ }))
    for (const o of firstOscs) expect(o.stop).toHaveBeenCalled() // the first signal was stopped, not layered over
    first.unmount()
    render(<SoundSignals />)
    await user.click(screen.getByRole('button', { name: /^One prolonged In fog/ }))
    expect(made.contexts).toBe(1)
  })

  it('stops everything when the widget unmounts', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<SoundSignals />)
    await user.click(screen.getByRole('button', { name: /^Two prolonged In fog/ }))
    const oscs = [...made.oscs]
    const before = made.disconnected
    unmount()
    for (const o of oscs) expect(o.stop).toHaveBeenCalled()
    expect(made.disconnected).toBeGreaterThan(before)
  })
})
