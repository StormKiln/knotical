import { sample } from '../lib/random'

/**
 * Section 12 facts, shared by the lesson text, the explainers (heel and helm, lee shore, emergency drill)
 * and the question bank, so the exam answers live in one place. Source: the handout's practice paper key,
 * Section C Q5–Q12.
 */

/** Section C Q5: the two criteria for reducing sail as the wind increases. */
export const REEF_SIGNS = ['Excessive heel', 'Strong weather helm'] as const

/** Section C Q7. */
export const WEATHER_HELM = 'The boat’s tendency to turn towards the wind, so you have to hold the tiller to windward to sail straight.'

/** Section C Q6: two reasons heel is inefficient. */
export const HEEL_COSTS = ['The boat makes a lot of leeway', 'You need lots of rudder to hold a straight course'] as const
export const HEEL_COSTS_PROSE = 'The boat makes a lot of leeway, and you have to drag the rudder sideways to hold a straight course.'

/** Standard item 27: a typical sail-reduction sequence (the order depends on the boat and rig). */
export const REEF_STEPS = [
  { short: 'Depower', long: 'Depower: flatten the sails (outhaul, cunningham, halyard tension), drop the traveller, ease the main in gusts.' },
  { short: 'Reduce headsail', long: 'Reduce the headsail: partly furl the genoa, or change down to a smaller jib.' },
  { short: 'First reef', long: 'Put the first reef in the mainsail.' },
  { short: 'Second reef', long: 'Second reef, and reduce the headsail further.' },
  { short: 'Storm sails', long: 'Storm jib and deepest reef, or drop the main altogether.' },
] as const

/** Section C Q8. */
export const LEE_SHORE = {
  what: 'The shore to leeward of your boat: downwind of you, the one the wind is blowing towards. It need not be land: another boat, a dock or a large buoy downwind counts too.',
  why: 'You could be blown onto it and shipwrecked. If anything goes wrong (engine fails, sail tears, anchor drags) leeway and the waves, which steepen and break near land, push you onto it, and clawing off upwind is hard.',
}

export type EmergencyId = 'aground' | 'prop' | 'shroud' | 'forestay' | 'drag' | 'fire' | 'capsize' | 'leak' | 'steering' | 'tide'

export interface Emergency {
  id: EmergencyId
  /** "The boat runs aground" */
  what: string
  /** the handout's FIRST action (Section C Q12) */
  first: string
  /** the follow-up, one step per entry */
  steps: string[]
  /** accepted typed answers, for the first actions short enough to type */
  typed?: string[]
  /** why, for the typed question's explanation */
  typedWhy?: string
  /** drill scenario cards: the same emergency as it might actually happen */
  scenes: string[]
}

export const EMERGENCIES: Emergency[] = [
  {
    id: 'aground',
    what: 'The boat runs aground',
    first: 'Determine whether the crew and boat are in danger',
    steps: ['Check for leaks.', 'Then try to get off: reverse off the way you came, heel the boat, lighten it, or kedge off.'],
    scenes: ['Cutting the corner of a shoal at 1400, the keel thumps and the boat stops dead.', 'Ghosting into a bay you don’t know, there’s a soft crunch and the bow lifts.'],
  },
  {
    id: 'prop',
    what: 'The propeller is fouled',
    first: 'Stop the engine',
    steps: ['Sail if you can.', 'Only try to clear it when it’s safe to do so, with the engine off; don’t send anyone into cold or rough water.'],
    typed: ['stop the engine', 'stop engine', 'turn off the engine', 'turn the engine off', 'kill the engine', 'shut off the engine', 'shut down the engine', 'engine off', 'switch off the engine'],
    typedWhy: 'Stop the engine before anything else, then sail if you can.',
    scenes: ['Motoring out of the marina at 0900, the engine labours and a loud thud comes from under the stern: a stray dock line.', 'Motoring through a thick weed bed, the boat shudders and the engine note drops.'],
  },
  {
    id: 'shroud',
    what: 'A shroud breaks',
    first: 'Tack',
    steps: ['Tacking puts the broken side to leeward and takes the load off it.', 'Then rig a halyard as a temporary shroud and reduce sail.'],
    typed: ['tack', 'tacking', 'tack the boat', 'tack immediately', 'tack away'],
    typedWhy: 'Tack, so the broken shroud is on the leeward (unloaded) side.',
    scenes: ['Beating up the lake at 1500, there’s a bang from the windward side and a wire whips across the deck.', 'Close-hauled in a building breeze, the windward shroud lets go at the chainplate.'],
  },
  {
    id: 'forestay',
    what: 'The forestay breaks',
    first: 'Turn downwind',
    steps: ['Bearing away puts the load on the backstay.', 'Use the jib halyard as a temporary forestay.'],
    typed: ['turn downwind', 'bear away', 'bear off', 'head downwind', 'run downwind', 'turn down wind', 'go downwind', 'turn away from the wind'],
    typedWhy: 'Turn downwind, so the load goes onto the backstay.',
    scenes: ['On a close reach at 1100, a crack from the bow, and the genoa luff sags away from the mast.', 'Pounding into a short chop, the forestay parts at the stemhead fitting.'],
  },
  {
    id: 'drag',
    what: 'The anchor drags',
    first: 'Increase scope',
    steps: ['If it still drags, re-set or re-anchor, start the engine, and consider a second anchor.'],
    typed: ['increase scope', 'increase the scope', 'more scope', 'let out more scope', 'let out more rode', 'pay out more rode', 'let out more chain', 'let out more line', 'let out rode'],
    typedWhy: 'Increase scope: let out more rode so the pull is flatter and the anchor can bite.',
    scenes: ['At 0200 the wind fills in and the shore lights are sliding past: the anchor is dragging.', 'Lunch at anchor; a gust heels the boat and the transit on shore starts to open up.'],
  },
  {
    id: 'fire',
    what: 'The boat catches fire',
    first: 'Sound an alarm and ensure crew safety',
    steps: ['Shut off fuel.', 'Fight the fire at its base.', 'Call Mayday if it isn’t out quickly.'],
    scenes: ['Making coffee at 0700, the galley stove flares and the curtain above it catches.', 'A smell of burning plastic from the engine compartment, then smoke from the companionway.'],
  },
  {
    id: 'capsize',
    what: 'The boat capsizes',
    first: 'Confirm the presence and safety of the crew',
    steps: ['Stay with the boat and signal for help.'],
    scenes: ['A squall hits at 1600 and lays the boat flat; water pours in over the coaming and it goes over.', 'Caught by a violent gust on a reach, the boat goes over and everyone is in the water.'],
  },
  {
    id: 'leak',
    what: 'The boat springs a leak',
    first: 'Bail or pump to find the extent and source',
    steps: ['Then plug it (rags, closing seacocks, or the soft wooden plugs kept tied to each through-hull).', 'Call for help if you can’t keep up.'],
    scenes: ['At 2200 the cabin sole is wet underfoot, and there’s water sloshing over the floorboards.', 'The bilge pump keeps cycling on and off, and the water in the bilge is rising.'],
  },
  {
    id: 'steering',
    what: 'The steering fails',
    first: 'Devise other ways to control the boat',
    steps: ['Fit the emergency tiller, balance the sails, or heave to.', 'Anchor if you’re drifting into danger.'],
    scenes: ['Mid-channel at 1300 the wheel spins freely: the steering cable has parted.', 'The tiller comes away in your hand, the boat rounds up, and the sails start to flog.'],
  },
  {
    id: 'tide',
    what: 'The boat grounds at anchor',
    first: 'Consult the chart and tide table',
    steps: ['Work out whether the tide is rising or falling and how much water you’ll get.', 'Prevention is the same: check both before anchoring.'],
    typed: ['consult the chart and tide table', 'consult chart and tide table', 'check the chart and tide table', 'check chart and tide table', 'consult the chart and tide tables', 'check the chart and tide tables', 'chart and tide table', 'chart and tide tables', 'check the tide table and chart', 'consult the tide table and chart'],
    typedWhy: 'Consult the chart and tide table: is the tide rising or falling, and how much water will you get?',
    scenes: ['Anchored in a quiet cove at 0500, you wake to the boat leaning and the keel resting on the bottom.', 'Swinging at anchor in the afternoon, the depth sounder reads zero and the boat has stopped swinging.'],
  },
]

export const emergency = (id: EmergencyId) => EMERGENCIES.find(e => e.id === id)!

/** The follow-up as one line of prose, for explanations and the reference cards. */
export const followUp = (e: Emergency) => e.steps.join(' ')

/** These three first actions all put crew safety first, so a student naming one for another emergency isn't wrong: never offer them as each other's distractors. */
export const CREW_SAFETY = new Set(['Determine whether the crew and boat are in danger', 'Sound an alarm and ensure crew safety', 'Confirm the presence and safety of the crew'])

/** Three wrong first actions for `e`, drawn from the other emergencies. */
export function firstActionDistractors(e: Emergency, n = 3): string[] {
  const pool = EMERGENCIES.filter(o => o.first !== e.first && !(CREW_SAFETY.has(e.first) && CREW_SAFETY.has(o.first)))
  return sample(pool, n).map(o => o.first)
}

export const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
