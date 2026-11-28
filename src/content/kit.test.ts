import { describe, expect, it } from 'vitest'
import { DEFAULT_BOAT, matchKit, requiredKit, type Boat } from './kit'

const kit = (over: Partial<Boat>) => requiredKit({ ...DEFAULT_BOAT, ...over })
const line = (over: Partial<Boat>, id: string) => kit(over).find(l => l.id === id)!

describe('requiredKit (#156)', () => {
  it('6–9 m with an engine and a stove carries two 5BC extinguishers', () => {
    const ext = line({ length: 8, engine: true, stove: true }, 'extinguisher')
    expect(ext).toMatchObject({ status: 'required', count: 2 })
    expect(ext.item).toBe('Two 5BC fire extinguishers')
  })

  it('6–9 m: one 5BC for the engine alone, none without engine or stove', () => {
    expect(line({ engine: true, stove: false }, 'extinguisher')).toMatchObject({ count: 1, item: 'One 5BC fire extinguisher' })
    expect(line({ engine: false, stove: false }, 'extinguisher').status).toBe('not')
  })

  it('9–12 m: both heaving line and lifebuoy, 30 m rode, 12 flares, two 10BC with a stove', () => {
    const k = kit({ length: 11, engine: true, stove: true })
    expect(k.filter(l => ['heaving', 'lifebuoy'].includes(l.id)).map(l => l.status)).toEqual(['required', 'required'])
    expect(k.find(l => l.id === 'anchor')!.item).toContain('30 m')
    expect(k.find(l => l.id === 'flares')).toMatchObject({ status: 'required', count: 12 })
    expect(k.find(l => l.id === 'flares')!.item).toContain('no more than 6 smoke')
    expect(k.find(l => l.id === 'extinguisher')).toMatchObject({ count: 2, item: 'Two 10BC fire extinguishers' })
    expect(k.find(l => l.id === 'navlights')!.status).toBe('required')
  })

  it('6–9 m: a heaving line or a lifebuoy, paddle or 15 m rode, 6 flares', () => {
    const k = kit({ length: 7 })
    expect(k.some(l => l.id === 'lifebuoy')).toBe(false)
    expect(k.find(l => l.id === 'heaving')!.item).toMatch(/ or a lifebuoy/)
    expect(k.find(l => l.id === 'anchor')!.item).toMatch(/15 m/)
    expect(k.find(l => l.id === 'flares')).toMatchObject({ count: 6 })
  })

  it('9 m exactly is still on the 6–9 m list', () => {
    expect(line({ length: 9 }, 'flares').count).toBe(6)
    expect(line({ length: 9.5 }, 'flares').count).toBe(12)
  })

  it('8 m or less in sight of marks needs no compass; over 8 m always does', () => {
    expect(line({ length: 8, inSightOfMarks: true }, 'compass').status).toBe('not')
    expect(line({ length: 8, inSightOfMarks: false }, 'compass').status).toBe('required')
    expect(line({ length: 8.5, inSightOfMarks: true }, 'compass').status).toBe('required')
    expect(line({ length: 8, inSightOfMarks: true }, 'compass').reason).toMatch(/navigation lights/)
  })

  it('a lake never more than 1 nm from shore needs no flares', () => {
    expect(line({ nearShore: true }, 'flares').status).toBe('not')
    expect(line({ nearShore: true, length: 11 }, 'flares').status).toBe('not')
  })

  it('a radio, EPIRB or worn PLB halves the flares', () => {
    expect(line({ radio: true }, 'flares')).toMatchObject({ status: 'reduced', count: 3 })
    expect(line({ radio: true, length: 11 }, 'flares')).toMatchObject({ status: 'reduced', count: 6 })
  })

  it('sealed compartments drop the bailer (up to 9 m only)', () => {
    expect(line({ sealed: true }, 'bailer').status).toBe('not')
    expect(line({ sealed: false }, 'bailer').status).toBe('required')
    expect(line({ sealed: true, length: 11 }, 'bailer').status).toBe('required')
  })

  it('day-only on a 6–9 m boat needs no navigation lights', () => {
    expect(line({ night: false }, 'navlights').status).toBe('not')
    expect(line({ night: true }, 'navlights').status).toBe('required')
  })

  it('reboarding device and radar reflector follow their conditions', () => {
    expect(line({ highFreeboard: false }, 'reboard').status).toBe('not')
    expect(line({ highFreeboard: true }, 'reboard').status).toBe('required')
    expect(line({ radarExempt: true }, 'radar').status).toBe('not')
  })

  it('one PFD per person', () => {
    expect(line({ people: 6 }, 'pfd')).toMatchObject({ count: 6, status: 'required' })
  })

  it('every line has a reason and names a student might type', () => {
    for (const k of [kit({}), kit({ length: 11 })]) for (const l of k) expect(l.reason && l.aka.length).toBeTruthy()
  })
})

describe('matchKit', () => {
  const k = kit({ night: false })
  it('matches typed names loosely', () => {
    expect(matchKit(k, 'Life Ring')?.id).toBe('heaving')
    expect(matchKit(k, 'flares')?.id).toBe('flares')
    expect(matchKit(k, 'PFDs')?.id).toBe('pfd')
    expect(matchKit(k, 'whistle')?.id).toBe('sound')
  })
  it('never credits an item this boat does not need, or nonsense', () => {
    expect(matchKit(k, 'navigation lights')).toBeUndefined()
    expect(matchKit(k, 'life raft')).toBeUndefined()
    expect(matchKit(k, '')).toBeUndefined()
  })
})
