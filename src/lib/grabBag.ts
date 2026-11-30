/**
 * The grab-bag packer's logic (#425). What belongs in the bag is the “stowage” lesson's own list (the Recall in
 * that lesson draws its labels from here too), and the decoys are things the gear lessons name elsewhere: the four
 * wrong answers in the stowage lesson's grab-bag question, and recommended items (the “recommended” lesson) that
 * stay on the boat. The sizes are a game rule for the limited space and are not facts about real gear.
 */

export interface BagItem {
  id: string
  label: string
  /** space the item takes in the bag (a game rule, not a measurement) */
  size: number
  /** true: the stowage lesson lists it for the grab bag */
  belongs: boolean
  /** shown for an item that doesn't belong, in the lessons' words */
  why?: string
}

/** Space in the bag. The ten items the lesson lists add up to 14, so the bag holds them all with 2 to spare. */
export const BAG_CAPACITY = 16

const STAYS = 'It isn’t on the grab bag list. The bag holds what you need to call for help and survive a few hours off the boat; boat maintenance gear stays aboard.'
const RECOMMENDED = 'It’s recommended gear for the boat, but it isn’t on the grab bag list.'

export const BAG_ITEMS: BagItem[] = [
  { id: 'vhf', label: 'Handheld VHF radio', size: 2, belongs: true },
  { id: 'flares', label: 'Flares and a whistle', size: 2, belongs: true },
  { id: 'flashlight', label: 'Waterproof flashlight', size: 1, belongs: true },
  { id: 'firstaid', label: 'First-aid kit', size: 2, belongs: true },
  { id: 'water', label: 'Drinking water and some food', size: 2, belongs: true },
  { id: 'knife', label: 'Knife', size: 1, belongs: true },
  { id: 'blanket', label: 'Thermal or space blanket', size: 1, belongs: true },
  { id: 'phone', label: 'Charged phone in a waterproof case', size: 1, belongs: true },
  { id: 'docs', label: 'Copies of key documents and contacts', size: 1, belongs: true },
  { id: 'meds', label: 'Sunscreen and any personal medication', size: 1, belongs: true },
  { id: 'winch', label: 'Spare winch handle', size: 2, belongs: false, why: STAYS },
  { id: 'impeller', label: 'Spare impeller for the engine', size: 2, belongs: false, why: STAYS },
  { id: 'log', label: 'Ship’s logbook', size: 2, belongs: false, why: STAYS },
  { id: 'bosun', label: 'Bosun’s chair', size: 3, belongs: false, why: STAYS },
  { id: 'plugs', label: 'Softwood plugs', size: 1, belongs: false, why: 'They’re kept tied to each through-hull fitting, so they’re right there when needed.' },
  { id: 'tools', label: 'Tools and spare parts', size: 3, belongs: false, why: RECOMMENDED },
  { id: 'harness', label: 'Safety harness and tether', size: 2, belongs: false, why: RECOMMENDED },
  { id: 'charts', label: 'Charts and publications', size: 3, belongs: false, why: RECOMMENDED },
]

const byId = new Map(BAG_ITEMS.map(i => [i.id, i]))
export const itemById = (id: string): BagItem => {
  const i = byId.get(id)
  if (!i) throw new Error(`No grab bag item “${id}”`)
  return i
}

/** Space used by the packed items. */
export const used = (packed: readonly string[]): number => packed.reduce((n, id) => n + itemById(id).size, 0)

/** Whether one more item fits. */
export const fits = (packed: readonly string[], id: string): boolean => used(packed) + itemById(id).size <= BAG_CAPACITY

/** Put an item in the bag if it fits and isn't there already. Returns the same array when it can't. */
export function pack(packed: readonly string[], id: string): readonly string[] {
  if (packed.includes(id) || !fits(packed, id)) return packed
  return [...packed, id]
}

export const unpack = (packed: readonly string[], id: string): readonly string[] => packed.filter(x => x !== id)

export interface Verdict {
  /** items from the lesson's list that are in the bag */
  right: BagItem[]
  /** items from the lesson's list left out */
  missing: BagItem[]
  /** packed items that aren't on the list */
  wrong: BagItem[]
  /** every listed item is in and nothing else */
  perfect: boolean
}

export function judge(packed: readonly string[]): Verdict {
  const inBag = packed.map(itemById)
  const right = inBag.filter(i => i.belongs)
  const wrong = inBag.filter(i => !i.belongs)
  const missing = BAG_ITEMS.filter(i => i.belongs && !packed.includes(i.id))
  return { right, missing, wrong, perfect: missing.length === 0 && wrong.length === 0 }
}
