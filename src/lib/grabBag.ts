/**
 * The grab-bag packer's logic (#425). What belongs in the bag is the “stowage” lesson's own list (the Recall in
 * that lesson draws its labels from here too), and the decoys are things the gear lessons name elsewhere: the four
 * wrong answers in the stowage lesson's grab-bag question, and recommended items (the “recommended” lesson) that
 * stay on the boat.
 */

export interface BagItem {
  id: string
  label: string
  /** true: the stowage lesson lists it for the grab bag */
  belongs: boolean
  /** shown for an item that doesn't belong, in the lessons' words */
  why?: string
}

const OFF_LIST = 'It isn’t on the grab bag list. The bag holds what you need to call for help and survive a few hours off the boat'
const STAYS = `${OFF_LIST}; boat maintenance gear stays aboard.`
const RECOMMENDED = 'It’s recommended gear for the boat, but it isn’t on the grab bag list.'

export const BAG_ITEMS: BagItem[] = [
  { id: 'vhf', label: 'Handheld VHF radio', belongs: true },
  { id: 'flares', label: 'Flares and a whistle', belongs: true },
  { id: 'flashlight', label: 'Waterproof flashlight', belongs: true },
  { id: 'firstaid', label: 'First-aid kit', belongs: true },
  { id: 'water', label: 'Drinking water and some food', belongs: true },
  { id: 'knife', label: 'Knife', belongs: true },
  { id: 'blanket', label: 'Thermal or space blanket', belongs: true },
  { id: 'phone', label: 'Charged phone in a waterproof case', belongs: true },
  { id: 'docs', label: 'Copies of key documents and contacts', belongs: true },
  { id: 'meds', label: 'Sunscreen and any personal medication', belongs: true },
  { id: 'winch', label: 'Spare winch handle', belongs: false, why: STAYS },
  { id: 'impeller', label: 'Spare impeller for the engine', belongs: false, why: STAYS },
  { id: 'log', label: 'Ship’s logbook', belongs: false, why: `${OFF_LIST}.` },
  { id: 'bosun', label: 'Bosun’s chair', belongs: false, why: STAYS },
  { id: 'plugs', label: 'Softwood plugs', belongs: false, why: 'They’re kept tied to each through-hull fitting, so they’re right there when needed.' },
  { id: 'tools', label: 'Tools and spare parts', belongs: false, why: RECOMMENDED },
  { id: 'harness', label: 'Safety harness and tether', belongs: false, why: RECOMMENDED },
  { id: 'charts', label: 'Charts and publications', belongs: false, why: RECOMMENDED },
]

/** The labels of the lesson's grab-bag list, in the lesson's order. */
export const BAG_LIST = BAG_ITEMS.filter(i => i.belongs).map(i => i.label)

const byId = new Map(BAG_ITEMS.map(i => [i.id, i]))
export const itemById = (id: string): BagItem => {
  const i = byId.get(id)
  if (!i) throw new Error(`No grab bag item “${id}”`)
  return i
}

/** Put an item in the bag unless it's there already. Returns the same array when it is. */
export function pack(packed: readonly string[], id: string): readonly string[] {
  itemById(id)
  return packed.includes(id) ? packed : [...packed, id]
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
