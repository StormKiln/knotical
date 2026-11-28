import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { resolve } from '../quiz/helpers'

/**
 * Question style vs the written exam (#28, #34): enough typed recall in every section, and multiple choice
 * that can't be gamed by picking the longest option or striking out joke distractors.
 */
const REPS = 40

function mix(items: (typeof SECTIONS)[number]['bank']['items']) {
  let draws = 0
  let typed = 0
  let mcq = 0
  let longest = 0
  const options: string[] = []
  for (const item of items) {
    const reps = typeof item === 'function' ? REPS : 1
    for (let i = 0; i < reps; i++) {
      const q = resolve(item)
      const w = 1 / reps
      draws += w
      if (q.kind === 'fill' || q.kind === 'list') typed += w
      if (q.kind === 'mcq' || q.kind === 'multi') options.push(...q.options)
      if (q.kind === 'mcq') {
        mcq += w
        const right = q.options[q.answer].length
        if (q.options.every((o, j) => j === q.answer || right > 1.2 * o.length)) longest += w
      }
    }
  }
  return { typed: typed / draws, mcq, longest, options }
}

const JOKES = [/horoscope/i, /shoe size/i, /late for dinner/i, /seagull/i, /leave the pool/i, /over and out/i, /cookbook/i, /road atlas/i, /hiccup/i, /tyres of the trailer/i, /carbon dioxide from the crew/i]

describe('question style', () => {
  let mcq = 0
  let longest = 0
  for (const s of SECTIONS) {
    const m = mix(s.bank.items)
    mcq += m.mcq
    longest += m.longest
    it(`${s.id}: at least 15% typed answers`, () => expect(m.typed).toBeGreaterThanOrEqual(0.15))
    it(`${s.id}: no joke distractors`, () => {
      for (const o of m.options) for (const j of JOKES) expect(o, `${s.id}: “${o}”`).not.toMatch(j)
    })
  }
  it('the correct MCQ option is rarely the longest by a clear margin', () => expect(longest / mcq).toBeLessThanOrEqual(0.3))
})
