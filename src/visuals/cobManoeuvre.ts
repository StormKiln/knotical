import { HELMS_ALEE, PREPARE_TACK } from './tackGybe'
import { gradeText } from '../quiz/grade'

/**
 * Crew-overboard returns, simulated (#259): the Section VIII deck's two methods, the triangle under sail
 * (slides 9–11, handout p16) and using the engine (slide 12, standard item 19). One table of steps drives the
 * animation, the written steps and the bank. Wind blows from 0° (the top of the picture), as everywhere in the
 * app; headings are degrees clockwise and kept continuous (unwrapped) so a tack visibly turns through 0°.
 *
 * Positions are metres, x east and y south (screen down), so the wind pushes things towards +y. The boat is
 * dead-reckoned from heading and speed; the person in the water drifts slowly downwind. The leg that sets up the
 * final approach (the broad reach, or the motor run) is solved so the boat arrives just downwind of the person,
 * with them on its windward side, almost stopped.
 */

export type Method = 'triangle' | 'power'
export type Who = 'helm' | 'spotter' | 'crew'
/** drawing: sails trimmed to the wind, the jib let go with the main controlling speed, luffing, or down */
export type Sails = 'drawing' | 'jibFree' | 'luffing' | 'down'

export interface CobCall {
  who: Who
  text: string
  /** typed answers the "what's your next call?" drill accepts; no `accept` = not asked */
  accept?: string[]
}

/** A stretch of the manoeuvre: heading and speed change linearly over `dur` seconds. */
export interface Seg {
  dur: number
  h0: number
  h1: number
  /** knots */
  v0: number
  v1: number
}

export interface CobStep {
  id: string
  title: string
  calls: CobCall[]
  helm: string
  spotter: string
  crew: string
  sails: Sails
  engine?: 'off' | 'ahead' | 'neutral'
  /** the heaving line is ready, thrown, or the person is secured alongside */
  heave?: 'ready' | 'thrown' | 'secured'
  /** what the boat does during this step */
  segs: Seg[]
}

export interface Sample {
  t: number
  x: number
  y: number
  /** heading, unwrapped */
  h: number
  /** knots */
  v: number
  /** the person in the water */
  cx: number
  cy: number
}

export const KN = 1852 / 3600
/** a person in a PFD drifts slowly downwind (knots) */
export const COB_DRIFT = 0.3
/** a typical Basic Cruising boat, metres */
export const BOAT_LENGTH = 9
const DT = 0.25
const rad = (d: number) => (d * Math.PI) / 180
const dir = (h: number) => ({ x: Math.sin(rad(h)), y: -Math.cos(rad(h)) })

export const OVERBOARD = ['Crew overboard', 'Crew overboard!', 'man overboard', 'person overboard', 'overboard', 'man over board', 'crew over board', 'mob', 'cob']
const ARE_YOU_OK = ['Are you OK?', 'are you ok', 'are you okay', 'you ok', 'you okay', 'are you alright', 'are you all right']
const BEAM = ['Adjust sheets for a beam reach', 'adjust sheets for beam reach', 'adjust sheets beam reach', 'trim for a beam reach', 'trim for beam reach', 'ease sheets for a beam reach', 'beam reach', 'bear away to a beam reach', 'bearing away beam reach']
const TACK_CALL = ['Ready about, harden sheets, helm’s a-lee', 'ready about harden sheets helms a lee', 'ready about harden sheets helms alee', 'ready about helms a lee', 'ready about helms alee', 'ready about harden sheets', 'ready about, helm’s a-lee', 'prepare to tack helms a lee', ...PREPARE_TACK, ...HELMS_ALEE]
const BROAD = ['Bearing away, ease sheets for a broad reach', 'bearing away ease sheets for a broad reach', 'bearing away ease sheets for broad reach', 'bear away ease sheets for a broad reach', 'bear away ease sheets', 'bearing away ease sheets', 'bearing away', 'bear away', 'ease sheets for a broad reach', 'ease sheets for broad reach']
const CLOSE = ['Adjusting course to a close reach', 'adjusting course to close reach', 'adjusting course to a close reach', 'head up to a close reach', 'heading up to a close reach', 'heading up close reach', 'close reach', 'adjust course to a close reach', 'heading up']
const NEUTRAL = ['Neutral', 'neutral!', 'in neutral', 'going to neutral', 'shift to neutral', 'neutral now', 'shifting to neutral']
const ENGINE_OFF = ['Engine off', 'engine off!', 'stop the engine', 'kill the engine', 'switch the engine off', 'turn the engine off', 'shut the engine off', 'engine is off', 'switching off']
const LINES = ['Check for lines in the water', 'any lines in the water', 'lines in the water', 'check lines', 'check the lines', 'lines aboard', 'are all lines aboard', 'all lines aboard', 'no lines in the water', 'lines clear', 'check for lines', 'any lines over the side']

const ALARM: CobStep = {
  id: 'alarm',
  title: '“Crew overboard!”',
  calls: [{ who: 'spotter', text: 'Crew overboard!', accept: OVERBOARD }],
  helm: 'Hears the alarm and gets ready to turn at once.',
  spotter: 'Whoever saw them go shouts, and from now on is the spotter: eyes on them, an arm pointing at them, never looking away.',
  crew: 'Grabs anything buoyant.',
  sails: 'drawing',
  segs: [{ dur: 2, h0: 45, h1: 45, v0: 5, v1: 5 }],
}

const BUOYANCY: CobStep = {
  id: 'buoyancy',
  title: 'Throw buoyancy',
  calls: [{ who: 'crew', text: 'Are you OK?', accept: ARE_YOU_OK }],
  helm: 'Keeps the person in sight over the spotter’s arm.',
  spotter: 'Keeps pointing.',
  crew: 'Throws a lifebuoy, cushion or spare PFD at them straight away, and shouts to them.',
  sails: 'drawing',
  segs: [{ dur: 2, h0: 45, h1: 45, v0: 5, v1: 5 }],
}

/** The triangle method under sail (slides 9–11). Step 8's broad reach is solved by `plan()`. */
const TRIANGLE: CobStep[] = [
  ALARM,
  BUOYANCY,
  {
    id: 'beam',
    title: 'Straight onto a beam reach',
    calls: [{ who: 'helm', text: 'Adjust sheets for a beam reach', accept: BEAM }],
    helm: 'Turns onto a beam reach on the same tack at once, without waiting for the sails, and tells the crew to trim.',
    spotter: 'Keeps pointing; calls out if they disappear behind a wave.',
    crew: 'Eases the sheets for the beam reach.',
    sails: 'drawing',
    segs: [
      { dur: 4, h0: 45, h1: 90, v0: 5, v1: 6 },
      { dur: 6, h0: 90, h1: 90, v0: 6, v1: 6 },
    ],
  },
  {
    id: 'check',
    title: 'Check their condition',
    calls: [{ who: 'spotter', text: 'They’re waving, still in sight!' }],
    helm: 'Asks how they are; it changes how urgent the return is.',
    spotter: 'Reports what they can see: are they conscious, holding the buoyancy, waving?',
    crew: 'Gets ready to tack.',
    sails: 'drawing',
    segs: [{ dur: 8, h0: 90, h1: 90, v0: 6, v1: 6 }],
  },
  {
    id: 'room',
    title: 'Room to manoeuvre',
    calls: [],
    helm: 'Sails on just far enough to have room to tack and come back, never so far that the person could be lost from sight.',
    spotter: 'Tells the helm where they are without standing in the helm’s line of sight.',
    crew: 'Readies the jib sheets for the tack.',
    sails: 'drawing',
    segs: [{ dur: 20, h0: 90, h1: 90, v0: 6, v1: 6 }],
  },
  {
    id: 'tack',
    title: 'Tack',
    calls: [{ who: 'helm', text: 'Ready about. Harden sheets. Helm’s a-lee!', accept: TACK_CALL }],
    helm: 'Heads up, then puts the tiller to leeward and turns the bow through the wind. A tack, not a gybe: it keeps everyone in control.',
    spotter: 'Moves across the boat with the tack, still pointing.',
    crew: 'Hardens the sheets as the boat heads up so speed carries through the tack, then lets the jib across.',
    sails: 'drawing',
    segs: [
      { dur: 4, h0: 90, h1: 60, v0: 6, v1: 5.5 },
      { dur: 8, h0: 60, h1: -60, v0: 5.5, v1: 2.5 },
    ],
  },
  {
    id: 'bearaway',
    title: 'Bear away',
    calls: [{ who: 'helm', text: 'Bearing away, ease sheets for a broad reach', accept: BROAD }],
    helm: 'Once the bow is through the wind, bears away onto a broad reach.',
    spotter: 'Keeps pointing; the person is now ahead and to leeward.',
    crew: 'Eases both sheets.',
    sails: 'drawing',
    segs: [{ dur: 5, h0: -60, h1: -135, v0: 2.5, v1: 5 }],
  },
  {
    id: 'broad',
    title: 'Get downwind of them',
    calls: [],
    helm: 'Sails a broad reach, controlling speed by easing or hardening the main, until the person is about at right angles: far enough below them to head up onto a close reach straight at them.',
    spotter: 'Keeps the helm told where they are.',
    crew: 'Trims to control speed.',
    sails: 'drawing',
    segs: [], // solved
  },
  {
    id: 'ready',
    title: 'Heaving line ready',
    calls: [{ who: 'crew', text: 'Heaving line ready, windward side!' }],
    helm: 'Picks the moment to head up.',
    spotter: 'Keeps pointing.',
    crew: 'Gets the heaving line ready on the windward side, bitter end held.',
    sails: 'drawing',
    heave: 'ready',
    segs: [], // solved
  },
  {
    id: 'closereach',
    title: 'Head up to a close reach',
    calls: [{ who: 'helm', text: 'Adjusting course to a close reach', accept: CLOSE }],
    helm: 'Heads up onto a close reach towards the person, aiming to arrive with them on the windward side.',
    spotter: 'Calls the distance as it closes.',
    crew: 'Lets the jib sheet go so the jib luffs, and controls the boat’s speed with the mainsheet.',
    sails: 'jibFree',
    heave: 'ready',
    segs: [], // solved
  },
  {
    id: 'throw',
    title: 'Almost stopped: throw the line',
    calls: [{ who: 'crew', text: 'Line coming, grab it!' }],
    helm: 'Eases the main until it luffs, so the boat coasts up almost stopped, under about 1 knot.',
    spotter: 'Stays on them until the line is in their hands.',
    crew: 'Throws the heaving line past them and upwind, so it drifts onto them.',
    sails: 'luffing',
    heave: 'thrown',
    segs: [], // solved
  },
  {
    id: 'secure',
    title: 'Alongside and secured',
    calls: [{ who: 'crew', text: 'Got them!' }],
    helm: 'Keeps the boat stopped, sails luffing.',
    spotter: 'Can stand down once they’re alongside.',
    crew: 'Pulls them to the windward side and secures them there, then gets them aboard.',
    sails: 'luffing',
    heave: 'secured',
    segs: [{ dur: 3, h0: -60, h1: -60, v0: 0.4, v1: 0 }],
  },
]

/** Under power (slide 12, standard item 19). Step 6's motor run is solved by `plan()`. */
const POWER: CobStep[] = [
  ALARM,
  BUOYANCY,
  {
    id: 'irons',
    title: 'Into irons',
    calls: [{ who: 'helm', text: 'Heading up into irons!' }],
    helm: 'Heads straight up into the wind to stop the boat, sails flapping.',
    spotter: 'Keeps pointing.',
    crew: 'Lets the sheets run.',
    sails: 'luffing',
    segs: [
      { dur: 6, h0: 45, h1: 0, v0: 5, v1: 1.5 },
      { dur: 6, h0: 0, h1: 0, v0: 1.5, v1: 0.3 },
    ],
  },
  {
    id: 'lines',
    title: 'No lines in the water',
    calls: [{ who: 'helm', text: 'Check for lines in the water!', accept: LINES }, { who: 'crew', text: 'All lines aboard!' }],
    helm: 'Won’t start the engine until every line is checked.',
    spotter: 'Keeps pointing.',
    crew: 'Checks every sheet, halyard tail and dock line is aboard, so nothing can wrap the propeller.',
    sails: 'luffing',
    segs: [{ dur: 4, h0: 0, h1: 0, v0: 0.3, v1: 0.2 }],
  },
  {
    id: 'start',
    title: 'Start the engine; sails down',
    calls: [{ who: 'helm', text: 'Starting the engine. Furl the jib, drop the main!' }],
    helm: 'Starts the engine in neutral.',
    spotter: 'Keeps pointing.',
    crew: 'Furls or lowers the sails and keeps their lines aboard, to get the boat under control.',
    sails: 'down',
    engine: 'neutral',
    segs: [{ dur: 8, h0: 0, h1: 0, v0: 0.2, v1: 0.5 }],
  },
  {
    id: 'round',
    title: 'Motor round to get downwind',
    calls: [{ who: 'spotter', text: 'Still there, off our starboard side!' }],
    helm: 'Motors in a loop round to get downwind of the person, keeping them in sight.',
    spotter: 'Points and tells the helm where they are.',
    crew: 'Gets the heaving line ready.',
    sails: 'down',
    engine: 'ahead',
    heave: 'ready',
    segs: [], // solved
  },
  {
    id: 'approach',
    title: 'Approach from downwind',
    calls: [{ who: 'helm', text: 'Coming up to them, into the wind.' }],
    helm: 'Turns up into the wind and comes slowly towards them, aiming to have them just off the windward bow.',
    spotter: 'Calls the distance.',
    crew: 'Ready to throw on the windward side.',
    sails: 'down',
    engine: 'ahead',
    heave: 'ready',
    segs: [], // solved
  },
  {
    id: 'neutral',
    title: 'Neutral: coast up',
    calls: [{ who: 'helm', text: 'Neutral!', accept: NEUTRAL }],
    helm: 'Shifts to neutral and coasts the last few boat lengths, almost stopped.',
    spotter: 'Stays on them.',
    crew: 'Throws the heaving line.',
    sails: 'down',
    engine: 'neutral',
    heave: 'thrown',
    segs: [], // solved
  },
  {
    id: 'off',
    title: 'Engine off',
    calls: [{ who: 'helm', text: 'Engine off!', accept: ENGINE_OFF }],
    helm: 'Switches the engine off so it can’t be knocked into gear with a person beside the propeller.',
    spotter: 'Can stand down once they’re alongside.',
    crew: 'Pulls them alongside on the windward side and secures them.',
    sails: 'down',
    engine: 'off',
    heave: 'secured',
    segs: [{ dur: 3, h0: 350, h1: 350, v0: 0.4, v1: 0 }],
  },
]

/** Where the boat stops, relative to the person: them on the windward side, `side` m off and `ahead` m forward. */
export const STOP = { side: 3, ahead: 1 }

interface Approach {
  /** the step whose leg is solved, and the steps the rest of the approach is split into */
  solveStep: string
  /** heading and speed (knots) of the solved leg */
  leg: { h: number; v: number }
  /** share of the solved leg shown as the following step (the triangle's "heaving line ready"), if any */
  split?: string
  turnStep: string
  turn: { dur: number; h1: number; v1: number }
  approachV: number
  coastStep: string
  coast: { dist: number; v0: number; v1: number }
}

const APPROACH: Record<Method, Approach> = {
  // broad reach on the new tack, head up to a close reach (60° off the wind), luff the last 30 m
  triangle: { solveStep: 'broad', leg: { h: -135, v: 6 }, split: 'ready', turnStep: 'closereach', turn: { dur: 6, h1: -60, v1: 4.5 }, approachV: 4, coastStep: 'throw', coast: { dist: 25, v0: 3, v1: 0.4 } },
  // turn away under power, run down past them, U-turn up into the wind, neutral for the last 15 m
  power: { solveStep: 'round', leg: { h: 180, v: 4 }, turnStep: 'approach', turn: { dur: 14, h1: 350, v1: 2.5 }, approachV: 2.5, coastStep: 'neutral', coast: { dist: 15, v0: 2.5, v1: 0.4 } },
}

function run(segs: Seg[], from: Sample, out?: Sample[]): Sample {
  let p = { ...from }
  for (const s of segs) {
    const n = Math.max(1, Math.round(s.dur / DT))
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n
      const h = s.h0 + (s.h1 - s.h0) * f
      const v = s.v0 + (s.v1 - s.v0) * f
      const d = dir(h)
      const dt = s.dur / n
      const t = p.t + dt
      p = { t, x: p.x + d.x * v * KN * dt, y: p.y + d.y * v * KN * dt, h: s.h0 + (s.h1 - s.h0) * ((k + 1) / n), v: s.v0 + (s.v1 - s.v0) * ((k + 1) / n), cx: 0, cy: COB_DRIFT * KN * t }
      out?.push(p)
    }
  }
  return p
}

const START: Sample = { t: 0, x: 0, y: 0, h: 45, v: 5, cx: 0, cy: 0 }

/** The boat's stopping point for a person at (cx, cy) with the boat on heading h. */
export function stopPoint(cx: number, cy: number, h: number) {
  const s = dir(h + 90) // starboard: the windward side on starboard tack, and off the bow head to wind
  const a = dir(h)
  return { x: cx - s.x * STOP.side - a.x * STOP.ahead, y: cy - s.y * STOP.side - a.y * STOP.ahead }
}

/**
 * Fill in the solved legs: try lengths of the broad reach (or motor run) until the final heading points the boat
 * at its stopping point beside the drifting person, then split the straight approach into a run and a coast.
 */
function plan(method: Method): CobStep[] {
  const base = method === 'triangle' ? TRIANGLE : POWER
  const ap = APPROACH[method]
  const at = (id: string) => base.findIndex(s => s.id === id)
  const before = base.slice(0, at(ap.solveStep)).flatMap(s => s.segs)
  const p0 = run(before, START)
  const turn: Seg = { dur: ap.turn.dur, h0: ap.leg.h, h1: ap.turn.h1, v0: ap.leg.v, v1: ap.turn.v1 }
  const lead: Seg = { dur: Math.max(4, Math.abs(ap.leg.h - p0.h) / 15), h0: p0.h, h1: ap.leg.h, v0: p0.v, v1: ap.leg.v }
  const u = dir(ap.turn.h1)
  const coastT = ap.coast.dist / (((ap.coast.v0 + ap.coast.v1) / 2) * KN)
  // Every try shares the lead-in, the leg is a straight line at constant speed, and the turn moves the boat by the
  // same offset wherever it starts, so each try is a sum rather than a fresh dead-reckoning run (#293).
  const p1 = run([lead], p0)
  const legDir = dir(ap.leg.h)
  const turnBy = run([turn], { ...START, t: 0, x: 0, y: 0 })
  let best = { miss: Infinity, a: 0, b: 0 }
  for (let a = 1; a < 600; a += 0.25) {
    const legM = ap.leg.v * KN * a
    const e = { t: p1.t + a + turnBy.t, x: p1.x + legDir.x * legM + turnBy.x, y: p1.y + legDir.y * legM + turnBy.y }
    // along-track distance to the stopping point, iterated because the person keeps drifting while we approach
    let b = 0
    let miss = Infinity
    for (let i = 0; i < 4; i++) {
      const tEnd = e.t + Math.max(0, b - ap.coast.dist) / (ap.approachV * KN) + coastT
      const sp = stopPoint(0, COB_DRIFT * KN * tEnd, ap.turn.h1)
      b = (sp.x - e.x) * u.x + (sp.y - e.y) * u.y
      miss = Math.abs((sp.x - e.x) * u.y - (sp.y - e.y) * u.x)
    }
    if (b > ap.coast.dist + 12 && miss < best.miss) best = { miss, a, b }
  }
  if (best.miss > 0.5) throw new Error(`cob ${method}: approach misses by ${best.miss.toFixed(1)} m`)
  const legSeg = (dur: number): Seg => ({ dur, h0: ap.leg.h, h1: ap.leg.h, v0: ap.leg.v, v1: ap.leg.v })
  const runDur = (best.b - ap.coast.dist) / (ap.approachV * KN)
  const h = ap.turn.h1
  const solved: Record<string, Seg[]> = {
    [ap.solveStep]: ap.split ? [lead, legSeg(best.a * 0.6)] : [lead, legSeg(best.a)],
    [ap.turnStep]: [turn, { dur: runDur, h0: h, h1: h, v0: ap.approachV, v1: ap.approachV }],
    [ap.coastStep]: [{ dur: coastT, h0: h, h1: h, v0: ap.coast.v0, v1: ap.coast.v1 }],
  }
  if (ap.split) solved[ap.split] = [legSeg(best.a * 0.4)]
  return base.map(s => (solved[s.id] ? { ...s, segs: solved[s.id] } : s))
}

const planned: Partial<Record<Method, CobStep[]>> = {}
/** A method's steps with the approach legs solved. Solved on first use and kept, so importing this module does no work. */
export const cobSteps = (method: Method): CobStep[] => (planned[method] ??= plan(method))

export interface Sim {
  steps: CobStep[]
  samples: Sample[]
  /** the sample index at the end of each step */
  ends: number[]
}

/** Dead-reckon a whole method: every sample, and where each step ends. */
export function simulate(method: Method): Sim {
  const steps = cobSteps(method)
  const samples: Sample[] = [START]
  const ends: number[] = []
  let p = START
  for (const s of steps) {
    p = run(s.segs, p, samples)
    ends.push(samples.length - 1)
  }
  return { steps, samples, ends }
}

/** Distance from the boat to the person, metres. */
export const range = (p: Sample) => Math.hypot(p.cx - p.x, p.cy - p.y)

/** The person's bearing relative to the bow, −180…180 (+ = to starboard). */
export function relBearing(p: Sample) {
  const b = (Math.atan2(p.cx - p.x, -(p.cy - p.y)) * 180) / Math.PI
  return ((((b - p.h) % 360) + 540) % 360) - 180
}

export const WHO: Record<Who, string> = { helm: 'Helm', spotter: 'Spotter', crew: 'Crew' }

/** Grade a typed call; full stops between words count as spaces (“Ready about. Helm’s a-lee”). */
export const gradeCall = (c: CobCall, typed: string) => !!c.accept && gradeText([c.text, ...c.accept], typed.replace(/\.(?!\d)/g, ' '))
