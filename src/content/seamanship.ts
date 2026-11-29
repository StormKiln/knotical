import { sample } from '../lib/random'

/**
 * Section 12 facts, shared by the lesson text, the explainers (heel and helm, lee shore, emergency drill)
 * and the question bank, so the exam answers live in one place. Source: the handout's practice paper key,
 * Section C Q5–Q12, and the Section VII Part D deck (Knots and Emergencies, slides 8–23) for the fuller procedures.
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

export type EmergencyId = 'aground' | 'prop' | 'shroud' | 'forestay' | 'backstay' | 'halyard' | 'drag' | 'fire' | 'capsize' | 'leak' | 'steering' | 'tide'

export interface Emergency {
  id: EmergencyId
  /** "The boat runs aground" */
  what: string
  /** the handout's FIRST action (Section C Q12) */
  first: string
  /** the follow-up, one step per entry */
  steps: string[]
  /** the Section VII Part D deck's fuller procedure (slides 10–23), shown under "More" on the drill's answer card and the reference cards */
  more?: string[]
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
    more: [
      'Hit a rock hard and holed or leaking badly? Leave her where she is until professional help arrives.',
      'On sand or mud, motor or sail off. Motoring, watch the engine temperature: stirred-up mud can block the cooling water intake. Running downwind, a quick gybe may free you; beating, a quick tack.',
      'Kedge off: row or carry the anchor out to deep water, lead the rode through a fairlead to your biggest winch, and grind.',
      'Heel her: crew and gear to one side or out on the boom, harden the sails in a breeze, or take a line from the main halyard to another boat, a tree, something solid ashore or an anchor.',
      'Lighten ship: crew and heavy gear into the dinghy.',
      'A tow from another pleasure boat is the very last resort (damaged boats, snapping lines). If nothing works and no rising water is coming, call a commercial tow.',
    ],
    scenes: ['Cutting the corner of a shoal at 1400, the keel thumps and the boat stops dead.', 'Ghosting into a bay you don’t know, there’s a soft crunch and the bow lifts.'],
  },
  {
    id: 'prop',
    what: 'The propeller is fouled',
    first: 'Stop the engine',
    steps: ['Sail if you can.', 'Only try to clear it when it’s safe to do so, with the engine off; don’t send anyone into cold or rough water.'],
    more: [
      'Sail to your destination and radio for a tow in.',
      'Or sail to a calm anchorage, turn the shaft by hand with the engine off and try to unwind whatever is wrapped round it.',
      'Or, in calm, warm water only, put a crew member over the side on a safety harness and a line to the boat to cut it away. Cold water brings cold-water shock (see the Cold water section): don’t.',
      'Prevention: look for lines in the water before you start the engine and while motoring.',
    ],
    typed: ['stop the engine', 'stop engine', 'turn off the engine', 'turn the engine off', 'kill the engine', 'shut off the engine', 'shut down the engine', 'engine off', 'switch off the engine'],
    typedWhy: 'Stop the engine before anything else, then sail if you can.',
    scenes: ['Motoring out of the marina at 0900, the engine labours and a loud thud comes from under the stern: a stray dock line.', 'Motoring through a thick weed bed, the boat shudders and the engine note drops.'],
  },
  {
    id: 'shroud',
    what: 'A shroud breaks',
    first: 'Tack',
    steps: ['Tacking puts the broken side to leeward and takes the load off it.', 'Then rig a halyard as a temporary shroud and reduce sail.'],
    more: ['Reduce or lower sail and try a repair.', 'If you can’t make a secure repair, motor or sail under reduced sail to where the rigging can be fixed.'],
    typed: ['tack', 'tacking', 'tack the boat', 'tack immediately', 'tack away'],
    typedWhy: 'Tack, so the broken shroud is on the leeward (unloaded) side.',
    scenes: ['Beating up the lake at 1500, there’s a bang from the windward side and a wire whips across the deck.', 'Close-hauled in a building breeze, the windward shroud lets go at the chainplate.'],
  },
  {
    id: 'forestay',
    what: 'The forestay breaks',
    first: 'Turn downwind',
    steps: ['Bearing away puts the load on the backstay.', 'Use the jib halyard as a temporary forestay.'],
    more: ['Reduce or lower sail and try a repair.', 'If you can’t make a secure repair, motor or sail under reduced sail to where the rigging can be fixed.'],
    typed: ['turn downwind', 'bear away', 'bear off', 'head downwind', 'run downwind', 'turn down wind', 'go downwind', 'turn away from the wind'],
    typedWhy: 'Turn downwind, so the load goes onto the backstay.',
    scenes: ['On a close reach at 1100, a crack from the bow, and the genoa luff sags away from the mast.', 'Pounding into a short chop, the forestay parts at the stemhead fitting.'],
  },
  {
    id: 'backstay',
    what: 'The backstay breaks',
    first: 'Harden the mainsheet and turn into the wind',
    steps: ['A hard-sheeted main pulls the masthead aft through its leech, standing in for the backstay, and heading up takes the push off the front of the mast.', 'Then rig the topping lift or a spare halyard to the stern as a temporary backstay, and reduce sail.'],
    more: ['Do both at once: sheet in as hard as you can while you turn.', 'Reduce or lower sail and try a repair.', 'If you can’t make a secure repair, motor or sail under reduced sail to where the rigging can be fixed.'],
    scenes: ['Running downwind at 1400 with the spinnaker up, a twang from the stern and the mast starts to pump forward.', 'Broad reaching in a gusty breeze, the backstay parts at the stern fitting and the wire swings across the cockpit.'],
  },
  {
    id: 'halyard',
    what: 'A halyard breaks',
    first: 'Ease the sheet',
    steps: ['Easing the sheet spills the wind, so the sail comes down under control instead of flogging.', 'Lower the sail completely and take the broken halyard off its head; hoist on a spare halyard, or carry on under the engine or the other sail.'],
    more: ['A spare halyard (the spinnaker or topping-lift halyard, say) may already be rigged, ready to use.', 'Don’t send anyone up the mast underway to re-reeve it.'],
    typed: ['ease the sheet', 'ease the sheets', 'ease sheet', 'ease sheets', 'let the sheet out', 'let out the sheet', 'let the sheets out', 'let out the sheets', 'ease out the sheet', 'ease the mainsheet', 'ease the jib sheet', 'release the sheet', 'let the sheet go', 'let go the sheet', 'let fly the sheet'],
    typedWhy: 'Ease the sheet, so the sail spills its wind and comes down under control; then lower it and use a spare halyard (Section VII Part D slide 21).',
    scenes: ['Close-hauled at 1000, there’s a crack aloft and the mainsail slides halfway down the mast, flogging.', 'Reaching across the bay, the jib halyard parts at the shackle and the jib crumples down the forestay into the water.'],
  },
  {
    id: 'drag',
    what: 'The anchor drags',
    first: 'Increase scope',
    steps: ['If it still drags, re-set or re-anchor, start the engine, and consider a second anchor.'],
    more: ['Keep an anchor watch to see whether the extra scope has fixed it.', 'If it hasn’t, or you’re too close to other boats or the shore, re-anchor.'],
    typed: ['increase scope', 'increase the scope', 'more scope', 'let out more scope', 'let out more rode', 'pay out more rode', 'let out more chain', 'let out more line', 'let out rode'],
    typedWhy: 'Increase scope: let out more rode so the pull is flatter and the anchor can bite.',
    scenes: ['At 0200 the wind fills in and the shore lights are sliding past: the anchor is dragging.', 'Lunch at anchor; a gust heels the boat and the transit on shore starts to open up.'],
  },
  {
    id: 'fire',
    what: 'The boat catches fire',
    first: 'Sound an alarm and ensure crew safety',
    steps: ['Shut off fuel.', 'Fight the fire at its base.', 'Call Mayday if it isn’t out quickly.'],
    more: ['Use the nearest extinguisher and call for backup from the crew.', 'Once it’s out, assess the damage.', 'Radio for assistance if you need it.', 'Make for the nearest port.'],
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
    more: [
      'Put on PFDs and have flares ready in case you have to abandon ship. Slow down.',
      'Find the source and stop or slow it: close or plug a seacock, re-clamp a loose hose. Taste the water: fresh means a burst water tank, not the hull.',
      'Near the waterline? Heel the boat the other way to lift the hole out of the water.',
      'A bigger hole: brace cushions or blankets against it with a paddle or boathook. Forward of the beam, drape a sail round the bow; the water pressure as you move holds it against the hull.',
      'Sinking: send a distress call and fire flares, but stay with the boat until the last possible moment, or beach it. Not sure how serious it is? Radio the Coast Guard for advice.',
    ],
    scenes: ['At 2200 the cabin sole is wet underfoot, and there’s water sloshing over the floorboards.', 'The bilge pump keeps cycling on and off, and the water in the bilge is rising.'],
  },
  {
    id: 'steering',
    what: 'The steering fails',
    first: 'Devise other ways to control the boat',
    steps: ['Fit the emergency tiller, steer with the outboard or the sails, or heave to.', 'Anchor if you’re drifting into danger.'],
    more: [
      'Emergency tiller in place of the tiller or wheel.',
      'An outboard? Start it and steer by turning the engine.',
      'Steer with the sails: harden the jib and ease the main to bear away (lee helm); ease the jib and harden the main to head up (weather helm); balance them to go straight. You can tack and gybe like this.',
      'Downwind only: trail a long line with a light weight in its middle, an end cleated on each quarter. Shorten the port end to turn to port, the starboard end to turn to starboard.',
      'Can’t steer well enough to dock? Get to the harbour entrance and call for help to your berth.',
    ],
    scenes: ['Mid-channel at 1300 the wheel spins freely: the steering cable has parted.', 'The tiller comes away in your hand, the boat rounds up, and the sails start to flog.'],
  },
  {
    id: 'tide',
    what: 'The boat grounds at anchor',
    first: 'Consult the chart and tide table',
    steps: ['Work out whether the tide is rising or falling and how much water you’ll get.', 'Prevention is the same: check both before anchoring.'],
    more: ['Rising, or about to rise: relax, you’ll float off.', 'Falling: treat it as running aground.'],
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

export interface RecallItem {
  /** what the lesson shows */
  text: string
  /** accepted typed wordings, for the deck's quiz lists */
  accept: string[]
}

/** Section VII Part D slide 18 (quiz Q3): you can't free the grounded boat, so wait for the water to come back. */
export const CANT_FREE_STEPS: RecallItem[] = [
  { text: 'Lower and stow the sails.', accept: ['lower and stow the sails', 'lower and stow sails', 'lower the sails', 'lower sails', 'stow the sails', 'stow sails', 'drop the sails', 'drop sails', 'take the sails down', 'take down the sails', 'sails down', 'douse the sails'] },
  { text: 'Close the port lights, hatches and seacocks so she can’t flood.', accept: ['close port lights hatches and seacocks', 'close the port lights hatches and seacocks', 'close ports hatches and seacocks', 'close the ports hatches and seacocks', 'close portlights hatches and seacocks', 'close hatches and seacocks', 'close the hatches and seacocks', 'close the seacocks', 'close seacocks', 'close the hatches', 'close hatches', 'close the port lights', 'close port lights', 'close portlights', 'close the portholes', 'close portholes', 'close all openings', 'close everything up', 'shut the hatches', 'shut the seacocks', 'close the hatches and ports', 'close hatches and ports'] },
  { text: 'Heel her with the mast towards shore, so returning waves can’t break into the cockpit.', accept: ['heel the boat with the mast towards shore', 'heel the boat with its mast towards shore', 'heel the boat mast towards shore', 'heel the boat towards shore', 'heel the boat toward shore', 'heel towards shore', 'heel toward shore', 'heel the boat toward the shore', 'heel the boat towards the shore', 'mast towards shore', 'mast toward shore', 'mast towards the shore', 'mast toward the shore', 'point the mast to shore', 'point the mast towards shore', 'point the mast toward shore', 'point the mast at the shore', 'lean the boat towards shore', 'lean the boat toward shore', 'heel the boat', 'heel her towards shore'] },
  { text: 'Set the anchor out to seaward, as far as you can.', accept: ['set the anchor to seaward', 'set an anchor to seaward', 'set anchor to seaward', 'set the anchor out to seaward', 'set your anchor out to seaward', 'set an anchor out to seaward', 'anchor to seaward', 'anchor out to seaward', 'set the anchor seaward', 'set an anchor seaward', 'anchor seaward', 'set an anchor', 'set the anchor', 'put out an anchor', 'put an anchor out', 'set an anchor in deep water', 'anchor towards deep water', 'set the anchor towards deep water', 'set an anchor toward deep water', 'put the anchor out to seaward', 'lay out an anchor'] },
  { text: 'Pad the hull where it will touch, with sail bags, cushions or sleeping bags.', accept: ['pad the hull', 'protect the hull', 'pad the hull with cushions', 'pad the hull with sail bags', 'pad the hull where it will touch', 'protect the hull with padding', 'protect the hull with cushions', 'protect the hull with sail bags', 'pad the hull with sail bags cushions or sleeping bags', 'padding', 'put cushions under the hull', 'put fenders under the hull', 'cushion the hull', 'pad the side of the hull', 'use sail bags cushions or sleeping bags', 'fenders'] },
  { text: 'When the water comes back, check for leaks and damage.', accept: ['check for leaks and damage', 'check for damage and leaks', 'check for leaks', 'check for damage', 'inspect for damage', 'inspect for leaks', 'inspect for leaks and damage', 'check the hull for damage', 'check the hull for leaks', 'check the bilge', 'check for leaks and damage when afloat', 'look for leaks', 'look for damage'] },
  { text: 'Report the grounding if the boat is rented or chartered.', accept: ['report it if chartered', 'report it if the boat is chartered', 'report it if rented or chartered', 'report it to the charter company', 'report the grounding', 'report the grounding to the charter company', 'report it if rented', 'tell the charter company', 'notify the charter company', 'report it', 'report to the owner', 'report it to the owner', 'tell the owner'] },
]

/** Accepted alongside slide 18's steps for quiz Q3: slide 17's last resort, and the waiting itself. */
export const CANT_FREE_EXTRA: string[][] = [
  ['call a commercial tow', 'call a commercial towing company', 'call a towing company', 'call for a tow', 'get a commercial tow', 'commercial tow', 'call a tow', 'call for a commercial tow', 'call tow boat', 'call a tow boat', 'call for help', 'call for assistance', 'radio for assistance', 'radio for help', 'call the coast guard', 'call coast guard'],
  ['wait for the tide', 'wait for the tide to rise', 'wait for the tide to come back', 'wait for the tide to return', 'wait for high tide', 'wait for the water to rise', 'wait for the water to come back', 'wait for the water level to rise', 'wait for rising water', 'wait for a rising tide', 'wait'],
]

/** Section VII Part D slides 11–12 (quiz Q4): ways to steer when the steering fails. */
export const STEERING_METHODS: (RecallItem & { name: string })[] = [
  { name: 'Emergency tiller', text: 'Fit it in place of the broken tiller or wheel. Find it and try it at the dock before you need it.', accept: ['emergency tiller', 'use the emergency tiller', 'fit the emergency tiller', 'install the emergency tiller', 'rig the emergency tiller', 'replace the tiller', 'replace the tiller or wheel', 'replace the tiller with the emergency tiller', 'replace the wheel with the emergency tiller', 'spare tiller', 'use a spare tiller', 'backup tiller', 'emergency steering', 'use the emergency steering'] },
  { name: 'Steer with the outboard', text: 'With an outboard for auxiliary power, start it and steer by turning the engine with its handle.', accept: ['outboard', 'steer with the outboard', 'use the outboard', 'outboard motor', 'use the outboard motor', 'steer with the outboard motor', 'turn the outboard', 'steer by turning the outboard', 'turn the outboard to steer', 'use the outboard to steer', 'steer with the engine', 'steer with the motor', 'use the motor', 'turn the engine to steer', 'steer by turning the engine'] },
  { name: 'Steer with the sails', text: 'Harden the jib and ease the main to bear away (lee helm); ease the jib and harden the main to head up (weather helm); set them for a neutral helm to go straight. You can tack and gybe on every point of sail this way.', accept: ['sails', 'use the sails', 'steer with the sails', 'steer using the sails', 'balance the sails', 'adjust the sails', 'trim the sails', 'sail balance', 'balance sails', 'use sail trim', 'steer with sail trim', 'adjust sails', 'trim the sails to steer', 'adjust the sails to steer', 'lee helm and weather helm', 'weather helm and lee helm', 'create lee helm and weather helm', 'use lee helm and weather helm', 'steer by adjusting the sails', 'use the jib and main', 'jib and main'] },
  { name: 'Trail a weighted line', text: 'Downwind only: a long line with a light weight in its middle, an end cleated on each quarter. Shorten the port end to turn to port, the starboard end to turn to starboard.', accept: ['trailing line', 'trail a line', 'trail a weighted line', 'weighted line', 'trailing weight', 'trailing weighted line', 'a line with a weight', 'trail a line with a weight', 'drag a line', 'drag a weighted line', 'drogue', 'trail a drogue', 'use a drogue', 'tow a drogue', 'trailing a line', 'trailing a weight', 'line off the stern', 'weighted line off the stern', 'trail a line off the stern', 'trail a weight'] },
]

/** The deck's last option (slide 12): not a way to steer, but what to do when none of them will get you into the berth. */
export const STEERING_LAST = 'Can’t steer well enough to dock? Sail or motor to the harbour entrance and call for help to your berth.'

/** Section VII Part D slide 8: what does and doesn't deflect a magnetic compass. */
export const COMPASS_AFFECTS = ['Iron', 'Steel', 'Some stainless steels', 'Motors and other electrical devices, instruments included', 'Other magnets'] as const
export const COMPASS_NO_EFFECT = ['Aluminium', 'Brass', 'Bronze', 'Plastics and fibreglass'] as const
