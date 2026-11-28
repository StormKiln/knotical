import type { Label, LabelPin } from './types'
import { normalize } from './grade'
import { pickDistractors } from './helpers'
import { PARTS, MORE_TERMS, type Part } from '../content/parts'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import type { ChartSym } from '../visuals/spec'
import { BOAT_BOUNDS, choosePins } from '../visuals/labelPins'
import { POINTS, headingFor } from '../visuals/sailing'
import { between, coin, sample, shuffle } from '../lib/random'
import { sceneGeometry } from '../visuals/windGeometry'
import { DIRS, SAIL_ALIASES, SAIL_TERMS } from '../content/terms'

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
  telltales: ['telltale', 'tell tales', 'tell-tales'],
  hanks: ['hank'],
  battens: ['batten'],
  shrouds: ['shroud'],
  genoa: ['genny', 'jenny', 'genoa jib'],
  companionway: ['companion way'],
  chainplate: ['chain plate'],
  turnbuckle: ['rigging screw', 'bottlescrew', 'bottle screw'],
  toppinglift: ['topping-lift'],
  pulpit: ['bow pulpit'],
  pushpit: ['stern pulpit'],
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
export function labelPoints(): Label {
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
  return build('points', 'label:points', 'Name the point of sail of each numbered boat. The wind blows from the top of the page.', pins, pool, 'A boat can’t sail straight into the wind (the no-go zone, about 45° either side), so it zig-zags close-hauled. As the wind moves aft the sails are let out: close reach, beam reach, broad reach, then running. The ones you missed are listed above.', 3)
}

const term = (t: string) => SAIL_TERMS.find(e => e[0] === t)!

/** Label the wind relationships on one boat: its windward and leeward sides, heading, course over ground and leeway (Section I Part D). */
export function labelWind(): Label {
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
  return build('wind', 'label:wind', 'Name each numbered part of this picture. The wind blows from the top (north); the boat is steering east.', pins, pool, 'The side nearest the wind is the windward side, the far side the leeward side. Where the bow points is the heading; the track the boat actually makes, pushed downwind, is the course over ground, and the angle between them is leeway (Section I Part D). The ones you missed are listed above.', 3)
}
