/**
 * "Build your boat's kit" (#156): the Transport Canada safety equipment one particular sailboat must carry, from the
 * handout's 6–9 m and 9–12 m checklists and the Section II deck (slides 6–7, 16–17), with the Small Vessel
 * Regulations' flare reduction (s. 213(3)) that the handout leaves out. Pure, so it can be unit-tested and reused.
 */

export interface Boat {
  /** hull length in metres, over 6 and up to 12 */
  length: number
  /** people aboard (one PFD each) */
  people: number
  /** an engine of any kind (the boat is then power-driven when using it) */
  engine: boolean
  /** a fuel-burning cooking, heating or refrigerating appliance */
  stove: boolean
  /** height you'd climb from the water to the deck is over 0.5 m */
  highFreeboard: boolean
  /** out between sunset and sunrise, or in reduced visibility */
  night: boolean
  /** 8 m or less only: within sight of navigation marks (the handout says lights) */
  inSightOfMarks: boolean
  /** a river, canal or lake where it can never be more than 1 nm from shore */
  nearShore: boolean
  /** sealed watertight compartments not readily accessible, or can't hold enough water to capsize */
  sealed: boolean
  /** two-way radio, 406 MHz EPIRB, or a 406 MHz PLB worn by the operator */
  radio: boolean
  /** too small to fit or use a radar reflector, away from radar, or light traffic by day in good conditions */
  radarExempt: boolean
}

export type Status = 'required' | 'not' | 'reduced'

export interface KitLine {
  id: string
  /** what to carry, with its count or size for this boat */
  item: string
  status: Status
  /** one line on why, citing the rule */
  reason: string
  /** how many, where it is a count */
  count?: number
  /** names a student might type for it */
  aka: string[]
}

export const DEFAULT_BOAT: Boat = { length: 8, people: 4, engine: true, stove: false, highFreeboard: true, night: false, inSightOfMarks: false, nearShore: false, sealed: false, radio: false, radarExempt: false }

/** 6–9 m covers boats over 6 m up to and including 9 m; above that, the 9–12 m list. */
export const isLarge = (b: Pick<Boat, 'length'>) => b.length > 9

export function requiredKit(b: Boat): KitLine[] {
  const large = isLarge(b)
  const band = large ? '9–12 m' : '6–9 m'
  const out: KitLine[] = []
  const add = (l: KitLine) => out.push(l)

  add({ id: 'pfd', item: `${b.people} PFD${b.people === 1 ? '' : 's'} or lifejackets, one of the right size for each person`, count: b.people, status: 'required', reason: 'Every boat: one approved PFD or lifejacket per person aboard.', aka: ['pfd', 'pfds', 'lifejacket', 'lifejackets', 'life jacket', 'personal flotation device'] })

  if (large) {
    add({ id: 'heaving', item: 'Buoyant heaving line, at least 15 m', status: 'required', reason: 'Over 9 m you need both the heaving line and the lifebuoy.', aka: ['heaving line', 'throw line', 'throwing line', 'buoyant heaving line'] })
    add({ id: 'lifebuoy', item: 'Lifebuoy attached to a 15 m buoyant line', status: 'required', reason: 'Over 9 m you need both the heaving line and the lifebuoy.', aka: ['lifebuoy', 'life buoy', 'life ring', 'ring buoy', 'lifering'] })
  } else {
    add({ id: 'heaving', item: '15 m buoyant heaving line, or a lifebuoy on a 15 m buoyant line', status: 'required', reason: 'Up to 9 m, either one is enough.', aka: ['heaving line', 'throw line', 'throwing line', 'buoyant heaving line', 'lifebuoy', 'life buoy', 'life ring', 'ring buoy'] })
  }

  add(b.highFreeboard ? { id: 'reboard', item: 'Reboarding device', status: 'required', reason: 'The freeboard is over 0.5 m, too high to climb back aboard unaided.', aka: ['reboarding device', 're-boarding device', 'boarding ladder', 'ladder', 'swim ladder'] } : { id: 'reboard', item: 'Reboarding device', status: 'not', reason: 'Only needed when the freeboard is over 0.5 m.', aka: ['reboarding device', 're-boarding device', 'boarding ladder', 'ladder', 'swim ladder'] })

  add(large ? { id: 'anchor', item: 'Anchor with at least 30 m of rode', status: 'required', reason: 'Over 9 m: 30 m of cable, rope or chain, and a paddle is no substitute.', aka: ['anchor', 'anchor and rode', 'rode'] } : { id: 'anchor', item: 'Manual propelling device, or an anchor with at least 15 m of rode', status: 'required', reason: 'Up to 9 m, a paddle or an anchor with 15 m of rode.', aka: ['anchor', 'anchor and rode', 'paddle', 'oar', 'oars', 'manual propelling device', 'rode'] })

  const bailerAka = ['bailer', 'bucket', 'bailing bucket', 'bilge pump', 'manual bilge pump', 'hand pump', 'pump']
  if (large) add({ id: 'bailer', item: 'Manual bilge pump (or bilge-pumping arrangements)', status: 'required', reason: 'Over 9 m it must be a pump; the course list’s bailer exemption is for boats up to 9 m.', aka: bailerAka })
  else add(b.sealed ? { id: 'bailer', item: 'Bailer or manual bilge pump', status: 'not', reason: 'Not needed: sealed watertight compartments, or it can’t hold enough water to capsize (deck slide 7, note 1).', aka: bailerAka } : { id: 'bailer', item: 'Bailer or manual bilge pump', status: 'required', reason: 'Required unless the boat can’t hold enough water to capsize or has sealed watertight compartments.', aka: bailerAka })

  add({ id: 'flashlight', item: 'Watertight flashlight', status: 'required', reason: 'Every boat this size; if the electrics fail it may be your only signal at night.', aka: ['flashlight', 'watertight flashlight', 'waterproof flashlight', 'torch'] })

  const full = large ? 12 : 6
  const smoke = large ? 6 : 2
  const flareAka = ['flares', 'flare', 'distress flares', 'pyrotechnics', 'pyrotechnic distress signals']
  if (b.nearShore) add({ id: 'flares', item: 'Flares', status: 'not', reason: 'Not required on a river, canal or lake where you can never be more than 1 nm from shore.', aka: flareAka })
  else if (b.radio) add({ id: 'flares', item: `${full / 2} flares of Type A, B, C or D (instead of ${full})`, count: full / 2, status: 'reduced', reason: 'A two-way radio, 406 MHz EPIRB or worn PLB lets a boat over 6 m carry up to half as many (SVR s. 213(3); not on the handout).', aka: flareAka })
  else add({ id: 'flares', item: `${full} flares of Type A, B, C or D (no more than ${smoke} smoke), within 4 years of manufacture`, count: full, status: 'required', reason: `The ${band} list, wherever you could be more than 1 nm from shore: on any ocean, or a big lake or river.`, aka: flareAka })

  add({ id: 'sound', item: 'Sound-signalling device', status: 'required', reason: 'Every boat: a whistle or horn to signal in fog and to warn others.', aka: ['sound signalling device', 'sound signaling device', 'sound-signalling device', 'horn', 'air horn', 'whistle', 'sound signal'] })

  const lightsAka = ['navigation lights', 'nav lights', 'running lights', 'lights']
  if (large) add({ id: 'navlights', item: 'Navigation lights', status: 'required', reason: 'Over 9 m they are on the list with no condition.', aka: lightsAka })
  else add(b.night ? { id: 'navlights', item: 'Navigation lights', status: 'required', reason: 'You’ll be out between sunset and sunrise or in reduced visibility.', aka: lightsAka } : { id: 'navlights', item: 'Navigation lights', status: 'not', reason: 'Up to 9 m, only needed after sunset, before sunrise or in reduced visibility.', aka: lightsAka })

  const compassAka = ['compass', 'magnetic compass']
  if (b.length <= 8 && b.inSightOfMarks) add({ id: 'compass', item: 'Magnetic compass', status: 'not', reason: '8 m or less, within sight of navigation marks (the handout says “navigation lights”).', aka: compassAka })
  else add({ id: 'compass', item: 'Magnetic compass', status: 'required', reason: b.length <= 8 ? 'Only skipped within sight of navigation marks (the handout: navigation lights).' : 'Over 8 m there is no exemption.', aka: compassAka })

  add(b.radarExempt ? { id: 'radar', item: 'Radar reflector', status: 'not', reason: 'Too small to fit or use one, away from radar, or light traffic by day in good conditions.', aka: ['radar reflector'] } : { id: 'radar', item: 'Radar reflector', status: 'required', reason: 'For boats under 20 m or mostly non-metallic, unless one of the exceptions applies.', aka: ['radar reflector'] })

  const rating = large ? '10BC' : '5BC'
  const n = (b.engine ? 1 : 0) + (b.stove ? 1 : 0)
  const why = [b.engine && 'one for the engine', b.stove && 'one for the fuel-burning stove, heater or fridge'].filter(Boolean).join(' and ')
  const extAka = ['fire extinguisher', 'fire extinguishers', 'extinguisher', 'extinguishers', `${rating} extinguisher`, `${rating} fire extinguisher`]
  add(n ? { id: 'extinguisher', item: `${n === 2 ? 'Two' : 'One'} ${rating} fire extinguisher${n === 2 ? 's' : ''}`, count: n, status: 'required', reason: `${why.charAt(0).toUpperCase() + why.slice(1)} (${rating} on the ${band} list).`, aka: extAka } : { id: 'extinguisher', item: `${rating} fire extinguisher`, status: 'not', reason: 'Only required with a motor or a fuel-burning appliance aboard.', aka: extAka })

  return out
}

/** Which required lines a typed answer names, if any (case and punctuation insensitive). */
export function matchKit(lines: KitLine[], typed: string): KitLine | undefined {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/s$/, '')
  const t = norm(typed)
  if (!t) return undefined
  return lines.find(l => l.status !== 'not' && l.aka.some(a => norm(a) === t))
}
