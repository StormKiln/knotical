/**
 * Facts behind the fire and refuelling widgets. Sources: the course handout (5BC/10BC extinguishers,
 * "B: liquid & gas; C: electrical"; exam key: methane from the head or holding tank and hydrogen from
 * batteries are the often-overlooked gases) and the Transport Canada Safe Boating Guide (refuelling
 * procedure, run the blower at least four minutes, sniff the bilge; propane and gasoline vapour are
 * heavier than air). The Section III Part A deck (Advantage Boating, 2014) adds the four explosion hazards
 * (slide 33: hydrogen, methane, propane in the bilge, gasoline or diesel) and the 13-step fuelling procedure
 * (slides 35 to 37).
 */
import type { BoatGas, BurnItem, FireSide } from '../../visuals/spec'

export const SIDES: Record<FireSide, { name: string; action: string; how: string; aboard: string }> = {
  fuel: {
    name: 'Fuel',
    action: 'Take away the fuel',
    how: 'Starve it: shut off the supply.',
    aboard: 'Shut off the fuel and the propane at the tank, and stop the engine. A fire with nothing left to burn goes out.',
  },
  heat: {
    name: 'Heat',
    action: 'Take away the heat',
    how: 'Cool it below the temperature it burns at.',
    aboard: 'Water cools, but only on class A fires (wood, cloth, paper). On burning gasoline it spreads the fire, and on wiring it conducts electricity.',
  },
  oxygen: {
    name: 'Oxygen',
    action: 'Take away the oxygen',
    how: 'Smother it.',
    aboard: 'A BC extinguisher aimed at the base of the flames, a lid on a burning pot, or a fire blanket cuts off the air.',
  },
}

export type FireClass = 'A' | 'B' | 'C'

export const CLASSES: Record<FireClass, { name: string; examples: string; shape: 'triangle' | 'square' | 'circle'; color: string }> = {
  A: { name: 'Ordinary combustibles', examples: 'wood, paper, cloth', shape: 'triangle', color: '#176c3b' },
  B: { name: 'Flammable liquids and gases', examples: 'gasoline, oil, propane', shape: 'square', color: '#d2232a' },
  C: { name: 'Electrical', examples: 'live wiring and equipment', shape: 'circle', color: '#2f63c8' },
}

export const BURNING: { id: BurnItem; name: string; cls: FireClass; why: string }[] = [
  { id: 'cushions', name: 'Cockpit cushions and a sail bag', cls: 'A', why: 'Cloth and foam are ordinary combustibles: class A. They leave ash, and water can cool them.' },
  { id: 'gasoline', name: 'Spilled gasoline in the engine bay', cls: 'B', why: 'A flammable liquid: class B. Never use water; it floats the burning fuel and spreads it.' },
  { id: 'wiring', name: 'Smoking wiring behind the switch panel', cls: 'C', why: 'Live electrical equipment: class C. Cut the power if you can, and never use water.' },
  { id: 'propane', name: 'Propane burning at a stove hose', cls: 'B', why: 'A flammable gas: class B (the handout: “B: liquid & gas”). Shut the gas off at the tank first.' },
  { id: 'charts', name: 'Paper charts and the logbook', cls: 'A', why: 'Paper is an ordinary combustible: class A.' },
  { id: 'charger', name: 'A sparking battery charger', cls: 'C', why: 'Electrical equipment: class C. Your 5BC covers it; cut the power first.' },
]

export const burnItem = (id: BurnItem) => BURNING.find(b => b.id === id)!

/** Is the boat's required BC extinguisher rated for this class of fire? */
export const bcCovers = (c: FireClass) => c === 'B' || c === 'C'

export interface GasInfo {
  name: string
  source: string
  heavier: boolean
  overlooked: boolean
  collects: string
  prevent: string
  clear: string
  /** how the course deck names this hazard (slide 33) */
  deck: string
  /** a note on where the deck goes further */
  deckNote?: string
}

export const GASES: Record<BoatGas, GasInfo> = {
  gasoline: {
    name: 'Gasoline vapour',
    source: 'The engine’s fuel tank and lines',
    heavier: true,
    overlooked: false,
    collects: 'Heavier than air: it sinks into the bilge and waits for a spark.',
    prevent: 'Before starting a gas engine, run the blower at least 4 minutes and sniff the bilge.',
    clear: 'Run the blower',
    deck: 'Gasoline or diesel fuel',
    deckNote: 'The course deck says “gasoline or diesel fuel”. Diesel gives off far less vapour and is much harder to ignite, so it is the safer fuel, but it still burns, and every spill is a fire and pollution hazard.',
  },
  propane: {
    name: 'Propane',
    source: 'The galley stove supply',
    heavier: true,
    overlooked: false,
    collects: 'Heavier than air: a leak flows down and pools in the bilge.',
    prevent: 'Fit a solenoid and a sniffer, and turn the gas off at the tank after every use.',
    clear: 'Shut it off and ventilate',
    deck: 'Propane in the bilge area',
    deckNote: 'Keep the tank in a sealed propane locker that drains overboard, so a leak at the tank runs over the side instead of into the bilge. A solenoid, switched from the galley, shuts the gas off at the tank.',
  },
  hydrogen: {
    name: 'Hydrogen',
    source: 'Batteries, while they charge',
    heavier: false,
    overlooked: true,
    collects: 'Lighter than air: it rises and gathers high in the battery box and under the deckhead.',
    prevent: 'Ventilate the battery compartment, keep sparks and flames away, and don’t overcharge.',
    clear: 'Ventilate up high',
    deck: 'Hydrogen from battery charging',
  },
  methane: {
    name: 'Methane',
    source: 'The head (toilet) and holding tank',
    heavier: false,
    overlooked: true,
    collects: 'Lighter than air: it rises from the holding tank into the cabin.',
    prevent: 'Keep the holding tank vent clear and ventilate the head.',
    clear: 'Ventilate up high',
    deck: 'Methane from the holding tank',
  },
}

/* ---------- refuelling ---------- */

/** What the refuelling scene shows. */
export interface RefuelState {
  engine: boolean
  /** passengers still aboard */
  aboard: boolean
  /** the stern-rail barbecue is lit */
  flame: boolean
  noSmoking: boolean
  /** electrical switches and batteries on */
  power: boolean
  /** hatches, ports and doors shut */
  closed: boolean
  tankAshore: boolean
  blower: boolean
  /** shown on this step only */
  nozzle?: boolean
  filling?: boolean
  capacity?: boolean
  spill?: boolean
  rag?: boolean
  timer?: boolean
  sniff?: boolean
  batterySwitch?: boolean
  /** what the step is about, ringed in the scene */
  focus?: 'line' | 'engine' | 'people' | 'flame' | 'smoke' | 'battery' | 'hatches' | 'tank' | 'nozzle' | 'gauge' | 'rag' | 'blower' | 'vent'
}

type Persistent = Pick<RefuelState, 'engine' | 'aboard' | 'flame' | 'noSmoking' | 'power' | 'closed' | 'tankAshore' | 'blower'>

export interface RefuelStep {
  /** the deck's step number (slides 35 to 37); null for the Transport Canada guide's extra step */
  n: number | null
  group: 'before' | 'fill' | 'after'
  title: string
  body: string
  /** what this step changes for good */
  set?: Partial<Persistent>
  /** what shows on this step only */
  show?: Omit<RefuelState, keyof Persistent>
}

/**
 * The fuelling procedure in the course deck's order (slides 35 to 37: "it’s the law"), plus one step from the
 * Transport Canada Safe Boating Guide, marked n: null: open up and air the boat out after fuelling.
 */
export const REFUEL_STEPS: RefuelStep[] = [
  { n: 1, group: 'before', title: 'Moor securely', body: 'Tie up securely to the fuel dock so the boat can’t move and spill fuel.', show: { focus: 'line' } },
  { n: 2, group: 'before', title: 'Shut off all engines', body: 'Stop the engine (and any generator).', set: { engine: false }, show: { focus: 'engine' } },
  { n: 3, group: 'before', title: 'Passengers ashore', body: 'Insist that everyone except the person fuelling goes ashore.', set: { aboard: false }, show: { focus: 'people' } },
  { n: 4, group: 'before', title: 'Put out all open flames', body: 'Stoves, heaters, barbecues and pilot lights: all out.', set: { flame: false }, show: { focus: 'flame' } },
  { n: 5, group: 'before', title: 'No smoking', body: 'Nobody smokes while you refuel.', set: { noSmoking: true }, show: { focus: 'smoke' } },
  { n: 6, group: 'before', title: 'Electrics and batteries off', body: 'Turn off electrical switches and the battery switch, and don’t use electrical devices: any switch can spark.', set: { power: false }, show: { focus: 'battery', batterySwitch: true } },
  { n: 7, group: 'before', title: 'Close everything up', body: 'Close all windows, ports, hatches and cabin doors so vapour can’t get below.', set: { closed: true }, show: { focus: 'hatches' } },
  { n: 8, group: 'before', title: 'Portable tanks ashore', body: 'Take portable tanks off the boat and fill them on the dock.', set: { tankAshore: true }, show: { focus: 'tank' } },
  { n: 9, group: 'fill', title: 'Ground the nozzle', body: 'Keep the nozzle touching the filler pipe so static can’t build up and spark.', show: { nozzle: true, filling: true, focus: 'nozzle' } },
  { n: 10, group: 'fill', title: 'Know your capacity: don’t overfill', body: 'Know how much your tank holds and stop short of full, leaving room for the fuel to expand. You have a duty to keep fuel out of the hull and the water.', show: { nozzle: true, capacity: true, focus: 'gauge' } },
  { n: 11, group: 'after', title: 'Wipe up spills', body: 'Wipe up any spilled fuel, and dispose of the rag properly ashore: a fuel-soaked rag is a fire hazard.', show: { spill: true, rag: true, focus: 'rag' } },
  { n: null, group: 'after', title: 'Open up and air it out', body: 'Open the hatches, ports and doors again to air the boat out.', set: { closed: false }, show: { focus: 'hatches' } },
  { n: 12, group: 'after', title: 'Run the blower 4 minutes', body: 'Run the engine compartment blower for at least 4 minutes immediately before starting a gasoline engine.', set: { blower: true }, show: { timer: true, focus: 'blower' } },
  { n: 13, group: 'after', title: 'Sniff before starting', body: 'Check the air from the blower vent (and the bilge) for fuel vapour. Smell gasoline? Don’t start: find the leak. No smell: start the engine.', show: { sniff: true, focus: 'vent' } },
]

export const REFUEL_GROUPS: Record<RefuelStep['group'], string> = { before: 'Before you fill', fill: 'Filling', after: 'After filling' }

const START: Persistent = { engine: true, aboard: true, flame: true, noSmoking: false, power: true, closed: false, tankAshore: false, blower: false }

/** The scene at step i: every earlier step’s lasting changes, plus this step’s own extras. */
export function refuelState(i: number): RefuelState {
  const s = { ...START }
  for (let k = 0; k <= i && k < REFUEL_STEPS.length; k++) Object.assign(s, REFUEL_STEPS[k].set)
  return { ...s, ...REFUEL_STEPS[Math.min(i, REFUEL_STEPS.length - 1)]?.show }
}

/** The course deck's 13 steps, in order, for the put-them-in-order mode. */
export const DECK_REFUEL_ORDER = REFUEL_STEPS.filter(s => s.n !== null).map(s => s.title)

/** Quiz visuals ({ type: 'refuel', step }) were numbered for the earlier 8-scene sequence: map them onto the steps above. */
export const LEGACY_REFUEL_SCENE = [2, 5, 6, 7, 8, 10, 12, 13]

/** How many items sit in their right place. */
export const placedRight = (given: readonly string[], correct: readonly string[] = DECK_REFUEL_ORDER) => given.filter((g, i) => g === correct[i]).length

/** Seconds the sped-up blower timer in the refuelling scene takes to count down the 4 minutes. */
export const BLOWER_DEMO_SECONDS = 8
