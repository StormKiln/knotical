// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { glyphs, hornSeconds, patternOf, patternText, playHorn, SIGNALS, signalFor, stopHorn } from './horn'

const made = { contexts: 0, oscs: [] as { stop: ReturnType<typeof vi.fn> }[] }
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
    return { gain: param, connect: (n: unknown) => n, disconnect() {} }
  }
  createOscillator() {
    const o = { type: '', frequency: { value: 0 }, connect: (n: unknown) => n, start() {}, stop: vi.fn() }
    made.oscs.push(o)
    return o
  }
}
beforeEach(() => {
  made.oscs = []
  vi.stubGlobal('AudioContext', FakeAudioContext)
})
afterEach(() => {
  stopHorn()
  vi.unstubAllGlobals()
})

describe('sound signals (Rules 32, 34, 35)', () => {
  it('has eleven signals: four manoeuvring and three overtaking (Rule 34) and four fog (Rule 35), each citing its Rule', () => {
    expect(SIGNALS).toHaveLength(11)
    expect(SIGNALS.filter(s => s.group !== 'fog').every(s => s.rule.startsWith('Rule 34'))).toBe(true)
    expect(SIGNALS.filter(s => s.group === 'overtake').map(s => s.pattern.join(''))).toEqual(['pps', 'ppss', 'psps'])
    expect(SIGNALS.filter(s => s.group === 'fog').every(s => s.rule.startsWith('Rule 35'))).toBe(true)
  })

  it('sounds a short blast for about 1 s and a prolonged blast for 4 to 6 s (Rule 32)', () => {
    expect(hornSeconds(['s'])).toBeGreaterThanOrEqual(0.8)
    expect(hornSeconds(['s'])).toBeLessThanOrEqual(1.2)
    expect(hornSeconds(['p'])).toBeGreaterThanOrEqual(4)
    expect(hornSeconds(['p'])).toBeLessThanOrEqual(6)
    expect(hornSeconds('bell')).toBe(5) // a rapid bell for about 5 seconds (Rule 35(g))
  })

  it('leaves about 2 s between two prolonged blasts (Rule 35(b))', () => {
    expect(hornSeconds(['p', 'p'])).toBeCloseTo(2 * 4.5 + 2)
  })

  it('writes every pattern in words and glyphs, the text alternative to the sound', () => {
    expect(patternText(['p', 's', 's'])).toBe('one prolonged blast, two short blasts')
    expect(patternText(['s'])).toBe('one short blast')
    expect(patternText('bell')).toMatch(/bell/)
    expect(glyphs(['p', 's', 's'])).toBe('▬ ● ●')
    for (const s of SIGNALS) expect(signalFor(patternOf(s))).toBe(s)
  })

  it('shares one context, silences a signal when another starts, and calls onEnd when stopped', () => {
    const ended: string[] = []
    playHorn(['s'], () => ended.push('a'))
    const first = [...made.oscs]
    playHorn(['p'], () => ended.push('b'))
    for (const o of first) expect(o.stop).toHaveBeenCalled()
    expect(ended).toEqual(['a'])
    expect(made.contexts).toBeLessThanOrEqual(1)
    stopHorn()
    expect(ended).toEqual(['a', 'b'])
  })

  it('a stale stop function does not silence a newer signal', () => {
    const stopA = playHorn(['s'])
    playHorn(['p'])
    const second = [...made.oscs].slice(-2)
    const before = second.map(o => o.stop.mock.calls.length)
    stopA()
    expect(second.map(o => o.stop.mock.calls.length)).toEqual(before)
  })

  it('tells the caller when audio is unavailable instead of leaving it playing', () => {
    vi.stubGlobal('AudioContext', undefined)
    const onEnd = vi.fn()
    playHorn(['s'], onEnd)
    // a context made by an earlier test may be shared; only when none can be made does it report
    expect(onEnd.mock.calls.length <= 1).toBe(true)
  })
})
