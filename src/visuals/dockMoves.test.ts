import { describe, expect, it } from 'vitest'
import { ALL_PARTS, freedMoves, scrapedAt, stoppedBy } from './dockMoves'
import { DOCK_LINES, FENDERS } from './DockLines'

const without = (...ids: string[]) => new Set(ALL_PARTS.filter(i => !ids.includes(i)))

describe('alongside docking movements', () => {
  it('everything on: nothing moves', () => {
    expect(freedMoves(without())).toEqual([])
    expect(scrapedAt(without())).toEqual([])
  })
  it('breast lines hold the boat in', () => {
    expect(freedMoves(without('breastbow', 'breaststern'))).toEqual(['away'])
    expect(freedMoves(without('breastbow'))).toEqual(['bowout'])
    expect(freedMoves(without('breaststern'))).toEqual(['sternout'])
  })
  it('the aft-leading spring stops forward movement, the forward-leading one stops backing', () => {
    expect(freedMoves(without('aftspring'))).toEqual(['forward'])
    expect(freedMoves(without('forwardspring'))).toEqual(['back'])
    expect(freedMoves(without('aftspring', 'forwardspring')).sort()).toEqual(['back', 'forward'])
  })
  it('fenders only cushion: taking them in scrapes the hull but frees no movement', () => {
    expect(freedMoves(without(...FENDERS.map(f => f.id)))).toEqual([])
    expect(scrapedAt(without('fender2'))).toEqual(['fender2'])
  })
  it('every movement has a line that stops it', () => {
    for (const m of ['away', 'bowout', 'sternout', 'forward', 'back'] as const) expect(stoppedBy(m).length).toBeGreaterThan(0)
  })
  it('line names are unique across both layouts', () => {
    const names = DOCK_LINES.map(l => l.name)
    expect(new Set(names).size).toBe(names.length)
  })
})
