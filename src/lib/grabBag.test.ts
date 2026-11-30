import { describe, expect, it } from 'vitest'
import { BAG_ITEMS, BAG_LIST, judge, pack, unpack } from './grabBag'

const ids = (belongs: boolean) => BAG_ITEMS.filter(i => i.belongs === belongs).map(i => i.id)

describe('grab bag packer (#425)', () => {
  it('lists the ten items of the stowage lesson, plus decoys that each carry a reason', () => {
    expect(ids(true)).toHaveLength(10)
    expect(new Set(BAG_ITEMS.map(i => i.id)).size).toBe(BAG_ITEMS.length)
    for (const i of BAG_ITEMS.filter(x => !x.belongs)) expect(i.why).toBeTruthy()
  })

  it('keeps the lesson’s Recall list exactly as it was', () => {
    expect(BAG_LIST).toEqual(['Handheld VHF radio', 'Flares and a whistle', 'Waterproof flashlight', 'First-aid kit', 'Drinking water and some food', 'Knife', 'Thermal or space blanket', 'Charged phone in a waterproof case', 'Copies of key documents and contacts', 'Sunscreen and any personal medication'])
  })

  it('packs an item once, and unpacks it', () => {
    const bag = pack(pack([], 'vhf'), 'bosun')
    expect(bag).toEqual(['vhf', 'bosun'])
    expect(pack(bag, 'bosun')).toBe(bag)
    expect(unpack(bag, 'bosun')).toEqual(['vhf'])
    expect(() => pack(bag, 'nope')).toThrow()
  })

  it('judges missing, wrong and perfect bags', () => {
    expect(judge(ids(true)).perfect).toBe(true)
    expect(judge([...ids(true), 'plugs']).perfect).toBe(false)
    const v = judge(['vhf', 'log', 'knife'])
    expect(v.right.map(i => i.id)).toEqual(['vhf', 'knife'])
    expect(v.wrong.map(i => i.id)).toEqual(['log'])
    expect(v.missing).toHaveLength(8)
    expect(v.perfect).toBe(false)
    expect(judge([]).missing).toHaveLength(10)
  })
})
