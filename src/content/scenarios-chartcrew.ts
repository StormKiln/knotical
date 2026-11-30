import type { BankItem, Question } from '../quiz/types'
import { fill, mc, multiFrom, num } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import { lesson, mt } from './extraHelpers'

/**
 * Scenario and why items, round two (#340), for the charts, hazards, crew and seamanship sections. Facts come from each
 * lesson's text: charts from Section VII Part A, hazards from Section III Parts A and B, crew from Section VI, and the
 * seamanship drills from Section VII Part D.
 */

/* ---------- generators ---------- */

/** A distance measured on a chart of a given scale: 1 cm on a 1:S chart is S/100 m on the water. */
const scaleDistQ = (): Question => {
  const scale = pick([20000, 25000, 40000, 50000])
  const cm = pick([2, 3, 4, 5, 6, 8])
  const metres = (cm * scale) / 100
  const shown = `${scale.toLocaleString('en-CA').replace(/,/g, ' ')}`
  return { ...num(`Your chart’s scale is 1:${shown}. You measure ${cm} cm between two buoys on it. How far apart are they on the water, in metres?`, metres, 'm', `At 1:${shown}, 1 cm on the chart is ${scale / 100} m on the water, so ${cm} cm is ${metres} m. (Course slides, Section VII Part A)`, 0), key: 'charts:scale-distance' }
}

/** An isophase light: light and dark are equal, so half of the period is light. */
const isoQ = (): Question => {
  const period = pick([4, 6, 8, 10, 12])
  return { ...num(`A light beside your channel is marked “Iso W ${period}s” on the chart. How many seconds of each cycle is it lit?`, period / 2, 's', `Isophase means light and dark last exactly as long as each other, so half of the ${period} s cycle is light: ${period / 2} s. (Chart No. 1)`, 0), key: 'charts:iso-lit' }
}

/** True to magnetic on a rose with westerly variation: the inner ring reads the true bearing plus the variation. */
const roseQ = (): Question => {
  const west = pick([10, 13, 15, 18])
  const t = pick([30, 45, 90, 120, 200, 270])
  const m = (t + west) % 360
  return { ...num(`The compass rose near your route shows ${west}° west variation. A course line you lay off along ${String(t).padStart(3, '0')}° on its outer (true) ring runs through the inner ring at what magnetic bearing, in degrees?`, m, '°', `With westerly variation magnetic north lies west of true north, so the inner ring is turned that way and the same line reads ${west}° more: ${t}° + ${west}° = ${m}°. (Course slides, Section VII Part A)`, 0), key: 'charts:rose-variation' }
}

/** A quick manoeuvre that may free a boat on a soft bottom: a tack when beating, a gybe when running. */
const groundManoeuvreQ = (): Question => {
  const beating = pick([true, false])
  const opts = ['A quick tack', 'A quick gybe', 'Ease every sheet and wait', 'Drop and stow all the sails']
  const key = beating ? opts[0] : opts[1]
  return { ...mc(`You are ${beating ? 'beating to windward' : 'running downwind'} when the keel runs onto a soft sandy shoal and the boat stops. Which quick manoeuvre might free the boat?`, key, opts.filter(o => o !== key), `On a soft bottom, running downwind a quick gybe may free you and beating a quick tack, before you try heeling, kedging or lightening ship. (Course slides, Section VII Part D)`), key: 'seamanship:ground-manoeuvre' }
}

/** What the helm’s call asks of you. */
const CALLS: [string, string][] = [
  ['“Ease sheets”', 'Let the sheets out'],
  ['“Harden sheets”', 'Pull the sheets in'],
  ['“Head up”', 'Steer closer to the wind'],
  ['“Bear away”', 'Steer further from the wind'],
]
const callQ = (): Question => {
  const [call, act] = pick(CALLS)
  const wrong = CALLS.filter(([c]) => c !== call).map(([, a]) => a)
  return { ...mc(`You are on deck and the helm calls ${call}. What does that call ask for?`, act, [...sample(wrong, 2), 'Cleat the sheets and wait for the next call'], 'These four calls have no spoken response in the standard’s table: the crew or helm simply do them. “Ease” lets a sheet out, “harden” pulls it in, “head up” turns towards the wind and “bear away” turns away from it. (Course slides, Section I Part F)'), key: 'crew:call-meaning' }
}

/* ---------- items ---------- */

export const SCENARIOS_CHARTCREW: Record<string, BankItem[]> = {
  charts: [
    ...lesson('chart', [
      scaleDistQ,
      mc('A green-tinted patch is drawn round the sandbar behind which you plan to anchor at high water. What will you find there at low water?', 'The bar uncovered, and you could be left aground', ['Extra deep water, as green marks the deepest channels', 'Solid land that never floods, since land is always green', 'A roped-off swimming area that boats may not enter at all'], 'Green is the drying area between high and low water: it covers and uncovers with the tide, so a boat anchored there can be left on the bottom. Buff or yellow is land, and white is deeper water. (Course slides, Section VII Part A)'),
      mc('You are reading a chart of tidal water. Why are its depths measured from a level the water seldom falls below?', 'So there is usually at least the charted depth under you', ['So the charted depths already include the tide at the time you read them', 'So a metric chart and an imperial chart always print the same figures', 'So the chart shows the average depth over a full year, tide included'], 'Chart datum is a low level that the water seldom falls below, so real depth is usually the charted depth plus whatever the tide adds, and rarely less. (Course slides, Section VII Part A)'),
      mc('It is a dry late summer and the Ottawa River is very low. The chart shows 1.5 m at your anchorage and your boat draws 1.4 m. What do you do?', 'Check the sounder and anchor in deeper water', ['Anchor there: chart datum is the lowest level the river ever reaches', 'Add a metre to the charted depth, as a river always stands above datum', 'Anchor there, since the charted depth is always a minimum'], 'On the Ottawa River datum is a low-water level the water stays above most of the time, not a floor, so a low-water year can still catch you out. Trust the sounder, not the chart alone. (Course slides, Section VII Part A)'),
    ]),
    ...lesson('symbols', [
      mc('Beside a patch of ground near your track the chart prints an underlined 1.2. What is it telling you?', 'It sticks up 1.2 m above chart datum', ['The water there is 1.2 m deep at chart datum', 'The figure is out of position and refers to a nearby spot', 'A 1.2 m mark has been taken from the light list and not surveyed'], 'An underlined number is a drying height: how far something rises above chart datum. A plain number is a sounding, the depth below datum, and a number in brackets is out of position. (Course slides, Section VII Part A)'),
      isoQ,
      mc('Approaching a harbour at night you see the two leading lights, one behind and above the other. They are lined up, one directly above the other. What does that tell you?', 'You are on the safe course into the harbour', ['You are on the edge of the channel and must turn at once', 'You are about to meet a vessel at anchor', 'The harbour entrance is closed and the lights are a warning'], 'Leading lights are steered so they stay in line, one directly above the other: that line is the safe course into the channel or harbour. (Course slides, Section VII Part A)'),
      mc('The chart marks a “Crib” beside an old dock where you would like to land the dinghy. What do you do?', 'Give it a wide berth', ['Land beside it: cribs make solid fenders', 'Moor to it, as a crib is a sound dock for any boat', 'Pass over it, since a crib is a mark and not a hazard'], 'A crib is a timber frame filled with stone, and many on the Ottawa River are now broken down and submerged, where they can hole a hull. Charts mark them, so give them a wide berth. (Course slides, Section VII Part A)'),
    ]),
    ...lesson('position', [
      roseQ,
      mc('Your chartplotter shows you half a mile clear of a charted rock, but the buoys you can see suggest you are closer. What do you do?', 'Cross-check it against the buoys, landmarks and sounder', ['Trust the plotter: a GNSS position is always exact', 'Zoom out for a wider view and trust the overview', 'Switch it off, as an electronic chart cannot be used with a paper one'], 'An electronic position is one source, not the truth: cross-check it against what you can see and the depth, zoom in near hazards (detail disappears when zoomed out) and keep a paper chart aboard. (Course slides, Section VII Part A)'),
      mc('Your chart has a compass rose at each end, and the leg you are planning lies close to one of them. Which rose do you use?', 'The nearest one, as variation changes from place to place', ['The southern one, as it is always the original', 'Either one, as variation is the same everywhere across a whole chart', 'The one on the left of your leg, whatever the distance'], 'Variation changes from place to place and slowly from year to year, so use the rose nearest your position and read its printed variation. (Course slides, Section VII Part A)'),
      mt('You are working at the chart table. Match each part of the chart to the job you use it for.', [['Latitude scale at the side', 'Measuring distance'], ['Longitude scale along the top', 'Finding the longitude of a position'], ['Outer ring of the compass rose', 'True directions'], ['Inner ring of the compass rose', 'Magnetic directions']], 'Distance is measured on the latitude scale, because a minute of latitude is a nautical mile, while the longitude scale shrinks to the north and is for plotting a position. The rose’s outer ring is true and its inner ring is magnetic. (Course slides, Section VII Part A)'),
    ]),
  ],

  hazards: [
    ...lesson('fire', [
      mc('The head’s vent hose has come loose and the cabin smells of sewage. Which explosive gas should you think of?', 'Methane', ['Hydrogen, which batteries give off', 'Gasoline vapour, which comes from a leaking fuel line', 'Propane, which feeds the galley stove from its tank'], 'Methane comes from the head or holding tank. With hydrogen from charging batteries it is one of the two explosive gases people forget. (Course slides, Section III Part A, slide 33)'),
      fill('A small fire starts in the cockpit locker and goes out when you drop the lid shut. Which side of the fire triangle did you take away?', ['oxygen', 'the oxygen', 'air', 'the air'], 'Fire needs fuel, heat and oxygen, and removing any one puts it out. A closed lid starves the fire of air. (Course slides, Section III Part A)', 'One side'),
      multiFrom('A fire breaks out in the cabin while you are under way. Which of these do you do? (Select all that apply.)', ['Get everyone into PFDs', 'Shut off fuel and propane', 'Turn the boat so the fire is downwind of the crew', 'Aim the extinguisher at the base of the flames'], ['Aim the extinguisher at the top of the flames', 'Ignore the fuel and propane until the flames are out', 'Wait to see whether the fire goes out by itself before acting'], 'Sound the alarm and make the crew safe, shut off fuel and power, put the fire downwind, fight it at its base, and call Mayday if it is not out fast. (Course slides, Section III Part A)'),
    ]),
    ...lesson('refuel', [
      mc('You watch the pump slow as the tank nears full, and a friend says to top it up to the brim. Why do you stop short?', 'Fuel expands, and a full tank can spill into the boat', ['A full tank leaves the blower unable to start', 'Fuel flows faster at a brim-full tank and cannot be shut off', 'The automatic cut-off will not work once the tank is brim-full'], 'Know your tank’s capacity and leave room for the fuel to expand: you have a duty to keep fuel out of the hull and the water. (Course slides, Section III Part A, slide 36)'),
      mc('The cabin heater’s pilot light is burning as you pull up to the fuel dock. What do you do?', 'Put it out before any fuel flows', ['Turn it down low and leave it lit', 'Leave it, since the cabin is closed up', 'Leave it unless you smell gasoline'], 'Put out all open flames, stoves, heaters and pilot lights, before fuelling: vapour is a fire hazard. (Course slides, Section III Part A, slide 35)'),
      mc('A crew member flips on the cabin light to find a wallet while you fuel. Why was that a poor idea?', 'Any switch can spark and ignite vapour', ['The extra load flattens the battery during the fill', 'Light inside the cabin makes the fuel-level gauge misread', 'Fuel will not flow while electrical devices draw current'], 'Turn off electrical switches and the battery switches and don’t use electrical devices while fuelling, because any switch can spark. (Course slides, Section III Part A, slide 35)'),
      mt('At the fuel dock you follow the course’s steps. Match each step to its reason.', [['Keep the nozzle touching the fill pipe', 'Static cannot build up and spark'], ['Close hatches, ports and doors', 'Vapour cannot get below'], ['Dispose of the rag properly', 'A fuel-soaked rag is a fire hazard'], ['Know your tank’s capacity', 'Keeps fuel out of the hull and water']], 'Each step has a reason: a grounded nozzle prevents a static spark, closed openings keep vapour out of the cabin, a spill rag is a fire hazard, and knowing capacity stops overfilling. (Course slides, Section III Part A, slides 35 to 37)'),
    ]),
    ...lesson('local', [
      mc('You pass 50 m from a boat flying the divers’ flag, with no diver in sight. What do you do?', 'Slow down and give it a wide berth', ['Carry on at speed: the divers are right below the flag', 'Pass close, since no one is visible near the flag', 'Stop alongside it to ask the divers where they are'], 'The flag may be far from the divers, hundreds of feet away, so slow down and give a wide berth to whichever flag you see, and watch for bubbles and heads. (Course slides, Section III Part B)'),
      mc('Your mast is 10.5 m above the water and the VHF antenna adds 1.5 m. The chart shows a power line with 11.5 m of clearance. May you pass under it?', 'No: the full 12 m is more than the clearance', ['Yes: the mast alone is under the clearance', 'Yes: a power line only matters if the mast touches it', 'Yes: an antenna is not counted in your mast height'], 'Know your mast height including antennas and check the charted clearance. Current can also arc to a mast that is not touching the line. (Course slides, Section III Part B)'),
      mc('You like to cruise a few metres off a rocky, wooded shore for the view. What is the risk?', 'Rocks and shallows, with little room to recover from trouble', ['Shore breezes are always too light to sail in', 'The chart shows nothing at all within 100 m of any shoreline it covers', 'Boats must keep to the channel centre in every harbour'], 'Being too close to shore is one of the hazards: rocks, shallows, swimmers and overhead hazards, with little room to get out of trouble. (Course slides, Section III Part B)'),
    ]),
    ...lesson('compass', [
      mc('You hoist a radar reflector high on the mast and fog rolls in near a shipping lane. What do you still do?', 'Keep a lookout and act early to keep clear', ['Hold your course: the reflector makes you visible', 'Turn off the engine so the ship hears your reflector', 'Wait for the ship to call you on the radio'], 'A reflector is a good aid, but a wet sail, heeling or a badly tuned set can spoil the echo, and a ship with radar may not be watching it. It never replaces a proper lookout and early action. (Course slides, Section II)'),
      mc('Why does a deviation card list the compass error heading by heading?', 'The boat’s own metal pulls the compass differently on each heading', ['The Earth’s magnetism changes every few minutes with the boat’s speed', 'Chart variation is printed on the card as a table instead', 'Each crew member steers with a slightly different eye'], 'Deviation is the error caused by the boat’s own engine, wiring and metal, and it changes with heading, so the card gives it for each one. (Course slides, Section VII Part D)'),
      mc('You are about to bolt a stainless steel fitting beside the compass. How do you find out whether it will deflect the compass?', 'Hold a magnet to it, or watch the compass as you bring it close', ['Weigh it: only heavy fittings deflect a compass', 'Nothing: all stainless steel is safe near a compass', 'Check whether it is shiny, since only dull or rusty metals deflect a compass'], 'Iron and steel deflect a compass, and so do some stainless steels, while aluminum, brass and bronze do not. Test a fitting with a magnet or watch the compass. (Course slides, Section VII Part D, slide 8)'),
    ]),
  ],

  crew: [
    ...lesson('duties', [
      mc('You are crew and think the skipper’s course runs too close to a shoal. What do you do?', 'Say so clearly, then follow the skipper’s decision', ['Take the helm and steer clear of the shoal yourself', 'Say nothing, as the skipper’s orders are never questioned', 'Ask the other crew to vote on the course'], 'Crew obey and assist the skipper. If you see something the skipper has not, say so clearly, but there is one decision-maker aboard. (Course slides, Section VI, slide 9)'),
      mc('Your crew takes a turn at the helm while you navigate. Who is in command?', 'You are: steering is not the same as command', ['The crew member at the helm, for as long as the turn lasts', 'Whoever has the most sailing experience aboard', 'No one: command passes to the helm for each watch'], 'Crew can steer, but the skipper still makes the final decisions about the boat and the crew’s well-being. (Course slides, Section VI, slides 7 and 10)'),
      mc('A first-time crew member will go forward to handle the jib. As skipper, what part of your standard of care applies before you cast off?', 'Warn them where the dangers aboard are', ['Check their licence for the foredeck', 'Tell them the sail jobs are their own risk', 'Leave it to them to find the hazards'], 'A good standard of care includes warning the crew where the dangers are aboard, and teaching them to handle the boat safely. (Course slides, Section VI, slide 7)'),
    ]),
    ...lesson('briefing', [
      mc('Why do you brief the crew on the safety gear before getting underway, rather than when trouble starts?', 'There is time to show everyone before any crisis', ['The briefing is a legal step that clears you of blame', 'Crew cannot be asked to help once the boat has left the dock', 'It is only needed for crew who have never sailed before'], 'The standard puts the briefing on lifesaving and safety equipment before getting underway, while there is time for everyone to see where it is and how it works. (Course slides, Section VI, slide 6)'),
      mc('You had a good forecast at the dock and are now two hours out on the lake. What do you do about the weather?', 'Keep monitoring it, as conditions can change', ['Stop checking: the forecast was good', 'Check it again only after you reach the next harbour', 'Rely on the crew to say when the sky turns'], 'The skipper gets the marine forecast before leaving and keeps monitoring it all the time the boat is out. (Course slides, Section VI, slide 6)'),
      mc('You are planning a spring trip on the Ottawa River, where there are no tides. What takes the place of the tide table in your pre-trip checkout?', 'The river’s water level and flow', ['The lunar calendar for the trip', 'The depth printed on the chart', 'Nothing: a river has no level to check'], 'The slides’ tide table becomes a check of the river’s water level and flow, published by the Ottawa River Regulating Committee. High water in spring changes the currents, the depths and what floats down. (Course slides, Section VI, slide 6)'),
      mt('You are about to leave the dock. Match each job to the question it answers.', [['Get the marine forecast', 'Is the trip right for today?'], ['Brief the crew', 'Does everyone know where the safety gear is?'], ['Check the safety gear', 'Is it working and stowed in its place?'], ['Leave a float plan', 'Does someone ashore know where we are going?']], 'The skipper’s jobs before leaving the dock are to check the safety gear, brief the crew on it, get the forecast, and do a pre-trip checkout, with a float plan left ashore. (Course slides, Section VI, slide 6)'),
    ]),
    ...lesson('statistic', [
      mc('Late for dinner, you run the boat flat out through a crowded anchorage at dusk. Which of the four usual incident factors is at work?', 'Excessive speed', ['Alcohol', 'Lack of familiarity with the boat', 'Overloading the boat'], 'Going too fast for the conditions, the traffic or the visibility is one of the four usual contributing factors in boating incidents. (Course slides, Section VI, slide 8)'),
      mc('A friend says the four incident factors do not matter on a small lake. What do you answer?', 'Most reported incidents come down to them, wherever the water', ['They apply only on salt water', 'They apply only to boats over 10 m long, such as larger cruising yachts', 'They apply only to rented boats on busy water'], 'The slides say most reported boating incidents come down to four things: judgement, alcohol, speed and unfamiliarity with the boat. A responsible, knowledgeable skipper keeps all four off the boat. (Course slides, Section VI, slide 8)'),
      multiFrom('You are skipper. Which of these choices add to the risk of an incident? (Select all that apply.)', ['Running fast in a crowded anchorage', 'Having a few drinks before the sail home', 'Taking an unfamiliar boat out with no checkout', 'Leaving the PFDs below as the wind builds'], ['Slowing down for traffic', 'Briefing the crew before leaving the dock', 'Checking the forecast before you leave'], 'The four usual factors are lack of judgement, alcohol, excessive speed and lack of familiarity with the boat. The safe habits keep them off the boat. (Course slides, Section VI, slide 8)'),
    ]),
    ...lesson('commands', [
      callQ,
      mc('After a tack the helm calls “Trim for close-hauled”. What do you do?', 'Trim the sails until the telltales fly correctly', ['Ease the sheets so the boat can bear away', 'Wait for the helm to call “Ready”', 'Move all the crew to the other side of the cockpit to balance her'], 'After the manoeuvre the helm names the new point of sail, and the crew set the sails for it, trimming until the telltales fly. (Course slides, Section I Part F, slide 9)'),
      mc('You are helming and call “Ready about”. The jib trimmer says nothing. What do you do?', 'Wait: do not tack until the crew answer “Ready”', ['Put the tiller over and expect the crew to catch up', 'Call “Helm’s a-lee” and tack at once', 'Call “Ready” yourself and tack'], 'The crew answers “Ready” only when set, and the helm does not alert “Helm’s a-lee” until then. (Course slides, Section I Part F, slides 7 to 9)'),
    ]),
  ],

  seamanship: [
    ...lesson('reef', [
      mc('At the dock you hear the wind is likely to build this afternoon, but it is light now. When do you put in the first reef?', 'Before you leave, or as soon as you first think about it', ['Only once the boat is overpowered and the wind is already strong', 'When the boom first touches the water', 'Never: reefs are for storm winds only'], 'Reef when you first think about it. Reefing an overpowered boat in a big wind is much harder than doing it early. (Course slides, Section VII Part D)'),
      mc('The first reef is in and the boat still heels hard with strong weather helm. What do you do next?', 'Reduce the headsail further and put in the second reef', ['Take the reef out and hoist the full main', 'Harden the sheets to flatten the sails', 'Tie the reef points tighter round the boom and sail on as before'], 'The typical sequence: depower, reduce the headsail, first reef, then second reef with the headsail reduced further, then storm sails. Heel and weather helm are the signs to go on. (Course slides, Section VII Part D)'),
      mc('In a gusty wind a crewmate says to ease the main in the gusts rather than reef. Where does that fit in the sail-reduction sequence?', 'It is step one, depowering; reefs follow if the wind builds', ['It replaces all the other steps', 'It is a last step, used only after the storm jib is already set', 'It is not part of the sequence'], 'Depower first: flatten the sails and ease the main in gusts. If the wind keeps building, reduce the headsail and put in reefs. (Course slides, Section VII Part D)'),
    ]),
    ...lesson('lee', [
      fill('The wind is forecast to swing from west to east overnight. Your anchorage has a beach to the west and one to the east, and the east beach is the lee shore now. Which beach is the lee shore after the swing?', ['west', 'the west', 'west beach', 'the west beach', 'the west one'], 'A lee shore is the one the wind blows towards, so the names flip with the wind. Wind from the west blows towards the east shore, and after the swing towards the west. (Course slides, Section VII Part D)', 'Type the direction'),
      mc('Your engine fails and the wind is pushing you towards a busy shipping channel. Why is that as dangerous as a lee shore?', 'You would drift into the path of a ship', ['A channel is shallower than the shore', 'Ships must stop whenever a boat enters the channel', 'Waves break in a channel as they do on a beach'], 'A lee shore need not be land. A dock, another boat, a big steel buoy, or drifting into a shipping channel in the path of a ship is just as dangerous. (Course slides, Section VII Part D)'),
      mc('You are sailing towards a lee shore a mile off and the wind is building. What do you do?', 'Head for open water, or the shelter of a weather shore', ['Sail closer in: the shore will block the wind', 'Anchor close in, just outside the breaking waves near the shore', 'Take the sails down and drift while you decide'], 'Give a lee shore plenty of room, and in a building wind head for open water or the shelter of a weather shore, where the land is upwind of you. (Course slides, Section VII Part D)'),
    ]),
    ...lesson('emergencies', [
      mc('A squall lays the boat over and everyone ends up in the water. What do you do first?', 'Check that all the crew are present and safe', ['Swim for the nearest shore to get help', 'Bail out the cockpit as fast as you can before the boat fills', 'Fire a flare, then look for the crew'], 'The first action in a capsize is to confirm the presence and safety of the crew, then stay with the boat and signal for help. (Handout, answer key)'),
      fill('At 0200 the wind fills in and the shore lights are sliding past: the anchor is dragging. What do you do first?', ['increase scope', 'increase the scope', 'more scope', 'let out more scope', 'let out more rode', 'pay out more rode', 'let out more chain', 'let out more line', 'let out rode'], 'The first action for a dragging anchor is to increase scope. If it still drags, re-set or re-anchor, start the engine and consider a second anchor. (Handout, answer key)', 'Type the action'),
      mc('A halyard breaks and the sail slides down the mast. Why do you ease the sheet first?', 'The sail spills its wind and comes down under control', ['It stops the halyard from jamming in the mast', 'It frees the halyard so the boat can sail to windward under engine', 'It stops the boom from hitting the crew'], 'Easing the sheet spills the wind so the sail comes down under control. Then lower it, take the broken halyard off the head and hoist on a spare. Do not send anyone up the mast underway. (Course slides, Section VII Part D, slide 21)'),
      mc('The steering fails while you drift towards a rocky lee shore in a rising wind. What changes about how you treat it?', 'It becomes a true emergency, so you radio for assistance', ['It stays an annoyance, so you fix it at leisure', 'You wait until the boat actually touches the rocks before calling anyone', 'You set the sails and hope the wind drops'], 'Your slides class most of these mishaps as annoyances. Close to a lee shore they become real emergencies, and you radio for help. (Course slides, Section VII Part D)'),
    ]),
    ...lesson('aground', [
      mc('You strike a rock hard and she is taking water fast through a hole. Should you back off with the engine?', 'No: leave her where she is until help arrives', ['Yes: back off at once to float free', 'Yes: heel her and kedge off', 'Yes: accept a tow from the nearest pleasure boat'], 'Hit a rock hard and holed or leaking badly? Leave the boat where it is until professional help arrives, since pulling off may sink her. (Course slides, Section VII Part D)'),
      groundManoeuvreQ,
      mc('The steering is partly working and you reach the harbour, but you cannot steer well enough to dock. What do you do?', 'Stay at the harbour entrance and call for help to your berth', ['Try the berth anyway under full power', 'Anchor in the fairway and wait until morning to try the berth again', 'Tie up to the nearest moored boat'], 'If you cannot steer well enough to dock, get to the harbour entrance and call for help to your berth. (Course slides, Section VII Part D, slide 12)'),
      mc('You are aground on the Ottawa River and heeling and lightening have not freed you. Waiting for the tide will not help. What is the realistic next step?', 'Call a commercial tow or other assistance', ['Wait: the river will rise within the hour', 'Ask a passing pleasure boat to tow you off at once', 'Wait for the next high water on the tide table'], 'The slides’ “wait for the tide” assumes salt water. The Ottawa has no tide, so waiting rarely floats you off, and a commercial tow or other assistance is the realistic step. A tow from a pleasure boat is the very last resort. (Course slides, Section VII Part D)'),
    ]),
  ],
}
