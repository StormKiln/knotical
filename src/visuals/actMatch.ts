import { ACTS } from '../content/terms'

/**
 * “What does it govern?” (#421): the lesson's list of acts and regulations (ACTS in terms.ts, so the wording is shared),
 * plus the Navigation Safety Regulations, 2020, which the lesson's paragraph under that list describes.
 * Pure: the matcher checks a pick against this list.
 */

export interface Pair {
  name: string
  governs: string
}

/** From the “acts” lesson text: “set the charts and publications a vessel must carry”. */
const NAVIGATION_SAFETY: Pair = {
  name: 'Navigation Safety Regulations, 2020',
  governs: 'Set the charts and publications a vessel must carry. They replaced the old Charts and Nautical Publications Regulations.',
}

export const PAIRS: Pair[] = [...ACTS.map(([name, governs]) => ({ name, governs })), NAVIGATION_SAFETY]

export const isMatch = (name: string, governs: string) => PAIRS.some(p => p.name === name && p.governs === governs)

/** The names in alphabetical order, so the two columns don't line up. */
export const NAMES_SORTED = PAIRS.map(p => p.name).sort((a, b) => a.localeCompare(b))
