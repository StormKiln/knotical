import type { LightVessel } from './spec'
import { between } from '../lib/random'

/** which way the vessel is going, as the observer sees it */
export type LightHeading = 'towards' | 'leftToRight' | 'rightToLeft' | 'away'

export interface LightCase {
  vessel: LightVessel
  heading: LightHeading
  aspect: () => number
  ans: string
  why: string
}

/** Night scenes for “what are you looking at?”: the vessel, a random aspect for its heading, the answer and why. */
export const LIGHT_CASES: LightCase[] = [
  { vessel: 'sail', heading: 'towards', aspect: () => 0, ans: 'A sailboat under sail, heading straight at you', why: 'Red and green together with no white masthead light above: a sailing vessel seen bow-on.' },
  { vessel: 'power', heading: 'towards', aspect: () => 0, ans: 'A power-driven vessel heading straight at you', why: 'Red and green with a white masthead light above: a power-driven vessel (which includes a sailboat motoring) bow-on.' },
  { vessel: 'sail', heading: 'leftToRight', aspect: () => between(60, 100), ans: 'A sailboat under sail, crossing from your left to your right', why: 'Only green: you’re looking at its starboard side, so it’s moving from left to right. No masthead light, so it’s under sail.' },
  { vessel: 'sail', heading: 'rightToLeft', aspect: () => between(260, 300), ans: 'A sailboat under sail, crossing from your right to your left', why: 'Only red: you’re looking at its port side, so it’s moving from right to left. No masthead light, so it’s under sail.' },
  { vessel: 'power', heading: 'leftToRight', aspect: () => between(60, 100), ans: 'A power-driven vessel, crossing from your left to your right', why: 'Green plus a white masthead light: a power-driven vessel showing you its starboard side.' },
  { vessel: 'power', heading: 'rightToLeft', aspect: () => between(260, 300), ans: 'A power-driven vessel, crossing from your right to your left', why: 'Red plus a white masthead light: a power-driven vessel showing you its port side.' },
  { vessel: 'anchor', heading: 'away', aspect: () => between(0, 359), ans: 'A vessel at anchor, or a vessel seen from astern', why: 'A single white light could be an anchor light or a sternlight. Watch it: a sternlight moves away.' },
  { vessel: 'tricolour', heading: 'towards', aspect: () => 0, ans: 'A sailboat with a masthead tricolour, heading straight at you', why: 'Red and green together, high at the top of the mast, with nothing below them: a tricolour, so it’s under sail, coming bow-on.' },
  { vessel: 'tricolour', heading: 'leftToRight', aspect: () => between(60, 100), ans: 'A sailboat with a masthead tricolour, crossing from your left to your right', why: 'A single green light high at the top of the mast with nothing below: the green sector of a tricolour, so a sailboat showing you its starboard side.' },
  { vessel: 'redgreen', heading: 'rightToLeft', aspect: () => between(260, 300), ans: 'A sailboat showing red over green, crossing from your right to your left', why: 'Red over green high on the mast are the optional all-round sailing lights; the low red sidelight shows its port side, so it’s moving right to left.' },
  { vessel: 'redgreen', heading: 'towards', aspect: () => 0, ans: 'A sailboat showing red over green, heading straight at you', why: 'Red over green high on the mast are the optional all-round sailing lights; red and green sidelights together low down mean it’s coming bow-on.' },
]

const SAILING_VARIANTS: LightVessel[] = ['tricolour', 'redgreen']

/**
 * Wrong answers that can go with case `c`: different wording, and not also true of what's shown.
 * “A sailboat under sail, heading straight at you” is true of a tricolour boat heading at you, so it can't be a distractor there.
 */
export function lightWrongs(c: LightCase): LightCase[] {
  return LIGHT_CASES.filter(w => w.ans !== c.ans && !(SAILING_VARIANTS.includes(c.vessel) && w.vessel === 'sail' && w.heading === c.heading))
}
