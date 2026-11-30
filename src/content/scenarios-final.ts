import type { BankItem, Question } from '../quiz/types'
import { mc, multi, num } from '../quiz/helpers'
import { pick } from '../lib/random'
import { lesson, mt } from './extraHelpers'

/**
 * Scenario and why items, round three (#340), for the parts, knots, charts, hazards, tides and buoys sections. Facts come
 * from each lesson's text: parts from Section I, knots and lines from Section VII Part D, charts from Section VII Part A,
 * hazards from Section III, tides from the handout's tide and current tables, buoys from Section VII Part C. Nothing here
 * depends on an open question in instructorQuestions.ts: no compass-course conversion, broken-halyard sheet easing,
 * Ottawa water levels, radar reflector height or anchor-in-weed.
 */

/* ---------- generators ---------- */

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅']

/** An older imperial sounding: fathoms and a small figure for feet (1 fathom = 6 ft), less the boat's draft. */
const fathomKeelQ = (): Question => {
  const fathoms = pick([2, 3, 4])
  const feet = pick([0, 1, 2, 3, 4, 5])
  const draft = pick([4, 5, 6, 7])
  const depth = fathoms * 6 + feet
  return { ...num(`Your boat draws ${draft} ft. On an older imperial chart the sounding at your anchorage is printed ${fathoms}${SUB[feet]}. How much water is under your keel at chart datum, in feet?`, depth - draft, 'ft', `A small figure on an imperial chart is feet, not a fraction: ${fathoms}${SUB[feet]} is ${fathoms} fathoms ${feet} feet, which is ${fathoms} × 6 + ${feet} = ${depth} ft. With a ${draft} ft draft that leaves ${depth} − ${draft} = ${depth - draft} ft. (Course slides, Section VII Part A)`, 0), key: 'charts:fathom-keel' }
}

/** A current arrow: feathers mean flood, a plain arrow means ebb, and the number is its rate in knots. */
const currentArrowQ = (): Question => {
  const flood = pick([true, false])
  const rate = pick(['1.5', '2', '2.5', '3'])
  const [key, other] = flood ? ['flood', 'ebb'] : ['ebb', 'flood']
  return { ...mc(`You see ${flood ? 'a feathered' : 'a plain'} arrow marked ${rate} on the chart beside the channel you plan to motor through. What does it tell you?`, `${key[0].toUpperCase()}${key.slice(1)} current, ${rate} knots`, [`${other[0].toUpperCase()}${other.slice(1)} current, ${rate} knots`, `A wind of ${rate} knots along the channel`, `A depth of ${rate} m in the channel`], `A feathered arrow shows the flood current and a plain arrow the ebb; the number is its rate in knots. This one is the ${key}, at ${rate} knots. (Course slides, Section VII Part A)`), key: 'charts:current-arrow' }
}

/* ---------- items ---------- */

export const SCENARIOS_FINAL: Record<string, BankItem[]> = {
  parts: [
    ...lesson('explore', [
      mc('You need to haul in a loaded jib sheet that is too heavy to pull by hand. Which deck fitting gives you the mechanical advantage?', 'The winch', ['The cleat', 'The fairlead', 'The shackle'], 'A winch is a drum, turned with a removable handle, that lets you haul in and hold sheets and halyards. A cleat only holds a line, a fairlead only guides it and a shackle only joins fittings. (Course slides, Section I)'),
      mc('You notice the jib sheet chafing where it turns on its way aft to the winch. Which fitting leads it in the right direction without chafing?', 'The fairlead', ['The cleat', 'The turnbuckle', 'The stanchion'], 'A fairlead guides a line so it runs in the right direction without chafing. A cleat makes a line fast, a turnbuckle sets rigging tension and stanchions hold up the lifelines. (Course slides, Section I)'),
      mc('You are tired of lifting the anchor in and out of its locker every night. Which fitting at the bow carries the anchor so you do not have to?', 'The bow roller', ['The pulpit', 'The toe rail', 'The stemhead fitting'], 'A bow roller carries the anchor, so it does not have to be lifted into the locker after every use. The pulpit is a guard rail, the toe rail is a low rail along the deck edge, and the stemhead fitting is where the forestay is attached. (Course slides, Section I)'),
    ]),
    ...lesson('rigging', [
      mc('You want to stop the boom lifting when you ease the mainsheet. Which control pulls the boom down?', 'The boom vang', ['The topping lift', 'The outhaul', 'The main halyard'], 'The boom vang is a block and tackle (or strut) from the base of the mast to part way along the boom, and it pulls the boom down. The topping lift does the opposite job: it holds the boom up. (Course slides, Section I)'),
      mc('You want a quick read of the wind direction from the cockpit. Which part of the rig do you glance at?', 'The yarns tied to the shrouds', ['The tang at the top of the mast', 'The reef points along the boom', 'The turnbuckles at the chainplates'], 'Shroud telltales are a pair of yarns or strips of fabric, one on each side, that stream out to show the wind direction. (Course slides, Section I)'),
      multi('The skipper says, “Adjust only the running rigging.” Which of these lines should you work? (Select all that apply.)', ['The main halyard', 'The jib sheets', 'The outhaul'], ['The backstay', 'The shrouds', 'The forestay'], 'Running rigging is the lines you work while sailing to raise, lower, control and adjust the sails: halyards, sheets and the outhaul. The forestay, backstay and shrouds are standing rigging, the fixed wire that holds up the mast. (Course slides, Section I)'),
    ]),
    ...lesson('sails', [
      mc('You are hoisting the mainsail and feeding its luff into the track on the mast. Which fittings run up the track?', 'The slides', ['The hanks', 'The battens', 'The reef points'], 'Slides on the luff of the mainsail run up a track on the mast. Hanks do the same job for a jib on the forestay, battens sit in pockets on the leech and reef points tie up loose cloth. (Course slides, Section I)'),
      mt('You are bending on the sails. Match each fitting to where it sits or works.', [['Hanks', 'The luff of a jib, on the forestay'], ['Slides', 'The luff of the mainsail, in the mast track'], ['Outhaul', 'The clew of the mainsail, out along the boom'], ['Battens', 'Pockets along the leech']], 'Hanks clip a jib’s luff to the forestay and slides carry the mainsail’s luff up the mast track. The outhaul pulls the mainsail’s clew out to the end of the boom, and battens sit in pockets along the leech. (Course slides, Section I)'),
      mc('You see a stiff strip sitting in a pocket along the leech of the mainsail. What is it for?', 'It helps the sail hold its shape', ['It lets you pull the clew out along the boom', 'It gathers up the loose cloth after reefing', 'It lets the sail slide up the mast track'], 'Battens are stiff strips slid into pockets along the leech to help the sail hold its shape. The outhaul pulls the clew out, reef points tie up loose cloth, and slides run in the mast track. (Course slides, Section I)'),
    ]),
    ...lesson('sailtypes', [
      mc('You are running downwind in light air and want a big, light sail flown in front of the forestay. Which sail is it?', 'The spinnaker', ['The storm jib', 'The working jib', 'The genoa'], 'A spinnaker is a big, light, balloon-shaped sail flown in front of the boat for sailing downwind. The storm jib is a small, very strong headsail for heavy weather, and the working jib and genoa are set on the forestay. (Course slides, Section I)'),
    ]),
    ...lesson('headsailgear', [
      mc('You have rolled up the furling headsail, and the halyard above it stays still while the sail turns. Which part lets that happen?', 'The swivel', ['The foil', 'The boltrope', 'The head shackle'], 'The swivel lets the sail and foil turn while the halyard above it stays still. The foil is the grooved tube round the forestay, the boltrope slides in its groove, and the head attachment shackle joins the sail to the swivel. (Course slides, Section I)'),
    ]),
  ],

  knots: [
    ...lesson('knots', [
      mc('You are on the dock and need a quick hitch round a post to hold a line. Which one do you tie?', 'A clove hitch', ['A reef knot', 'A figure eight', 'A double sheet bend'], 'The clove hitch ties a line to a spar, post or rail. A reef knot joins two lines of the same size, a figure eight is a stopper, and a double sheet bend joins lines of different diameters. (Course slides, Section VII Part D)'),
      mc('Why do you tie a double sheet bend, not a single one, to join a thick line to a thin one?', 'The extra turn makes it more secure', ['The extra turn lets you untie it under load', 'The extra turn makes the join smaller', 'The extra turn lets it join two lines of one size'], 'The double sheet bend joins lines of different diameters, and its extra turn makes it more secure than a single sheet bend. (Course slides, Section VII Part D)'),
      mc('You are tying a round turn and two half hitches to a ring. What does the round turn do?', 'It takes the load', ['It joins a second line on', 'It makes a loop in the end of the line', 'It keeps the end from running out through a block'], 'The round turn takes the load, and the two half hitches are snugged up beside it. A stopper knot such as the figure eight is what keeps an end from running out through a block. (Course slides, Section VII Part D)'),
      multi('Which of these jobs suit a bowline? (Select all that apply.)', ['Tying the jib sheets to the clew of the sail', 'A loop in the end of a line that will not slip'], ['Holding the tiller centred while docked', 'Stopping a sheet running out through a fairlead', 'Joining two lines of different diameters'], 'A bowline is a temporary loop in the end of a line that will not slip yet unties easily after a load; it is the usual knot for tying the jib sheets to the clew. The clove hitch holds the tiller centred, the figure eight stops a sheet running out, and the double sheet bend joins lines of different diameters. (Course slides, Section VII Part D)'),
    ]),
    ...lesson('lines', [
      mc('You are putting a loaded jib sheet on the winch. How should you wrap it?', 'Three or four turns, clockwise', ['Ten turns, clockwise, from the top down', 'One turn, anticlockwise, from the bottom up', 'Two turns, then your hand round the tail'], 'Wrap clockwise, the way almost all winches turn, usually three or four turns, from the bottom up. Keep your hands flat and never wrap the line around your hand. (Course slides, Section VII Part D)'),
      mc('You are stowing a spare line in the cockpit locker before a rough passage. How do you secure the coil so it cannot shake loose at sea?', 'A sea-coil', ['A temporary coil', 'A pull-through', 'A reef knot round the middle'], 'A sea-coil has the tail wrapped round the top of the coil, then a loop pushed through the coil and back over its top, so it cannot shake loose at sea. A temporary coil only holds while you work, and a pull-through is for a line already made fast to a cleat. (Course slides, Section VII Part D)'),
      mc('You have coiled the long jib sheet again and it is full of kinks. Which way of coiling keeps twists from building up?', 'A figure-eight coil', ['A perfect coil', 'A sea-coil', 'A pull-through'], 'A figure-eight coil lays the loops in a figure eight, so twists cancel out instead of building up. A perfect coil lays every loop the same way round, and the sea-coil and pull-through are ways of securing a coil. (Course slides, Section VII Part D)'),
      mc('You are coiling the sheet tail while you work on deck and will use it again in a few minutes. How do you secure the coil?', 'A temporary coil', ['A sea-coil', 'A reef knot', 'A figure eight stopper knot'], 'A temporary coil is a couple of quick turns of the tail round the coil, tucked so it holds while you work. It is fast to undo, unlike a sea-coil, which is made to stay put at sea. (Course slides, Section VII Part D)'),
    ]),
  ],

  charts: [
    ...lesson('symbols', [
      fathomKeelQ,
      currentArrowQ,
      mc('You are planning a track that crosses a patch of blue tint with small soundings and a dotted line drawn round it. What should you do?', 'Alter course to pass outside the dotted line', ['Cross it: a dotted line marks the deep channel', 'Cross it quickly, since a dotted line only marks a change of depth', 'Aim for the middle of it, where the water is deepest'], 'A shoal is an area of shallow water and a hazard to navigation: look for blue tint, small soundings and often a dotted danger line round it. Keep outside the line. (Course slides, Section VII Part A)'),
      mc('You are planning to anchor in a bay where the chart prints “SM” in the water. What is on the bottom there?', 'A mix of sand and mud', ['Sand and gravel', 'Sand and weed', 'Solid rock'], 'The letters give the bottom: S sand, M mud, R rock, G gravel, Cy clay and Wd weed. Mixed bottoms combine them, so SM is sand and mud. (Course slides, Section VII Part A)'),
      mc('You see a light on the chart beside your channel labelled “Fl(2+1) G 10s”. What kind of buoy carries it?', 'A port bifurcation buoy', ['An east cardinal buoy', 'A fairway buoy', 'A starboard hand buoy'], 'Fl(2+1) is a composite group flashing light, used on junction (bifurcation) buoys; green makes it the port one. The east cardinal shows Q(3), the fairway buoy Mo(A) or a long flash, and a lateral buoy a plain Fl or Q. (Course slides, Section VII Part A)'),
    ]),
    ...lesson('chart', [
      mc('You need to cross a bay, and the chart shows a blue area and a white area between you and the far shore. Going by the tints, which has the deeper water?', 'The white area', ['The blue area', 'Neither: white is land', 'Both: the tints show the same depth'], 'On a chart blue is shallow water and white is deeper water. Buff or yellow is land, and green is the drying area between high and low water. (Course slides, Section VII Part A)'),
    ]),
  ],

  hazards: [
    ...lesson('refuel', [
      mc('You have the batteries on charge in a locker below the cockpit seat. Why do you keep that locker ventilated?', 'Charging gives off hydrogen, which is explosive', ['Charging gives off propane, which sinks into the bilge', 'Charging gives off carbon monoxide, which seeps into the cabin', 'The acid needs fresh air to stay at full strength'], 'Charging releases hydrogen, which is explosive and lighter than air, so keep battery compartments ventilated and keep sparks and flames away. (Course slides, Section III)'),
    ]),
    ...lesson('fire', [
      mc('Transport Canada requires a 5BC extinguisher aboard, and you have just bought one. Which kinds of fire is it rated for?', 'Flammable liquids, gases and electrical fires', ['Ordinary combustibles and electrical fires', 'Ordinary combustibles and flammable liquids', 'Only ordinary combustibles: wood, paper and cloth'], 'Class A is ordinary combustibles, class B is flammable liquids and gases, and class C is electrical. The 5BC that Transport Canada requires covers B and C. (Course slides, Section III)'),
      mc('You have finished cooking and the stove is off. What else do you do before you leave the galley?', 'Turn the gas off at the tank', ['Leave the gas on so the stove lights quickly next time', 'Open the propane locker to air it', 'Nothing: the stove knob is enough'], 'Prevention includes turning the propane off at the tank after use, so a leak in the line cannot fill the bilge: propane is heavier than air and collects low in the boat. (Course slides, Section III)'),
    ]),
    ...lesson('local', [
      mc('You want to take your boat through a narrow strait and need to know when its current turns and which way it flows. Where do you look?', 'The current tables and current atlas', ['The compass rose on the chart', 'The list of lights, buoys and fog signals', 'The deviation card'], 'Tide tables and current atlases give the times of low, slack and high water and which way the current flows. A chart’s compass rose gives directions, and a deviation card lists compass error. (Course slides, Section III)'),
      mc('You are stepping the mast at the ramp, and an overhead power line runs above it. What is the danger?', 'Current can arc to the mast without touching', ['It is safe unless the mast touches the line', 'The line’s magnetic field will spoil the compass', 'Only a mast carrying a radio antenna is at risk'], 'The chief danger of a power line is electrocution: current can arc across a gap without the mast touching, so take extra care with the mast up at ramps and in yards. (Course slides, Section III)'),
    ]),
  ],

  tides: [
    ...lesson('tides', [
      mc('Why can you simply add the tide table’s height to the depth printed on the chart?', 'Both are measured from the same level, chart datum', ['Both are measured from mean sea level', 'Tide heights are measured down from the top of the tide', 'The chart’s depths already include the day’s tide'], 'Tide heights are heights above chart datum, the same low reference level that charted depths are measured down from, so actual depth = charted depth + height of tide. (Handout, tide tables)'),
      mc('Why do you add an hour to the times in the tide table when you sail in July?', 'The table is in standard time; your clock is not', ['The tide always comes an hour later in the summer months', 'The table counts its times from the previous high water', 'Warm weather makes tides run an hour late'], 'Tables are printed in standard time. In summer your clock is on daylight saving time, so add one hour to read the table against your watch. (Handout, tide tables)'),
      mc('You are going to anchor at the morning high and stay overnight. Why do you also look up the next low and the evening high?', 'To check you stay afloat and have enough rode', ['To find the slack water for leaving the anchorage', 'To check that the tables agree with each other', 'To convert the table’s times into daylight saving time'], 'Knowing the full range tells you whether you will stay afloat at low water and whether you have let out enough rode for the high. (Handout, tide tables)'),
    ]),
  ],

  buoys: [
    ...lesson('lateral', [
      mc('Why can you not tell a lit port hand buoy from a lit starboard hand buoy by the shape of its top?', 'Lit ones are pillar or spar shaped, so use colour and light', ['The shapes only mean something on cardinal buoys, never on lateral ones', 'A lit buoy’s top is always pointed, whichever side of the channel it marks', 'Both kinds are flat-topped cans, and only their size differs'], 'Unlit starboard hand buoys have a pointed top and unlit port hand buoys a flat one. Lit lateral buoys are pillar or spar shapes, so go by colour, number and light. (Course slides, Section VII Part C)'),
    ]),
    ...lesson('special', [
      mc('You are following the chart, which shows no marks near your track. Why do you still watch for white swimming and diving buoys?', 'They often are not charted', ['Charts show only lit buoys, and white ones are never lit', 'They drift, so the chart prints them in the wrong place', 'Charts print them in a colour that is easy to miss'], 'A swimming buoy may not be charted and a diving buoy normally is not, so you find them by looking. Keep your boat out of a swimming area and, near divers, slow down and keep well clear. (Course slides, Section VII Part C)'),
      mc('You see a yellow buoy ahead with a pointed top, like a starboard hand nun. Why is that no reason to pass it on your starboard side?', 'A special buoy’s shape has no meaning, so check the chart', ['A pointed top marks the preferred channel when the buoy is yellow', 'Only red buoys can have a pointed top, so this must be a lateral one', 'Yellow buoys are passed on the port side, whatever their shape'], 'Special buoys do not mark a channel and their shape has no meaning. They tell you about an area, so check the chart for what it marks. (Course slides, Section VII Part C)'),
    ]),
    ...lesson('cardinal', [
      mc('At night you see nine quick flashes in a group from a lit cardinal buoy ahead. Where is the safe water?', 'To the west of it', ['To the east of it', 'To the south of it', 'To the north of it'], 'A west cardinal shows 9 flashes, like 9 o’clock; an east cardinal shows 3 (3 o’clock) and a south cardinal 6 followed by a long flash. Safe water is on the named side, so pass to the west of it. (Course slides, Section VII Part C)'),
    ]),
  ],
}
