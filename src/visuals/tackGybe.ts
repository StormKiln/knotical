import { norm, tackOf } from './sailing'

/**
 * Step tables for a tack and a gybe (Sail Canada Basic Cruising, Section I Part F, slides 7–9 and 12–16, paraphrased).
 * One table drives both the lesson's written procedure and the step-through animation, so the words and the
 * picture can't drift apart. Wind blows from 0° (top of the picture), as everywhere else in the app.
 */

export type Mode = 'tack' | 'gybe'
/** +1 starboard, −1 port */
export type Side = 1 | -1
export type Speaker = 'helm' | 'jib' | 'main'

export interface Winch {
  /** loaded: carrying the jib; lazy: the idle sheet; free: just released, running off the drum */
  sheet: 'loaded' | 'lazy' | 'free'
  /** clockwise turns on the drum */
  wraps: number
}

export interface Call {
  who: Speaker
  text: string
  /** an equally correct alternative the deck accepts (“Ready about” for “Prepare to tack”) */
  alt?: string
  /** typed answers accepted in the “call the next command” drill */
  accept?: string[]
}

export interface Frame {
  id: string
  title: string
  /** degrees clockwise from the wind; kept continuous through 0/360 so animations take the short way round */
  heading: number
  /** tiller angle off the centreline: + tiller end pushed to starboard */
  tiller: number
  /** boom angle off the centreline: + boom out to starboard */
  boom: number
  /** jib clew angle off the centreline: + jib on the starboard side */
  jib: number
  /** sails flapping (head to wind, or the jib collapsing in the main's shadow) */
  luff?: boolean
  winch: { port: Winch; stbd: Winch }
  calls: Call[]
  /** which side the helm and crew sit (the windward side) */
  crewSide: Side
  /** which winch the jib trimmer is working */
  jibAt: Side
  helm: string
  crew: string
  /** a safety point the frame illustrates */
  safety?: string
  /** relative distance sailed before the next frame, for drawing the track */
  run: number
}

export const HELMS_ALEE = ['Helm’s a-lee', 'helms a lee', 'helms alee', 'helm a lee', 'helm alee', 'helmsa lee', 'hard a lee', 'hard alee']
export const GYBE_HO = ['Gybe-ho', 'gybe ho', 'jibe ho', 'jibe-ho', 'gybeho', 'jibeho']
export const PREPARE_TACK = ['Prepare to tack', 'Ready about']
export const PREPARE_GYBE = ['Prepare to gybe', 'Ready to gybe', 'prepare to jibe', 'ready to jibe']
const trimFor = (point: string) => [`Trim for ${point}`, `trim ${point}`]

const W = (sheet: Winch['sheet'], wraps: number): Winch => ({ sheet, wraps })

export const TACK: Frame[] = [
  {
    id: 'sail',
    title: 'Close-hauled on port tack',
    heading: 45,
    tiller: 0,
    boom: 10,
    jib: 12,
    winch: { port: W('lazy', 0), stbd: W('loaded', 3) },
    calls: [],
    crewSide: -1,
    jibAt: 1,
    helm: 'Sails close-hauled and looks out to windward for something to steer for after the tack.',
    crew: 'The jib sheet is loaded on the leeward (starboard) winch; the new sheet lies slack on the windward winch.',
    run: 1.7,
  },
  {
    id: 'prepare',
    title: 'Prepare to tack',
    heading: 45,
    tiller: 0,
    boom: 10,
    jib: 12,
    winch: { port: W('lazy', 1), stbd: W('loaded', 3) },
    calls: [
      { who: 'helm', text: 'Prepare to tack!', alt: 'Ready about!', accept: PREPARE_TACK },
      { who: 'jib', text: 'Ready!', accept: ['Ready'] },
    ],
    crewSide: -1,
    jibAt: 1,
    helm: 'Calls “Prepare to tack” (or “Ready about”) and picks a target about 90–100° off, on the windward beam.',
    crew: 'Gets ready to release the loaded jib sheet, puts at least one clockwise wrap of the new sheet on the windward winch, then answers “Ready”.',
    run: 1,
  },
  {
    id: 'helmsalee',
    title: 'Helm’s a-lee',
    heading: 20,
    tiller: 30,
    boom: 4,
    jib: 6,
    luff: true,
    winch: { port: W('lazy', 1), stbd: W('loaded', 3) },
    calls: [{ who: 'helm', text: 'Helm’s a-lee!', accept: HELMS_ALEE }],
    crewSide: -1,
    jibAt: 1,
    helm: 'Calls “Helm’s a-lee” and pushes the tiller to leeward. The bow swings up towards the wind.',
    crew: 'Holds the loaded sheet while the sails start to luff, and waits for the jib to come across.',
    run: 0.8,
  },
  {
    id: 'through',
    title: 'Bow through the wind',
    heading: 0,
    tiller: 30,
    boom: 0,
    jib: -4,
    luff: true,
    winch: { port: W('lazy', 1), stbd: W('free', 0) },
    calls: [],
    crewSide: -1,
    jibAt: 1,
    helm: 'Keeps the tiller over as the bow passes through the wind.',
    crew: 'As the jib blows across, releases the old sheet by pulling it straight up off the winch.',
    run: 0.6,
  },
  {
    id: 'newside',
    title: 'Sheet in on the new side',
    heading: -35,
    tiller: 0,
    boom: -9,
    jib: -12,
    winch: { port: W('loaded', 3), stbd: W('lazy', 0) },
    calls: [],
    crewSide: 1,
    jibAt: -1,
    helm: 'Centres the tiller as the bow approaches the target.',
    crew: 'Crew on the new side hardens the new sheet quickly and puts on one or two more wraps.',
    run: 0.8,
  },
  {
    id: 'stop',
    title: 'Stop the turn',
    heading: -48,
    tiller: -12,
    boom: -10,
    jib: -12,
    winch: { port: W('loaded', 3), stbd: W('lazy', 0) },
    calls: [],
    crewSide: 1,
    jibAt: -1,
    helm: 'Pushes the tiller briefly the other way to stop the turn, then centres it on the new course.',
    crew: 'Keeps tension on the sheet and locks it off.',
    run: 0.8,
  },
  {
    id: 'trim',
    title: 'Trim for close-hauled',
    heading: -45,
    tiller: 0,
    boom: -10,
    jib: -12,
    winch: { port: W('loaded', 3), stbd: W('lazy', 0) },
    calls: [{ who: 'helm', text: 'Trim for close-hauled!', accept: trimFor('close-hauled') }],
    crewSide: 1,
    jibAt: -1,
    helm: 'Calls “Trim for close-hauled”, naming the new point of sail.',
    crew: 'Trims the jib in or out until the telltales fly correctly.',
    run: 1.7,
  },
]

export const GYBE: Frame[] = [
  {
    id: 'sail',
    title: 'Broad reach on starboard tack',
    heading: 220,
    tiller: 0,
    boom: -50,
    jib: -40,
    winch: { port: W('loaded', 3), stbd: W('lazy', 0) },
    calls: [],
    crewSide: 1,
    jibAt: -1,
    helm: 'Sails a broad reach with the boom well out to port, and looks to leeward for something to steer for after the gybe.',
    crew: 'The jib sheet is loaded on the leeward (port) winch; the main trimmer holds the mainsheet.',
    run: 1.7,
  },
  {
    id: 'prepare',
    title: 'Prepare to gybe: centre the boom',
    heading: 220,
    tiller: 0,
    boom: -3,
    jib: -40,
    winch: { port: W('loaded', 3), stbd: W('lazy', 1) },
    calls: [
      { who: 'helm', text: 'Prepare to gybe!', alt: 'Ready to gybe!', accept: PREPARE_GYBE },
      { who: 'jib', text: 'Ready!', accept: ['Ready'] },
      { who: 'main', text: 'Ready!', accept: ['Ready'] },
    ],
    crewSide: 1,
    jibAt: -1,
    helm: 'Calls “Prepare to gybe” (or “Ready to gybe”), picks a target about 60–90° off on the leeward beam, and holds the course.',
    crew: 'Jib trimmer gets ready to release the loaded (leeward) sheet, puts at least one clockwise wrap on the windward winch and answers “Ready”. Main trimmer hauls the boom to the centreline, then answers “Ready”.',
    safety: 'The boom is far out on a broad reach, so it is centred before the boat changes course at all.',
    run: 1,
  },
  {
    id: 'gybeho',
    title: 'Gybe-ho',
    heading: 198,
    tiller: 20,
    boom: -3,
    jib: -28,
    winch: { port: W('loaded', 3), stbd: W('lazy', 1) },
    calls: [{ who: 'helm', text: 'Gybe-ho!', accept: GYBE_HO }],
    crewSide: 1,
    jibAt: -1,
    helm: 'Calls “Gybe-ho” and gently pushes the tiller to windward, away from the boom. The bow bears away.',
    crew: 'Heads down. The main trimmer keeps the boom held in the middle.',
    run: 0.9,
  },
  {
    id: 'stern',
    title: 'Stern through the wind',
    heading: 180,
    tiller: 0,
    boom: 3,
    jib: 0,
    luff: true,
    winch: { port: W('loaded', 3), stbd: W('lazy', 1) },
    calls: [],
    crewSide: 1,
    jibAt: -1,
    helm: 'Pauses the turn briefly as the stern passes through the wind. The boom flicks across, only a short way.',
    crew: 'Watches the boom come over; the jib trimmer waits for the jib to cross.',
    run: 0.7,
  },
  {
    id: 'across',
    title: 'Sails across',
    heading: 162,
    tiller: 16,
    boom: 30,
    jib: 30,
    winch: { port: W('free', 0), stbd: W('loaded', 3) },
    calls: [],
    crewSide: -1,
    jibAt: 1,
    helm: 'Carries on turning towards the target.',
    crew: 'Jib: the old sheet comes straight up off its winch, and the crew on the other side hardens the new sheet quickly with one or two more wraps. Main trimmer lets the boom out.',
    run: 0.9,
  },
  {
    id: 'stop',
    title: 'Stop the turn',
    heading: 136,
    tiller: -12,
    boom: 46,
    jib: 40,
    winch: { port: W('lazy', 0), stbd: W('loaded', 3) },
    calls: [],
    crewSide: -1,
    jibAt: 1,
    helm: 'As the bow nears the target, centres the tiller, pushes it briefly the other way to stop the turn, then centres it.',
    crew: 'Main and jib follow the boat round.',
    run: 0.8,
  },
  {
    id: 'trim',
    title: 'Trim for broad reach',
    heading: 140,
    tiller: 0,
    boom: 50,
    jib: 42,
    winch: { port: W('lazy', 0), stbd: W('loaded', 3) },
    calls: [{ who: 'helm', text: 'Trim for broad reach!', accept: trimFor('broad reach') }],
    crewSide: -1,
    jibAt: 1,
    helm: 'Calls “Trim for broad reach”.',
    crew: 'Main trimmer sets the main at about 90° to the wind. Jib trimmer eases the jib to about 90° to the wind, or until it starts to luff in the main’s wind shadow.',
    run: 1.7,
  },
]

/** The frame (index into TACK or GYBE) that shows each row of the “steps in order” question, row by row (#387) */
export const ORDER_ROW_FRAMES = [1, 1, 2, 3, 4, 5, 6]

/** Frames for the calls of a tack or gybe in order: prepare, “Ready”, the helm's call, then (whole manoeuvre) the trim call (#387) */
export const callFrames = (mode: Mode, n: 3 | 4) => [1, 1, 2, 6].slice(0, n).map(frame => ({ type: 'tackgybe' as const, mode, frame }))

export const FRAMES: Record<Mode, Frame[]> = { tack: TACK, gybe: GYBE }

/** The target the helm picks at “prepare”: the final heading, and the turn range the deck gives. */
export const TARGET: Record<Mode, { heading: number; turn: [number, number]; where: string }> = {
  tack: { heading: TACK[TACK.length - 1].heading, turn: [90, 100], where: 'windward beam' },
  gybe: { heading: GYBE[GYBE.length - 1].heading, turn: [60, 90], where: 'leeward beam' },
}

export const SPEAKER: Record<Speaker, string> = { helm: 'Helm', jib: 'Jib trimmer', main: 'Main trimmer' }

/** +1 when the wind comes over starboard, −1 over port, 0 head to wind or dead downwind. */
export function windSide(heading: number): -1 | 0 | 1 {
  const t = tackOf(norm(heading))
  return t === 'starboard' ? 1 : t === 'port' ? -1 : 0
}

export interface Pt {
  x: number
  y: number
}

/**
 * Dead-reckon the ground track: from each frame, sail `run` while the heading turns smoothly to the next frame's.
 * Returns each frame's position and a dense polyline (the last frame sails on for its own `run`).
 */
export function track(frames: Frame[], steps = 10): { at: Pt[]; line: Pt[] } {
  let p: Pt = { x: 0, y: 0 }
  const at: Pt[] = []
  const line: Pt[] = [p]
  frames.forEach((f, i) => {
    at.push(p)
    const next = frames[i + 1]?.heading ?? f.heading
    for (let k = 0; k < steps; k++) {
      const h = ((f.heading + ((next - f.heading) * (k + 0.5)) / steps) * Math.PI) / 180
      p = { x: p.x + (Math.sin(h) * f.run) / steps, y: p.y - (Math.cos(h) * f.run) / steps }
      line.push(p)
    }
  })
  return { at, line }
}

/** Scale and centre a set of points into a `w`×`h` box with `pad` margin (uniform scale, y down). */
export function fit(points: Pt[], w: number, h: number, pad: number) {
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const s = Math.min((w - 2 * pad) / (x1 - x0 || 1), (h - 2 * pad) / (y1 - y0 || 1))
  const ox = (w - (x1 - x0) * s) / 2 - x0 * s
  const oy = (h - (y1 - y0) * s) / 2 - y0 * s
  return (p: Pt): Pt => ({ x: ox + p.x * s, y: oy + p.y * s })
}
