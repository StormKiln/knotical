import { describe, expect, it } from 'vitest'
import { BALLOON, BALLOON_KEY, explainBoat, giveWayList, randomFleet, standOnOverAll } from './fleet'
import { tackOf, twa } from './sailing'

describe('balloon give-way puzzle', () => {
  it('reproduces the handout answer key (p. 39)', () => {
    for (const b of BALLOON.boats) expect(giveWayList(b, BALLOON.boats), `Boat ${b.label}`).toEqual(BALLOON_KEY[b.label])
    expect(standOnOverAll(BALLOON.boats)?.label).toBe('C')
  })

  it('random scenes are sailable, unambiguous and have one stand-on boat', () => {
    for (let i = 0; i < 300; i++) {
      const { boats } = randomFleet()
      expect(boats.length).toBeGreaterThanOrEqual(4)
      for (const b of boats.filter(x => x.type === 'sail')) {
        expect(twa(b.heading)).toBeGreaterThanOrEqual(40)
        expect(tackOf(b.heading)).not.toBe('none')
      }
      expect(standOnOverAll(boats)).toBeDefined()
      for (const b of boats) expect(explainBoat(b, boats)).toContain(`Boat ${b.label} gives way to`)
    }
  })
})
