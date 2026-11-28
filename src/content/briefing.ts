/**
 * The skipper's preparation before leaving the dock (Section VI slide 6; standard item 26 b; afloat item 3), as the
 * “Before you cast off” walkthrough steps through it (#227). Where the gear lives is for one example 6–9 m boat:
 * every boat differs, which is why the briefing is done on each boat.
 */

/** One stop on the crew safety-briefing tour, placed on the top-view DeckPlan (viewBox 840 × 360, bow to the right). */
export interface BriefingStop {
  id: string
  /** the gear, as ticked off in the gear check */
  gear: string
  /** where it lives on the example boat */
  where: string
  /** what the skipper says and shows at this stop */
  line: string
  /** the extra a first-timer needs */
  more: string
  x: number
  y: number
}

export const BRIEFING_STOPS: BriefingStop[] = [
  {
    id: 'pfds',
    gear: 'PFDs, one of the right size for each person',
    where: 'In the cockpit locker',
    line: 'Here are the PFDs. Find one that fits and put it on now; we wear them on deck.',
    more: 'Do up every buckle and zip, and pull up on the shoulders: it shouldn’t ride up over your chin.',
    x: 222,
    y: 129,
  },
  {
    id: 'heaving',
    gear: 'Buoyant heaving line and lifebuoy',
    where: 'On the stern rail (pushpit)',
    line: 'If someone goes over, shout “Crew overboard!”, point, and throw this. Keep pointing at them.',
    more: 'Hold the loose end, then throw the bag or ring past the person so the line lands across them.',
    x: 116,
    y: 116,
  },
  {
    id: 'bilge',
    gear: 'Manual bilge pump and bailer',
    where: 'Pump in the cockpit, handle and bailer in the locker beside it',
    line: 'This is the bilge pump and its handle. If there’s water below, start pumping and tell me.',
    more: 'Pumping also tells you how fast water is coming in, which helps find where it’s from.',
    x: 262,
    y: 180,
  },
  {
    id: 'horn',
    gear: 'Sound-signalling device and watertight flashlight',
    where: 'Just inside the companionway',
    line: 'The horn and the flashlight live here, where you can reach them from the cockpit.',
    more: 'Five or more short blasts means “I don’t understand your intentions”; in fog we sound signals every two minutes.',
    x: 346,
    y: 160,
  },
  {
    id: 'extinguisher',
    gear: 'Fire extinguisher(s)',
    where: 'Inside the companionway, and by the galley',
    line: 'Fire extinguishers: pull the pin, aim at the base of the flames, squeeze, sweep.',
    more: 'Close the fuel and propane valves if you can do it safely. Stay between the fire and your way out.',
    x: 360,
    y: 214,
  },
  {
    id: 'flares',
    gear: 'Flares and the grab bag',
    where: 'In the waterproof grab bag below, near the companionway',
    line: 'Flares and the grab bag are here. Read the flare instructions now, not when you need one.',
    more: 'Fire flares downwind and away from the boat, and only when someone could see them.',
    x: 420,
    y: 180,
  },
  {
    id: 'vhf',
    gear: 'VHF radio',
    where: 'At the chart table below',
    line: 'This is the VHF. Channel 16 is for distress and calling. If I can’t, here’s how to make a Mayday.',
    more: 'Press the red Distress button on a DSC radio, then say “Mayday” three times, the boat’s name, where we are and what’s wrong.',
    x: 472,
    y: 142,
  },
  {
    id: 'seacocks',
    gear: 'Thru-hulls (seacocks) and soft wooden plugs',
    where: 'Under the sinks, the head and the cockpit, a plug tied to each',
    line: 'These are the seacocks. If water is coming in, close them; if a fitting fails, hammer in the plug tied to it.',
    more: 'A handle across the pipe means closed; in line with the pipe means open.',
    x: 540,
    y: 214,
  },
  {
    id: 'holds',
    gear: 'Hand holds and lifelines',
    where: 'Handrails along the cabin top; lifelines round the deck',
    line: 'Hold on as you move: one hand for you, one for the boat. Stay inside the lifelines.',
    more: 'Move along the high (windward) side, keep low, and never sit on the lifelines.',
    x: 440,
    y: 236,
  },
  {
    id: 'anchor',
    gear: 'Anchor and rode',
    where: 'In the anchor locker on the foredeck',
    line: 'The anchor is ready in its locker. If the engine stops near danger, it can hold us off.',
    more: 'Keep hands and feet clear of the rode as it runs out.',
    x: 696,
    y: 180,
  },
]

/** The pre-trip checkout and the last steps before casting off (slide 6; afloat item 3). */
export const CHECKOUT: { id: string; item: string; why: string }[] = [
  { id: 'charts', item: 'Review the charts for the route', why: 'Depths, hazards and the buoys you’ll pass.' },
  { id: 'water', item: 'Check the tide table (on the Ottawa River, the water level and flow)', why: 'How much water there is, and which way it’s moving.' },
  { id: 'itinerary', item: 'Go over the itinerary and leave a float plan', why: 'Where you’re going, when you’ll be back, and someone ashore who knows.' },
  { id: 'systems', item: 'Check the boat’s systems: engine, fuel, bilge, steering, rigging', why: 'Everything that has to work for the trip you’ve planned.' },
  { id: 'thruhulls', item: 'Check the thru-hulls', why: 'Open the ones in use, close the rest, and look for leaks.' },
  { id: 'jobs', item: 'Assign the jobs: helm, sheets, lines and fenders, lookout', why: 'Everyone knows what they’re doing before the lines come off.' },
  { id: 'fit', item: 'Confirm the boat and the crew are fit for the plan', why: 'Afloat item 3: today’s plan suits this boat and these people.' },
]

/** The go / no-go call on a sample forecast. */
export const FORECAST = {
  text: 'Today: wind light, increasing to west 15 to 20 knots early this afternoon. Risk of a thunderstorm late in the day.',
  options: [
    { id: 'all-day', label: 'Sail all afternoon as planned', ok: false, why: 'This afternoon’s 15–20 knots is beyond what Basic Cruising prepares you for (under 15 knots), and a thunderstorm may follow.' },
    { id: 'morning', label: 'Sail this morning, be back before the wind builds, and keep checking the forecast', ok: true, why: 'Use the light morning wind, plan to be in before it rises, and keep monitoring: forecasts change.' },
    { id: 'stay', label: 'Cancel: never go out when any wind is forecast', ok: false, why: 'Light morning winds are what you want. A forecast is a plan to work with, not a reason to stay home every time.' },
  ],
}
