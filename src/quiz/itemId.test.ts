import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { resolve, glossary, retryQuestions } from './helpers'
import { questionHash, questionIdIn, questionRef, sectionIdOf } from './itemId'
import { buildReviewDeck, clearReviewIndex, questionForId } from './review'
import type { MCQ, Question } from './types'
import { seedRandom } from '../test/seed'

const mcq = (over: Partial<MCQ> = {}): MCQ => ({ kind: 'mcq', prompt: 'Which sail is flown forward of the mast?', options: ['Jib', 'Main', 'Spinnaker', 'Storm'], answer: 0, ...over })

describe('question ids: what changes them and what does not', () => {
  const id = (q: Question) => questionIdIn('parts', q)
  it('has the shape section:kind:hash', () => expect(id(mcq())).toMatch(/^parts:mcq:[0-9a-z]+$/))
  it('survives reshuffled options, new distractors, edited explanation, a lesson retag and a picture', () => {
    const base = id(mcq())
    expect(id(mcq({ options: ['Main', 'Storm', 'Jib', 'Spinnaker'], answer: 2 }))).toBe(base)
    expect(id(mcq({ options: ['Jib', 'Genoa', 'Staysail', 'Trysail'] }))).toBe(base)
    expect(id(mcq({ explain: 'Rewritten in a later edit.', lesson: 'rig' }))).toBe(base)
    expect(id(mcq({ visual: { type: 'boat' } as never }))).toBe(base)
  })
  it('survives case, punctuation, spacing and diacritic edits to the prompt', () => {
    const base = id(mcq({ prompt: 'Sécurité: what is it?', options: ['A call', 'B'] }))
    expect(id(mcq({ prompt: '  securite   WHAT is it', options: ['A call', 'B'] }))).toBe(base)
  })
  it('changes when the prompt wording or the correct answer changes', () => {
    const base = id(mcq())
    expect(id(mcq({ prompt: 'Which sail is flown aft of the mast?' }))).not.toBe(base)
    expect(id(mcq({ options: ['Main', 'Jib', 'Spinnaker', 'Storm'] }))).not.toBe(base)
  })
  it('keeps numbers in the identity: "6–9 m" and "9–12 m" are different questions', () => {
    const q = (n: number) => mcq({ prompt: `How many flares for a ${n}–${n + 3} m boat?`, options: ['3', 'x'] })
    expect(id(q(6))).not.toBe(id(q(9)))
  })
  it('blanks numbers for generator output only', () => {
    const q = (n: number) => ({ ...mcq({ prompt: `Depth ${n} m, tide ${n + 2.5} m.`, options: [`${n * 2} m`, 'x'] }), gen: true })
    expect(id(q(3))).toBe(id(q(11)))
    expect(id({ ...q(3), gen: false })).not.toBe(id({ ...q(11), gen: false }))
  })
  it('differs between sections and kinds', () => {
    expect(questionIdIn('parts', mcq())).not.toBe(questionIdIn('rules', mcq()))
    expect(questionIdIn('parts', mcq())).not.toBe(questionIdIn('parts', { kind: 'tf', prompt: mcq().prompt, answer: true }))
  })
  it('hashes an explicit key instead of the text', () => {
    const a = { ...mcq({ prompt: 'one' }), key: 'k1' }
    const b = { ...mcq({ prompt: 'two' }), key: 'k1' }
    expect(questionHash(a)).toBe(questionHash(b))
  })
  it('hashes every question kind', () => {
    const qs: Question[] = [
      { kind: 'tf', prompt: 'p', answer: true },
      { kind: 'multi', prompt: 'p', options: ['a', 'b', 'c'], answers: [0, 2] },
      { kind: 'match', prompt: 'p', pairs: [['a', '1'], ['b', '2']] },
      { kind: 'order', prompt: 'p', items: ['a', 'b'] },
      { kind: 'fill', prompt: 'p', accept: ['x'] },
      { kind: 'fill', prompt: 'p', numeric: { value: 5 } },
      { kind: 'hotspot', prompt: 'p', target: 'boom' },
      { kind: 'label', prompt: 'p', diagram: 'boat', pins: [{ id: 'boom', accept: ['Boom'] }], bank: ['Boom'] },
    ]
    expect(new Set(qs.map(questionHash)).size).toBeGreaterThanOrEqual(5)
    for (const q of qs) expect(questionHash(q)).toMatch(/^[0-9a-z]+$/)
  })
  it('multi and match ids do not depend on option or pair order', () => {
    const m = (answers: number[], options: string[]): Question => ({ kind: 'multi', prompt: 'p', options, answers })
    expect(id(m([0, 1], ['a', 'b', 'c']))).toBe(id(m([2, 0], ['b', 'c', 'a'])))
  })
  it('a retry round keeps the ids', () => {
    const sec = SECTIONS[0]
    const item = sec.bank.items.find(i => typeof i !== 'function')!
    const q = { ...resolve(item), source: sec.bank, origin: item }
    const [again] = retryQuestions([q])
    expect(questionRef(again)?.id).toBe(questionRef(q)?.id)
  })
})

describe('glossary true/false generators', () => {
  it('have one id per term however the statement varies', () => {
    const items = glossary([['Jib', 'the sail forward of the mast'], ['Boom', 'the spar along the foot of the mainsail'], ['Luff', 'the front edge of a sail']])
    const ids = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const q = resolve(items[0])
      if (q.kind === 'tf') ids.add(questionHash(q))
    }
    expect(ids.size).toBe(1)
  })
})

// Draws every generator many times per section; CI runners are ~3x slower than local under load.
describe('against the real question banks', { timeout: 120_000 }, () => {
  let rnd: ReturnType<typeof seedRandom>
  beforeEach(() => {
    rnd = seedRandom(7)
    clearReviewIndex()
  })
  afterEach(() => rnd.mockRestore())

  for (const s of SECTIONS) {
    it(`${s.id}: fixed questions have unique ids`, () => {
      const seen = new Map<string, string>()
      for (const item of s.bank.items) {
        if (typeof item === 'function') continue
        const q = resolve(item)
        const id = questionIdIn(s.id, q)
        expect(seen.get(id), `${s.id}: "${q.prompt}" collides with "${seen.get(id)}"`).toBeUndefined()
        seen.set(id, q.prompt)
      }
    })

    it(`${s.id}: every drawn question can be found again by its id`, () => {
      let tried = 0
      let missing = 0
      for (let draw = 0; draw < 4; draw++) {
        for (const item of s.bank.items) {
          const q = { ...resolve(item), source: s.bank, origin: item }
          const ref = questionRef(q)!
          expect(ref.id.startsWith(`${s.id}:`)).toBe(true)
          tried++
          const back = questionForId(ref.id)
          if (!back) missing++
          else expect(questionIdIn(s.id, back)).toBe(ref.id)
        }
      }
      // generators are sampled, not enumerated, so a vanishingly rare variant may be missed: under 1%
      expect(missing / tried, `${s.id}: ${missing}/${tried} ids not found`).toBeLessThan(0.01)
    })
  }

  it('sectionIdOf maps a drawn question to its section', () => {
    const s = SECTIONS[3]
    expect(sectionIdOf({ ...resolve(s.bank.items[0]), source: s.bank })).toBe(s.id)
    expect(sectionIdOf(mcq())).toBeUndefined()
    expect(questionRef(mcq())).toBeNull()
  })

  it('buildReviewDeck asks due items in order and retires ones that no longer exist', () => {
    const s = SECTIONS[0]
    const real = questionIdIn(s.id, resolve(s.bank.items[0]))
    const entry = { sec: s.id, kind: 'mcq', attempts: 1, correct: 0, box: 0, last: 0, lastOk: false }
    const deck = buildReviewDeck(
      [
        { id: `${s.id}:mcq:gone`, entry, dueDay: 0, overdueDays: 1 },
        { id: real, entry, dueDay: 0, overdueDays: 0 },
      ],
      5,
    )
    expect(deck.retired).toEqual([`${s.id}:mcq:gone`])
    expect(deck.questions).toHaveLength(1)
    expect(deck.questions[0].source).toBe(s.bank)
    expect(deck.questions[0].origin).toBeDefined()
  })

  it('an id from an unknown section never resolves', () => expect(questionForId('nowhere:mcq:abc')).toBeUndefined())
})
