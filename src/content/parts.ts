export interface Part {
  id: string
  name: string
  def: string
  x: number
  y: number
  group: 'hull' | 'rig' | 'sail' | 'deck'
  /** how the hotspot question names it ("Tap …"), when "the <name>" reads badly */
  ask?: string
}

/** Hotspots on the side-profile diagram (viewBox 0 0 820 620). */
export const PARTS: Part[] = [
  { id: 'hull', name: 'Hull', def: 'The body of the boat, the watertight shell that floats.', x: 520, y: 458, group: 'hull' },
  { id: 'keel', name: 'Keel', def: 'The weighted fin under the hull. It helps keep the boat upright and resists sliding sideways (leeway).', x: 430, y: 548, group: 'hull' },
  { id: 'bow', name: 'Bow', def: 'The front end of the boat.', x: 692, y: 445, group: 'hull' },
  { id: 'stern', name: 'Stern', def: 'The back end of the boat.', x: 205, y: 462, group: 'hull' },
  { id: 'transom', name: 'Transom', def: 'The surface that closes off the stern: the back face of the hull. It can be flat or curved, upright or raked, and a transom-hung rudder hangs on it.', x: 158, y: 468, group: 'hull' },
  { id: 'toerail', name: 'Toe rail', def: 'A low rail along both sides of the boat where the hull meets the deck, usually aluminium (sometimes wood or moulded fibreglass). It gives your feet a stop on a heeling deck.', x: 408, y: 428, group: 'deck' },
  { id: 'rudder', name: 'Rudder', def: 'The blade in the water at the stern that steers the boat.', x: 130, y: 548, group: 'hull' },
  { id: 'pintle', name: 'Pintle', def: 'A pin that drops into a gudgeon to hang the rudder. Usually the pintles are on the rudder (shown pulled apart in the inset).', x: 618, y: 538, group: 'hull', ask: 'a pintle' },
  { id: 'gudgeon', name: 'Gudgeon', def: 'A socket (eye) that a pintle drops into to hang the rudder. Usually the gudgeons are on the transom (shown pulled apart in the inset).', x: 640, y: 592, group: 'hull', ask: 'a gudgeon' },
  { id: 'foredeck', name: 'Foredeck', def: 'The deck at the front of the boat, forward of the cabin and mast, where the crew handle the anchor and the headsail.', x: 624, y: 418, group: 'deck' },
  { id: 'deck', name: 'Deck', def: 'The top surface of the hull that you walk on.', x: 540, y: 438, group: 'deck' },
  { id: 'cabin', name: 'Cabin', def: 'The enclosed living space below, with its raised roof (the cabin top) above deck.', x: 510, y: 415, group: 'deck' },
  { id: 'companionway', name: 'Companionway', def: 'The hatch and steps leading from the cockpit down into the cabin.', x: 318, y: 416, group: 'deck' },
  { id: 'cockpit', name: 'Cockpit', def: 'The sunken area where the crew sit and steer. A self-bailing cockpit has drains so water runs straight back out.', x: 262, y: 450, group: 'deck' },
  { id: 'tiller', name: 'Tiller', def: 'The lever attached to the top of the rudder, used to steer. Bigger boats use a wheel instead.', x: 190, y: 421, group: 'deck' },
  { id: 'winch', name: 'Winch', def: 'A drum, turned with a removable handle, that gives you mechanical advantage to haul in and hold sheets and halyards.', x: 282, y: 419, group: 'deck' },
  { id: 'cleat', name: 'Cleat', def: 'A horned fitting used to make a line fast (belay it).', x: 650, y: 432, group: 'deck' },
  { id: 'fairlead', name: 'Fairlead', def: 'A fitting that guides a line so it runs in the right direction without chafing.', x: 360, y: 428, group: 'deck' },
  { id: 'pulpit', name: 'Pulpit', def: 'The strong metal guard rail around the bow.', x: 676, y: 376, group: 'deck' },
  { id: 'pushpit', name: 'Pushpit', def: 'The metal guard rail around the stern.', x: 148, y: 400, group: 'deck' },
  { id: 'stanchion', name: 'Stanchions', def: 'Upright posts along the edge of the deck that hold up the lifelines.', x: 607, y: 396, group: 'deck' },
  { id: 'lifelines', name: 'Lifelines', def: 'Wires or lines strung around the deck on stanchions to help keep the crew aboard.', x: 540, y: 388, group: 'deck' },
  { id: 'fender', name: 'Fenders', def: 'Inflated cushions hung over the side, at the widest part of the boat (the beam) where the hull meets the dock, to protect the hull from the dock or another boat.', x: 590, y: 458, group: 'deck' },
  { id: 'mast', name: 'Mast', def: 'The tall vertical spar that holds up the sails.', x: 438, y: 180, group: 'rig' },
  { id: 'boom', name: 'Boom', def: 'The horizontal spar along the bottom (foot) of the mainsail.', x: 290, y: 355, group: 'rig' },
  { id: 'spreader', name: 'Spreader', def: 'A strut sticking out from the mast that spreads the shrouds wider so they support the mast better.', x: 484, y: 221, group: 'rig' },
  { id: 'shrouds', name: 'Shrouds', def: 'Wires that hold the mast up from side to side.', x: 468, y: 270, group: 'rig' },
  { id: 'forestay', name: 'Forestay', def: 'The stay running from the masthead to the bow. Stays hold the mast up fore and aft.', x: 618, y: 294, group: 'rig' },
  { id: 'backstay', name: 'Backstay', def: 'The stay running from the masthead to the stern.', x: 282, y: 250, group: 'rig' },
  { id: 'tang', name: 'Tang', def: 'A metal fitting on the mast where standing rigging is attached.', x: 441, y: 64, group: 'rig' },
  { id: 'turnbuckle', name: 'Turnbuckle', def: 'A threaded adjuster at the bottom of a shroud or stay, used to set its tension.', x: 456, y: 396, group: 'rig' },
  { id: 'chainplate', name: 'Chainplate', def: 'A strong metal strap bolted to the hull where a shroud or stay is anchored.', x: 456, y: 430, group: 'rig' },
  { id: 'gooseneck', name: 'Gooseneck', def: 'The swivelling joint that connects the boom to the mast.', x: 438, y: 352, group: 'rig' },
  { id: 'vang', name: 'Boom vang', def: 'A tackle or strut from the boom down to the base of the mast that holds the boom down.', x: 400, y: 366, group: 'rig' },
  { id: 'toppinglift', name: 'Topping lift', def: 'A line from the masthead to the end of the boom that holds the boom up when the sail is down.', x: 284, y: 175, group: 'rig' },
  { id: 'halyard', name: 'Halyards', def: 'Lines used to hoist (raise) sails.', x: 449, y: 130, group: 'rig' },
  { id: 'sheet', name: 'Sheets', def: 'Lines used to trim the sails in and out. The mainsheet trims the mainsail; the jib sheets trim the jib.', x: 252, y: 392, group: 'rig' },
  { id: 'shackle', name: 'Shackle', def: 'A U-shaped metal link closed with a pin, used to connect sails, lines and fittings.', x: 688, y: 403, group: 'rig' },
  { id: 'main', name: 'Mainsail', def: 'The sail set behind the mast, along the boom.', x: 380, y: 262, group: 'sail' },
  { id: 'genoa', name: 'Genoa', def: 'A large headsail set on the forestay whose clew reaches back past the mast. A smaller headsail that doesn’t overlap the mast is a jib.', x: 560, y: 320, group: 'sail' },
  { id: 'head', name: 'Head', def: 'The top corner of a sail.', x: 414, y: 58, group: 'sail' },
  { id: 'tack', name: 'Tack (corner)', def: 'The lower front corner of a sail.', x: 424, y: 330, group: 'sail', ask: 'the tack of the mainsail' },
  { id: 'clew', name: 'Clew', def: 'The lower back corner of a sail.', x: 246, y: 340, group: 'sail' },
  { id: 'luff', name: 'Luff', def: 'The front edge of a sail.', x: 431, y: 240, group: 'sail' },
  { id: 'leech', name: 'Leech', def: 'The back edge of a sail.', x: 337, y: 219, group: 'sail' },
  { id: 'foot', name: 'Foot', def: 'The bottom edge of a sail.', x: 360, y: 346, group: 'sail' },
  { id: 'battens', name: 'Battens', def: 'Stiff strips slid into pockets on the leech to help the sail hold its shape.', x: 412, y: 131, group: 'sail' },
  { id: 'hanks', name: 'Hanks', def: 'Clips that attach the luff of a jib to the forestay. Slides do the same job for the mainsail on the mast track.', x: 521, y: 160, group: 'sail' },
  { id: 'cringle', name: 'Cringles', def: 'Reinforced rings sewn into a sail, such as the reefing cringles on the luff and leech.', x: 267, y: 308, group: 'sail' },
  { id: 'reefpoints', name: 'Reef points', def: 'A row of short ties across the sail used to bundle up the loose cloth after reefing.', x: 319, y: 308, group: 'sail' },
  { id: 'telltales', name: 'Telltales', def: 'Short yarns or strips of fabric that show the wind. The course defines them on the shrouds, in pairs (see shroud telltales); on a sail, near the luff, they show how the air is flowing over it, as a guide to trim.', x: 548, y: 229, group: 'sail', ask: 'the telltales on the sail' },
  { id: 'shroudtelltales', name: 'Shroud telltales', def: 'A pair of yarns or fabric strips tied to the shrouds, one on the port shroud and one on the starboard, that stream out to show the wind direction.', x: 463, y: 318, group: 'rig', ask: 'the telltales on the shrouds' },
  { id: 'jiffy', name: 'Jiffy (slab) reefing', def: 'Reducing the mainsail by lowering it partway, hauling the reefing cringles down to the boom and tying up the loose cloth with the reef points (shown in the top inset).', x: 672, y: 141, group: 'sail', ask: 'the jiffy (slab) reef' },
  { id: 'outhaul', name: 'Outhaul', def: 'The line that pulls the clew of the mainsail out along the boom to tension the foot.', x: 214, y: 356, group: 'sail' },
]

/** Radius of each dot's tap area in the diagram (SVG units). */
export const HIT_RADIUS = 36

/**
 * The part whose dot is nearest to (x, y), if any is within `HIT_RADIUS`. Tap areas overlap where dots
 * sit close together, so a tap resolves to the nearest dot rather than to whichever area is on top.
 */
export function nearestPart<T extends { x: number; y: number }>(parts: readonly T[], x: number, y: number): T | null {
  let best: T | null = null
  let bd = HIT_RADIUS
  for (const p of parts) {
    const d = Math.hypot(p.x - x, p.y - y)
    if (d <= bd) {
      best = p
      bd = d
    }
  }
  return best
}

export const MORE_TERMS: [string, string][] = [
  ['Beam', 'The widest part of the boat, or its width.'],
  ['Self-bailing cockpit', 'A cockpit with its floor above the waterline and drains, so water empties overboard on its own.'],
  ['Wheel', 'A steering wheel connected to the rudder, used instead of a tiller on larger boats.'],
  ['Jib', 'A headsail set on the forestay that doesn’t reach back past the mast.'],
  ['Storm jib', 'A small, very strong headsail used in heavy weather.'],
  ['Spinnaker', 'A large, light, balloon-shaped sail set in front of the forestay for sailing downwind.'],
  ['Slides', 'Fittings on the luff of the mainsail that run up a track on the mast.'],
  ['Running rigging', 'Lines that move and are adjusted while sailing, such as sheets and halyards.'],
  ['Standing rigging', 'The fixed wires (shrouds and stays) that hold up the mast.'],
  ['Roller reefing', 'Reducing sail by rolling it around a spar or stay.'],
  ['Roller furling', 'A headsail that rolls up around the forestay to be stowed or reduced.'],
  ['Cunningham', 'A line that pulls down on the luff near the tack to tighten it.'],
  ['Spring line', 'A dock line run diagonally fore and aft that stops the boat surging forward or back.'],
  ['Breast line', 'A dock line run straight across from boat to dock to hold the boat in.'],
]
