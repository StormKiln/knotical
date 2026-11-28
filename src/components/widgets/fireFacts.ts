/**
 * Facts behind the fire and refuelling widgets. Sources: the course handout (5BC/10BC extinguishers,
 * "B: liquid & gas; C: electrical"; exam key: methane from the head or holding tank and hydrogen from
 * batteries are the often-overlooked gases) and the Transport Canada Safe Boating Guide (refuelling
 * procedure, run the blower at least four minutes, sniff the bilge; propane and gasoline vapour are
 * heavier than air).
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
  A: { name: 'Ordinary combustibles', examples: 'wood, paper, cloth', shape: 'triangle', color: '#1f8a4c' },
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

export const GASES: Record<BoatGas, { name: string; source: string; heavier: boolean; overlooked: boolean; collects: string; prevent: string; clear: string }> = {
  gasoline: {
    name: 'Gasoline vapour',
    source: 'The engine’s fuel tank and lines',
    heavier: true,
    overlooked: false,
    collects: 'Heavier than air: it sinks into the bilge and waits for a spark.',
    prevent: 'Before starting a gas engine, run the blower at least 4 minutes and sniff the bilge.',
    clear: 'Run the blower',
  },
  propane: {
    name: 'Propane',
    source: 'The galley stove supply',
    heavier: true,
    overlooked: false,
    collects: 'Heavier than air: a leak flows down and pools in the bilge.',
    prevent: 'Fit a solenoid and a sniffer, and turn the gas off at the tank after every use.',
    clear: 'Shut it off and ventilate',
  },
  hydrogen: {
    name: 'Hydrogen',
    source: 'Batteries, while they charge',
    heavier: false,
    overlooked: true,
    collects: 'Lighter than air: it rises and gathers high in the battery box and under the deckhead.',
    prevent: 'Ventilate the battery compartment, keep sparks and flames away, and don’t overcharge.',
    clear: 'Ventilate up high',
  },
  methane: {
    name: 'Methane',
    source: 'The head (toilet) and holding tank',
    heavier: false,
    overlooked: true,
    collects: 'Lighter than air: it rises from the holding tank into the cabin.',
    prevent: 'Keep the holding tank vent clear and ventilate the head.',
    clear: 'Ventilate up high',
  },
}

/** The refuelling procedure, one scene per step (Transport Canada Safe Boating Guide; the lesson’s steps). */
export const REFUEL_STEPS: { title: string; body: string }[] = [
  { title: 'Tie up, passengers off', body: 'Tie up securely to the fuel dock and get everyone else off the boat.' },
  { title: 'Everything off', body: 'Stop the engine. Turn off all electrical equipment, stoves and pilot lights. No smoking.' },
  { title: 'Close up', body: 'Close hatches, ports and doors so vapour can’t get below.' },
  { title: 'Portable tanks ashore', body: 'Take portable tanks off the boat and fill them on the dock.' },
  { title: 'Fill carefully', body: 'Keep the nozzle touching the fill pipe so static can’t spark. Don’t overfill: leave room for the fuel to expand.' },
  { title: 'Wipe up spills', body: 'Wipe up any spilled fuel straight away.' },
  { title: 'Open up and ventilate', body: 'Open the hatches and ports and run the blower for at least 4 minutes.' },
  { title: 'Sniff, then start', body: 'Sniff the bilge. Smell gasoline? Don’t start: find the leak. No smell: start the engine.' },
]

/** Seconds the sped-up blower timer in the refuelling scene takes to count down the 4 minutes. */
export const BLOWER_DEMO_SECONDS = 8
