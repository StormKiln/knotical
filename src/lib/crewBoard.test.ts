import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrewSummary } from './crew'

const snap = (name: string, day = '2026-11-28', parts = 80): CrewSummary => ({ name, best: { parts }, ready: 10, day })

async function load(saved?: string) {
  const mem = new Map<string, string>()
  if (saved) mem.set('knotical:crew:v1', saved)
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
  vi.resetModules()
  return { board: await import('./crewBoard'), mem }
}
beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('crew board', () => {
  it('adds, names unnamed crewmates, updates by name, renames and removes', async () => {
    const { board, mem } = await load()
    board.saveMember(snap(''))
    board.saveMember(snap('Sam'))
    expect(board.getBoard().members.map(m => m.name)).toEqual(['Crewmate 1', 'Sam'])
    const r = board.saveMember(snap('sam', '2026-12-01', 95))
    expect(r?.updated).toBe(true)
    expect(board.getBoard().members).toHaveLength(2)
    expect(board.getBoard().members[1].best.parts).toBe(95)
    const id = board.getBoard().members[0].id
    expect(board.renameMember(id, 'Sam')).toBe(false)
    expect(board.renameMember(id, '')).toBe(false)
    expect(board.renameMember(id, 'Alex')).toBe(true)
    expect(JSON.parse(mem.get('knotical:crew:v1')!).members[0].name).toBe('Alex')
    board.removeMember(id)
    expect(board.getBoard().members.map(m => m.name)).toEqual(['sam'])
  })
  it('survives corrupt storage', async () => {
    for (const bad of ['{nope', '[]', '{"members":[{"id":1}]}', '{"members":"x"}']) {
      const { board } = await load(bad)
      expect(board.getBoard().members).toEqual([])
    }
  })
  it('drops invalid members and unknown sections on load', async () => {
    const { board } = await load(JSON.stringify({ members: [{ id: 'a', name: 'A', day: '2026-02-30', best: {} }, { id: 'b', name: 'B', day: '2026-02-03', best: { parts: 150, nope: 5 }, ready: 9 }] }))
    expect(board.getBoard().members).toEqual([{ id: 'b', name: 'B', day: '2026-02-03', best: { parts: 100 }, ready: 9 }])
  })
})
