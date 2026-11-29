import type { SailPlanId } from './heel'
import type { EmergencyId } from '../content/seamanship'
import type { KnotId } from './knotShapes'
import type { CloudId } from '../content/clouds'
import type { AnchorId } from '../content/terms'
import type { Level, Situation } from './anchorage'
import type { RowKind } from './rightOfWay'
import type { HornPattern } from '../lib/horn'
import type { KitId } from './SafetyKit'

export type BuoyKind =
  | 'port'
  | 'starboard'
  | 'port-bif'
  | 'starboard-bif'
  | 'port-day'
  | 'starboard-day'
  | 'port-junction-day'
  | 'starboard-junction-day'
  | 'fairway'
  | 'isolated'
  | 'N'
  | 'E'
  | 'S'
  | 'W'
  | 'cautionary'
  | 'anchorage'
  | 'swimming'
  | 'mooring'
  | 'hazard'
  | 'keepout'
  | 'control'
  | 'information'
  | 'diving'
  | 'odas'

/** sail: hull sidelights + sternlight; tricolour: the same arcs in one masthead lantern; redgreen: hull lights plus all-round red over green at the masthead */
export type LightVessel = 'sail' | 'tricolour' | 'redgreen' | 'power' | 'anchor' | 'small'

export type ChartSym =
  | 'sounding'
  | 'decimetres'
  | 'drying'
  | 'outofpos'
  | 'bottom'
  | 'dangerline'
  | 'rock'
  | 'awash'
  | 'covers'
  | 'kelp'
  | 'cable'
  | 'flood'
  | 'ebb'
  | 'wreck'
  | 'dangerwreck'
  | 'light'
  | 'islet'

export interface RowBoat {
  x: number
  y: number
  heading: number
  type: 'sail' | 'power'
  label: string
  /** a short caption drawn under the boat: "Fishing", "Not under command" (#372) */
  tag?: string
}
export interface RowScenario {
  boats: RowBoat[]
  /** which side of the picture the wind blows from: 0 top (the default), 90 right, 180 bottom, 270 left (#372) */
  wind?: 0 | 90 | 180 | 270
  /** label of the boat you are at the helm of: outlined and marked "You" */
  you?: string
  /** label of a sailboat whose tack you can't make out: drawn without sails, with a question mark */
  unsure?: string
}

/** A boat in a multi-boat right-of-way scene; 'motoring' is a sailboat with its engine running (power-driven). */
export interface FleetBoat {
  x: number
  y: number
  heading: number
  type: 'sail' | 'power' | 'motoring'
  label: string
}
export interface FleetScenario {
  boats: FleetBoat[]
  /** what the boats converge on: the handout's balloon (default) or nothing (the deck's four-boat figure) */
  centre?: 'balloon' | 'none'
}

export type VisualSpec =
  | { type: 'buoy'; buoy: BuoyKind; num?: number }
  | { type: 'lights'; vessel: LightVessel; aspect: number }
  | { type: 'pos'; heading: number; labels?: boolean }
  /** one still frame (index into FRAMES) of the tack or gybe animation (#387) */
  | { type: 'tackgybe'; mode: 'tack' | 'gybe'; frame: number }
  /** one frame of the anchoring side view: setting the anchor (STEPS) or weighing it (WEIGH) (#387) */
  | { type: 'anchorseq'; phase: 'set' | 'weigh'; frame: number }
  /** `avoid` is the case's kind and answer, so the quiz can play the avoiding action once the question is answered (#379) */
  | { type: 'row'; scenario: RowScenario; avoid?: { kind: RowKind; answer: 'A' | 'B' | 'both' } }
  | { type: 'fleet'; scenario: FleetScenario; focus?: string }
  | { type: 'symbol'; sym: ChartSym }
  /** a light character as a Chart 1 period bar with a blinking lamp, e.g. `Oc(2) R 8s` (lightRhythm.ts, #234); `watch` is the lamp alone with a stopwatch, the bar slides in once answered, `lampOnly` just the lamp (#383) */
  | { type: 'lightchar'; char: string; lampOnly?: boolean; watch?: boolean }
  /** a sound signal with a Play button (never autoplays); `listen` hides the pattern until answered, `after` shows the signal only once answered (#382) */
  | { type: 'horn'; pattern: HornPattern; mode?: 'listen' | 'after' | 'options' }
  /** several signals to hear, one Play button each (#382) */
  | { type: 'hornset'; patterns: HornPattern[] }
  | { type: 'flag'; flag: 'diver' | 'alpha' }
  /** the icon of one required safety item (PFD, heaving line, flares ...), from the safety-kit figure */
  | { type: 'kit'; id: KitId }
  | { type: 'docklines'; highlight: string; layout?: 'bowin' | 'alongside' }
  /** the 14 July tide graph; `mark` is a cursor at that many minutes after midnight PST (the axis then reads in DST), as a string */
  | { type: 'tidegraph'; mark?: string; reveal?: TideReveal }
  /** the anchor rode paid out to the keyed length, drawn once the question is answered (#384); nothing is shown while it is asked */
  | { type: 'scope'; charted: number; rise: number; bow: number; ratio: number }
  | { type: 'currentgraph' }
  | { type: 'channel'; channel: ChannelSpec }
  | { type: 'heel'; kn: number; sail: SailPlanId }
  | { type: 'leeshore'; wind: number }
  | { type: 'emergency'; id: EmergencyId }
  /** a knot drawing: finished, or one step of tying it (#237) */
  | { type: 'knot'; id: KnotId; step?: number }
  | SafetyVisual
  /** dividers laid on a chart's latitude scale, points at minutes `from` and `to` past 45° N */
  | { type: 'latscale'; from: number; to: number }
  /** a chart compass rose, inner (magnetic) ring turned by `variation` degrees (west negative) (#236) */
  | { type: 'compassrose'; variation: number }
  /** a slice through the jib luff showing which telltale is streaming */
  | { type: 'telltales'; state: 'both' | 'windward' | 'leeward' }
  /** a boat with an arrow turning it towards (heading up) or away from (bearing away) the wind */
  | { type: 'turn'; heading: number; up: boolean }
  /** Rule 7 by eye: B approaches A (you, at the helm); `drift` is the change in its bearing over the run, 0 steady, -8 drawing ahead, 8 drawing aft (#386) */
  /** a night scene that changes: the vessel turns (`to.aspect`) or its lights are switched (`to.vessel`), then settles; plays once with a Replay button, two still panels under reduced motion (#388) */
  | { type: 'nightwatch'; vessel: LightVessel; aspect: number; to: { vessel?: LightVessel; aspect?: number } }
  | { type: 'bearing'; side: 'starboard' | 'port'; start: number; drift: number }
  /** a compass rose with the wind blowing in from `from` */
  | { type: 'windfrom'; from: number }
  /** a motorboat `dist` metres off an Ontario shore at `kmh` (the shoreline speed rule, #197) */
  | { type: 'speedzone'; dist: number; kmh: number }
  /** a close-up of one cloud from the cloud atlas (#212) */
  | { type: 'cloud'; cloud: CloudId }
  /** one stage of the thunderstorm / squall-line approach (index into SQUALL_STAGES), under full sail (#214) */
  | { type: 'squall'; step: number }
  /** the helm's-eye view of a range's two marks, `offset` metres off the line (negative left), by day or night (#238) */
  | { type: 'range'; offset: number; night?: boolean }
  /** a drawing of one anchor type, for “Which anchor is this?” (#232) */
  | { type: 'anchor'; id: AnchorId }
  /** the “Pick the anchorage” cove with some lettered spots; `circle` draws one spot's swing circle (#241) */
  | { type: 'anchorage'; letters: string[]; wind: number; circle?: { spot: string; situation: Situation; level: Level }; keyed?: { spot: string; situation: Situation; level: Level } }

/** What a tide question shows once answered: the 14 July graph with a cursor at `at` (and `also`), and/or the boat over the seabed there (`charted`), or at a tide `height` with no graph. */
export interface TideReveal {
  at?: number
  also?: number
  charted?: number
  height?: number
}

/** A small harbour-entrance chart for the preferred-channel question: drawn returning from sea (bottom to top). */
export interface ChannelSpec {
  /** colour order of the bifurcation buoy, top band first: RGR (treat as starboard hand) or GRG (treat as port hand) */
  bif: 'RGR' | 'GRG'
  /** candidate routes, labelled A, B, C in this order */
  routes: ChannelRoute[]
  /** draw a range (leading line) up the entrance, with a boat `offset` metres off it: negative left, positive right (#238) */
  range?: { offset: number }
  /** the keyed route, highlighted once the question is answered (#379) */
  answer?: ChannelRoute
  /** draw the marks as small pictures (default) or as paper-chart symbols: leaning buoy outlines, daybeacon squares and triangles, magenta light flares */
  symbols?: 'pictures' | 'chart'
}

/** left: up the left-hand branch; right: up the right-hand branch; outside: wrong side of the fairway buoy and the entrance marks */
export type ChannelRoute = 'left' | 'right' | 'outside'

/* ---------- safety explainers (#42) ---------- */

/** Regions of the hypothermia body figure. */
export type BodyRegion = 'head' | 'chest' | 'armpits' | 'groin' | 'arms' | 'legs'
/** Positions in cold water. */
export type Posture = 'swim' | 'help' | 'huddle' | 'tread' | 'drownproof'
/** The three sides of the fire triangle. */
export type FireSide = 'fuel' | 'heat' | 'oxygen'
/** Explosive gases on board. */
export type BoatGas = 'gasoline' | 'propane' | 'hydrogen' | 'methane'
/** Things that can burn on board, for the extinguisher-class sorter. */
export type BurnItem = 'cushions' | 'charts' | 'gasoline' | 'propane' | 'wiring' | 'charger'

export type SafetyVisual =
  | { type: 'body'; marks?: { label: string; region: BodyRegion }[]; pack?: BodyRegion }
  | { type: 'posture'; posture: Posture }
  | { type: 'firetriangle'; blank?: FireSide }
  | { type: 'burning'; item: BurnItem }
  | { type: 'gases'; gas: BoatGas }
  | { type: 'refuel'; step: number }
