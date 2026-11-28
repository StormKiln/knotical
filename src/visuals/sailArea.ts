import { HEADSAILS, type Headsail } from '../content/sails'
import { WIND_WORDS } from '../content/terms'
import { heelState } from './heel'

/**
 * Pure logic for the sail-area explainers (#124): how much headsail is left as it is furled, the steps of a jiffy
 * reef with the area and heel at each, and which numbered headsail suits a wind strength.
 */

/** Share of the headsail still set at furl fraction `f` (0 all out, 1 rolled away). The clew moves straight in towards the luff, so area falls in step. */
export const furledArea = (f: number) => 1 - Math.max(0, Math.min(1, f))

export function furlWords(f: number): string {
  const a = furledArea(f)
  if (a > 0.97) return 'Fully unfurled: all the sail is set.'
  if (a < 0.03) return 'Fully furled: the sail is rolled away round the foil, ready to stow.'
  return `Partly furled: about ${Math.round(a * 100)}% of the sail is still set. A cruising boat reefs its headsail this way.`
}

export interface ReefStep {
  title: string
  text: string
  luff: number
  leech: number
  tied: boolean
  slack: boolean
}

/** Slides 15–17 and the jiffy-reefing steps in the parts lesson, in order. */
export const JIFFY_STEPS: ReefStep[] = [
  { title: 'Full sail, wind rising', text: 'The boat is heeling hard: time to reef. Ease the mainsheet (and the vang) so the sail spills wind while you work.', luff: 0, leech: 0, tied: false, slack: false },
  { title: 'Ease the halyard', text: 'Lower the main far enough for the first-reef luff cringle to reach the boom. The luff goes slack.', luff: 0.55, leech: 0, tied: false, slack: true },
  { title: 'Hook the luff cringle', text: 'Pull the luff reef cringle down and hook it over the reef hook at the gooseneck. It is the new tack.', luff: 1, leech: 0, tied: false, slack: true },
  { title: 'Tension the halyard', text: 'Hoist the halyard tight again so the new luff is firm.', luff: 1, leech: 0, tied: false, slack: false },
  { title: 'Haul down the leech cringle', text: 'Pull the reefing line until the leech reef cringle is down on the boom, as tight as you can get it. It is the new clew.', luff: 1, leech: 1, tied: false, slack: false },
  { title: 'Tie the reef points loosely', text: 'Gather the loose sail along the boom and tie each reef point round it with a reef knot, loosely, like a cradle. Then trim the mainsheet again.', luff: 1, leech: 1, tied: true, slack: false },
]

/** Mainsail area left at a reef step: the first reef takes off about a fifth. */
export const reefArea = (step: ReefStep) => 1 - 0.2 * Math.min(step.luff, step.leech)

/** Heel at `kn` knots close-hauled, from the heel model in heel.ts: full sail until the reef is in, the first-reef plan once it is. */
export function reefHeel(kn: number, step: ReefStep): number {
  const full = heelState(kn, 'full').heel
  const reefed = heelState(kn, 'reef1').heel
  const done = Math.min(step.luff, step.leech)
  return full + (reefed - full) * done
}

/** The forecast word for a wind strength, from the weather section's bands. */
export function windWord(kn: number): 'Light' | 'Moderate' | 'Strong' | 'Gale' {
  if (kn < 12) return 'Light'
  if (kn < 20) return 'Moderate'
  if (kn < 34) return 'Strong'
  return 'Gale'
}

/** The weather section's definition for that band, so the two always agree. */
export const windBand = (kn: number) => {
  const w = windWord(kn)
  const row = WIND_WORDS.find(([t]) => t.startsWith(w))
  return row ? `${row[0]}: ${row[1]}` : ''
}

/**
 * Which numbered headsail to set: the biggest that the wind allows (slides 7–10). A genoa's area makes the boat
 * faster in light to moderate winds; heavier wind calls for the working jib and then the storm jib. The exact
 * change-down points depend on the boat; these follow the forecast's wind bands.
 */
export function headsailFor(kn: number): Headsail {
  const w = windWord(kn)
  const id = w === 'Light' ? 'g1' : w === 'Moderate' ? 'g2' : w === 'Strong' ? 'j3' : 's4'
  return HEADSAILS.find(h => h.id === id)!
}
