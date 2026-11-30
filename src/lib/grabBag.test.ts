import { describe, expect, it } from 'vitest'
import { BAG_CAPACITY, BAG_ITEMS, fits, judge, pack, unpack, used } from './grabBag'

const ids = (belongs: boolean) => BAG_ITEMS.filter(i => i.belongs === belongs).map(i => i.id)

describe('grab bag packer (#425)', () => {
  it('lists the ten items of the stowage lesson, plus decoys that each carry a reason', () => {
    expect(ids(true)).toHaveLength(10)
    expect(new Set(BAG_ITEMS.map(i => i.id)).size).toBe(BAG_ITEMS.length)
    for (const i of BAG_ITEMS.filter(x => !x.belongs)) expect(i.why).toBeTruthy()
  })

  it('has room for every listed item, but not for the listed items plus the decoys', () => {
    expect(used(ids(true))).toBeLessThanOrEqual(BAG_CAPACITY)
    expect(used(BAG_ITEMS.map(i => i.id))).toBeGreaterThan(BAG_CAPACITY)
  })

  it('refuses an item that does not fit, and a duplicate', () => {
    let bag: readonly string[] = []
    for (const id of ['bosun', 'tools', 'charts', 'log', 'winch', 'harness']) bag = pack(bag, id)
    expect(used(bag)).toBeLessThanOrEqual(BAG_CAPACITY)
    expect(fits(bag, 'impeller')).toBe(false)
    expect(pack(bag, 'impeller')).toBe(bag)
    expect(pack(bag, 'bosun')).toBe(bag)
    expect(unpack(bag, 'bosun')).not.toContain('bosun')
  })

  it('judges missing, wrong and perfect bags', () => {
    expect(judge(ids(true)).perfect).toBe(true)
    const v = judge(['vhf', 'log', 'knife'])
    expect(v.right.map(i => i.id)).toEqual(['vhf', 'knife'])
    expect(v.wrong.map(i => i.id)).toEqual(['log'])
    expect(v.missing).toHaveLength(8)
    expect(v.perfect).toBe(false)
    expect(judge([]).missing).toHaveLength(10)
  })
})
