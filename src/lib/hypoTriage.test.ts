import { describe, expect, it } from 'vitest'
import { CASUALTIES, START, finished, next, pick } from './hypoTriage'

describe('hypothermia triage (#416)', () => {
  it('every casualty has right and wrong choices, with unique ids', () => {
    expect(CASUALTIES.map(c => c.id)).toEqual(['talking', 'confused', 'unconscious'])
    for (const c of CASUALTIES) {
      expect(new Set(c.choices.map(x => x.id)).size).toBe(c.choices.length)
      expect(c.choices.some(x => x.ok)).toBe(true)
      expect(c.choices.some(x => !x.ok)).toBe(true)
      expect(c.treatment.length).toBeGreaterThan(0)
    }
  })
  it('leaves out the open-question points: caffeine, jolting, steam, naked warming', () => {
    const text = JSON.stringify(CASUALTIES).toLowerCase()
    for (const w of ['caffeine', 'jolt', 'steam', 'naked', 'unclothed', 'kettle']) expect(text).not.toContain(w)
  })
  it('the wrong limb, alcohol and rubbing picks give the lesson’s consequence', () => {
    const mild = CASUALTIES[0]
    const says = (id: string) => mild.choices.find(x => x.id === id)!.says
    expect(says('limbs')).toMatch(/cold blood.*back to the core|sends cold blood/)
    expect(says('alcohol')).toMatch(/blood vessels in the skin.*faster/)
    expect(says('rub')).toMatch(/afterdrop/)
  })
  it('an unconscious casualty who appears dead is not given up on', () => {
    const c = CASUALTIES[2]
    expect(c.choices.find(x => x.id === 'giveup')!.says).toMatch(/don’t give up/)
    expect(c.choices.find(x => x.id === 'breathing')!.ok).toBe(true)
    // nothing by mouth for someone unconscious: the lesson gives no consequence for it, so it isn't offered
    expect(c.choices.some(x => x.id === 'alcohol' || x.id === 'snack')).toBe(false)
  })
  it('the confused casualty gets the severe treatment, and says why', () => {
    expect(CASUALTIES[1].stage).toMatch(/^Moderate to severe.*severe hypothermia$/)
    expect(CASUALTIES[1].choices.find(x => x.id === 'snack')!.ok).toBe(false)
  })
  it('a wrong pick keeps the casualty open; a right one clears it; repeats change nothing', () => {
    let d = pick(START, 'limbs')
    expect(d.cleared).toBe(false)
    expect(pick(d, 'limbs')).toBe(d)
    d = pick(d, 'wind')
    expect(d.cleared).toBe(true)
    expect(d.firstTry).toBe(0)
    expect(pick(d, 'core')).toBe(d)
    expect(pick(START, 'nonsense')).toBe(START)
  })
  it('counts first-pick successes through all three and then finishes', () => {
    let d = START
    expect(next(d)).toBe(d)
    for (const [i, c] of CASUALTIES.entries()) {
      d = pick(d, c.choices.find(x => x.ok)!.id)
      expect(finished(d)).toBe(i === CASUALTIES.length - 1)
      d = next(d)
    }
    expect(d.firstTry).toBe(3)
    expect(d.at).toBe(2)
  })
})
