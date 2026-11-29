import { SECTION_META } from '../content/meta'
import { PARTS, MORE_TERMS } from '../content/parts'
import { SAIL_PART_LESSON, SAIL_PART_TERMS, SAIL_SELECTION_TERMS, partLesson } from '../content/sails'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from '../content/buoys'
import * as T from '../content/terms'
import { EMERGENCIES, followUp } from '../content/seamanship'
import { EXTRA_CARDS } from '../content/lessonCards'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import { describe as describeLight, LIGHT_EXAMPLES, parseCharacter } from '../visuals/lightRhythm'
import { DOCK_LINES } from '../visuals/DockLines'
import { KNOTS } from '../content/knots'
import { KNOT_DRAWINGS, type KnotId } from '../visuals/knotShapes'
import type { BuoyKind, ChartSym, LightVessel, VisualSpec } from '../visuals/spec'
import type { KitId } from '../visuals/SafetyKit'
import { cardId } from '../quiz/itemId'
import { CLOUDS } from '../content/clouds'
import { shuffle } from '../lib/random'
import { patternOf, SIGNALS } from '../lib/horn'
import { headingFor } from '../visuals/sailing'
import { SITUATION_SCENARIOS as ROW } from '../visuals/rightOfWay'

/**
 * Flashcard decks, built from the data the lessons already render (content/terms.ts, parts, buoys, chart symbols,
 * dock lines, knots). Nothing here is written twice: change a wording in the data and the lesson and the card both change.
 */

/** A picture that goes with a card: a marked spot on the boat diagram, or any existing visual. */
export type CardPicture = { type: 'part'; id: string } | { type: 'visual'; spec: VisualSpec }

export interface Card {
  /** history id, `<section>:card:<hash of the term>` */
  id: string
  sec: string
  lesson?: string
  term: string
  meaning: string
  /** a second line on the back: the follow-up to a first action, how to pass a buoy */
  more?: string
  picture?: CardPicture
  /** show the picture on the answer side only (the abbreviation is the question, the lamp the answer's picture) */
  pictureSide?: 'back'
  /** what to ask when the picture is the whole front ("Which buoy is this?") */
  ask?: string
  /** what the two sides are called ("Emergency" / "First action"); default "Term" / "Meaning" */
  termLabel?: string
  meaningLabel?: string
}

type Pair = readonly [string, string]
interface Opts {
  lesson?: string
  termLabel?: string
  meaningLabel?: string
}

const pairs = (sec: string, rows: readonly Pair[], o: Opts = {}): Card[] => rows.map(([term, meaning]) => ({ id: cardId(sec, term), sec, term, meaning, ...o }))

/** The light each abbreviation card's lamp blinks (the card's terms are those of terms.ts LIGHT_CHARACTERS). */
const LAMP_FOR: Record<string, string> = {
  F: 'F R',
  Fl: 'Fl G 4s',
  'Fl(3) or GpFl(3)': 'Fl(3) R 10s',
  'Fl(2+1)': 'Fl(2+1) G 10s',
  'LFl, Mo(A)': 'LFl W 10s',
  'Q (and VQ)': 'Q W',
  'Q(3)': 'Q(3) W 10s',
  'IQ or Int Qk Fl': 'IQ G',
  'Oc or Occ': 'Oc R 4s',
  'Oc(2) or GpOcc(2)': 'Oc(2) G 8s',
  'Oc(2+3)': 'Oc(2+3) W 15s',
  'Iso or E Int': 'Iso W 4s',
  'R, G, W, Y': 'Fl R 4s',
  '4s': 'Fl G 4s',
}

/** Ranges (#238): one picture card on the line, one off it. */
const RANGE_CARDS: Card[] = [
  {
    id: cardId('buoys', 'On the range'),
    sec: 'buoys',
    lesson: 'ranges',
    term: 'On the range',
    meaning: 'The rear (higher, farther) mark sits directly above the front one: you are on the leading line. Hold your course.',
    picture: { type: 'visual', spec: { type: 'range', offset: 0 } },
    ask: 'Where are you, and what do you do?',
    termLabel: 'Range',
  },
  {
    id: cardId('buoys', 'Left of the range: steer right'),
    sec: 'buoys',
    lesson: 'ranges',
    term: 'Left of the range: steer right',
    meaning: 'The rear mark appears left of the front one, towards your side of the line, so you are left of it. Steer right, towards the front mark, until they line up.',
    picture: { type: 'visual', spec: { type: 'range', offset: -30 } },
    ask: 'Where are you, and what do you do?',
    termLabel: 'Range',
  },
]

const SOURCES: Record<string, () => Card[]> = {
  parts: () => {
    const onDiagram: Card[] = PARTS.map(p => {
      const term = p.name.replace(' (corner)', '')
      return { id: cardId('parts', term), sec: 'parts', lesson: 'explore', term, meaning: p.def, picture: { type: 'part', id: p.id }, ask: 'Which part of the boat is marked?', termLabel: 'Part' }
    })
    const sails = SAIL_PART_TERMS.map(([term, meaning]): Card => ({ id: cardId('parts', term), sec: 'parts', lesson: SAIL_PART_LESSON[term], term, meaning, termLabel: 'Sail term' }))
    return [...onDiagram, ...pairs('parts', MORE_TERMS, { termLabel: 'Part' }).map(c => ({ ...c, lesson: partLesson(c.term) })), ...sails]
  },
  sailing: () => [
    ...pairs('sailing', T.DIRS, { lesson: 'directions', termLabel: 'Direction' }),
    ...pairs('sailing', T.SAIL_TERMS, { termLabel: 'Sailing term' }).map(c => ({ ...c, lesson: T.SAIL_LESSON[c.term] ?? 'circle' })),
    ...pairs('sailing', T.BY_THE_LEE, { lesson: 'bythelee', termLabel: 'Sailing by the lee' }),
  ],
  gear: () => [
    ...pairs('gear', T.REQUIRED_GEAR, { lesson: 'tc', termLabel: 'Required item', meaningLabel: 'What and when' }),
    ...pairs('gear', T.RECOMMENDED_GEAR, { lesson: 'recommended', termLabel: 'Recommended item', meaningLabel: 'Why' }),
    ...pairs('gear', T.PFD_CARE, { lesson: 'pfd', termLabel: 'PFD care' }),
  ],
  cold: () => [
    ...pairs('cold', T.COLD_SHOCK, { lesson: 'shock', termLabel: 'Cold-water shock' }),
    ...pairs('cold', T.COLD_SURVIVAL, { lesson: 'shock', termLabel: 'In cold water' }),
    ...pairs('cold', T.HYPOTHERMIA, { lesson: 'hypothermia', termLabel: 'Hypothermia' }),
    ...pairs('cold', T.CO_POISONING, { lesson: 'co', termLabel: 'Carbon monoxide' }),
  ],
  hazards: () => [
    ...pairs('hazards', T.FIRE_SOURCES, { lesson: 'fire', termLabel: 'Fire or explosion source' }),
    ...pairs('hazards', T.REFUEL_STEPS, { lesson: 'refuel', termLabel: 'Step', meaningLabel: 'What you do' }),
    ...pairs('hazards', T.LOCAL_HAZARDS, { lesson: 'local', termLabel: 'Local hazard' }),
    ...pairs('hazards', T.DIVE_FLAGS, { lesson: 'local', termLabel: 'Diving flag', meaningLabel: 'What it means' }),
  ],
  distress: () => [...pairs('distress', T.SAFE_RULES, { lesson: 'rules', termLabel: 'Rule for keeping safe' }), ...pairs('distress', T.FLARE_TYPES, { lesson: 'flares', termLabel: 'Flare' })],
  lights: () => [...pairs('lights', T.LIGHT_TERMS, { lesson: 'arcs', termLabel: 'Light' }), ...pairs('lights', T.READING_LIGHTS, { lesson: 'reading', termLabel: 'You see', meaningLabel: 'It means' })],
  rules: () => [
    ...pairs('rules', T.RULE_TERMS, { lesson: 'conduct', termLabel: 'Rule' }),
    ...pairs('rules', T.GIVE_WAY, { lesson: 'giveway', termLabel: 'Situation', meaningLabel: 'Who does what' }),
    // one card per sound signal: the blasts on the front with a Play button (CardHorn), what it means and its Rule on the back (#382)
    ...SIGNALS.map(
      (s): Card => ({
        id: cardId('rules', `Sound signal: ${s.name}`),
        sec: 'rules',
        lesson: 'sound',
        term: s.name,
        meaning: s.when,
        more: `${s.rule}.`,
        picture: { type: 'visual', spec: { type: 'horn', pattern: patternOf(s) } },
        ask: 'Which signal is this, and when is it sounded?',
        termLabel: 'Sound signal',
        meaningLabel: 'When it is used',
      }),
    ),
  ],
  regs: () => [
    ...pairs('regs', T.VESSEL_TERMS, { lesson: 'definitions' }).map(c => ({ ...c, termLabel: VESSEL_TYPES.includes(c.term) ? 'Vessel type' : 'Boat label' })),
    ...pairs('regs', T.REG_TERMS, { lesson: 'registration', termLabel: 'Licence or registration' }),
    ...pairs('regs', T.ACTS, { lesson: 'acts', termLabel: 'Act or regulation' }), ...pairs('regs', T.SPEED_TERMS, { lesson: 'speed', termLabel: 'Restriction' })],
  weather: () => [
    ...pairs('weather', T.WIND_WORDS, { lesson: 'wind', termLabel: 'Forecast words' }),
    ...pairs('weather', SAIL_SELECTION_TERMS, { lesson: 'wind', termLabel: 'True wind', meaningLabel: 'Sails' }),
    // each cloud card shows its close-up from the cloud atlas (#212)
    ...CLOUDS.map((c): Card => ({ id: cardId('weather', c.name), sec: 'weather', lesson: 'clouds', term: c.name, meaning: c.def, picture: { type: 'visual', spec: { type: 'cloud', cloud: c.id } }, ask: 'Which cloud is this?', termLabel: 'Cloud' })),
    // the hazard table's rows (its fog row points to the fog lesson, whose Fog card has the same history id): how you identify it and its warning time, then a second card for what to do
    ...T.WEATHER_HAZARDS.filter(h => h.hazard !== 'Fog').flatMap((h): Card[] => {
      const lesson = STORM_HAZARDS.includes(h.hazard) ? 'thunderstorms' : 'local'
      return [
        { id: cardId('weather', h.hazard), sec: 'weather', lesson, term: h.hazard, meaning: h.signs, more: `Warning time: ${h.warning}.`, termLabel: 'Local hazard', meaningLabel: 'Identified by' },
        { id: cardId('weather', `${h.hazard}: what to do`), sec: 'weather', lesson, term: `${h.hazard}: what to do`, meaning: h.action, termLabel: 'Local hazard', meaningLabel: 'What to do' },
      ]
    }),
    ...pairs('weather', T.FOG_TERMS, { lesson: 'fog', termLabel: 'Fog term' }),
  ],
  crew: () => [
    ...T.COMMANDS.filter(([, response]) => response).map(
      ([command, response, alert]): Card => ({ id: cardId('crew', command), sec: 'crew', lesson: 'commands', term: command, meaning: `Response: ${response}`, more: `Alert: ${alert}`, termLabel: 'Command', meaningLabel: 'Response and alert' }),
    ),
    ...pairs('crew', T.COMMAND_WORDS, { lesson: 'commands', termLabel: 'Command word' }),
    // Section VI (#225): the four incident factors, the skipper's four jobs before leaving the dock, and slide 10's ways the crew help
    ...pairs('crew', T.INCIDENT_FACTORS.map(([factor, meaning]): Pair => [factor, meaning]), { lesson: 'statistic', termLabel: 'Incident factor' }),
    ...pairs('crew', T.BEFORE_DOCK.slice(0, 4).map(([task, detail]): Pair => [task, detail]), { lesson: 'briefing', termLabel: 'Before leaving the dock' }),
    {
      id: cardId('crew', 'Ways the crew can help'),
      sec: 'crew',
      lesson: 'duties',
      term: 'Ways the crew can help',
      meaning: T.CREW_DUTIES.filter(d => d.src === 'Slide 10').map(d => d.text).join('; '),
      more: 'And the standard’s two: obey the skipper, assist the skipper.',
      termLabel: 'Crew',
      meaningLabel: 'Slide 10',
    },
  ],
  seamanship: () =>
    EMERGENCIES.map((e): Card => ({ id: cardId('seamanship', e.what), sec: 'seamanship', lesson: 'emergencies', term: e.what, meaning: e.first, more: followUp(e), termLabel: 'Emergency', meaningLabel: 'First action' })),
  charts: () => [
    ...(Object.keys(SYMBOL_INFO) as ChartSym[]).map(
      (sym): Card => ({
        id: cardId('charts', SYMBOL_INFO[sym].name),
        sec: 'charts',
        lesson: 'symbols',
        term: SYMBOL_INFO[sym].name,
        meaning: SYMBOL_INFO[sym].meaning,
        picture: { type: 'visual', spec: { type: 'symbol', sym } },
        ask: 'What does this chart symbol show?',
        termLabel: 'Chart symbol',
      }),
    ),
    ...pairs('charts', T.CHART_MARKS, { lesson: 'symbols', termLabel: 'On the chart' }),
    // each abbreviation's answer shows a lamp blinking it, without the bar (#383)
    ...pairs('charts', T.LIGHT_CHARACTERS, { lesson: 'symbols', termLabel: 'Light abbreviation' }).map(c => (LAMP_FOR[c.term] ? { ...c, picture: { type: 'visual', spec: { type: 'lightchar', char: LAMP_FOR[c.term], lampOnly: true } } as CardPicture, pictureSide: 'back' as const } : c)),
    ...LIGHT_EXAMPLES.map(
      ({ char }): Card => ({
        id: cardId('charts', `period bar ${char}`),
        sec: 'charts',
        lesson: 'symbols',
        term: char,
        meaning: describeLight(parseCharacter(char)),
        picture: { type: 'visual', spec: { type: 'lightchar', char } },
        ask: 'Which light character does this period bar show?',
        termLabel: 'Light character',
      }),
    ),
  ],
  buoys: () => {
    const lessonOf = (k: BuoyKind) => (LATERAL.includes(k) ? 'lateral' : CARDINAL.includes(k) ? 'cardinal' : SPECIAL.includes(k) ? 'special' : undefined)
    return [...LATERAL, ...CARDINAL, ...SPECIAL].map(
      (kind): Card => ({
        id: cardId('buoys', BUOYS[kind].name),
        sec: 'buoys',
        lesson: lessonOf(kind),
        term: BUOYS[kind].name,
        meaning: BUOYS[kind].desc,
        ...(BUOYS[kind].pass ? { more: BUOYS[kind].pass } : {}),
        picture: { type: 'visual', spec: { type: 'buoy', buoy: kind } },
        ask: 'Which buoy or beacon is this?',
        termLabel: 'Buoy',
      }),
    ).concat(RANGE_CARDS)
  },
  tides: () => [
    ...pairs('tides', T.TIDE_TERMS, { lesson: 'tides', termLabel: 'Tide table term' }),
    ...pairs('tides', T.CURRENT_TERMS, { lesson: 'currents', termLabel: 'Current table term' }),
    ...T.TIDE_CARDS.flatMap(([t, m, lesson]) => pairs('tides', [[t, m]], { lesson, termLabel: lesson === 'tides' ? 'Tide table term' : 'Current table term' })),
  ],
  anchoring: () =>
    T.ANCHOR_TYPES.map(
      (a): Card => ({
        id: cardId('anchoring', a.name),
        sec: 'anchoring',
        lesson: 'types',
        term: a.name,
        meaning: a.desc,
        more: `Use: ${a.use}`,
        picture: { type: 'visual', spec: { type: 'anchor', id: a.id } },
        ask: 'Which anchor is this?',
        termLabel: 'Anchor',
      }),
    ).concat(pairs('anchoring', T.ANCHORING_CARDS, { lesson: 'scope', termLabel: 'Anchoring term' })),
  knots: () => [
    ...KNOTS.map(
      (k): Card => ({
        id: cardId('knots', k.name),
        sec: 'knots',
        lesson: 'knots',
        term: k.name,
        meaning: k.use,
        termLabel: 'Knot',
        meaningLabel: 'Use',
        // the finished knot on the face, for every knot that has a drawing (#237)
        ...(k.id in KNOT_DRAWINGS ? { picture: { type: 'visual' as const, spec: { type: 'knot' as const, id: k.id as KnotId } }, ask: 'Which knot is this?' } : {}),
      }),
    ),
    ...DOCK_LINES.map(
      (l): Card => ({
        id: cardId('knots', l.name === 'Spring line' ? 'Spring line (handout diagram)' : l.name),
        sec: 'knots',
        lesson: 'docking',
        // the parts deck has its own “Spring line” card; this one is the handout's aft spring (its neighbours are the forward and aft spring lines)
        term: l.name === 'Spring line' ? 'Spring line (handout diagram)' : l.name,
        meaning: l.def,
        more: l.note,
        picture: { type: 'visual', spec: { type: 'docklines', highlight: l.id, layout: l.layout } },
        ask: 'Which dock line is highlighted?',
        termLabel: 'Dock line',
      }),
    ),
    ...pairs('knots', T.COIL_STYLES, { lesson: 'lines', termLabel: 'Coil' }),
    ...pairs('knots', T.COIL_SECURING, { lesson: 'lines', termLabel: 'Securing a coil' }),
  ],
  radio: () => [...pairs('radio', T.VHF_BASICS, { lesson: 'basics', termLabel: 'Using the VHF' }), ...pairs('radio', T.VHF_WORDS, { lesson: 'basics', termLabel: 'Procedure word' }), ...pairs('radio', T.VHF_CALLS, { lesson: 'mayday', termLabel: 'Radio call' })],
  power: () => [
    ...T.POWER_CARDS.filter(c => c[2] === 'engine').flatMap(([t, m, lesson]) => pairs('power', [[t, m]], { lesson, termLabel: 'Outboard' })),
    ...pairs('power', T.POWER_HANDLING, { lesson: 'manoeuvres', termLabel: 'Handling under power' }),
    ...T.POWER_CARDS.filter(c => c[2] === 'manoeuvres').flatMap(([t, m, lesson]) => pairs('power', [[t, m]], { lesson, termLabel: 'Handling under power' })),
  ],
  undersail: () => [
    ...pairs('undersail', T.COB_ROLES, { lesson: 'cob', termLabel: 'Crew-overboard role' }),
    ...pairs('undersail', T.COB_TECHNIQUES.map(t => [t.title, t.why] as const), { lesson: 'cob', termLabel: 'Technique', meaningLabel: 'Why' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Two-person crew'), { lesson: 'cob', termLabel: 'Crew overboard' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Recovery under power'), { lesson: 'cob-return', termLabel: 'Crew overboard' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Getting them aboard'), { lesson: 'aboard', termLabel: 'Crew overboard' }),
    ...pairs('undersail', T.REBOARD_METHODS.filter(m => m.deck).map(m => [m.name, m.short] as const), { lesson: 'aboard', termLabel: 'Way back aboard' }),
  ],
}

/** The hazard-table rows taught in the thunderstorms lesson; the rest are in local hazards. */
const STORM_HAZARDS = ['Thunderstorms', 'Squall lines and gust fronts']

const VESSEL_TYPES = ['Pleasure craft', 'Power-driven vessel', 'Sailing vessel']

const cache = new Map<string, Card[]>()

/** A card's back is kept to this many characters (a glance on a phone): the rest of a longer back goes to `more`, and `more` is held to the same limit (a test checks both). */
export const BACK_LIMIT = 220

/** Split `text` after the last sentence that keeps the first part within `limit`; `rest` is empty when it already fits or cannot be split at a sentence end. */
export function splitBack(text: string, limit = BACK_LIMIT): { head: string; rest: string } {
  if (text.length <= limit) return { head: text, rest: '' }
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z(“‘])/)
  let head = ''
  let i = 0
  for (; i < sentences.length; i++) {
    const next = head ? `${head} ${sentences[i]}` : sentences[i]
    if (next.length > limit) break
    head = next
  }
  return head && i < sentences.length ? { head, rest: sentences.slice(i).join(' ') } : { head: text, rest: '' }
}

/** Move whatever does not fit on the back into the card's `more` line, ahead of any `more` it already has. */
const fitBack = (c: Card): Card => {
  const { head, rest } = splitBack(c.meaning)
  return rest ? { ...c, meaning: head, more: [rest, c.more].filter(Boolean).join(' ') } : c
}

type Pic = { spec: VisualSpec; ask?: string; back?: true }
const pic = (spec: VisualSpec, ask?: string): Pic => ({ spec, ask })
const backPic = (spec: VisualSpec): Pic => ({ spec, back: true })
const lamp = (vessel: LightVessel, aspect: number) => backPic({ type: 'lights', vessel, aspect })
const kit = (id: KitId, back?: boolean): Pic => (back ? backPic({ type: 'kit', id }) : pic({ type: 'kit', id }, 'Which required item is this, and when must you carry it?'))
const onTack = (point: 'Close-hauled' | 'Beam reach', tack: 'port' | 'starboard') => ({ type: 'pos', heading: headingFor(point, tack) }) as const
const TACK_ASK = 'What is this boat doing?'
const ROW_ASK = 'Wind from the top. Which situation is this, and who keeps clear?'

/**
 * Pictures for cards whose term is a name or a situation (#341), by section and term, using the existing visuals. A
 * front picture replaces the term, so it must not show it (a test renders each one); a `back` picture only
 * illustrates the answer and the term stays on the front.
 */
const PICTURES: Record<string, Record<string, Pic>> = {
  sailing: {
    'Close-hauled': pic(onTack('Close-hauled', 'starboard'), TACK_ASK),
    Running: pic({ type: 'pos', heading: 180 }, TACK_ASK),
    'In irons': pic({ type: 'pos', heading: 0 }, TACK_ASK),
    'Port tack': pic(onTack('Beam reach', 'port'), 'Which tack is this boat on?'),
    'Starboard tack': pic(onTack('Beam reach', 'starboard'), 'Which tack is this boat on?'),
    Reaching: pic(onTack('Beam reach', 'port'), TACK_ASK),
    'Heading up': pic({ type: 'turn', heading: headingFor('Beam reach', 'starboard'), up: true }, 'What is the helm doing?'),
    'Bearing away': pic({ type: 'turn', heading: headingFor('Beam reach', 'starboard'), up: false }, 'What is the helm doing?'),
  },
  rules: {
    'Sail, opposite tacks (Rule 12)': pic({ type: 'row', scenario: ROW.opposite }, ROW_ASK),
    'Sail, same tack (Rule 12)': pic({ type: 'row', scenario: ROW.same }, ROW_ASK),
    'Overtaking (Rule 13)': pic({ type: 'row', scenario: ROW.overtaking }, ROW_ASK),
    'Head-on, power (Rule 14)': pic({ type: 'row', scenario: ROW.headon }, ROW_ASK),
    'Crossing, power (Rule 15)': pic({ type: 'row', scenario: ROW.crossing }, ROW_ASK),
  },
  gear: {
    'PFD or lifejacket': kit('pfd'),
    'Buoyant heaving line': kit('heaving', true),
    Lifebuoy: kit('heaving', true),
    'Reboarding device': kit('reboard'),
    'Manual propelling device': kit('anchor', true),
    'Anchor and rode': kit('anchor', true),
    'Bailer or manual bilge pump': kit('bailer'),
    'Watertight flashlight': kit('flashlight'),
    Flares: kit('flares'),
    'Sound-signalling device': kit('sound'),
    'Navigation lights': kit('navlights'),
    'Magnetic compass': kit('compass'),
    'Radar reflector': kit('radar'),
    '5BC or 10BC extinguisher': kit('extinguisher'),
  },
  cold: {
    'HELP in detail': backPic({ type: 'posture', posture: 'help' }),
    'No PFD: tread water': backPic({ type: 'posture', posture: 'tread' }),
    Drownproofing: backPic({ type: 'posture', posture: 'drownproof' }),
  },
  hazards: {
    'Red flag with a white diagonal stripe': pic({ type: 'flag', flag: 'diver' }, 'What does this flag mean?'),
    'Code flag A (Alpha), blue and white': pic({ type: 'flag', flag: 'alpha' }, 'What does this flag mean?'),
  },
  distress: { 'If you capsize': backPic({ type: 'emergency', id: 'capsize' }) },
  lights: {
    Sidelights: lamp('sail', 0),
    Sternlight: lamp('sail', 180),
    'Masthead light': lamp('power', 0),
    Tricolour: lamp('tricolour', 0),
    'All-round red over green': lamp('redgreen', 0),
    'Anchor light': lamp('anchor', 0),
    'Unpowered boat under 6 m': lamp('small', 0),
    'Red and green together': lamp('sail', 0),
    'Green only': lamp('sail', 60),
    'Red only': lamp('sail', 300),
    'White above the coloured light': lamp('power', 60),
    'Single white light': lamp('sail', 180),
  },
  regs: { 'Shoreline speed limit': backPic({ type: 'speedzone', dist: 20, kmh: 20 }) },
  seamanship: Object.fromEntries(EMERGENCIES.map(e => [e.what, backPic({ type: 'emergency', id: e.id })])),
  tides: {
    'Flood tide': backPic({ type: 'tidegraph' }),
    'Ebb tide': backPic({ type: 'tidegraph' }),
    Range: backPic({ type: 'tidegraph' }),
    'Chart datum': backPic({ type: 'tidegraph' }),
    'Flood current': backPic({ type: 'currentgraph' }),
    'Ebb current': backPic({ type: 'currentgraph' }),
    'Slack water (turn)': backPic({ type: 'currentgraph' }),
    Maximum: backPic({ type: 'currentgraph' }),
  },
  undersail: { 'Reading the jib telltales': backPic({ type: 'telltales', state: 'windward' }) },
}

/** Sections with no picture card, and why (a test holds this list to what is true). */
export const NO_PICTURE_SECTIONS: Record<string, string> = {
  crew: 'commands and duties: there is no visual for a command, and a picture of a crew would only decorate',
  radio: 'procedure and wording: nothing to draw that is not the radio itself',
  power: 'outboard and dock handling: no existing visual shows prop walk or a dock approach',
}

const withPicture = (c: Card): Card => {
  const p = c.picture ? undefined : PICTURES[c.sec]?.[c.term]
  return p ? { ...c, picture: { type: 'visual', spec: p.spec }, ...(p.back ? { pictureSide: 'back' as const } : { ask: p.ask }) } : c
}

const extraCards = (sectionId: string): Card[] =>
  (EXTRA_CARDS[sectionId] ?? []).map(e => ({ id: cardId(sectionId, e.term), sec: sectionId, lesson: e.lesson, term: e.term, meaning: e.meaning, termLabel: e.termLabel, ...(e.meaningLabel ? { meaningLabel: e.meaningLabel } : {}), ...(e.more ? { more: e.more } : {}) }))

/** Every card of one section, in lesson order. Cards with the same term (so the same id) appear once. */
export function sectionDeck(sectionId: string): Card[] {
  const hit = cache.get(sectionId)
  if (hit) return hit
  const seen = new Set<string>()
  const deck = [...(SOURCES[sectionId]?.() ?? []), ...extraCards(sectionId)]
    .filter(c => {
      if (seen.has(c.id)) return false
      seen.add(c.id)
      return true
    })
    .map(c => withPicture(fitBack(c)))
  cache.set(sectionId, deck)
  return deck
}

/** Every card of every section, in section order. */
export const allCards = (): Card[] => SECTION_META.flatMap(s => sectionDeck(s.id))

/** A deck by route id: a section id or `all`. Undefined for an id that is neither. */
export function deckFor(id: string): Card[] | undefined {
  if (id === 'all') return allCards()
  return SECTION_META.some(s => s.id === id) ? sectionDeck(id) : undefined
}

export const deckSize = (id: string) => deckFor(id)?.length ?? 0

/** The session sizes offered for a deck of `n` cards: 10, 20, 40 where they fit, and all of it. */
export function sizeOptions(n: number): number[] {
  return [...[10, 20, 40].filter(s => s < n), n]
}

/** The size to preselect: 20, or the whole deck when it is smaller. */
export const defaultSize = (n: number) => Math.min(n, 20)

/**
 * Draw `size` cards for a session (#376). Cards whose last answer was "not yet" go first, so a short session still
 * works on what is shaky, but only up to half the session, so a long "not yet" list cannot crowd out new cards. Then
 * the cards never seen, then the rest, the longest ago first (shaky cards over the cap count as seen). Ties are random
 * and the drawn cards are shuffled together. With no history every card is unseen and the draw is plain random.
 * `lastSeen` gives the epoch ms a card was last answered, or undefined if never.
 */
export function drawCards(cards: readonly Card[], size: number, lastOk: (id: string) => boolean | undefined = () => undefined, lastSeen: (id: string) => number | undefined = () => undefined): Card[] {
  const want = Math.max(0, size)
  const shaky: Card[] = []
  const unseen: Card[] = []
  const seen: Card[] = []
  for (const c of shuffle(cards)) {
    if (lastOk(c.id) === false) shaky.push(c)
    else if (lastSeen(c.id) === undefined && lastOk(c.id) === undefined) unseen.push(c)
    else seen.push(c)
  }
  const cap = Math.ceil(want / 2)
  const over = shaky.splice(cap)
  const byAge = (a: Card, b: Card) => (lastSeen(a.id) ?? 0) - (lastSeen(b.id) ?? 0)
  // stable sort on a shuffled list: equal ages stay in random order
  const rest = [...seen, ...over].sort(byAge)
  return shuffle([...shaky, ...unseen, ...rest].slice(0, want))
}
