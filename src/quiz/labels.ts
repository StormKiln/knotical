import type { Label, LabelPin } from './types'
import { gradeText, normalize } from './grade'
import { pickDistractors } from './helpers'
import { DECK_PARTS, PARTS, MORE_TERMS, RIG_FRONT_PARTS, type Part } from '../content/parts'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import type { BodyRegion, ChartSym } from '../visuals/spec'
import { BOAT_BOUNDS, BODY_BOUNDS, BODY_TOP, choosePins, clash, DECK_BOUNDS, DIRECTIONS_BOUNDS, fits, RIG_FRONT_BOUNDS } from '../visuals/labelPins'
import { SAIL_DIAGRAMS, diagramBounds, type SailDiagramId } from '../visuals/sailGeometry'
import { FURLER_PARTS, SAIL_PART_TERMS, SHEET_LEAD } from '../content/sails'
import { POINTS, headingFor } from '../visuals/sailing'
import { DOCK_LINES, FENDER_DEF } from '../visuals/DockLines'
import { between, coin, sample, shuffle } from '../lib/random'
import { sceneGeometry } from '../visuals/windGeometry'
import { DIRS, SAIL_ALIASES, SAIL_TERMS } from '../content/terms'
import { FLARE_SPECS, NUMBERED_KIT } from '../visuals/SafetyKit'
import { PFD_KINDS } from '../visuals/PfdTypes'
import { ANCHOR_TYPES } from '../content/terms'
import { NOTICE_PARTS, PLATE_PARTS } from '../visuals/CapacityPlate'
import { LIGHT_LABEL_PINS } from '../visuals/labelPins'
import { region } from '../components/widgets/hypothermiaFacts'
import { CLOUDS } from '../content/clouds'
import { SKY_LAYOUT } from '../visuals/CloudAtlas'
import { SKY_BOUNDS } from '../visuals/labelPins'

/**
 * Generators for label-the-diagram questions, in the handout's exam format (Section A Q1 boat parts, A4 points of
 * sail, D5 chart symbols). Each draw picks a fresh set of pins; the question's `key` is fixed per diagram so the
 * review history sees one question per diagram, however the pins fall.
 */

type Entry = [term: string, def: string]

/** Other spellings the exam accepts, by part id. The display name (parts.ts) is always accepted too. */
const PART_ALIASES: Record<string, string[]> = {
  tack: ['tack of the mainsail', 'tack corner'],
  main: ['main', 'main sail'],
  stanchion: ['stanchion'],
  vang: ['vang', 'boom vang', 'kicker'],
  jiffy: ['jiffy reefing', 'slab reefing', 'jiffy', 'slab', 'jiffy slab reefing', 'jiffy/slab reefing', 'jiffy reef', 'slab reef'],
  cringle: ['cringle'],
  reefpoints: ['reef point', 'reefpoints'],
  halyard: ['halyard'],
  sheet: ['sheet', 'mainsheet', 'jib sheet'],
  fender: ['fender'],
  lifelines: ['lifeline', 'life line', 'guard rail', 'guardrail'],
  telltales: ['telltale', 'tell tales', 'tell-tales', 'sail telltales'],
  hatch: ['companionway', 'companionway hatch', 'hatch to the companionway', 'sliding hatch'],
  lazarette: ['lazaret', 'lazarette locker', 'cockpit locker', 'seat locker', 'lazarettes'],
  uppershrouds: ['upper shroud', 'cap shrouds', 'cap shroud', 'uppers', 'shrouds', 'shroud'],
  lowershrouds: ['lower shroud', 'lowers', 'shrouds', 'shroud'],
  shroudtelltales: ['telltales', 'telltale', 'tell tales', 'tell-tales', 'shroud telltale'],
  toerail: ['toerail', 'toe-rail'],
  foredeck: ['fore deck', 'fore-deck'],
  hanks: ['hank'],
  battens: ['batten'],
  shrouds: ['shroud'],
  genoa: ['genny', 'jenny', 'genoa jib'],
  companionway: ['companion way'],
  chainplate: ['chain plate'],
  turnbuckle: ['rigging screw', 'bottlescrew', 'bottle screw', 'turn buckle'],
  toppinglift: ['topping-lift'],
  pulpit: ['bow pulpit'],
  pushpit: ['stern pulpit'],
  gooseneck: ['goose neck'],
  outhaul: ['out haul'],
  tiller: ['tiller'],
  hull: ['hull'],
}

/** Names that would be a fair answer for a pin, so they are never offered as a wrong extra in the word bank. */
const NEVER_AN_EXTRA = new Set(['running rigging', 'standing rigging', 'self bailing cockpit', 'roller furling'].map(normalize))

const displayName = (p: Part) => p.name.replace(' (corner)', '')

const partPin = (p: Part & { x: number; y: number; dir: 1 | -1 }): LabelPin => ({
  id: p.id,
  accept: [displayName(p), ...(PART_ALIASES[p.id] ?? [])],
  def: p.def,
  x: p.x,
  y: p.y,
  dir: p.dir,
})

/** Three or four plausible wrong words for the bank: near-misses of the pins (same family, easy to mix up). */
function extrasFor(pins: LabelPin[], pool: Entry[], count: number): string[] {
  const names = pins.map(p => p.accept[0])
  const taken = new Set(names.map(normalize))
  // a candidate must not be (or contain, or sit inside) any answer, or it could be argued as correct
  const clear = (t: string) => {
    const n = normalize(t)
    return !NEVER_AN_EXTRA.has(n) && ![...taken].some(a => a === n || n.includes(a) || a.includes(n)) && !pins.some(p => p.accept.some(x => normalize(x) === n))
  }
  const candidates = pool.filter(([t]) => clear(t))
  const out: string[] = []
  for (const pin of shuffle(pins)) {
    if (out.length >= count) break
    const entry: Entry = [pin.accept[0], pin.def ?? '']
    for (const w of pickDistractors(entry, candidates, 3, 0)) {
      if (!out.some(o => normalize(o) === normalize(w))) {
        out.push(w)
        break
      }
    }
  }
  return out.slice(0, count)
}

const BOAT_POOL: Entry[] = [...PARTS.map(p => [displayName(p), p.def] as Entry), ...MORE_TERMS]

function build(diagram: Label['diagram'], key: string, prompt: string, pins: LabelPin[], pool: Entry[], explain: string, extras = between(3, 4)): Label {
  const numbered = shuffle(pins)
  const extra = extrasFor(numbered, pool, extras)
  return { kind: 'label', diagram, key, prompt, pins: numbered, bank: shuffle([...numbered.map(p => p.accept[0]), ...extra]), explain }
}

const pinCount = () => between(8, 12)

/**
 * A fixed diagram asks for a different subset of its pins each draw (#369), so the answer set is not the same every
 * time (the generators take `whole` to ask for all of them, which the tests use for geometry): `min` to `max` of the pins, or (one draw in four) all of them. The pins keep their places on the picture.
 * The rig diagrams, whose whole set the course deck asks together, do not use this.
 */
function someOf<T>(pins: T[], min: number, max: number, whole: boolean): T[] {
  if (pins.length <= min || whole || Math.random() < 0.25) return pins
  return sample(pins, between(min, Math.min(max, pins.length - 1)))
}

/** Label the numbered parts on the whole boat. */
export function labelBoat(): Label {
  const placed = choosePins(PARTS as (Part & { x: number; y: number })[], pinCount(), BOAT_BOUNDS)
  return build('boat', 'label:boat', 'Name each numbered part of the boat. Write the name against its number.', placed.map(partPin), BOAT_POOL, 'Every name here is on the handout’s boat diagram. The ones you missed are listed above with what they are, so you can match each name to its place on the boat.')
}

/** Label the corners, edges and fittings of the sails. */
export function labelSail(): Label {
  const sails = PARTS.filter(p => p.group === 'sail')
  const placed = choosePins(sails as (Part & { x: number; y: number })[], between(8, 11), BOAT_BOUNDS)
  return build('sail', 'label:sail', 'Name each numbered part of the sails: corners, edges and fittings.', placed.map(partPin), BOAT_POOL, 'The three corners are the head (top), tack (lower front) and clew (lower back). The three edges are the luff (front), leech (back) and foot (bottom). The ones you missed are listed above.')
}

/**
 * The course deck's structures diagram (Section I Part B, slides 6 and 23): the same eight pointers every time, so the
 * deck's "label the diagram" quiz can be answered as a whole. Pointer 2 is the standing rigging, shown on the forestay.
 */
const RIG_SET = ['mast', 'standingrigging', 'gooseneck', 'toppinglift', 'outhaul', 'boom', 'vang', 'chainplate'] as const

export function labelRig(): Label {
  const forestay = PARTS.find(p => p.id === 'forestay')!
  const stay: Part = { ...forestay, id: 'standingrigging', name: 'Standing rigging', def: 'The fixed wires that hold up the mast and the foresail: the forestay (shown here), the backstay and the shrouds.' }
  const parts = RIG_SET.map(id => (id === 'standingrigging' ? stay : PARTS.find(p => p.id === id)!))
  const placed = choosePins(parts as (Part & { x: number; y: number })[], parts.length, BOAT_BOUNDS)
  const pins = placed.map(p => (p.id === 'standingrigging' ? { ...partPin(p), accept: ['Standing rigging', 'forestay', 'stay', 'stays', 'headstay', 'fore stay'] } : partPin(p)))
  const pool = BOAT_POOL.filter(([t]) => !['Standing rigging', 'Forestay'].includes(t))
  return build('rig', 'label:rig', 'Name the eight numbered structures of the rig: spars, standing rigging and the fittings that hold them.', pins, pool, 'The deck’s structures diagram: the mast and boom are spars; the standing rigging (forestay, backstay and shrouds) holds up the mast and the foresail; the gooseneck joins boom to mast; the topping lift holds up the end of the boom; the outhaul tensions the foot; the boom vang pulls the boom down; and the chainplates anchor the rigging to the hull. The ones you missed are listed above.')
}

/** Label the deck seen from above (Section I Part A slide 25: foredeck, cabin, hatch, cockpit, lazarette, transom, plus the rails). */
export function labelDeck(): Label {
  // the deck's own six areas always appear; the rails and fittings fill the rest
  const core = ['foredeck', 'cabin', 'hatch', 'cockpit', 'lazarette', 'transom']
  const ordered = [...DECK_PARTS.filter(p => core.includes(p.id)), ...shuffle(DECK_PARTS.filter(p => !core.includes(p.id)))]
  const placed = choosePinsInOrder(ordered, between(8, 11), DECK_BOUNDS)
  return build('deck', 'label:deck', 'Name each numbered part of the deck, seen from above with the bow to the right.', placed.map(partPin), [...BOAT_POOL, ...DECK_PARTS.map(p => [displayName(p), p.def] as Entry)], 'From bow to stern: the foredeck, the cabin (its top), the hatch over the companionway, the cockpit with its seats over the lazarettes, and the transom across the stern. The pulpit, lifelines on their stanchions, and the pushpit run round the edge. The ones you missed are listed above.')
}

/** Label the rig seen from ahead (Section I Part B slide 12: tangs, spreaders, shrouds, telltales, turnbuckles). */
export function labelRigFront(): Label {
  const placed = choosePins(RIG_FRONT_PARTS as (Part & { x: number; y: number })[], RIG_FRONT_PARTS.length, RIG_FRONT_BOUNDS)
  return build('rigfront', 'label:rigfront', 'Name each numbered part of the rig, seen from ahead looking at the bow.', placed.map(partPin), [...BOAT_POOL, ...RIG_FRONT_PARTS.map(p => [displayName(p), p.def] as Entry)], 'Each shroud hangs from a tang on the mast; the upper shrouds pass over the spreader tips to the masthead, the lowers join under the spreaders. At the bottom each ends in a turnbuckle (turn its body to set the tension) on a chainplate in the hull. Telltales tied to the shrouds show the wind. The ones you missed are listed above.')
}

/** Like choosePins, but takes candidates in the order given (so the ones that must appear are tried first). */
function choosePinsInOrder(candidates: Part[], n: number, bounds: typeof DECK_BOUNDS) {
  for (let a = 0; a < 40; a++) {
    const out = choosePins(candidates.slice(0, n), n, bounds, 1)
    if (out.length === n) return out
  }
  return choosePins(candidates as (Part & { x: number; y: number })[], n, bounds)
}

const SYMBOL_NAMES: Record<ChartSym, string[]> = {
  sounding: ['sounding', 'depth', 'spot depth'],
  decimetres: ['metric sounding', 'decimetre sounding', 'sounding in metres and decimetres', 'depth in metres and decimetres'],
  drying: ['drying height', 'drying heights', 'height above chart datum'],
  outofpos: ['sounding out of position', 'out of position sounding', 'bracketed sounding', 'sounding in brackets'],
  bottom: ['seabed type', 'bottom type', 'nature of the seabed', 'nature of the bottom', 'seabed'],
  dangerline: ['danger line', 'dotted danger line', 'danger ring'],
  rock: ['dangerous underwater rock', 'dangerous rock', 'underwater rock', 'submerged rock'],
  awash: ['rock awash', 'awash', 'rock awash at chart datum'],
  covers: ['rock that covers and uncovers', 'rock that covers', 'covers and uncovers', 'drying rock', 'covering rock'],
  kelp: ['kelp', 'weed', 'kelp or weed', 'seaweed'],
  cable: ['submarine cable', 'cable', 'underwater cable'],
  flood: ['flood stream', 'flood current', 'flood tidal stream', 'flood'],
  ebb: ['ebb stream', 'ebb current', 'ebb tidal stream', 'ebb'],
  wreck: ['wreck showing', 'visible wreck', 'wreck above water'],
  dangerwreck: ['dangerous wreck', 'sunken wreck', 'submerged wreck'],
  light: ['light', 'lighthouse', 'lit aid'],
  islet: ['rock which does not cover', 'rock that does not cover', 'rock that never covers', 'islet', 'rock which never covers'],
}

/** Label a sheet of chart symbols (the handout's D5). */
export function labelSymbols(): Label {
  const syms = Object.keys(SYMBOL_INFO) as ChartSym[]
  const chosen = sample(syms, between(8, 11))
  const pins: LabelPin[] = chosen.map(s => ({ id: s, accept: [SYMBOL_INFO[s].name, ...SYMBOL_NAMES[s].filter(a => normalize(a) !== normalize(SYMBOL_INFO[s].name))], def: SYMBOL_INFO[s].meaning }))
  // wrong words come only from symbols not on the sheet, so no extra can be an answer in disguise
  const pool = syms.filter(s => !chosen.includes(s)).map(s => [SYMBOL_INFO[s].name, SYMBOL_INFO[s].meaning] as Entry)
  // an alias of a symbol that is on the sheet is never offered either (a wrong "wreck" for a dangerous wreck)
  return build('symbols', 'label:symbols', 'Name each numbered chart symbol.', pins, pool, 'Chart symbols are drawn the same way on every Canadian chart, so they are worth learning as pictures. The ones you missed are listed above with what they show.', Math.min(between(3, 4), pool.length))
}

const POINT_INFO: Record<string, { names: string[]; def: string }> = {
  'In irons': { names: ['In irons', 'in irons (no-go zone)', 'no-go zone', 'irons', 'head to wind', 'head to the wind'], def: 'Pointing straight into the wind: the sails flap and there is no drive. About 45° either side of the wind (roughly a quarter of the circle, 90° in all) is the no-go zone.' },
  'Close-hauled': { names: ['Close-hauled', 'close hauled', 'beating', 'on the wind'], def: 'As close to the wind as the boat will sail, with the sails pulled in hard.' },
  'Close reach': { names: ['Close reach'], def: 'Between close-hauled and a beam reach, with the sails eased a little.' },
  'Beam reach': { names: ['Beam reach'], def: 'The wind comes from straight abeam, at right angles to the boat.' },
  'Broad reach': { names: ['Broad reach'], def: 'The wind comes over the quarter, from behind the beam, with the sails well out.' },
  Running: { names: ['Running', 'run', 'downwind'], def: 'Sailing straight away from the wind, with the sails let right out.' },
}

/** Label five boats and one in the no-go zone, each on a point of sail (the handout's A4). */
export function labelPoints(whole = false): Label {
  const flip = coin()
  // boats alternate sides so neighbouring points of sail never crowd each other
  const plan: [name: string, tack: 'port' | 'starboard'][] = [
    ['Close-hauled', 'starboard'],
    ['Close reach', 'port'],
    ['Beam reach', 'starboard'],
    ['Broad reach', 'port'],
    ['Running', coin() ? 'starboard' : 'port'],
  ]
  const pins: LabelPin[] = [
    { id: 'In irons', accept: POINT_INFO['In irons'].names, def: POINT_INFO['In irons'].def, heading: 0 },
    ...plan.map(([name, tack]) => {
      const info = POINT_INFO[name]
      const t = flip ? (tack === 'port' ? 'starboard' : 'port') : tack
      return { id: name, accept: info.names, def: info.def, heading: headingFor(name as (typeof POINTS)[number], t) }
    }),
  ]
  const pool: Entry[] = [
    ['Tacking', 'Turning the bow through the wind to change tack.'],
    ['Gybing', 'Turning the stern through the wind to change tack.'],
    ['Heaving to', 'Parking the boat with the jib backed and the helm over.'],
  ]
  return build('points', 'label:points', 'Name the point of sail of each numbered boat. The wind blows from the top of the page.', someOf(pins, 4, 5, whole), pool, 'A boat can’t sail straight into the wind (the no-go zone, about 45° either side), so it zig-zags close-hauled. As the wind moves aft the sails are let out: close reach, beam reach, broad reach, then running. The ones you missed are listed above.', 3)
}

const term = (t: string) => SAIL_TERMS.find(e => e[0] === t)!

/** Label the wind relationships on one boat: its windward and leeward sides, heading, course over ground and leeway (Section I Part D). */
export function labelWind(whole = false): Label {
  const g = sceneGeometry()
  const along = (from: { x: number; y: number }, to: { x: number; y: number }, f: number) => ({ x: +(from.x + (to.x - from.x) * f).toFixed(1), y: +(from.y + (to.y - from.y) * f).toFixed(1) })
  const pins: LabelPin[] = [
    { id: 'windward', accept: ['Windward side', 'windward', 'weather side', 'upwind side'], def: 'The side nearest the wind.', ...g.windwardSide, dir: -1 },
    { id: 'leeward', accept: ['Leeward side', 'leeward', 'lee side', 'downwind side'], def: 'The side away from the wind.', ...g.leewardSide, dir: 1 },
    { id: 'heading', accept: ['Heading', 'intended course', 'course steered'], def: term('Heading')[1], ...along(g.bow, g.headingEnd, 0.85), dir: -1 },
    { id: 'cog', accept: ['Course over ground', ...SAIL_ALIASES['Course over ground'], 'actual track', 'actual course'], def: term('Course over ground')[1], ...along(g.bow, g.cogEnd, 0.8), dir: 1 },
    { id: 'leeway', accept: ['Leeway', 'leeway angle'], def: term('Leeway')[1], ...g.arcMid, dir: -1 },
  ]
  const pool: Entry[] = [term('Heading up'), term('Bearing away'), term('Lee of shore'), term('Close-hauled'), ...DIRS.filter(d => d[0] === 'Abeam' || d[0] === 'Ahead')]
  return build('wind', 'label:wind', 'Name each numbered part of this picture. The wind blows from the top (north); the boat is steering east.', someOf(pins, 3, 4, whole), pool, 'The side nearest the wind is the windward side, the far side the leeward side. Where the bow points is the heading; the track the boat actually makes, pushed downwind, is the course over ground, and the angle between them is leeway (Section I Part D). The ones you missed are listed above.', 3)
}

const BREAST = ['breast line', 'breast', 'brest line', 'brest', 'breast lines', 'brest lines']
const SPRING = ['spring line', 'spring', 'spring lines']
const dock = (id: string) => DOCK_LINES.find(l => l.id === id)!

/** Label the lines and a fender on the alongside docking picture (Part B, "Docking terms"). */
export function labelDock(whole = false): Label {
  const f = sample([120, 205, 296], 1)[0]
  const pins: LabelPin[] = [
    { id: 'breastbow', accept: ['Bow breast line', 'Bow breast', 'Bow brest line', ...BREAST], def: dock('breastbow').def, x: 80, y: 64, dir: -1 },
    { id: 'breaststern', accept: ['Stern breast line', 'Stern breast', 'Stern brest line', ...BREAST], def: dock('breaststern').def, x: 338, y: 64, dir: -1 },
    { id: 'forwardspring', accept: ['Forward spring line', 'Forward spring', ...SPRING], def: dock('forwardspring').def, x: 170, y: 46, dir: -1 },
    { id: 'aftspring', accept: ['Aft spring line', 'Aft spring', ...SPRING], def: dock('aftspring').def, x: 232, y: 46, dir: -1 },
    { id: 'fender', accept: ['Fender', 'Fenders'], def: FENDER_DEF, x: f, y: 66, dir: 1 },
  ]
  const pool: Entry[] = [
    ['Primary bow line', 'The bow-in line to the dock ahead on the finger side.'],
    ['Secondary bow line', 'The bow-in line to the dock ahead on the other side, left on the dock.'],
    ['Travelling stern line', 'A coiled stern line carried aboard.'],
    ['Cleat', 'A fitting a line is made fast to.'],
    ['Bumper board', 'A plank along the dock face.'],
  ]
  return build('dock', 'label:dock', 'Name each numbered line or fitting on the boat lying alongside the dock. (Bow is on the left.)', someOf(pins, 4, 4, whole), pool, 'Breast lines run roughly square (about 90°) to the boat and hold it in against the dock. Spring lines run at an angle and cross, stopping the boat moving forward and back along the dock. Fenders are inflated cushions between hull and dock. The ones you missed are listed above.', 3)
}

/**
 * Where the six positions sit around the top-view boat of the directions diagram (bow up, boat centred on 0,0,
 * hull from y = -96 to 96), and which way each pin hangs. Part A slide 9: ahead, forward, amidships, aft, astern,
 * abeam.
 */
export const DIRECTION_PINS: { id: string; accept: string[]; x: number; y: number; dir: 1 | -1 }[] = [
  { id: 'ahead', accept: ['Ahead', 'dead ahead'], x: 0, y: -172, dir: -1 },
  { id: 'forward', accept: ['Forward', 'forwards', 'forrard', 'for’ard'], x: 8, y: -58, dir: -1 },
  { id: 'amidships', accept: ['Amidships', 'midships', 'amidship'], x: -10, y: -2, dir: 1 },
  { id: 'aft', accept: ['Aft'], x: 10, y: 64, dir: 1 },
  { id: 'astern', accept: ['Astern', 'dead astern'], x: 0, y: 172, dir: 1 },
  { id: 'abeam', accept: ['Abeam', 'on the beam', 'abeam to starboard'], x: 140, y: 0, dir: -1 },
]

/** Label the six positions around the boat (Section I Part A slide 9). Always the same six; the numbering varies. */
export function labelDirections(whole = false): Label {
  const pins: LabelPin[] = DIRECTION_PINS.map(p => ({ ...p, def: DIRS.find(d => d[0] === p.accept[0])![1] }))
  const pool: Entry[] = [...SAIL_TERMS.filter(([t]) => ['Port', 'Starboard', 'Windward', 'Leeward'].includes(t)), ['Bow', 'The front (forward) part of the hull.'], ['Stern', 'The back (aft) part of the hull.']]
  return build('directions', 'label:directions', 'Name each numbered position relative to the boat (seen from above, bow at the top).', someOf(pins, 4, 5, whole), pool, 'In the water: ahead (in front), astern (behind) and abeam (out to the side at right angles). On board: forward (towards the bow), amidships (the middle, by the mast and shrouds) and aft (towards the stern). The ones you missed are listed above.', 3)
}

/** The fixed directions pins must never collide or leave their diagram (checked in tests, used by the diagram). */
export const directionPinsFit = () => DIRECTION_PINS.every((a, i) => fits(a, a.dir, DIRECTIONS_BOUNDS) && DIRECTION_PINS.slice(i + 1).every(b => !clash(a, b)))

/* ---------- sail close-ups (#123, #125) ---------- */

const SAIL_LABEL: Record<SailDiagramId, { prompt: string; explain: string; min: number; max: number }> = {
  sailplan: {
    prompt: 'Name each numbered part of the headsail picture. Three headsails are drawn on top of each other, as on the course’s diagram.',
    explain: 'The genoa (#1 or #2) is the biggest and overlaps the mainsail; the working jib (#3) is about 85% of the foretriangle or less; the storm jib (#4) is the smallest. On a fractional rig the forestay meets the mast below the top. The ones you missed are listed above.',
    min: 6,
    max: 7,
  },
  furler: {
    prompt: 'Name each numbered part of the roller-furling headsail. The circle is a slice through the foil.',
    explain: 'From the top: the jib halyard hoists the sail, the swivel lets it turn, the head shackle joins sail to swivel, the sail’s boltrope slides up the foil, its tack fixes to the drum, and the furling line turns the drum. The ones you missed are listed above.',
    min: 6,
    max: 8,
  },
  sheetlead: {
    prompt: 'Name each numbered part along the jib sheet’s path, from the clew of the jib (left) towards the cockpit (right).',
    explain: 'The sheet is shackled to the clew, runs aft through the fairlead (a block on a car that slides along a track), round the winch, and is made fast on the cleat. The ones you missed are listed above.',
    min: 4,
    max: 5,
  },
  sailparts: {
    prompt: 'Name each numbered part of the sails. The circle magnifies the head of the mainsail.',
    explain: 'Corners: head (top), tack (lower front), clew (lower back). Edges: luff (front, on its slides), leech (back, with the battens), foot (bottom). Cringles: the head cringle for the halyard, the Cunningham cringle above the tack, and a pair of reef cringles at luff and leech with the reef points between them. The mainsheet trims the main; the spinnaker flies ahead for downwind sailing. The ones you missed are listed above.',
    min: 8,
    max: 11,
  },
  reef: {
    prompt: 'Name each numbered part of the mainsail with its first jiffy (slab) reef tied in.',
    explain: 'The first reef’s luff and leech cringles (grommets) are pulled tight down to the boom, the luff one hooked at the gooseneck and the leech one hauled down by the reefing line; the reef points are tied loosely round the gathered sail. The second reef’s cringles and points wait higher up. The ones you missed are listed above.',
    min: 6,
    max: 8,
  },
}

const SAIL_POOL: Entry[] = [...BOAT_POOL, ...SAIL_PART_TERMS, ...FURLER_PARTS, ...SHEET_LEAD, ...Object.values(SAIL_DIAGRAMS).flatMap(d => d.parts.map(p => [p.name, p.def] as Entry))]

/** Label one of the sail close-ups. Area parts (the foretriangle) are taught in the explorer but have no single point for a pin. */
export function labelSailDiagram(id: SailDiagramId): Label {
  const spec = SAIL_LABEL[id]
  const parts = SAIL_DIAGRAMS[id].parts.filter(p => !p.area)
  const placed = choosePins(parts, between(spec.min, spec.max), diagramBounds(id))
  const pins: LabelPin[] = placed.map(p => ({ id: p.id, accept: [p.name, ...(p.aka ?? [])], def: p.def, x: p.x, y: p.y, dir: p.dir }))
  // never offer another part of this same picture as a wrong extra: it may be the answer to a pin not drawn this time
  const pool = SAIL_POOL.filter(([t]) => !SAIL_DIAGRAMS[id].parts.some(p => gradeText([p.name, ...(p.aka ?? [])], t)))
  return build(id, `label:${id}`, spec.prompt, pins, pool, spec.explain)
}

export const labelSailPlan = () => labelSailDiagram('sailplan')
export const labelFurler = () => labelSailDiagram('furler')
export const labelSheetLead = () => labelSailDiagram('sheetlead')
export const labelReef = () => labelSailDiagram('reef')
export const labelSailParts = () => labelSailDiagram('sailparts')

/* ---------- Section II: the required kit and the capacity plate (#155) ---------- */

/** Wrong words for the kit: real boat gear that is not on the required list (or not in the picture). */
const KIT_POOL: Entry[] = [
  ['VHF radio', 'A marine radio. Recommended, not required on a 6–9 m sailboat.'],
  ['EPIRB', 'A distress beacon that alerts rescuers by satellite. Not required on a 6–9 m sailboat.'],
  ['Life raft', 'An inflatable survival craft. Not required on a 6–9 m sailboat.'],
  ['First-aid kit', 'Recommended by Sail Canada, not a Transport Canada requirement.'],
  ['Safety harness', 'Clips you to the boat in rough weather or at night. Recommended, not required.'],
  ['Boat hook', 'A pole with a hook for picking up lines and moorings.'],
  ['Fender', 'A cushion between the hull and the dock.'],
]

/**
 * Name the ten numbered pictures of required gear (Section II deck, slide 6). Always all ten; the numbering varies.
 * Aliases follow the wording on the deck, the handout and the regulations.
 */
export function labelKit(whole = false): Label {
  const pins: LabelPin[] = NUMBERED_KIT.map(k => ({ id: k.id, accept: [k.name, ...k.aka], def: `6–9 m: ${k.small}.` }))
  return build('kit', 'label:kit', 'Name each numbered piece of required safety equipment for a 6–9 m sailboat.', someOf(pins, 5, 7, whole), KIT_POOL, 'The ten pictures of the course’s required kit: PFD or lifejacket for each person, a heaving line or lifebuoy, a reboarding device, an anchor or paddle, a bailer or manual bilge pump, a fire extinguisher, a watertight flashlight, flares, a sound-signalling device and navigation lights. The ones you missed are listed above.', between(3, 4))
}

/* ---------- flares, anchors and PFDs: the course's own drawings, one tile each (#343) ---------- */

/** Other spellings for each flare type, on top of its name (Section III Part B deck, slides 17 to 20). */
const FLARE_ALIASES: Record<string, string[]> = {
  A: ['Type A', 'Type A rocket parachute', 'Parachute flare', 'Parachute rocket'],
  B: ['Type B', 'Type B multi-star', 'Multi star', 'Multi-star rocket'],
  C: ['Type C', 'Handheld', 'Hand held', 'Type C hand-held', 'Hand-held flare'],
  D: ['Type D', 'Smoke flare', 'Orange smoke', 'Type D smoke', 'Smoke signal'],
}

const FLARE_POOL: Entry[] = [
  ['Signal mirror', 'Flashes sunlight at aircraft and boats. Not an approved flare.'],
  ['Dye marker', 'Colours the water round a person. Not an approved flare.'],
  ['Strobe light', 'A flashing light for a lifejacket. Not an approved flare.'],
  ['Orange flag', 'A daytime distress signal that needs no flare.'],
]

/** Name the approved flare types from their drawings, as the flares lesson teaches them. */
export function labelFlares(whole = false): Label {
  const pins: LabelPin[] = FLARE_SPECS.map(f => ({ id: f.type, accept: [f.name, ...FLARE_ALIASES[f.type]], def: `Type ${f.type}: ${f.height}, ${f.burn}. ${f.note}` }))
  return build('flares', 'label:flares', 'Name each numbered flare type.', someOf(pins, 3, 3, whole), FLARE_POOL, 'The four approved types: A rocket parachute (about 300 m, at least 40 s), B multi-star (about 100 m, 4 to 5 s), C hand-held (at the surface, at least 1 min) and D smoke (by day only, 3 min). The ones you missed are listed above.')
}

const ANCHOR_POOL: Entry[] = [
  ['Sea anchor', 'A drogue streamed from the bow to hold a boat head to the waves. It does not grip the bottom.'],
  ['Mooring ball', 'A buoy on a permanent mooring, not an anchor you carry.'],
  ['Windlass', 'A winch that raises the anchor and chain. It is not the anchor itself.'],
  ['Anchor buoy', 'A float on a trip line, marking where the anchor lies.'],
]

/** Name the anchor types from their drawings (Section VII Part B, slides 5 to 9). */
export function labelAnchors(whole = false): Label {
  const pins: LabelPin[] = ANCHOR_TYPES.map(a => ({ id: a.id, accept: [a.name, ...a.accept], def: a.desc }))
  return build('anchors', 'label:anchors', 'Name the type of each numbered anchor.', someOf(pins, 4, 5, whole), ANCHOR_POOL, 'The six types: fluke (Danforth), plough (CQR, Delta), claw (Bruce), kedge (Fisherman), grapnel and mushroom. The ones you missed are listed above.')
}

const PFD_NAMES: Record<string, string[]> = {
  lifejacket: ['Lifejacket', 'Life jacket', 'Keyhole lifejacket', 'Offshore lifejacket'],
  pfd: ['PFD', 'Personal flotation device', 'Vest PFD', 'Flotation vest', 'Standard PFD'],
  inflatable: ['Inflatable PFD', 'Inflatable', 'Inflatable lifejacket', 'Inflatable life jacket', 'Inflatable vest'],
}

const PFD_POOL: Entry[] = [
  ['Immersion suit', 'A full-body insulated suit for cold water. Not a PFD.'],
  ['Safety harness', 'Clips you to the boat. It does not keep you afloat.'],
  ['Lifebuoy', 'A ring thrown to a person in the water, not worn.'],
  ['Wetsuit', 'Insulates against cold water but is not approved flotation.'],
]

/** Name the three kinds of wearable flotation from the gear lesson's drawings. */
export function labelPfds(whole = false): Label {
  const pins: LabelPin[] = PFD_KINDS.map(k => ({ id: k.id, accept: PFD_NAMES[k.id], def: `${k.turns}. ${k.points[0]}.` }))
  return build('pfds', 'label:pfds', 'Name each numbered kind of wearable flotation.', someOf(pins, 3, 3, whole), PFD_POOL, 'A lifejacket turns most wearers face-up; a PFD is cut for comfort and does not; an inflatable PFD floats you only once inflated. Any of them meets the requirement if it is approved, the right size and in good condition (inflatables: 16 or older, and worn where the label requires).')
}

const PLATE_POOL: Entry[] = [
  ['Pleasure craft licence number', 'Shown on both sides of the bow in block characters at least 7.5 cm high.'],
  ['Fuel tank capacity', 'How much fuel the tank holds.'],
  ['Waterline length', 'The length of the hull where it sits in the water.'],
  ['Displacement', 'The weight of water the boat pushes aside: its own weight.'],
  ['Ballast', 'Weight low in the keel that keeps a sailboat upright.'],
]

/** Name the fields of a capacity plate and compliance notice, and the hull serial number beside them (standard item 20). */
export function labelPlate(whole = false): Label {
  const pins: LabelPin[] = PLATE_PARTS.map(p => ({ id: p.id, accept: [p.name, ...p.aka], def: p.def, x: p.x, y: p.y, dir: p.dir }))
  return build('plate', 'label:plate', 'Name each numbered part of this boat’s label, and the number moulded into the transom below it.', someOf(pins, 4, 5, whole), PLATE_POOL, 'The capacity plate gives the builder’s recommended safe limits: the maximum number of persons, the recommended gross load capacity (people, engine, fuel and gear together) and the recommended safe limit of engine power. Under them, the compliance notice declares the boat met Canada’s construction standards when built. The hull serial number is separate, on the transom. The ones you missed are listed above.', between(3, 4))
}

const NOTICE_POOL: Entry[] = [
  ['Pleasure craft licence number', 'Shown on both sides of the bow; it is on the licence, not the builder’s label.'],
  ['Maximum number of persons', 'On the capacity plate of a boat up to 6 m, not on a stand-alone notice.'],
  ['Hull serial number', 'Moulded into the transom, not printed on the label. It starts with the same builder’s code.'],
  ['Fuel tank capacity', 'How much fuel the tank holds. Not on the label.'],
  ['Owner’s name', 'On the licence or registration, never on the builder’s label.'],
]

/**
 * Name the five items on a stand-alone compliance notice, the course's "conformity label" (Section IV Part A deck,
 * slides 14–15 and quiz Q1). The deck's five are the exam answer; today's list (SVR s. 802) is in the explanation.
 */
export function labelNotice(whole = false): Label {
  const pins: LabelPin[] = NOTICE_PARTS.map(p => ({ id: p.id, accept: [p.name, ...p.aka], def: p.def, x: p.x, y: p.y, dir: p.dir }))
  return build('notice', 'label:notice', 'This 9 m sailboat carries a compliance notice on its own (your course calls it a conformity label). Name each numbered item of information on it.', someOf(pins, 3, 4, whole), NOTICE_POOL, 'Your course’s five items on a conformity label: the name of the manufacturer, the manufacturer’s identification code (MIC), the model, the label number and the statement of compliance. The MIC is also the three characters after CA- in the hull serial number. Today’s Small Vessel Regulations (s. 802) call it a compliance notice: the model, the builder’s or importer’s name and MIC, the compliance statement and the design limitations (plus the capacity details on boats 6 m or less); a label number is no longer required. The ones you missed are listed above.')
}

/** The four navigation lights of a power-driven vessel, by arc (Section III Part B deck, slide 32). */
export const LIGHT_LABEL_NAMES: Record<(typeof LIGHT_LABEL_PINS)[number]['id'], { accept: string[]; def: string }> = {
  port: { accept: ['Port sidelight', 'port side light', 'port light', 'port sidelight (red)', 'red sidelight', 'red side light', 'port navigation light'], def: 'Red, 112.5°, from dead ahead to 22.5° abaft the port beam.' },
  starboard: { accept: ['Starboard sidelight', 'starboard side light', 'starboard light', 'starboard sidelight (green)', 'green sidelight', 'green side light', 'starboard navigation light'], def: 'Green, 112.5°, from dead ahead to 22.5° abaft the starboard beam.' },
  stern: { accept: ['Sternlight', 'stern light', 'white sternlight', 'white stern light', 'stern lamp'], def: 'White, 135°, shining aft.' },
  masthead: { accept: ['Masthead light', 'mast head light', 'masthead', 'steaming light', 'white masthead light', 'masthead (steaming) light'], def: 'White, 225°, shining forward: power-driven vessels only.' },
}

const LIGHTS_POOL: Entry[] = [
  ['Anchor light', 'White, all round (360°), shown at anchor.'],
  ['Tricolour', 'Red, green and white sectors in one masthead lantern; sailing vessels under 20 m, under sail only.'],
  ['All-round red over green', 'Optional sailing lights at the masthead, with the sidelights and sternlight.'],
  ['Spreader light', 'A deck floodlight on the spreaders. Not a navigation light.'],
  ['Flashlight', 'What a small boat under oars or sail may show instead of fixed lights.'],
]

/** Name the four arcs of a power-driven vessel’s lights, seen from above. */
export function labelLights(whole = false): Label {
  const pins: LabelPin[] = LIGHT_LABEL_PINS.map(p => ({ id: p.id, accept: LIGHT_LABEL_NAMES[p.id].accept, def: LIGHT_LABEL_NAMES[p.id].def, x: p.x, y: p.y, dir: p.dir }))
  return build('lights', 'label:lights', 'This power-driven vessel is seen from above. Name the light that shines over each numbered arc.', someOf(pins, 3, 3, whole), LIGHTS_POOL, 'Port sidelight (red, 112.5°), starboard sidelight (green, 112.5°), sternlight (white, 135°) and masthead light (white, 225°, forward). Sidelights and sternlight make the full circle; the masthead light covers the same arc as both sidelights together.', 3)
}

/* ---------- Section III Part A: the heat-loss areas on the body figure (#176) ---------- */

/** How the body figure's units map into the stage: it is drawn 440 high (420 units), centred across. */
export const BODY_SCALE = (BODY_BOUNDS.y1 - BODY_TOP) / 420
export const bodyToStage = (x: number, y: number) => ({ x: Math.round((BODY_BOUNDS.x1 - 240 * BODY_SCALE) / 2 + x * BODY_SCALE), y: Math.round(BODY_TOP + y * BODY_SCALE) })

/** Six areas, each pinned at a fixed spot on the figure: the three main heat-loss areas, the core, and the limbs. */
const BODY_PINS: { id: BodyRegion; at: [number, number]; dir: 1 | -1; accept: string[] }[] = [
  { id: 'head', at: [120, 40], dir: -1, accept: ['Head', 'head and neck', 'neck', 'the head'] },
  { id: 'armpits', at: [151, 126], dir: -1, accept: ['Armpits and sides of chest', 'armpits', 'armpit', 'underarms', 'underarm', 'sides of chest', 'sides of the chest', 'armpits and sides of the chest', 'side of chest'] },
  { id: 'chest', at: [120, 150], dir: 1, accept: ['Chest', 'centre of the chest', 'center of the chest', 'core', 'torso', 'heart'] },
  { id: 'groin', at: [120, 238], dir: 1, accept: ['Groin', 'groin area', 'crotch'] },
  { id: 'arms', at: [56, 228], dir: -1, accept: ['Arms and hands', 'arms', 'arm', 'hands', 'forearm', 'forearms', 'lower arm'] },
  { id: 'legs', at: [97, 372], dir: -1, accept: ['Legs and feet', 'legs', 'leg', 'feet', 'lower leg', 'lower legs', 'shins'] },
]

const BODY_POOL: Entry[] = [
  ['Back', 'The back of the torso.'],
  ['Shoulders', 'Where the arms join the torso.'],
  ['Stomach', 'The belly, below the chest.'],
  ['Knees', 'The joints in the middle of the legs.'],
  ['Wrists', 'Where the hands join the arms.'],
]

/** Where the body pins sit on the label stage. */
export const bodyPinsPlaced = () => BODY_PINS.map(p => ({ id: p.id, ...bodyToStage(...p.at), dir: p.dir }))

/** Name the six numbered areas of the body: the heat-loss areas, the core and the limbs (Section III Part A slide 7). */
export function labelBody(whole = false): Label {
  const pins: LabelPin[] = BODY_PINS.map(p => ({ id: p.id, accept: p.accept, def: region(p.id).explore, ...bodyToStage(...p.at), dir: p.dir }))
  return build('body', 'label:body', 'Name each numbered area of the body. Three of them are the main areas of heat loss in your course materials.', someOf(pins, 4, 5, whole), BODY_POOL, 'The main areas of heat loss: the groin and the armpits and sides of the chest (the handout’s exam answer), and the head (your Section III slides). The chest is the core you protect and rewarm; the arms and legs cool first but are never where you put heat. The ones you missed are listed above.', 3)
}

/* ---------- Section V: the cloud atlas (#212) ---------- */

/** Sky words that are not on the course's cloud chart: wrong extras for the word bank when the cloud names run out. */
const SKY_POOL: Entry[] = [
  ...CLOUDS.map(c => [c.name, c.def] as Entry),
  ['Fog', 'Cloud lying on the surface of the water or land.'],
  ['Haze', 'Fine dust or smoke in dry air that dulls the view.'],
  ['Contrail', 'A thin line of ice cloud left behind a high aircraft.'],
  ['Lenticular cloud', 'A smooth, lens-shaped cloud that sits over hills in strong wind.'],
  ['Scud', 'Low, ragged scraps of cloud racing under rain clouds.'],
]

/** Name the numbered clouds on the course's cloud chart (Section V deck, slide 11). */
export function labelSky(): Label {
  const candidates = CLOUDS.map(c => ({ ...c, ...SKY_LAYOUT[c.id].pin }))
  const placed = choosePins(candidates, between(5, 7), SKY_BOUNDS)
  const pins: LabelPin[] = placed.map(c => ({ id: c.id, accept: [c.name, ...c.aka], def: c.def, x: c.x, y: c.y, dir: c.dir }))
  return build('sky', 'label:sky', 'The clouds are drawn at their heights, with lines at about 2000 m (6500 ft) and 7000 m (23 000 ft). Name each numbered cloud.', pins, SKY_POOL, 'High clouds (above about 7000 m) start with cirro-: cirrus wisps, the cirrostratus veil that makes a halo, and the cirrocumulus mackerel sky. Middle clouds start with alto-: altocumulus puffs and the altostratus sheet that leaves the sun dim. Low clouds: stratus, stratocumulus, and nimbostratus with its steady rain. Clouds with vertical development: cumulus, towering cumulus congestus, and the cumulonimbus with its anvil and showers. The ones you missed are listed above.', 3)
}
