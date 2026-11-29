import { describe, expect, it } from 'vitest'
import { sectionById } from '.'
import { gradeFill } from '../quiz/grade'
import type { Fill, Question } from '../quiz/types'
import { SCOPE_EXAMPLE, SCOPE_RULES, rodeNeeded, scopeRule } from './terms'
import { scopeQ, scopeTideQ } from './sectionsE'

/** Scope ratios: one source, the Part B deck's figures as the exam answer (#233). */
describe('scope rules (#233)', () => {
  it('keys the course figures 3:1 / 5:1 / 7:1 and keeps 5 / 7 / 10 as the conservative note', () => {
    expect(SCOPE_RULES.map(r => [r.id, r.course, r.common])).toEqual([
      ['lunch', 3, 5],
      ['overnight', 5, 7],
      ['rough', 7, 10],
    ])
  })

  it('reproduces slide 10’s worked example: 20 + 5 + 5 = 30 ft → 90 / 150 / 210 ft', () => {
    const { charted, tide, bow } = SCOPE_EXAMPLE
    expect(charted + tide + bow).toBe(30)
    expect(SCOPE_RULES.map(r => rodeNeeded(charted, tide, bow, r.course))).toEqual([90, 150, 210])
  })

  it('grades the generated rode questions with the course figures and names the alternative', () => {
    for (let i = 0; i < 60; i++) {
      for (const q of [scopeQ(), scopeTideQ()] as Fill[]) {
        const nums = (q.prompt.replace(/ \(\d+(?:\.\d)? m\)/g, '').match(/\d+/g) ?? []).map(Number)
        const height = nums.reduce((a, b) => a + b, 0)
        const rule = SCOPE_RULES.find(r => q.prompt.includes(r.phrase))!
        expect(rule, q.prompt).toBeDefined()
        expect(q.numeric!.value).toBe(height * rule.course)
        expect(gradeFill(q, String(height * rule.course))).toBe(true)
        expect(gradeFill(q, String(height * rule.common))).toBe(false)
        expect(q.explain).toContain(`${rule.common}:1`)
      }
    }
  })

  it('has the slide 10 example and the course overnight figure as fixed items', () => {
    const items = sectionById('anchoring')!.bank.items.filter((i): i is Question => typeof i !== 'function')
    const ex = items.find(i => i.key === 'deck7B:slide10-example') as Fill
    expect(ex.numeric!.value).toBe(150)
    const overnight = items.find(i => i.prompt.startsWith('What scope does the course use for an overnight stay?')) as Fill
    expect(gradeFill(overnight, '5')).toBe(true)
    expect(gradeFill(overnight, '7')).toBe(false)
    const match = items.find(i => i.kind === 'match' && i.prompt.startsWith('Match the situation to the scope'))
    expect(match?.kind === 'match' && match.pairs).toEqual(SCOPE_RULES.map(r => [r.label, `${r.course}:1`]))
    expect(scopeRule('overnight').course).toBe(5)
  })
})
