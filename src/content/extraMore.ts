import type { BankItem, Question } from '../quiz/types'
import { fill, list, mc, tf } from '../quiz/helpers'
import { pick } from '../lib/random'
import { ANCHOR_TYPES } from './terms'
import { lesson } from './extraHelpers'

/**
 * More scenario ("you are…") and why items for the sections with the fewest (#340), plus the true/false, fill and
 * list items that lift the single-kind share of anchoring/types and lights/reading under 70% (#343).
 */

const BOTTOMS = ['mud', 'sand', 'weed', 'rock'] as const

/** True or false against the course’s holding table (slide 9). */
export const anchorHoldTfQ = (): Question => {
  const b = pick(BOTTOMS)
  const a = pick(ANCHOR_TYPES.filter(x => x.bottoms[b] !== 'fair'))
  const yes = a.bottoms[b] === 'yes'
  return { ...tf(`On the course’s holding table, the ${a.name.toLowerCase()} anchor is marked as holding in a ${b} bottom.`, yes, `${a.name}: ${yes ? 'marked “yes”' : 'not marked'} for ${b} on the holding table. ${a.use}`), key: `anchor-hold:${a.id}:${b}` }
}

/** Typed: name an anchor the table marks for this bottom. */
export const anchorHoldFillQ = (): Question => {
  const b = pick(['weed', 'rock'] as const)
  const yes = ANCHOR_TYPES.filter(a => a.bottoms[b] === 'yes')
  return { ...fill(`You plan to anchor over a ${b} bottom. Name one anchor type the course’s holding table marks as holding there.`, yes.flatMap(a => a.accept), `On the holding table, ${yes.map(a => a.name).join(', ')} hold in ${b}.`, 'Type an anchor'), key: `anchor-fill:${b}` }
}

export const MORE: Record<string, BankItem[]> = {
  anchoring: [
    ...lesson('types', [
      anchorHoldTfQ,
      anchorHoldFillQ,
      list('Name the three anchors the course’s holding table marks as holding in weed.', [ANCHOR_TYPES.find(a => a.id === 'plough')!.accept, ANCHOR_TYPES.find(a => a.id === 'claw')!.accept, ANCHOR_TYPES.find(a => a.id === 'kedge')!.accept], 'Plough (CQR, Delta), claw (Bruce) and kedge (Fisherman) are marked for weed; the fluke, grapnel and mushroom are not.', { noun: 'anchor', key: 'anchor-weed-three' }),
    ]),
  ],
  lights: [
    ...lesson('reading', [
      tf('At night, red and green sidelights seen together mean the other vessel is heading roughly towards you.', true, 'Both sidelights are visible only from ahead, within the arcs that overlap near the bow; seen from the side you see just one.'),
      tf('A white masthead light above a red sidelight is a power-driven vessel showing you its port side.', true, 'The masthead light says it is power-driven (a sailboat under sail shows none); the red sidelight is its port side (Rules 21 and 23).'),
      fill('A vessel crosses ahead of you at night from your right to your left, and you see only a red light. Which of its sidelights is it?', ['port', 'port sidelight', 'the port sidelight', 'its port side', 'port side', 'port light'], 'Red is the port sidelight: you are looking at its port side, so it is moving from right to left across your bow.', 'Type the side'),
    ]),
  ],
  parts: [
    ...lesson('rigging', [
      mc('You want to hoist the mainsail. Which line do you pull?', 'The main halyard', ['The mainsheet', 'The topping lift', 'The boom vang'], 'Halyards are the lines used to hoist (raise) sails; sheets trim them.'),
      mc('You want to trim the jib in. Which line do you pull?', 'The jib sheet', ['The jib halyard', 'The forestay', 'The furling line'], 'Sheets trim the sails; halyards hoist them. A furling line rolls a roller-furling sail in, it does not trim it.'),
      mc('You are looking along the boat from the stern. Which stay stops the mast from falling forward when the wind is behind you?', 'The backstay', ['The forestay', 'The lower shrouds', 'The topping lift'], 'The backstay runs from the masthead to the stern and holds the mast back; the forestay runs to the bow.'),
    ]),
    ...lesson('sails', [
      mc('Looking at a mainsail from the side, which edge runs up the mast?', 'The luff', ['The leech', 'The foot', 'The clew'], 'The luff is the front edge of a sail, the leech the back edge and the foot the bottom edge.'),
    ]),
  ],
  sailing: [
    ...lesson('circle', [
      mc('Your mark is dead upwind. How do you get there?', 'Sail close-hauled, tacking from one side to the other', ['Point straight at it with the sails flapping', 'Run downwind and come back', 'Wait for the wind to change'], 'A boat cannot sail inside the no-go zone, about 45° either side of the wind, so it sails close-hauled on alternate tacks to work upwind.'),
      mc('You are on a beam reach and want a run. Which point of sail do you pass through?', 'A broad reach', ['A close reach', 'Close-hauled', 'In irons'], 'The points of sail from the wind: close-hauled, close reach, beam reach, broad reach, run. Bearing away from a beam reach to a run passes through a broad reach.'),
    ]),
  ],
  charts: [
    ...lesson('symbols', [
      mc('You plan to anchor where the chart shows “S” in the water. What does that tell you?', 'The bottom is sand, which usually gives good holding', ['The bottom is shell', 'There is a shoal', 'It is a sounding'], 'On a chart bottom abbreviations show the seabed: S sand, M mud, R rock, G gravel. Sand or mud usually gives the best holding.'),
      list('Name the four seabed types the chart abbreviations S, M, R and G stand for.', [['sand'], ['mud'], ['rock', 'rocks'], ['gravel']], 'On a chart the bottom abbreviations are S (sand), M (mud), R (rock) and G (gravel). Sand or mud usually gives the best holding.', { noun: 'bottom type', key: 'chart:bottoms-four' }),
      fill('On a chart, a light marked “Fl” is what kind of light?', ['flashing', 'a flashing light', 'flashing light', 'flash'], 'Fl is flashing: its total light is shorter than its total dark (Chart 1).', 'Type the kind'),
      fill('On a chart, a light marked “Oc” is what kind of light?', ['occulting', 'an occulting light', 'occulting light'], 'Oc is occulting: a light that is on longer than it is off, broken by short eclipses (Chart 1).', 'Type the kind'),
      fill('On a chart, a light marked “Iso” is what kind of light?', ['isophase', 'an isophase light', 'isophase light', 'equal interval', 'equal'], 'Iso is isophase: light and dark spells exactly equal (Chart 1).', 'Type the kind'),
      mc('The title block says soundings are in metres and a figure by your spot reads 5. How deep is the water below chart datum?', '5 metres', ['5 feet', '5 fathoms', '5 decimetres'], 'The title block gives the units for depths; metres here, measured down from chart datum.'),
    ]),
  ],
  tides: [
    ...lesson('currents', [
      mc('You want to go through Strong Water Pass at slack water. When should you start through?', 'Between 30 minutes before and 15 minutes after slack', ['Exactly at the maximum current', 'An hour after slack', 'Whenever the tide is rising'], 'The course rule: start through between 30 minutes before and 15 minutes after each slack water, while the current is weakest.'),
    ]),
    ...lesson('tides', [
      mc('The chart shows 6 ft where you want to anchor and the tide range today is 10 ft. At high water, will you have more or less water than the chart shows?', 'More: actual depth is charted depth plus the height of tide', ['Less: the tide takes water away from the chart', 'The same: the chart is always right', 'It depends only on the wind'], 'Actual depth = charted depth + height of tide, so at high water there is more than charted (and at low water, close to the charted depth).'),
    ]),
  ],
  gear: [
    ...lesson('tc', [
      mc('Your flares were made five years ago and look fine. Can you count them towards the Transport Canada requirement?', 'No: flares expire four years after manufacture', ['Yes: they expire after ten years', 'Yes, if they have been kept dry', 'Only the smoke signals expire'], 'Pyrotechnic distress signals expire four years after manufacture (Small Vessel Regulations, s. 20; handout sample exam). Check the date stamped on each flare.'),
    ]),
  ],
  regs: [
    ...lesson('registration', [
      mc('You have just bought a licensed boat and the transfer is still going through. How long may you operate it with the transfer documents aboard?', 'Up to 30 days', ['Up to 7 days', 'Up to 90 days', 'Not at all until the new licence arrives'], 'After buying a licensed boat, the new owner may operate it for up to 30 days with the transfer documents aboard.'),
    ]),
  ],
}

