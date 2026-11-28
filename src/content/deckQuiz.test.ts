import { describe, expect, it } from 'vitest'
import { sectionById } from '.'
import { gradeFill } from '../quiz/grade'
import type { Fill, Question } from '../quiz/types'

/** The fixed (non-generator) items of a section's bank. */
const fixed = (id: string) => sectionById(id)!.bank.items.filter((i): i is Question => typeof i !== 'function')
const find = (id: string, start: string) => {
  const q = fixed(id).find(i => i.prompt.startsWith(start))
  if (!q) throw new Error(`no item “${start}” in ${id}`)
  return q
}

describe('Section I Part A deck quiz (#103)', () => {
  it('has all five true/false statements, with the deck’s answers, stable keys and their lessons', () => {
    const expected: [string, string, boolean, string][] = [
      ['sailing', 'At night, the port side', false, 'directions'],
      ['sailing', 'Port is the left side', true, 'directions'],
      ['parts', 'The bow is the rear part', false, 'explore'],
      ['sailing', '“Forward” means the area in front', false, 'directions'],
      ['sailing', '“Ahead” means the area towards the bow', false, 'directions'],
    ]
    for (const [sec, start, answer, lesson] of expected) {
      const q = find(sec, start)
      expect(q.kind).toBe('tf')
      expect(q.kind === 'tf' && q.answer, start).toBe(answer)
      expect(q.key, start).toMatch(/^deckA:/)
      expect(q.lesson).toBe(lesson)
    }
  })
})

describe('typed recall items accept the usual spellings (#103, #121)', () => {
  const cases: [string, string, string[]][] = [
    ['parts', 'Name the part: the low rail', ['toe rail', 'Toerail', 'toe-rail']],
    ['parts', 'Name the part: a storage locker under the cockpit seats', ['Lazarette', 'lazaret', 'lazarettes']],
    ['parts', 'Name the part: the deck at the front', ['foredeck', 'fore deck']],
    ['parts', 'Name the part: the sealable door', ['hatch', 'companionway hatch']],
    ['parts', 'The lifelines run from the pushpit', ['pulpit', 'bow pulpit']],
    ['parts', 'Name the parts: the stainless upright posts', ['stanchions', 'stanchion']],
    ['parts', 'Name the fitting: a block and tackle', ['boom vang', 'vang', 'kicker']],
    ['parts', 'Name the fitting: where the forestay is attached', ['stemhead fitting', 'stem fitting', 'stemhead']],
    ['parts', 'Name the stay: the wire that supports the mast from the bow', ['forestay', 'headstay']],
    ['parts', 'Name the line: it holds up the aft end', ['topping lift', 'topping-lift']],
    ['parts', 'Name the yarns or fabric strips', ['telltales', 'tell-tales', 'tell tales']],
    ['sailing', 'Name the position: on board, roughly in the middle', ['amidships', 'midships']],
    ['sailing', 'Name the position: on board, towards the bow', ['forward', 'forrard']],
    ['sailing', 'What colour is the starboard sidelight?', ['Green']],
  ]
  it.each(cases)('%s: %s…', (sec, start, typed) => {
    const q = find(sec, start) as Fill
    for (const t of typed) expect(gradeFill(q, t), t).toBe(true)
  })
  it('keeps the in-the-water and on-board terms apart', () => {
    expect(gradeFill(find('sailing', 'Name the position: on board, towards the bow') as Fill, 'ahead')).toBe(false)
    expect(gradeFill(find('sailing', 'Name the position: behind the boat') as Fill, 'aft')).toBe(false)
    expect(gradeFill(find('sailing', 'Name the position: on board, towards the stern') as Fill, 'astern')).toBe(false)
  })
})
