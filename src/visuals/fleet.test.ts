import { describe, expect, it } from 'vitest'
import { BALLOON, BALLOON_KEY, explainBoat, FOUR_POWER, FOUR_POWER_KEY, giveWayList, givesWay, overtaking, randomFleet, standOnOverAll } from './fleet'
import { NO_GO, pointOfSail, tackOf, twa } from './sailing'

describe('balloon give-way puzzle', () => {
  it('reproduces the handout answer key (p. 39)', () => {
    for (const b of BALLOON.boats) expect(giveWayList(b, BALLOON.boats), `Boat ${b.label}`).toEqual(BALLOON_KEY[b.label])
    expect(standOnOverAll(BALLOON.boats)?.label).toBe('C')
  })

  it('random scenes are sailable, unambiguous and have one stand-on boat', () => {
    for (let i = 0; i < 3000; i++) {
      const { boats } = randomFleet()
      expect(boats.length).toBeGreaterThanOrEqual(4)
      for (const b of boats.filter(x => x.type === 'sail')) {
        expect(twa(b.heading)).toBeGreaterThanOrEqual(NO_GO)
        expect(pointOfSail(b.heading)).not.toBe('In irons (no-go zone)')
        expect(tackOf(b.heading)).not.toBe('none')
      }
      expect(standOnOverAll(boats)).toBeDefined()
      for (const b of boats) expect(explainBoat(b, boats)).toContain(`Boat ${b.label} gives way to`)
    }
  })
})

describe('Rule 13 and the deck four-boat figure (Section IV Part B, slide 12)', () => {
  it('reproduces the deck’s pairwise answers', () => {
    for (const b of FOUR_POWER.boats) expect(giveWayList(b, FOUR_POWER.boats), `Boat ${b.label}`).toEqual(FOUR_POWER_KEY[b.label])
  })

  it('is a loop: no boat is stand-on over all the others', () => {
    expect(standOnOverAll(FOUR_POWER.boats)).toBeUndefined()
    expect(FOUR_POWER.centre).toBe('none')
  })

  it('C is overtaking A (Rule 13), not crossing it', () => {
    const [a, c] = ['A', 'C'].map(l => FOUR_POWER.boats.find(b => b.label === l)!)
    expect(overtaking(c, a)).toBe(true)
    expect(overtaking(a, c)).toBe(false)
    expect(explainBoat(c, FOUR_POWER.boats)).toContain('Rule 13')
    expect(explainBoat(a, FOUR_POWER.boats)).toContain('C is coming up from astern')
  })

  it('an overtaking sailboat keeps clear of the powerboat it is passing', () => {
    const power = { label: 'P', type: 'power' as const, heading: 90, x: 200, y: 175 }
    const sail = { label: 'S', type: 'sail' as const, heading: 90, x: 100, y: 180 }
    expect(givesWay(sail, power)).toBe(true)
    expect(givesWay(power, sail)).toBe(false)
  })

  it('no one is overtaking in the balloon figure or random fleets', () => {
    for (const a of BALLOON.boats) for (const b of BALLOON.boats) if (a !== b) expect(overtaking(a, b)).toBe(false)
    for (let i = 0; i < 200; i++) {
      const { boats } = randomFleet()
      for (const a of boats) for (const b of boats) if (a !== b) expect(overtaking(a, b)).toBe(false)
    }
  })
})
