import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { resolve } from '../quiz/helpers'

/**
 * Scenario openings in the hand-written prompts (#359): no single two-word opening ("You are…",
 * "Course slides, …") may start more than 15% of a section's fixed prompts, so the student does not
 * learn the shape of the question instead of the rule.
 */
describe('prompt openings vary (#359)', () => {
  for (const id of ['lights', 'rules', 'buoys']) {
    it(`no opening dominates the hand-written ${id} prompts`, () => {
      const count: Record<string, number> = {}
      let n = 0
      for (const item of SECTIONS.find(s => s.id === id)!.bank.items) {
        if (typeof item === 'function') continue
        const open = resolve(item).prompt.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).slice(0, 2).join(' ')
        count[open] = (count[open] ?? 0) + 1
        n++
      }
      const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]
      expect(n).toBeGreaterThan(30)
      expect(top[1] / n, `${top[0]}: ${top[1]} of ${n}`).toBeLessThanOrEqual(0.15)
    })
  }
})
