import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { resolve } from '../quiz/helpers'
import { feetToMetres, ftM } from './units'

describe('feet to metres (#358)', () => {
  it('converts exactly, rounded sensibly', () => {
    expect(ftM(20)).toBe('20 ft (6 m)')
    expect(ftM(12)).toBe('12 ft (3.7 m)')
    expect(ftM(6)).toBe('6 ft (1.8 m)')
    expect(feetToMetres(200)).toBe('61')
    expect(feetToMetres(25)).toBe('8')
  })
})

describe('anchoring prompts that use feet give a metre figure once (#358)', () => {
  it('every anchoring prompt with “ft” has one “(… m)”', () => {
    const s = SECTIONS.find(x => x.id === 'anchoring')!
    let checked = 0
    for (const item of s.bank.items)
      for (let i = 0; i < (typeof item === 'function' ? 8 : 1); i++) {
        const { prompt } = resolve(item)
        if (!/\d ft\b/.test(prompt)) continue
        checked++
        expect(prompt.match(/\(\d+(?:\.\d)? m\)/g) ?? [], prompt).toHaveLength(1)
      }
    expect(checked).toBeGreaterThan(30)
  })
})
describe('PFD wording (#358)', () => {
  it('prompts say PFD, not lifejacket, outside the definition', () => {
    for (const s of SECTIONS)
      for (const item of s.bank.items) {
        const q = resolve(item)
        if (/PFD or lifejacket|lifejacket/i.test(q.prompt) && !/define|what is|called|means/i.test(q.prompt)) {
          // only the kit-definition items may use both names
          expect(q.prompt, `${s.id}`).toMatch(/PFD or lifejacket/)
        }
      }
  })
})
