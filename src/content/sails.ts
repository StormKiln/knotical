/**
 * Sail facts from Section I Part C (sails), shared by the parts lessons, the seamanship reefing lesson, the sail
 * diagrams and explainers, and the question banks, so each exam answer lives in one place. Paraphrased from the
 * course deck; slide numbers in the comments.
 */

/** Slide 5: every sail is a mainsail, a headsail or a spinnaker; other sails are variations of these. */
export const SAIL_CATEGORIES = [
  { name: 'Mainsail', also: ['main'], def: 'Set behind the mast, its foot along the boom.' },
  { name: 'Headsail', also: ['foresail'], def: 'Set in front of the mast, usually on the forestay: jibs and genoas.' },
  { name: 'Spinnaker', also: ['downwind sail', 'kite'], def: 'A big, light, balloon-shaped sail flown in front of the boat for sailing downwind.' },
] as const

/** Typed spellings accepted for each category (a jib or genoa is a fair answer for "headsail"). */
export const SAIL_CATEGORY_ANSWERS: string[][] = [
  ['mainsail', 'main', 'main sail'],
  ['headsail', 'foresail', 'head sail', 'fore sail', 'jib', 'genoa', 'headsails', 'jib or genoa'],
  ['spinnaker', 'kite', 'downwind sail', 'spinnakers', 'chute', 'gennaker', 'asymmetric spinnaker'],
]

export type HeadsailId = 'g1' | 'g2' | 'j3' | 's4'

export interface Headsail {
  id: HeadsailId
  /** the deck's number */
  n: 1 | 2 | 3 | 4
  name: string
  /** approximate size as a percentage of the foretriangle (slides 8–9); the storm jib has no figure in the deck */
  pct?: string
  /** a single number for drawing and quizzing */
  pctValue: number
  /** when you'd set it */
  wind: string
}

/** Slides 7–10: the numbered headsail wardrobe, largest first. */
export const HEADSAILS: Headsail[] = [
  { id: 'g1', n: 1, name: '#1 genoa', pct: 'about 155%', pctValue: 155, wind: 'Light air: the most sail area, for the most drive.' },
  { id: 'g2', n: 2, name: '#2 genoa', pct: 'about 125–140%', pctValue: 135, wind: 'Light to moderate wind.' },
  { id: 'j3', n: 3, name: '#3 working jib', pct: '85% or less', pctValue: 85, wind: 'Heavier wind, when a genoa would overpower the boat.' },
  { id: 's4', n: 4, name: '#4 storm jib', pctValue: 35, wind: 'Strong wind and heavy weather: small and very strong.' },
]

export const headsail = (id: HeadsailId) => HEADSAILS.find(h => h.id === id)!

/** Slide 7. */
export const FORETRIANGLE = 'The triangle between the forestay, the front of the mast and the deck. Headsails are measured against it: a 100% headsail would just fill it.'

/** Slide 10: the deck's boat has a fractional rig. */
export const RIGS = {
  masthead: 'The forestay runs all the way to the top of the mast. Big foretriangle, so the headsail does much of the work.',
  fractional: 'The forestay meets the mast some way below the top (at a fraction of its height, such as 7/8). Smaller foretriangle and a bigger mainsail.',
} as const

/** Slide 12: hanked-on versus roller-furling headsails. */
export const HANKED_VS_FURLING = {
  hanked: 'Clipped to the forestay with hanks and hoisted and lowered by hand, usually on the foredeck. A hanked sail usually sets a better airfoil shape, so it performs better.',
  furling: 'Rolls up round the forestay, or unrolls, from the cockpit with a furling line. Easier and safer to handle, and you can partly furl it to reduce sail: a great addition to a cruising boat.',
} as const

/** Slide 15. Shared with the seamanship reefing lesson. */
export const REEF_DEFINITION = 'Reefing means reducing the size of the mainsail and headsails as the wind increases, so the wind’s force on the sails is reduced, which in turn reduces heeling.'

/** Slide 17: how tight each part of a jiffy reef should be. */
export const REEF_TIGHTNESS = {
  points: 'Tie the reef points loosely, just enough to cradle the bundle of loose sail along the boom.',
  lines: 'Haul the luff and leech reef cringles down as tight as you can get them: they carry the load.',
  why: 'The new tack and clew (the reef cringles) take the strain of the reefed sail. Reef points pulled tight take load they aren’t made for and can tear the sail.',
} as const

/** Slide 6 (mainsail fittings), 11 (parts of sails), 16 (jiffy reefing). */
export const MAINSAIL_FITTINGS: [string, string][] = [
  ['Head cringle', 'The reinforced ring at the head of the mainsail that the main halyard shackles to.'],
  ['Slides', 'Fittings along the luff of the mainsail that run up and down a track on the mast.'],
  ['Partial battens', 'Short battens in pockets along the leech only. Full-length battens run right across the sail to the luff.'],
  ['Cunningham cringle', 'A cringle in the luff just above the tack. The cunningham line pulls it down to tighten the luff.'],
  ['Reef cringles (grommets)', 'Reinforced rings in the luff and leech, one pair for each reef, that are pulled down to the boom to make the new tack and clew.'],
]

/** Slide 13: the parts of a roller-furling headsail, top to bottom. */
export const FURLER_PARTS: [string, string][] = [
  ['Jib halyard', 'Hoists the furling sail up the foil; it stays up while the sail is rolled.'],
  ['Swivel', 'Lets the sail and foil turn while the halyard above it stays still.'],
  ['Head attachment shackle', 'Connects the head of the sail to the swivel.'],
  ['Foil', 'The grooved tube round the forestay that the sail rolls up on.'],
  ['Boltrope', 'A rope sewn into the luff of the sail. It slides up inside the foil’s groove.'],
  ['Tack attachment point', 'Where the tack of the sail fixes to the top of the drum.'],
  ['Drum', 'The reel at the foot of the forestay. Pulling the furling line turns it to roll the sail up.'],
  ['Furling line', 'The line wound round the drum and led back to the cockpit. Pull it to furl; let it out and haul the sheet to unfurl.'],
]

/** Slide 14: the jib sheet's path from the sail to the cockpit. */
export const SHEET_LEAD: [string, string][] = [
  ['Shackle', 'Joins the jib sheet to the clew of the jib (or the sheet is tied on with a bowline).'],
  ['Jib sheet', 'The line that trims the jib, one each side, led aft from the clew.'],
  ['Fairlead', 'A block or eye, often on a sliding car on a track, that leads the sheet at the right angle without chafe.'],
  ['Winch', 'The drum that gives you the power to haul the sheet in and hold it.'],
  ['Cleat', 'Holds the sheet once it’s trimmed.'],
]

/** Terms that mean nearly the same thing as an existing glossary entry, so they are never each other's wrong answers. */
export const SAIL_PART_GROUPS: string[][] = [
  ['Spinnaker', 'Kite'],
  ['Headsail (foresail)', 'Jib', 'Genoa', 'Working jib', 'Storm jib'],
  // a hanked-on headsail is a jib or genoa on hanks (#368)
  ['Hanked-on headsail', 'Headsail (foresail)', 'Jib', 'Genoa', 'Working jib', 'Storm jib'],
  ['Reefing', 'Roller reefing', 'Jiffy (slab) reefing'],
  ['Cunningham', 'Cunningham cringle'],
  ['Cringles', 'Reef cringles (grommets)'],
  ['Cringles', 'Head cringle'],
  ['Cringles', 'Cunningham cringle'],
  ['Battens', 'Partial battens'],
  ['Hanks', 'Hanked-on headsail'],
  ['Sheets', 'Jib sheet'],
]

/**
 * New glossary terms for the parts section (MORE_TERMS stays the boat-wide list in parts.ts). Each term's lesson
 * is in SAIL_PART_LESSON. Fittings, furler and sheet-lead parts are taught on their own diagrams.
 */
/** The roller-furling and hanked-on headsail gear, taught in the headsailgear lesson. */
const HEADSAIL_GEAR = ['Hanked-on headsail', 'Foil', 'Furling drum', 'Furling line', 'Swivel', 'Boltrope', 'Jib sheet']

export const SAIL_PART_TERMS: [string, string][] = [
  ['Headsail (foresail)', 'Any sail set in front of the mast, usually on the forestay, such as a jib or genoa.'],
  ['Kite', 'Sailors’ nickname for the spinnaker, the big downwind sail.'],
  ['Foretriangle', FORETRIANGLE],
  ['Working jib', 'A smaller headsail than a genoa, about 85% of the foretriangle or less, used in heavier winds.'],
  ['Masthead rig', RIGS.masthead],
  ['Fractional rig', RIGS.fractional],
  ['Hanked-on headsail', HANKED_VS_FURLING.hanked],
  ['Reefing', REEF_DEFINITION],
  // Slides are already in MORE_TERMS
  ...MAINSAIL_FITTINGS.filter(([t]) => t !== 'Slides'),
  ['Foil', 'The grooved tube round the forestay of a roller-furling headsail that the sail rolls up on.'],
  ['Furling drum', 'The reel at the foot of a roller-furling forestay; the furling line turns it to roll the sail up.'],
  ['Furling line', 'The line led from the furling drum to the cockpit. Pull it to roll up the headsail.'],
  ['Swivel', 'The fitting at the head of a roller-furling sail that lets it turn without twisting the halyard.'],
  ['Boltrope', 'A rope sewn into the luff of a sail that slides into a groove in the foil or mast.'],
  ['Jib sheet', 'The line that trims the jib, led from the clew through a fairlead to a winch and cleat.'],
]

/** Where each SAIL_PART_TERMS entry is taught in the parts section. */
export const SAIL_PART_LESSON: Record<string, string> = Object.fromEntries(
  SAIL_PART_TERMS.map(([t]) => [t, ['Head cringle', 'Partial battens', 'Cunningham cringle', 'Reef cringles (grommets)', 'Reefing'].includes(t) ? 'sails' : HEADSAIL_GEAR.includes(t) ? 'headsailgear' : 'sailtypes']),
)

/** Sail-handling terms taught in the sails, headsail-gear and rigging lessons rather than on the explorer (parts.ts MORE_TERMS and the diagram's own parts). */
const PART_LESSON: Record<string, string> = {
  Jib: 'sailtypes',
  'Storm jib': 'sailtypes',
  Spinnaker: 'sailtypes',
  Slides: 'sails',
  Hanks: 'headsailgear',
  'Roller furling': 'headsailgear',
  'Running rigging': 'rigging',
  'Standing rigging': 'rigging',
  'Roller reefing': 'rigging',
  'Spring line': 'rigging',
  'Breast line': 'rigging',
  Cunningham: 'rigging',
  'Upper shrouds': 'rigging',
  'Lower shrouds': 'rigging',
  'Stemhead fitting': 'rigging',
  'Shroud telltales': 'rigging',
}

/** The lesson of a parts-section glossary term (the sails and rigging lessons, else the boat explorer). */
export const partLesson = (term: string): string => PART_LESSON[term] ?? SAIL_PART_LESSON[term] ?? 'explore'

/** Extra spellings the typed glossary questions accept for SAIL_PART_TERMS. */
export const SAIL_PART_ALIASES: Record<string, string[]> = {
  'Working jib': ['jib', '#3', 'number 3 jib', '#3 jib'],
  'Masthead rig': ['masthead'],
  'Fractional rig': ['fractional'],
  'Hanked-on headsail': ['hanked on', 'hanked on sail', 'hanked on jib', 'hanked jib', 'hanked sail'],
  'Reef cringles (grommets)': ['reef cringle', 'reefing cringles', 'reefing cringle', 'grommet', 'reef grommets', 'cringles', 'cringle'],
  'Cunningham cringle': ['cunningham eye'],
  'Partial battens': ['partial batten', 'short battens'],
  'Furling drum': ['drum'],
  Reefing: ['reef', 'reefing in', 'taking a reef'],
  Boltrope: ['bolt rope', 'luff rope'],
  'Jib sheet': ['jib sheets', 'headsail sheet'],
}

/* ---------- Section V slide 24: sail selection by true wind speed (#216) ---------- */

export type MainSet = 'full' | 'reefed' | 'none'
/** One way to rig the boat: a headsail (or none) and the main full, reefed or down. */
export interface SailPlanChoice {
  headsail: 'genoa' | 'jib' | 'none'
  main: MainSet
}
export interface SailSelectionRow {
  /** true wind speed in knots, whole numbers, both ends included */
  from: number
  to: number
  /** the course table's choices for this band, in its order */
  plans: SailPlanChoice[]
}

/**
 * The Section V course table (slide 24): which sails for which true wind speed, for a 6–10 m sloop. It is the exam
 * source and the one table the headsail explainer, the wind scale and the bank all read. Above 34 knots (a gale)
 * the table stops: that is storm-sail and stay-in-harbour weather, far beyond Basic Cruising (under 15 knots).
 */
export const SAIL_SELECTION: SailSelectionRow[] = [
  { from: 0, to: 12, plans: [{ headsail: 'genoa', main: 'full' }] },
  { from: 13, to: 18, plans: [{ headsail: 'jib', main: 'full' }, { headsail: 'genoa', main: 'reefed' }] },
  { from: 19, to: 26, plans: [{ headsail: 'jib', main: 'reefed' }] },
  { from: 27, to: 34, plans: [{ headsail: 'jib', main: 'none' }, { headsail: 'none', main: 'reefed' }] },
]

/** A plan in words: "jib and reefed main", "reefed main alone". */
export function planWords(p: SailPlanChoice): string {
  const main = p.main === 'full' ? 'full main' : 'reefed main'
  if (p.headsail === 'none') return `${main} alone`
  if (p.main === 'none') return `${p.headsail} alone`
  return `${p.headsail} and ${main}`
}

/** A row's sails in words, with a capital: "Jib and full main, or genoa and reefed main". */
export function rowWords(r: SailSelectionRow): string {
  const oneSail = r.plans.length > 1 && r.plans.every(p => p.headsail === 'none' || p.main === 'none')
  const s = oneSail ? r.plans.map(p => (p.headsail === 'none' ? `${p.main} main` : p.headsail)).join(' or ') : r.plans.map(planWords).join(', or ')
  return s[0].toUpperCase() + s.slice(1)
}

/** A row's wind band in words: "13–18 knots". */
export const rowRange = (r: SailSelectionRow) => `${r.from}–${r.to} knots`

/** The table as term/meaning pairs, for the flashcards and the lesson legend. */
export const SAIL_SELECTION_TERMS: [string, string][] = SAIL_SELECTION.map(r => [rowRange(r), `${rowWords(r)}.${r.to === 34 ? ' One sail only.' : ''}`])
