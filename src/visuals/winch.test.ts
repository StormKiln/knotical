import { describe, expect, it } from 'vitest'
import { MAX_TURNS, freeTurns, hasOverride, initialWinch, loadLine, setTension, takeLoadOff, toggleHandle, wrapAnticlockwise, wrapClockwise } from './winch'

describe('winch logic', () => {
  it('clockwise turns with tension on the tail make no override and load cleanly', () => {
    let s = initialWinch()
    for (let i = 0; i < 3; i++) s = wrapClockwise(s)
    expect(s.turns).toHaveLength(3)
    expect(hasOverride(s)).toBe(false)
    s = loadLine(s)
    expect(s.loaded).toBe(true)
    expect(s.note).toBe('loaded')
  })

  it('a turn put on with a slack tail is trapped, and the load jams as an override', () => {
    let s = wrapClockwise(initialWinch())
    s = wrapClockwise(setTension(s, false))
    expect(hasOverride(s)).toBe(true)
    expect(s.turns).toEqual([true, false]) // the turn below is the trapped one
    s = loadLine(s)
    expect(s.note).toBe('override')
  })

  it('clears an override by taking the load off first, then freeing the turns', () => {
    let s = loadLine(wrapClockwise(wrapClockwise(setTension(wrapClockwise(initialWinch()), false))))
    expect(freeTurns(s)).toBe(s) // not before the load is off
    s = takeLoadOff(s)
    expect(s.relieved).toBe(true)
    s = freeTurns(s)
    expect(s.turns).toEqual([])
    expect(hasOverride(s)).toBe(false)
  })

  it('refuses anticlockwise, an empty load and a handle before the load', () => {
    const s = initialWinch()
    expect(wrapAnticlockwise(s).turns).toHaveLength(0)
    expect(wrapAnticlockwise(s).note).toBe('wrong-way')
    expect(loadLine(s).note).toBe('no-turns')
    expect(toggleHandle(wrapClockwise(s)).handle).toBe(false)
    expect(toggleHandle(loadLine(wrapClockwise(s))).handle).toBe(true)
  })

  it('stops at the drawing limit', () => {
    let s = initialWinch()
    for (let i = 0; i < MAX_TURNS + 2; i++) s = wrapClockwise(s)
    expect(s.turns).toHaveLength(MAX_TURNS)
  })
})
