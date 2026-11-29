import { SECTION_META } from '../content/meta'
import { PARTS, MORE_TERMS } from '../content/parts'
import { SAIL_PART_LESSON, SAIL_PART_TERMS, SAIL_SELECTION_TERMS } from '../content/sails'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from '../content/buoys'
import * as T from '../content/terms'
import { EMERGENCIES, followUp } from '../content/seamanship'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import { describe as describeLight, LIGHT_EXAMPLES, parseCharacter } from '../visuals/lightRhythm'
import { DOCK_LINES } from '../visuals/DockLines'
import { KNOTS } from '../content/knots'
import { KNOT_DRAWINGS, type KnotId } from '../visuals/knotShapes'
import type { BuoyKind, ChartSym, VisualSpec } from '../visuals/spec'
import { cardId } from '../quiz/itemId'
import { CLOUDS } from '../content/clouds'
import { shuffle } from '../lib/random'
import { patternOf, SIGNALS } from '../lib/horn'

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
      return { id: cardId('parts', term), sec: 'parts', term, meaning: p.def, picture: { type: 'part', id: p.id }, ask: 'Which part of the boat is marked?', termLabel: 'Part' }
    })
    const sails = SAIL_PART_TERMS.map(([term, meaning]): Card => ({ id: cardId('parts', term), sec: 'parts', lesson: SAIL_PART_LESSON[term], term, meaning, termLabel: 'Sail term' }))
    return [...onDiagram, ...pairs('parts', MORE_TERMS, { termLabel: 'Part' }), ...sails]
  },
  sailing: () => [...pairs('sailing', T.DIRS, { lesson: 'directions', termLabel: 'Direction' }), ...pairs('sailing', T.SAIL_TERMS), ...pairs('sailing', T.BY_THE_LEE, { lesson: 'bythelee' })],
  gear: () => [
    ...pairs('gear', T.REQUIRED_GEAR, { lesson: 'tc', termLabel: 'Required item', meaningLabel: 'What and when' }),
    ...pairs('gear', T.RECOMMENDED_GEAR, { lesson: 'recommended', termLabel: 'Recommended item', meaningLabel: 'Why' }),
    ...pairs('gear', T.PFD_CARE, { lesson: 'pfd', termLabel: 'PFD care' }),
  ],
  cold: () => [
    ...pairs('cold', T.COLD_SHOCK, { lesson: 'shock' }),
    ...pairs('cold', T.COLD_SURVIVAL, { lesson: 'shock', termLabel: 'In cold water' }),
    ...pairs('cold', T.HYPOTHERMIA, { lesson: 'hypothermia' }),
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
    ...pairs('rules', T.RULE_TERMS, { termLabel: 'Rule' }),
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
  regs: () => [...pairs('regs', T.VESSEL_TERMS), ...pairs('regs', T.REG_TERMS, { lesson: 'registration' }), ...pairs('regs', T.ACTS, { termLabel: 'Act or regulation' }), ...pairs('regs', T.SPEED_TERMS, { lesson: 'speed', termLabel: 'Restriction' })],
  weather: () => [
    ...pairs('weather', T.WIND_WORDS, { lesson: 'wind', termLabel: 'Forecast words' }),
    ...pairs('weather', SAIL_SELECTION_TERMS, { lesson: 'wind', termLabel: 'True wind', meaningLabel: 'Sails' }),
    // each cloud card shows its close-up from the cloud atlas (#212)
    ...CLOUDS.map((c): Card => ({ id: cardId('weather', c.name), sec: 'weather', lesson: 'clouds', term: c.name, meaning: c.def, picture: { type: 'visual', spec: { type: 'cloud', cloud: c.id } }, ask: 'Which cloud is this?', termLabel: 'Cloud' })),
    // the hazard table's rows (its fog row points to the fog lesson, whose Fog card has the same history id): how you identify it on the back, then its warning time and what to do
    ...T.WEATHER_HAZARDS.filter(h => h.hazard !== 'Fog').map((h): Card => ({ id: cardId('weather', h.hazard), sec: 'weather', lesson: 'local', term: h.hazard, meaning: h.signs, more: `Warning time: ${h.warning}. ${h.action}`, termLabel: 'Local hazard', meaningLabel: 'Identified by' })),
    ...pairs('weather', T.FOG_TERMS, { lesson: 'fog', termLabel: 'Fog term' }),
  ],
  crew: () => [
    ...T.COMMANDS.filter(([, response]) => response).map(
      ([command, response, alert]): Card => ({ id: cardId('crew', command), sec: 'crew', lesson: 'commands', term: command, meaning: `Response: ${response}`, more: `Alert: ${alert}`, termLabel: 'Command', meaningLabel: 'Response and alert' }),
    ),
    ...pairs('crew', T.COMMAND_WORDS, { lesson: 'commands' }),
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
  tides: () => [...pairs('tides', T.TIDE_TERMS, { lesson: 'tides' }), ...pairs('tides', T.CURRENT_TERMS, { lesson: 'currents' }), ...T.TIDE_CARDS.flatMap(([t, m, lesson]) => pairs('tides', [[t, m]], { lesson }))],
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
    ).concat(pairs('anchoring', T.ANCHORING_CARDS, { lesson: 'scope' })),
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
        id: cardId('knots', l.name),
        sec: 'knots',
        lesson: 'docking',
        term: l.name,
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
  radio: () => [...pairs('radio', T.VHF_BASICS, { lesson: 'basics' }), ...pairs('radio', T.VHF_WORDS, { lesson: 'basics', termLabel: 'Procedure word' }), ...pairs('radio', T.VHF_CALLS, { lesson: 'mayday' })],
  power: () => [...T.POWER_CARDS.filter(c => c[2] === 'engine').flatMap(([t, m, lesson]) => pairs('power', [[t, m]], { lesson })), ...pairs('power', T.POWER_HANDLING, { lesson: 'manoeuvres' }), ...T.POWER_CARDS.filter(c => c[2] === 'manoeuvres').flatMap(([t, m, lesson]) => pairs('power', [[t, m]], { lesson }))],
  undersail: () => [
    ...pairs('undersail', T.COB_ROLES, { lesson: 'cob', termLabel: 'Crew-overboard role' }),
    ...pairs('undersail', T.COB_TECHNIQUES.map(t => [t.title, t.why] as const), { lesson: 'cob', termLabel: 'Technique', meaningLabel: 'Why' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Two-person crew'), { lesson: 'cob' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Recovery under power'), { lesson: 'cob-return' }),
    ...pairs('undersail', T.COB_RECOVERY.filter(([k]) => k === 'Getting them aboard'), { lesson: 'aboard' }),
    ...pairs('undersail', T.REBOARD_METHODS.filter(m => m.deck).map(m => [m.name, m.short] as const), { lesson: 'aboard', termLabel: 'Way back aboard' }),
  ],
}

const cache = new Map<string, Card[]>()

/** Every card of one section, in lesson order. Cards with the same term (so the same id) appear once. */
export function sectionDeck(sectionId: string): Card[] {
  const hit = cache.get(sectionId)
  if (hit) return hit
  const seen = new Set<string>()
  const deck = (SOURCES[sectionId]?.() ?? []).filter(c => {
    if (seen.has(c.id)) return false
    seen.add(c.id)
    return true
  })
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
