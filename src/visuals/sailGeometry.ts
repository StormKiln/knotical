import { HEADSAILS, type HeadsailId } from '../content/sails'
import type { Bounds } from './labelPins'

/**
 * The sail close-up diagrams (#123): headsail sizes on the foretriangle, the roller furler, the jib sheet lead
 * and a jiffy reef. Pure data and geometry, shared by the drawings (SailDiagrams.tsx), the explorers in the
 * lessons and the label-the-diagram generators. Coordinates are in each diagram's own viewBox units.
 */

export type SailDiagramId = 'sailplan' | 'furler' | 'sheetlead' | 'reef' | 'sailparts'

export interface DiagramPart {
  id: string
  /** display name, also the first accepted label */
  name: string
  def: string
  x: number
  y: number
  /** other spellings a label question accepts for this part (specific enough not to fit a neighbour) */
  aka?: string[]
  /** highlighted as an area in the explorer, never a numbered pin (it has no single point to aim at) */
  area?: boolean
}

export interface Pt {
  x: number
  y: number
}

/* ---------- headsails on the foretriangle ---------- */

export type Rig = 'masthead' | 'fractional'

export const MAST_X = 350
const DECK_Y = 436
const MASTHEAD_Y = 44
/** the deck's boat is a 7/8 fractional rig */
const HOUNDS_Y = MASTHEAD_Y + (DECK_Y - MASTHEAD_Y) / 8
/** the tack fitting, just above the stemhead */
const TACK: Pt = { x: 540, y: 428 }
/** the foretriangle's forward corner is the tack fitting */
const BOW = TACK

/** How each headsail is cut: how far up the forestay its head reaches, and how high its clew sits. */
const CUT: Record<HeadsailId, { luff: number; clewY: number }> = {
  g1: { luff: 0.97, clewY: 422 },
  g2: { luff: 0.96, clewY: 414 },
  j3: { luff: 0.93, clewY: 396 },
  s4: { luff: 0.55, clewY: 352 },
}

export interface SailPlanGeometry {
  /** where the forestay meets the mast */
  hounds: Pt
  mastTop: Pt
  bow: Pt
  mastBase: Pt
  sails: Record<HeadsailId, { tack: Pt; head: Pt; clew: Pt }>
}

/**
 * Each headsail drawn at its rated size: its area is that percentage of the foretriangle's. The head sits up the
 * forestay, and the clew is placed at the height the sail is cut to, far enough from the luff to give that area.
 */
export function sailPlan(rig: Rig): SailPlanGeometry {
  const hounds = { x: MAST_X, y: rig === 'masthead' ? MASTHEAD_Y : HOUNDS_Y }
  const mastBase = { x: MAST_X, y: DECK_Y }
  const stay = { x: hounds.x - TACK.x, y: hounds.y - TACK.y }
  const full = Math.hypot(stay.x, stay.y)
  const u = { x: stay.x / full, y: stay.y / full }
  // the normal pointing aft, towards the mast
  const n = u.y < 0 ? { x: u.y, y: -u.x } : { x: -u.y, y: u.x }
  const nAft = n.x < 0 ? n : { x: -n.x, y: -n.y }
  // the foretriangle's height measured square to the forestay
  const d = Math.abs((mastBase.x - TACK.x) * u.y - (mastBase.y - TACK.y) * u.x)
  const sails = {} as SailPlanGeometry['sails']
  for (const h of HEADSAILS) {
    const cut = CUT[h.id]
    const luff = full * cut.luff
    const head = { x: TACK.x + u.x * luff, y: TACK.y + u.y * luff }
    // area = luff × LP / 2, and the foretriangle's is full × d / 2
    const lp = ((h.pctValue / 100) * full * d) / luff
    const p0 = { x: TACK.x + nAft.x * lp, y: TACK.y + nAft.y * lp }
    const t = (cut.clewY - p0.y) / u.y
    sails[h.id] = { tack: TACK, head, clew: { x: p0.x + u.x * t, y: cut.clewY } }
  }
  return { hounds, mastTop: { x: MAST_X, y: MASTHEAD_Y - 4 }, bow: BOW, mastBase, sails }
}

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

/** The labelled parts on the nested-headsail picture (fractional, like the course's drawing). */
function sailPlanParts(): DiagramPart[] {
  const g = sailPlan('fractional')
  const { g1, j3, s4 } = g.sails
  // each sail's pin sits in the strip only it covers, between its clew and the next smaller sail's
  const between = (outer: Pt, inner: Pt) => lerp(inner, outer, 0.55)
  return [
    { id: 'genoa', name: 'Genoa', def: 'The #1 or #2 headsail: a large jib that overlaps the mainsail. About 155% (#1) or 125–140% (#2) of the foretriangle; for light to moderate winds.', ...between(g1.clew, j3.clew), aka: ['#1 genoa', '#2 genoa', 'number 1 genoa', 'number 2 genoa', '#1', 'genny', 'jenny', 'genoa jib'] },
    { id: 'jib', name: 'Working jib', def: 'The #3 headsail: about 85% of the foretriangle or less, for heavier winds.', ...lerp(s4.clew, j3.clew, 0.62), aka: ['#3', '#3 jib', 'number 3 jib', 'jib', 'working jib (#3)'] },
    { id: 'stormjib', name: 'Storm jib', def: 'The #4 headsail: small and very strong, for heavy weather.', x: (s4.tack.x + s4.head.x + s4.clew.x) / 3, y: (s4.tack.y + s4.head.y + s4.clew.y) / 3, aka: ['#4', '#4 storm jib', 'number 4', 'storm sail'] },
    { id: 'hanks', name: 'Hanks', def: 'Clips along the luff of a hanked-on headsail that fasten it to the forestay.', ...lerp(s4.tack, g1.head, 0.5), aka: ['hank', 'jib hanks', 'piston hanks'] },
    { id: 'forestay', name: 'Forestay', def: 'The stay from the bow to the mast. On this fractional rig it meets the mast below the top.', ...lerp(g.hounds, TACK, 0.07), aka: ['headstay', 'fore stay'] },
    { id: 'mast', name: 'Mast', def: 'The spar the sails are set on.', x: MAST_X, y: 200 },
    { id: 'mainsail', name: 'Mainsail', def: 'Set behind the mast on the boom. A fractional rig has a relatively big mainsail.', x: 262, y: 250, aka: ['main', 'main sail'] },
    { id: 'foretriangle', name: 'Foretriangle', def: 'The triangle between the forestay, the mast and the deck (outlined in yellow). Headsails are rated as a percentage of it.', x: MAST_X + 34, y: 418, area: true, aka: ['fore triangle'] },
  ]
}

/* ---------- the roller furler ---------- */

/** The foil, top to bottom, leaning like a forestay seen from the side. */
export const FOIL = { top: { x: 236, y: 58 }, bottom: { x: 386, y: 492 } }
export const SWIVEL_T = 0.13
export const HEAD_T = 0.27
/** where the head of the sail sits on the foil */
export const pointOnFoil = (t: number): Pt => lerp(FOIL.top, FOIL.bottom, t)
/** the clew when the sail is fully out */
export const CLEW_OUT: Pt = { x: 46, y: 470 }

const FURLER_PARTS_POS: Record<string, Pt> = {
  halyard: { x: 189, y: 62 },
  swivel: pointOnFoil(SWIVEL_T),
  headshackle: { x: pointOnFoil(HEAD_T).x + 2, y: pointOnFoil(HEAD_T).y + 4 },
  foil: pointOnFoil(0.52),
  boltrope: { x: 497, y: 250 },
  tackpoint: pointOnFoil(0.955),
  drum: { x: 400, y: 534 },
  furlingline: { x: 200, y: 574 },
}

/* ---------- the jib sheet lead ---------- */

export const SHEET = {
  clew: { x: 168, y: 238 },
  fairlead: { x: 352, y: 300 },
  winch: { x: 532, y: 280 },
  cleat: { x: 630, y: 322 },
  deckY: 336,
}

/* ---------- jiffy reef ---------- */

export const REEF = {
  mastX: 104,
  boomY: 430,
  boomEnd: 632,
  /** how far the reef takes the sail down: the first-reef cringles start this far above the boom */
  depth: 64,
  /** height of the first-reef row before reefing, and of the second row */
  row1: 358,
  row2: 188,
  /** the leech's x at height y (it leans out towards the clew) */
  leechX: (y: number) => 520 + (y / 422) * 44,
}

/** Where the reef cringles are when the luff and leech have each been pulled down by `luff` and `leech` (0 to 1). */
export function reefRows(luff: number, leech: number) {
  const { depth, row1, row2 } = REEF
  return { luff1: row1 + depth * luff, leech1: row1 + depth * leech, luff2: row2 + depth * luff, leech2: row2 + depth * leech }
}

/* ---------- parts of sails: mainsail with its fittings, and a spinnaker set ---------- */

export const MAIN = {
  mastX: 300,
  head: { x: 300, y: 44 },
  tack: { x: 300, y: 462 },
  clew: { x: 96, y: 462 },
  /** control point of the leech's roach */
  roach: { x: 150, y: 210 },
  reefY: 384,
  deckY: 528,
}

/** A point on the mainsail's leech at height y (the quadratic from head to clew, solved for y). */
export function leechAt(y: number): Pt {
  const { head, clew, roach } = MAIN
  // y(t) = (1-t)^2 h + 2(1-t)t r + t^2 c
  const a = head.y - 2 * roach.y + clew.y
  const b = 2 * (roach.y - head.y)
  const c = head.y - y
  const t = Math.abs(a) < 1e-9 ? -c / b : (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)
  return { x: (1 - t) ** 2 * head.x + 2 * (1 - t) * t * roach.x + t * t * clew.x, y }
}

/** The inset that magnifies the head of the sail. */
export const HEAD_INSET = { x: 140, y: 96, r: 64 }

/* ---------- the registry ---------- */

export interface SailDiagramInfo {
  title: string
  viewBox: [number, number, number, number]
  parts: DiagramPart[]
}

export const SAIL_DIAGRAMS: Record<SailDiagramId, SailDiagramInfo> = {
  sailplan: {
    title: 'headsails on the foretriangle of a fractional rig',
    viewBox: [40, 20, 580, 580],
    parts: sailPlanParts(),
  },
  furler: {
    title: 'a roller-furling headsail',
    viewBox: [0, 10, 620, 600],
    parts: [
      { id: 'halyard', name: 'Jib halyard', def: 'Hoists the furling sail up the foil; it stays put while the sail rolls.', ...FURLER_PARTS_POS.halyard, aka: ['halyard', 'genoa halyard', 'headsail halyard'] },
      { id: 'swivel', name: 'Swivel', def: 'Lets the sail and foil turn while the halyard above it stays still.', ...FURLER_PARTS_POS.swivel, aka: ['halyard swivel', 'top swivel'] },
      { id: 'headshackle', name: 'Head attachment shackle', def: 'Connects the head of the sail to the swivel.', ...FURLER_PARTS_POS.headshackle, aka: ['head shackle', 'head attachment', 'shackle'] },
      { id: 'foil', name: 'Foil', def: 'The grooved tube round the forestay that the sail rolls up on.', ...FURLER_PARTS_POS.foil, aka: ['furling foil', 'luff foil', 'extrusion'] },
      { id: 'boltrope', name: 'Boltrope in luff', def: 'A rope sewn into the luff, shown here in a slice through the foil: it slides up inside the foil’s groove.', ...FURLER_PARTS_POS.boltrope, aka: ['boltrope', 'bolt rope', 'luff rope', 'bolt rope in luff'] },
      { id: 'tackpoint', name: 'Tack attachment point', def: 'Where the tack of the sail fixes to the top of the drum.', ...FURLER_PARTS_POS.tackpoint, aka: ['tack attachment', 'tack shackle', 'tack fitting', 'tack point'] },
      { id: 'drum', name: 'Drum', def: 'The reel at the foot of the forestay. The furling line turns it to roll the sail up.', ...FURLER_PARTS_POS.drum, aka: ['furling drum', 'furler drum'] },
      { id: 'furlingline', name: 'Furling line', def: 'Wound round the drum and led back to the cockpit. Pull it to furl.', ...FURLER_PARTS_POS.furlingline, aka: ['furling rope', 'furler line'] },
    ],
  },
  sheetlead: {
    title: 'a jib sheet led from the sail to the cockpit',
    viewBox: [0, 0, 680, 400],
    parts: [
      { id: 'shackle', name: 'Shackle', def: 'Joins the jib sheet to the clew of the sail.', x: SHEET.clew.x + 10, y: SHEET.clew.y + 18, aka: ['clew shackle', 'snap shackle'] },
      { id: 'jibsheet', name: 'Jib sheet', def: 'The line that trims the jib, led aft from the clew.', x: 262, y: 272, aka: ['sheet', 'headsail sheet', 'genoa sheet'] },
      { id: 'fairlead', name: 'Fairlead', def: 'Leads the sheet at the right angle, without chafe. Here it is a block on a sliding car.', x: SHEET.fairlead.x, y: SHEET.fairlead.y - 2, aka: ['fairlead block', 'jib lead', 'lead block', 'jib car', 'genoa car'] },
      { id: 'track', name: 'Track', def: 'The rail the fairlead car slides along, to move the sheet’s lead forward or aft.', x: 430, y: SHEET.deckY - 3, aka: ['fairlead track', 'jib track', 'genoa track', 'car track'] },
      { id: 'winch', name: 'Winch', def: 'The drum that gives you the power to haul the sheet in and hold it.', x: SHEET.winch.x, y: SHEET.winch.y - 6, aka: ['sheet winch', 'jib winch', 'primary winch'] },
      { id: 'cleat', name: 'Cleat', def: 'Holds the sheet once it is trimmed.', x: SHEET.cleat.x, y: SHEET.cleat.y - 4, aka: ['horn cleat'] },
    ],
  },
  sailparts: {
    title: 'the parts of the sails: a mainsail with its fittings, and a spinnaker',
    viewBox: [20, 10, 660, 560],
    parts: [
      { id: 'head', name: 'Head', def: 'The top corner of the sail. The halyard attaches here.', x: MAIN.head.x - 6, y: MAIN.head.y + 6, aka: ['head of the sail'] },
      { id: 'headcringle', name: 'Head cringle', def: 'The reinforced ring at the head (shown magnified) that the main halyard shackles to.', x: HEAD_INSET.x + 18, y: HEAD_INSET.y + 4, aka: ['head ring', 'halyard cringle'] },
      { id: 'slides', name: 'Slides', def: 'Fittings along the luff that run up and down a track on the mast.', x: MAIN.mastX + 6, y: 180, aka: ['slide', 'sail slides', 'luff slides', 'mast slides'] },
      { id: 'luff', name: 'Luff', def: 'The front edge of the sail, here running up the mast.', x: MAIN.mastX - 4, y: 280, aka: ['luff of the sail'] },
      { id: 'leech', name: 'Leech', def: 'The back edge of the sail.', ...leechAt(300), aka: ['leach', 'leech of the sail'] },
      { id: 'battens', name: 'Battens', def: 'Partial battens: short stiffeners in pockets along the leech that help it hold its shape.', ...{ x: leechAt(150).x + 24, y: 150 }, aka: ['partial battens', 'batten', 'partial batten'] },
      { id: 'foot', name: 'Foot', def: 'The bottom edge of the sail, along the boom.', x: 200, y: MAIN.tack.y, aka: ['foot of the sail'] },
      { id: 'tack', name: 'Tack', def: 'The lower front corner, fixed to the boom at the gooseneck.', x: MAIN.tack.x - 4, y: MAIN.tack.y + 4, aka: ['tack corner', 'tack of the sail'] },
      { id: 'clew', name: 'Clew', def: 'The lower back corner; the outhaul pulls it out along the boom.', x: MAIN.clew.x + 6, y: MAIN.clew.y, aka: ['clew of the sail'] },
      { id: 'cunningham', name: 'Cunningham cringle', def: 'A cringle in the luff just above the tack; the cunningham line pulls it down to tighten the luff.', x: MAIN.mastX + 8, y: 428, aka: ['cunningham', 'cunningham eye', 'cunningham grommet'] },
      { id: 'luffreef', name: 'Luff reef cringle', def: 'The first reef’s cringle at the luff, pulled down to the gooseneck when you reef.', x: MAIN.mastX + 8, y: MAIN.reefY, aka: ['first reef luff cringle', '1st reef luff cringle', 'luff cringle', 'tack reef cringle'] },
      { id: 'leechreef', name: 'Leech reef cringle', def: 'The first reef’s cringle at the leech, hauled down to the boom when you reef.', ...leechAt(MAIN.reefY), aka: ['first reef leech cringle', '1st reef leech cringle', 'leech cringle', 'clew reef cringle'] },
      { id: 'reefpoints', name: 'Reef points', def: 'The row of short ties between the reef cringles, used to gather the loose sail after reefing.', x: 214, y: MAIN.reefY + 6, aka: ['reef point', 'reefing points', 'reef ties'] },
      { id: 'mainsheet', name: 'Mainsheet', def: 'The line, usually through a block and tackle, that trims the mainsail in and out.', x: 128, y: 500, aka: ['main sheet', 'sheet'] },
      { id: 'spinnaker', name: 'Spinnaker', def: 'The big, light, balloon-shaped downwind sail, flown in front of the boat (also called the kite).', x: 520, y: 250, aka: ['kite', 'spinnaker sail', 'spinaker', 'downwind sail', 'chute'] },
    ],
  },
  reef: {
    title: 'a mainsail with the first jiffy reef tied in',
    viewBox: [40, 0, 610, 500],
    parts: [
      { id: 'luff1', name: 'Luff reef cringle', def: 'The first reef’s cringle (grommet) at the luff, pulled down to the boom and hooked at the gooseneck: the reefed sail’s new tack.', x: REEF.mastX + 20, y: REEF.row1 + REEF.depth, aka: ['1st reef luff cringle', 'first reef luff cringle', 'luff cringle', 'tack reef cringle', 'luff reef grommet', 'reef tack cringle'] },
      { id: 'leech1', name: 'Leech reef cringle', def: 'The first reef’s cringle at the leech, hauled down to the boom by the reefing line: the reefed sail’s new clew.', x: REEF.leechX(REEF.row1 + REEF.depth), y: REEF.row1 + REEF.depth, aka: ['1st reef leech cringle', 'first reef leech cringle', 'leech cringle', 'clew reef cringle', 'leech reef grommet', 'reef clew cringle'] },
      { id: 'points1', name: 'Reef points', def: 'The first reef’s row of short ties, tied loosely round the gathered sail.', x: 316, y: REEF.boomY + 4, aka: ['1st reef points', 'first reef points', 'reef point', 'reef ties'] },
      { id: 'cringles2', name: '2nd reef cringle', def: 'The second reef’s cringles, not used yet. They become the new tack and clew if you take a second reef.', x: REEF.leechX(REEF.row2 + REEF.depth), y: REEF.row2 + REEF.depth, aka: ['second reef cringle', '2nd reef cringles', '2nd reef leech cringle', 'second reef leech cringle', '2nd reef grommet'] },
      { id: 'points2', name: '2nd reef points', def: 'The second reef’s row of reef points, waiting for a second reef.', x: 330, y: REEF.row2 + REEF.depth + 8, aka: ['second reef points', '2nd reef point', 'second row of reef points'] },
      { id: 'reefline', name: 'Reefing line', def: 'Runs from the boom up through the leech reef cringle and back down, then forward along the boom to the mast or cockpit, to haul the cringle down tight.', x: 470, y: REEF.boomY + 24, aka: ['reef line', 'leech reefing line', 'slab reefing line', 'reefing pennant', 'clew reefing line'] },
      { id: 'boom', name: 'Boom', def: 'The spar along the foot of the mainsail.', x: REEF.boomEnd - 20, y: REEF.boomY + 7 },
      { id: 'mast', name: 'Mast', def: 'The mainsail’s luff runs up it on slides; the gooseneck at its foot holds the boom and the reef hook.', x: REEF.mastX - 8, y: 120 },
    ],
  },
}

/** A diagram's viewBox as pin bounds. */
export function diagramBounds(id: SailDiagramId): Bounds {
  const [x, y, w, h] = SAIL_DIAGRAMS[id].viewBox
  return { x0: x, y0: y, x1: x + w, y1: y + h }
}
