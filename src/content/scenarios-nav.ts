import type { BankItem, Question } from '../quiz/types'
import { fill, mc, multiFrom, num, tf } from '../quiz/helpers'
import { pick } from '../lib/random'
import { lesson, mt, ord } from './extraHelpers'

/**
 * Scenario ("you are…") and why items for the lights, rules of the road, buoys, charts and radio sections (#340).
 * Facts come from each lesson's text and the Collision Regulations (C.R.C., c. 1416); buoys follow the Canadian Aids to
 * Navigation System (TP 14541); VHF procedure follows the course's radio lessons.
 */

/* ---------- generators ---------- */

type Side = 'port' | 'starboard'
const SIDE_LIGHT: Record<Side, string> = { port: 'red', starboard: 'green' }

/** Which of a 20 m power-driven vessel's lights can you see from a given bearing off its bow? Arcs from Rule 21. */
const arcViewQ = (): Question => {
  const side = pick<Side>(['port', 'starboard'])
  const angle = pick([0, 30, 60, 90, 105, 125, 150, 180])
  const where = angle === 0 ? 'directly ahead of it' : angle === 180 ? 'directly astern of it' : `${angle}° on its ${side} side, measured from its bow`
  const OPT = {
    both: 'Red and green sidelights and the white masthead light',
    port: 'Its red sidelight and the white masthead light',
    starboard: 'Its green sidelight and the white masthead light',
    stern: 'Its white sternlight only',
  }
  const key = angle === 0 ? 'both' : angle > 112.5 ? 'stern' : side
  const why =
    angle === 0
      ? 'Looking at the bow you are inside both sidelight arcs and the 225° masthead arc, so you see red, green and the masthead light.'
      : angle > 112.5
        ? `At ${angle}° off the bow you are more than 22.5° abaft its beam, outside both sidelights (112.5° each) and the masthead light (225°): only the sternlight (135°) shines there.`
        : `At ${angle}° off the bow you are within the 112.5° sidelight arc and the 225° masthead arc on its ${side} side, so you see its ${SIDE_LIGHT[side]} sidelight and the masthead light.`
  const wrong = (Object.keys(OPT) as (keyof typeof OPT)[]).filter(k => k !== key).map(k => OPT[k])
  return { ...mc(`At night you are looking at a 20 m power-driven vessel under way, from a spot ${where}. Which of its lights can you see?`, OPT[key], wrong, `${why} (Collision Regulations, Rule 21)`), key: 'lights:arc-view' }
}

/** Manoeuvring signals for a power-driven vessel in sight of another (Rule 34(a)). */
const MANOEUVRES: [string, string][] = [
  ['alter course to starboard', 'One short blast'],
  ['alter course to port', 'Two short blasts'],
  ['put your engine astern', 'Three short blasts'],
]
const manoeuvreSignalQ = (): Question => {
  const [act, sig] = pick(MANOEUVRES)
  const all = ['One short blast', 'Two short blasts', 'Three short blasts', 'One prolonged blast']
  return { ...mc(`You are at the helm of a power-driven vessel on the open coast, outside the Great Lakes Basin, in sight of another one, and you are about to ${act}. What signal do you sound?`, sig, all.filter(s => s !== sig), 'One short blast: I am altering course to starboard. Two short blasts: to port. Three short blasts: my engines are going astern. (Collision Regulations, Rule 34(a).) In the Great Lakes Basin, which includes the Ottawa and St. Lawrence Rivers, Rule 34(g) applies instead when power-driven vessels meet or cross within half a mile: one short blast means “I intend to leave you on my port side” and two mean “starboard side”.'), key: 'rules:manoeuvre-signal' }
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']
/** A metric sounding such as 3₇ and your draft: how much water is under the keel at chart datum? */
const keelQ = (): Question => {
  const draft = pick([1.2, 1.5, 1.8, 2.0])
  const gap = pick([0.3, 0.5, 0.7, 0.9, 1.3, 1.6])
  const depth = Math.round((draft + gap) * 10) / 10
  const whole = Math.floor(depth)
  const dm = Math.round((depth - whole) * 10)
  const printed = dm === 0 ? `${whole}` : `${whole}${SUB[dm]}`
  return { ...num(`Your boat draws ${draft} m. On a metric chart the sounding at your anchorage is printed ${printed}. How much water is under your keel at chart datum, in metres?`, gap, 'm', `The small figure is decimetres, so ${printed} is ${depth} m below chart datum. ${depth} m − ${draft} m draft = ${gap} m under the keel. (Chart No. 1)`, 0.05), key: 'charts:keel-clearance' }
}

/** Sailing due north along a meridian: 1 minute of latitude is 1 nautical mile. */
const latDistQ = (): Question => {
  const a = pick([3, 8, 12, 17, 21, 24])
  const d = pick([7, 12, 15, 18, 23, 28, 35])
  return { ...num(`You sail due north from 45°${a}′N to 45°${a + d}′N. How far have you gone, in nautical miles?`, d, 'nm', `One minute of latitude is one nautical mile, and you moved ${d} minutes of latitude: ${d} nm. (Course slides, Section VII Part A)`, 0), key: 'charts:lat-distance' }
}

/* ---------- items ---------- */

export const SCENARIOS_NAV: Record<string, BankItem[]> = {
  lights: [
    ...lesson('arcs', [
      arcViewQ,
      mc('It is 20 minutes after sunset and still bright enough to read. A friend says you don’t need your navigation lights until it is fully dark. What does the rule say?', 'Show them: the rule runs from sunset to sunrise', ['Wait until it is fully dark, as the rule applies at night only', 'Show them only if another boat is in sight of you', 'Wait until you can no longer see the shoreline clearly'], 'Lights are shown from sunset to sunrise, whether or not it is still light enough to see. (Collision Regulations, Rule 20(b))'),
      mc('You are motoring in thick fog at noon. Do you show your navigation lights?', 'Yes: lights are shown in fog, day or night', ['No: navigation lights are for sunset to sunrise only', 'Only if you are under sail, not under power', 'Only the sternlight, so you do not dazzle other boats'], 'The lights are also shown from sunrise to sunset in restricted visibility, so other boats can pick you out. (Collision Regulations, Rule 20(c); Course slides, Section III Part B)'),
      mc('You anchor a 9 m sailboat for the night in a quiet cove, well away from the channel. Which light do you show?', 'One white all-round anchor light', ['The tricolour at the masthead, as when sailing', 'Red and green sidelights, with the sternlight', 'The white masthead light only, as when motoring'], 'An anchored vessel shows an all-round white light where it can best be seen, instead of its running lights. Only a boat under 7 m anchored well clear of channels and anchorages may omit it. (Collision Regulations, Rule 30)'),
      mc('Why does a sailboat with its sails up and its engine in gear show a white masthead light?', 'It is power-driven while the engine propels it', ['The masthead light lights up the sails for others to see', 'The sails block the sidelights from ahead', 'It shows other boats how fast the boat is going'], 'A vessel propelled by machinery is power-driven, whatever sails are set. The masthead light, with the sidelights and sternlight, tells others so. (Collision Regulations, Rules 3 and 23)'),
    ]),
    ...lesson('reading', [
      mc('You are motoring at night. A green light and a white masthead light appear on your port bow, and the bearing is steady. What do you do?', 'Hold your course and speed, and watch it closely', ['Turn to starboard across its bow', 'Alter course to port to pass ahead of it', 'Stop your engine and sound five short blasts at once'], 'The green sidelight means you see its starboard side and it is a power-driven vessel on your port side, crossing. You are the stand-on vessel: hold on, but keep watching. (Collision Regulations, Rules 15 and 17)'),
      mc('At night you are gaining on a single white light dead ahead, moving away in your direction of travel. What is happening?', 'You are overtaking: keep clear until you are past', ['A head-on meeting: both boats alter to starboard', 'A crossing: you hold your course', 'A boat at anchor: you may pass close on either side'], 'A white light seen only from astern is a sternlight. You are coming up from abaft its beam, so you are the overtaking vessel and must keep clear until past and clear. (Collision Regulations, Rule 13)'),
      mc('From the shore, you watch one steady white light out on the water that stays in the same spot against the shoreline lights for several minutes, with no other lights near it. What is it most likely?', 'A vessel at anchor', ['A sailboat under sail, seen from astern', 'A power-driven vessel heading towards you', 'A starboard hand channel buoy'], 'An anchored vessel shows one white all-round light, and it does not move against the shore. A starboard buoy, if lit, would show red. (Collision Regulations, Rule 30)'),
      fill('At night you see a red sidelight with a white masthead light above it. You are looking at that power-driven vessel’s _____ side.', ['port', 'port side', 'its port side', 'the port side'], 'Red is the port sidelight. A white masthead light above it tells you the vessel is power-driven. (Collision Regulations, Rules 21 and 23)', 'Port or starboard'),
    ]),
  ],
  rules: [
    ...lesson('conduct', [
      mc('You are the give-way boat in a crossing. You decide to nudge your course 5° at a time and see whether the other boat reacts. Why is that poor practice?', 'The other helm may not notice such small changes in time', ['Rule 8 forbids a change of course of less than 20° at once', 'Small changes use more fuel than one big change would', 'Only the stand-on vessel is allowed to alter course at all'], 'Action to avoid collision should be large enough to be readily apparent, and a succession of small alterations should be avoided. (Collision Regulations, Rule 8)'),
      mc('Why does a steady compass bearing on an approaching boat, with the distance closing, mean a collision is likely?', 'Both boats are heading for the same point at the same time', ['The other boat is faster than you and will pass ahead', 'The other boat has seen you and is sure to alter course', 'The other boat is the give-way vessel and so must turn away'], 'If the bearing does not change while the range shrinks, you will arrive at the same place together unless someone acts. (Collision Regulations, Rule 7(d))'),
      mc('You are motoring in fog and cannot see another boat anywhere. Why must you still slow to a safe speed?', 'They cannot see you either, and you need time to stop or turn', ['A slow boat shows up better on other boats’ radar screens', 'Rule 6 sets a fixed limit of 4 knots for every boat in restricted visibility', 'Your lights shine further when the engine is running slowly'], 'Visibility is the first factor in safe speed. Slowing gives you time to see, hear and react to a boat that appears suddenly. (Collision Regulations, Rule 6)'),
      tf('You are alone at the helm in open water on a clear afternoon, with nothing in sight. You do not need to keep a lookout.', false, 'Every vessel keeps a proper lookout by sight and hearing and by all other available means, in all conditions and at all times. (Collision Regulations, Rule 5)'),
      fill('In a narrow channel you keep as near as is safe and practicable to the _____ side, so oncoming boats pass port to port.', ['starboard', 'starboard side', 'right', 'right-hand', 'right hand'], 'Keep to the starboard side of a narrow channel or fairway, as far as is safe and practicable. (Collision Regulations, Rule 9(a))', 'Port or starboard'),
      mc('You must cross a commercial shipping lane. Why is it dangerous to cross close in front of an approaching ship?', 'Its crew may not see a small boat for hundreds of metres ahead', ['Ships are required to give way to every boat that crosses ahead of them', 'A ship’s radar cannot detect anything in front of it', 'Ships sound five short blasts for every boat they see ahead'], 'A big ship has a blind zone ahead of its bow, and cannot stop or turn quickly. Vessels under 20 m and sailing vessels must not impede one following a lane. (Collision Regulations, Rule 10; Course slides, Section IV Part B)'),
      mc('You are the stand-on boat and the give-way boat is closing. Holding your course would put you aground on a shoal that is just off your bow. May you depart from the rules?', 'Yes: avoiding immediate danger comes first', ['No: the stand-on vessel must always hold on', 'Only if the other skipper agrees by VHF first', 'Only if your boat is under 12 m'], 'Due regard must be had to all dangers of navigation and collision, and a departure from the rules may be necessary to avoid immediate danger, here the shoal, while still avoiding the other boat. (Collision Regulations, Rule 2(b))'),
    ]),
    ...lesson('giveway', [
      mc('You are the stand-on boat in a crossing. The give-way boat has done nothing and is now a few boat lengths off, too close to avoid you on its own. What must you do?', 'Act to avoid the collision yourself', ['Hold your course and speed regardless', 'Call the Coast Guard on channel 16 and wait', 'Sound one prolonged blast and carry on'], 'The stand-on vessel may act as soon as it is clear the other is not keeping clear, and must act when collision cannot be avoided by the give-way vessel alone. (Collision Regulations, Rule 17(a)(ii) and (b))'),
      mc('You are in a power-driven boat that has just overtaken another power-driven boat. You are now level with it and drawing ahead. Must you still keep clear?', 'Yes: until you are finally past and clear', ['No: you are now crossing, and it must give way', 'No: its port side is towards you, so it keeps clear', 'Only until you are level with its stern'], 'Later changes of bearing do not make the overtaking vessel a crossing vessel: it keeps clear until finally past and clear. (Collision Regulations, Rule 13(d))'),
      mc('At dusk you are coming up on a boat ahead and cannot tell whether you are more than 22.5° abaft its beam. What do you assume?', 'You are overtaking, so you keep clear', ['It is a crossing, so you hold your course', 'It is a head-on meeting, so you turn to starboard', 'No risk of collision exists until you are sure'], 'A vessel in any doubt whether she is overtaking must assume that she is, and act accordingly. (Collision Regulations, Rule 13(c))'),
      mc('You are the give-way boat in a crossing. Why should you pass astern of the other boat rather than cross ahead of it?', 'Crossing ahead cuts across the path it is holding', ['Passing astern keeps you clear of the other boat’s wind shadow', 'Passing astern is always the faster route to take', 'Rule 15 says the stand-on vessel must turn away from you'], 'The give-way vessel should, if the circumstances allow, avoid crossing ahead, because the stand-on boat is holding its course and speed. (Collision Regulations, Rule 15)'),
      mc('You are under sail and see a small boat trolling slowly, with rods and lines trailing from its stern. Is it a “vessel engaged in fishing” that you must keep clear of?', 'No: trolling lines do not restrict its manoeuvrability', ['Yes: any boat with a line in the water counts as fishing', 'Yes, but only after dark when its lights are on', 'Only if it flies a flag showing that it is fishing'], 'The term covers fishing with nets, lines, trawls or other gear that restricts manoeuvrability, but not trolling lines. Rule 18 then treats it by its propulsion. (Collision Regulations, Rule 3(d))'),
      mc('Why do two power-driven boats meeting head-on each alter course to starboard?', 'So they pass port to port, clear of each other', ['So each boat has the other on its starboard side', 'So the faster boat can pass ahead', 'Because starboard is always the stand-on side'], 'Each turns to starboard and passes on the port side of the other, the same side you keep to in a channel. Neither is the stand-on vessel. (Collision Regulations, Rule 14)'),
      mc('You are motoring and a sailboat with its sails up crosses towards you from your starboard side. As it nears, you hear its engine and see it is in gear. Who keeps clear?', 'You do: both are power-driven and it is on your starboard side', ['The sailboat, because any boat that still has its sails set is a sailing vessel', 'The sailboat, because it is slower and bigger than you are', 'Neither: the crossing rule does not apply to any sailboat'], 'A sailboat with its engine propelling it is power-driven. Two power-driven boats crossing: the one with the other on its starboard side keeps clear. (Collision Regulations, Rules 3 and 15)'),
      multiFrom('You are the give-way vessel in a crossing. Which actions are good practice? (Select all that apply.)', ['Alter course early', 'Make a change big enough to be obvious', 'Pass astern of the other boat if you can'], ['Make a series of small changes', 'Cross ahead to clear it quickly', 'Hold on until it turns away'], 'The give-way vessel acts early and substantially, avoiding small changes and crossing ahead. (Collision Regulations, Rules 8, 15 and 16)'),
    ]),
    ...lesson('sound', [
      manoeuvreSignalQ,
      mc('You are crossing in sight of another boat and it suddenly sounds five or more short, rapid blasts. What does it mean?', 'Its skipper doubts your intentions or that you are acting enough', ['It is altering course to port and wants you to do the same', 'Its engines are going astern and it is stopping to let you pass', 'It is about to anchor, so you should pass well clear of its stern'], 'Five or more short, rapid blasts show that a vessel in sight is in doubt about the other’s intentions or whether enough is being done to avoid collision. (Collision Regulations, Rule 34(d))'),
      mc('In thick fog you hear another vessel’s fog signal somewhere ahead of you, but you cannot see it. What should you do?', 'Slow to the minimum speed you can steer at, and stop if needed', ['Hold your speed and course: the give-way rules still apply to you', 'Speed up to cross ahead of it while you still have room', 'Stop sounding your own fog signal so you can listen better'], 'A vessel that hears another’s fog signal forward of the beam reduces to the minimum speed at which she can be kept on course, taking all way off if necessary, and navigates with extreme caution. (Collision Regulations, Rule 19(e))'),
    ]),
  ],
  buoys: [
    ...lesson('lateral', [
      tf('You are approaching a harbour and see a buoy with red and white vertical stripes. It tells you a danger lies beneath it.', false, 'Red and white stripes mark a fairway: safe, navigable water, such as at a landfall or the middle of a channel. A danger is marked by an isolated danger buoy (black with a red band). (Canadian Aids to Navigation System, TP 14541)'),
      mc('A black buoy with one red horizontal band and two black spheres lies ahead. What should you do?', 'Check the chart and give it a wide berth on either side', ['Keep it to port, whichever direction you are travelling in at the time', 'Pass between the buoy and the nearest shore', 'Tie up to it to wait for the tide'], 'An isolated danger buoy sits on a small danger such as a shoal or wreck, with navigable water all round it. Pass at a safe distance on either side. (Canadian Aids to Navigation System, TP 14541)'),
    ]),
    ...lesson('cardinal', [
      mc('A north cardinal buoy marks a rock ahead, and you are coming towards it from the south. How do you pass?', 'Go round and pass to the north of the buoy', ['Pass to the south of it, between the buoy and the rock', 'Pass on either side: cardinals have no preferred side', 'Keep it on your starboard side, as with a red buoy'], 'A cardinal buoy has the safe water on its named side: a north cardinal is passed to the north, and the danger lies to its south. (Canadian Aids to Navigation System, TP 14541)'),
      mc('Why do cardinal buoys use the four compass points instead of port and starboard?', 'A danger can be approached from any side, so a compass point names the safe side', ['They only make sense for boats heading upstream in a channel', 'They show the direction of the current past the danger', 'They are always placed on the north side of a channel, whichever way it runs through the water'], 'A lateral buoy needs a direction of travel to mean anything. A cardinal buoy names the side of the danger on which the safe water lies, from whichever way you come. (Canadian Aids to Navigation System, TP 14541)'),
      mc('A cardinal buoy is unlit and too far off for you to see its colours, but you can see its topmark: two cones pointing away from each other. Where is the safe water?', 'To the east of the buoy', ['To the west of the buoy', 'To the north of the buoy', 'To the south of the buoy'], 'Cones pointing apart is an east cardinal: black at top and bottom, safe water to the east. (Canadian Aids to Navigation System, TP 14541)'),
    ]),
    ...lesson('special', [
      mc('A white buoy shows an orange circle between two orange bands, with a number inside. What do you do?', 'Obey the restriction shown, such as a speed limit', ['Keep well clear of it, because it marks rocks or a shoal below', 'Tie up to it, as it is a mooring buoy for visiting boats', 'Do not enter the area it marks, as it is closed to boats'], 'An orange circle is a control buoy. Obey the restriction inside it, such as a speed limit or wash restriction. (Canadian Aids to Navigation System, TP 14541)'),
      mc('You are tired and want to tie up to a yellow buoy with an X on top and the letters ODAS, in the middle of the lake. May you?', 'No: it is a scientific buoy, so keep clear', ['Yes: a yellow buoy in open water is there for boats to rest at', 'Yes, but only for an hour or so, before you move on', 'Only if you have no anchor aboard to use instead'], 'A yellow ODAS buoy carries instruments that gather weather and wave data. Keep clear and never moor to it. (Course slides, Section VII Part C)'),
      mc('You see a yellow buoy with a black anchor symbol near a bay. What does it tell you?', 'It marks the edge of a designated anchorage', ['It marks a spot where you may not anchor at any time', 'It marks a channel that you should follow upstream', 'It marks a private mooring that you can tie up to'], 'An anchorage buoy marks the outer limit of a designated anchorage. Check the chart for the depth, and keep a fairway clear. (Canadian Aids to Navigation System, TP 14541)'),
      mc('At night you see a flashing yellow light on a buoy. What kind of buoy is it?', 'A special buoy marking an area', ['A port hand buoy marking the edge of a channel', 'A cardinal buoy marking a danger', 'A fairway buoy marking safe water'], 'Special buoys, if lit, show a yellow light. Port hand buoys show green, starboard hand buoys red, and cardinal and fairway buoys white. (Canadian Aids to Navigation System, TP 14541)'),
      mt('Match each white buoy to what you do.', [['Control buoy (orange circle)', 'Obey the restriction shown'], ['Keep out buoy (diamond with a cross)', 'Do not enter the area'], ['Hazard buoy (orange diamond)', 'Keep clear of the hazard shown'], ['Information buoy (orange square)', 'Read it; it gives no side to pass']], 'Control: obey the restriction. Keep out: stay out. Hazard: keep clear of rocks or a shoal. Information: place names and similar, but no side to pass. (Canadian Aids to Navigation System, TP 14541)'),
      mc('You see a line of white buoys off a beach. What do they mark, and what do you do?', 'A swimming area: keep your boat outside it', ['A channel: pass between them, keeping to starboard', 'A mooring field: tie up to any one of them for the night', 'A race course: keep to port and stay clear of the fleet'], 'Swimming buoys are white and mark the outer limits of a swimming area. Keep out of it. They may not be charted. (Canadian Aids to Navigation System, TP 14541)'),
    ]),
    ...lesson('ranges', [
      ord('You are following a range into a harbour. Put the steps in order.', ['Find the front and rear marks and the leading line on the chart', 'Line the boat up so the rear mark sits directly above the front one', 'If the rear mark drifts to one side, steer towards the front mark', 'Leave the range where the chart’s leading line ends'], 'Check the chart first, line the marks up, correct by steering towards the front mark, and leave the line where the chart says it ends. Following it too far can lead you aground. (Course slides, Section VII Part C)', [[0, 1], [1, 2], [2, 3]]),
      tf('You are entering a harbour at night, and the two leading lights show one directly above the other. You are on the leading line, the safe track.', true, 'Two lights in line, one above the other, mean you are on the leading line marked on the chart. If the rear light sits to one side, steer towards the front one. (Course slides, Section VII Part C)'),
      mc('You are following a range and the chart shows its leading line turning dashed near the third buoy. What do you do there?', 'Leave the range and navigate by the chart and buoys', ['Keep following it all the way in until you reach the dock', 'Stop and anchor at once, wherever you happen to be', 'Turn 180° and go back out to open water'], 'A range is safe only as far as the solid leading line on the chart. Follow it too far and it can lead you aground. (Course slides, Section VII Part C)'),
    ]),
  ],
  charts: [
    ...lesson('chart', [
      mc('You are planning to anchor in a bay on the Ottawa River where the chart shows 1.8 m. It is a wet spring and the river is high. How much water do you expect?', 'More than charted, as the datum is a low-water level', ['Less than charted, as high water buries the bottom', 'Exactly the charted depth, as charts show the depth on the day of the survey', 'Less, as the current scours the bed'], 'Inland charts refer depths to a low-water datum, so you usually have more water than charted, especially in spring. Low-water years can still catch you out. (Course slides, Section VII Part A)'),
      mc('You pick up a chart and want to know whether the depths are in feet, fathoms or metres. Where do you look?', 'The title block', ['The compass rose', 'The latitude scale', 'The colour of the water'], 'The title block gives the chart name and number, scale, projection and the units for depths, heights and clearances. (Handout, answer key)'),
      mc('You plan a 60 nm passage along a coast and want the whole route on one sheet. Which chart do you choose?', 'A small-scale chart, such as 1:300 000', ['A large-scale harbour chart, such as 1:15 000', 'A chart that shows no scale in its title block', 'A tide table'], 'A small-scale chart covers a large area with little detail. Use the largest-scale chart you have when you come close to hazards or into harbour. (Course slides, Section VII Part A)'),
    ]),
    ...lesson('symbols', [
      keelQ,
      mc('A rock awash, marked by a cross with a dot in each corner, lies near your planned track. What should you assume at high water?', 'It may be hidden below the surface, so keep clear', ['It is always visible, so you can steer round it by eye', 'It is safe to cross at any state of the tide', 'It marks a wreck with a known depth'], 'A rock awash has its top about level with chart datum, so it is covered as the water rises and you may not see it. (Chart No. 1)'),
      mc('At night two lights both repeat their pattern every 5 seconds. The chart marks one Fl and the other Oc. How do you tell them apart?', 'Fl is mostly dark; Oc is mostly lit', ['Fl is mostly lit, and Oc is mostly dark', 'Fl is a steady light, while Oc is the one that flashes', 'They look identical, and only their colour differs'], 'Flashing: the total light is shorter than the total dark. Occulting: the total light is longer than the total dark. (Chart No. 1)'),
      mt('Match each chart abbreviation to the light you see.', [['Iso', 'Equal light and dark'], ['Fl', 'Less light than dark'], ['Oc', 'More light than dark'], ['Q', 'About one flash a second']], 'Isophase: equal. Flashing: light shorter than dark. Occulting: light longer than dark. Quick: 50 to 79 flashes a minute. (Chart No. 1)'),
    ]),
    ...lesson('position', [
      latDistQ,
      mc('You laid your course from the inner ring of a chart’s compass rose. Why use that ring when steering by your boat’s compass?', 'A magnetic compass follows the inner ring’s magnetic north', ['The inner ring is the true ring, and a compass reads true', 'The outer ring is for GPS only, so never use it', 'The inner ring is larger, so it is more accurate to read off'], 'The outer ring is in degrees true; the inner ring is turned by the variation and shows degrees magnetic, which a magnetic compass follows. (Course slides, Section VII Part A)'),
      mc('On your chartplotter, zoomed out, you cannot see a rock that is on your paper chart near your route. Why?', 'Detail can disappear when you zoom out', ['The paper chart is out of date and should be ignored', 'Rocks only appear on a plotter at low tide', 'The plotter hides hazards whenever it is daylight'], 'Electronic charts drop detail when zoomed out, so zoom in near hazards, and keep a paper chart as a cross-check. (Course slides, Section VII Part A)'),
    ]),
  ],
  radio: [
    ...lesson('basics', [
      mc('You have called a friend’s boat on channel 16 and they have answered. You want to chat about dinner plans. What do you do?', 'Agree on a working channel and both switch to it', ['Stay on 16: any chat is fine there', 'Switch to channel 70, the digital channel', 'Press the DISTRESS button to hold their attention'], 'Channel 16 is for distress, safety and calling. After the call, move to a working channel to keep 16 clear. (Standard, ashore item 34)'),
      mc('A friend with a Pleasure Craft Operator Card wants to use your VHF. Does he need anything else?', 'Yes: a ROC(M), as the card covers the boat only', ['No: the card he holds also covers the radio on board', 'Only if he sends a Mayday on the radio', 'Only if he uses the radio on channel 16'], 'In Canada you need a Restricted Operator Certificate (Maritime), the ROC(M), to operate a marine VHF. (Standard, ashore item 34)'),
      mc('You buy a second-hand VHF with DSC. What must you do before you rely on its red DISTRESS button?', 'Program your boat’s own MMSI, and connect a GPS if you can', ['Set it to channel 9 and test it with the Coast Guard', 'Tune it to the Coast Guard’s weather channel and leave it there', 'Nothing: it is ready to use exactly as it was sold to you'], 'A DSC alert identifies you by your MMSI, and includes your position only if the radio is connected to GPS. (Standard, ashore item 34)'),
      mc('You need to broadcast a long weather warning to other boats. How do you do it?', 'Announce it on 16, then read it on a working channel', ['Read it all on channel 70, which is the digital alert channel', 'Read it all on 16 so that everyone hears it', 'Send it by DSC as a Mayday alert'], 'A Sécurité call announces the message, and long messages are read on a working channel so 16 stays clear. (Standard, ashore item 34)'),
      mc('You called Pan-Pan for a disabled engine. Now the boat is drifting quickly towards rocks, with waves breaking on them. What do you do?', 'Upgrade to a Mayday: the danger is now grave and imminent', ['Stay on Pan-Pan, because a call cannot be changed once it is made', 'Switch to a Sécurité call about the rocks', 'Wait for the Coast Guard to reply to you first'], 'Pan-Pan is for urgency. When the danger becomes grave and imminent, make a Mayday call. (Standard, ashore item 34)'),
    ]),
    ...lesson('mayday', [
      mc('You press the red DISTRESS button briefly and nothing seems to happen. What did you miss?', 'It must be held down for about 5 seconds', ['You must first switch to channel 70', 'You must first call the Coast Guard on 16', 'You must hold it until a reply comes'], 'Lift the cover and hold the red DISTRESS button for about 5 seconds to send the alert on channel 70, then make the voice Mayday on 16. (Standard, ashore item 34)'),
      ord('Your boat is sinking and your radio has DSC. Put the steps in order.', ['Lift the cover and hold the red DISTRESS button for about 5 seconds', 'Make the voice Mayday call on channel 16', 'Release the microphone (push-to-talk) button and listen for a reply', 'Repeat the call if nobody answers'], 'Send the digital alert first, follow it with the voice Mayday on 16, release the button to listen (you cannot hear while transmitting), and repeat if there is no answer. (Standard, ashore item 34)'),
      mc('Why do you say “MAYDAY” three times at the start of the call?', 'So it is recognised and understood through noise', ['The Coast Guard answers only the third call it hears', 'Each word costs one second of the channel', 'The radio needs three tries to key up'], 'The repeated words stress that it is a distress call and help it be understood on a noisy channel, followed by your boat’s name three times. (Standard, ashore item 34)'),
      fill('You have finished your Mayday call and want the Coast Guard to reply. Which word ends your transmission?', ['over', 'over.', '“over”'], 'The call ends with “Over”, then you release the button and listen. (Standard, ashore item 34)', 'One word'),
    ]),
  ],
}
