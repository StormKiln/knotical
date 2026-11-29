import { HEADSAILS, SAIL_SELECTION, rowRange, rowWords, type Headsail, type HeadsailId, type SailPlanChoice, type SailSelectionRow } from '../content/sails'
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

/** The course table's top wind speed: above it (a gale, over 34 knots) the table stops. */
export const TABLE_MAX = 34

export interface SailSelection {
  row: SailSelectionRow
  /** "Course table (Section V slides), 13–18 knots: jib and full main, or genoa and reefed main." */
  sentence: string
}

/**
 * The Section V course table's row for a true wind of `kn` knots (slide 24), or null above 34 knots, where it stops.
 * Speeds between whole knots belong to the band below the next one (12.5 knots is still 0–12).
 */
export function sailSelection(kn: number): SailSelection | null {
  if (kn > TABLE_MAX) return null
  const row = SAIL_SELECTION.find(r => kn < r.to + 1) ?? SAIL_SELECTION[SAIL_SELECTION.length - 1]
  return { row, sentence: `Course table (Section V slides), ${rowRange(row)} true: ${rowWords(row).toLowerCase()}.` }
}

/** The numbered headsail that draws a plan: the #1 genoa in light air, the #2 when it is carried with a reefed main, the #3 jib. */
export function planHeadsail(p: SailPlanChoice, kn: number): HeadsailId | null {
  if (p.headsail === 'none') return null
  if (p.headsail === 'jib') return 'j3'
  return kn <= 12 ? 'g1' : 'g2'
}

/**
 * Which numbered headsail to set (slides 7–10), following the course table's first choice for the wind (Section V
 * slide 24): a genoa to 12 knots, the working jib from 13 to 34, and above that the storm jib. Earlier versions of
 * this app kept a genoa up to 19 knots, by the forecast's wind bands; the course table changes down sooner.
 */
export function headsailFor(kn: number): Headsail {
  const sel = sailSelection(kn)
  const id = sel ? (planHeadsail(sel.row.plans.find(p => p.headsail !== 'none')!, kn) ?? 'j3') : 's4'
  return HEADSAILS.find(h => h.id === id)!
}
