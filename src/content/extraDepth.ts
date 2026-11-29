import type { Question } from '../quiz/types'
import type { BankItem } from '../quiz/types'
import { fill, list, mc, multi, num } from '../quiz/helpers'
import { between, coin, pick, sample } from '../lib/random'
import { ANCHOR_TYPES } from './terms'
import { chartScaleQ, coldPhaseQ, fogSignalQ, soundingQ } from './generatorsQ'
import { cap, lesson, mt, ord } from './extraHelpers'

/**
 * Application, "why", order and match items (#340, #343): scenarios where the student decides, explanations turned
 * into questions, procedures to put in order, and things to match. Facts come from the lessons they sit in (the
 * course slides and handout, the Collision Regulations, the Small Vessel Regulations); each explanation says which.
 */

/* ---------- generators ---------- */

const POINTS = ['close-hauled', 'close reach', 'beam reach', 'broad reach', 'run'] as const
/** Heading up or bearing away to the next point of sail: what happens to the sheets? (sailing/circle) */
export const pointActionQ = (): Question => {
  const i = between(0, POINTS.length - 1)
  const up = i > 0 && (i === POINTS.length - 1 || coin())
  const from = POINTS[i]
  const to = POINTS[up ? i - 1 : i + 1]
  const turn = up ? 'Head up' : 'Bear away'
  const sheets = up ? 'harden the sheets' : 'ease the sheets'
  const right = `${turn} and ${sheets}`
  const all = ['Head up and harden the sheets', 'Bear away and ease the sheets', 'Head up and ease the sheets', 'Bear away and harden the sheets']
  const on = (p: string) => (p === 'close-hauled' ? 'close-hauled' : p === 'run' ? 'on a run' : `on a ${p}`)
  return { ...mc(`You are sailing ${on(from)} and want to sail ${on(to)}. What do you do?`, right, all.filter(x => x !== right), `Going from a ${from} to a ${to} means ${up ? 'turning towards the wind (heading up)' : 'turning away from the wind (bearing away)'}. Heading up: the sheets are hardened as you go; bearing away: they are eased (Section I Part D and E).`), key: 'point-action' }
}

/** After a tack or a gybe, which tack are you on, and which end of the boat goes through the wind? */
export const tackResultQ = (): Question => {
  const start = coin() ? 'port' : 'starboard'
  const end = start === 'port' ? 'starboard' : 'port'
  const tack = coin()
  const from = tack ? 'close-hauled' : pick(['on a broad reach', 'on a run'])
  const manoeuvre = tack ? 'tack' : 'gybe'
  const why = `Tacking turns the bow through the wind (normally close-hauled to close-hauled); gybing turns the stern through the wind (from a broad reach or a run). Either way you end on the other tack, here ${end} tack.`
  if (coin()) return { ...mc(`You are ${from} on ${start} tack and you ${manoeuvre}. Which tack are you on after the manoeuvre?`, `${cap(end)} tack`, [`${cap(start)} tack`, 'Neither: you are in irons', 'Neither: the boat has no tack'], why), key: 'tack-result' }
  return { ...mc(`You are ${from} and you ${manoeuvre}. Which end of the boat passes through the wind?`, tack ? 'The bow' : 'The stern', [tack ? 'The stern' : 'The bow', 'Neither: the wind passes through the sails', 'The boom only'], why), key: 'tack-end' }
}

const BOTTOMS = ['mud', 'sand', 'weed', 'rock'] as const
/** Which anchor holds on this bottom? (anchoring/types; the course’s holding table, slide 9) */
export const anchorBottomQ = (): Question => {
  const b = pick(BOTTOMS)
  const yes = ANCHOR_TYPES.filter(a => a.bottoms[b] === 'yes')
  const no = ANCHOR_TYPES.filter(a => a.bottoms[b] === 'no')
  const a = pick(yes)
  return { ...mc(`You plan to anchor over a ${b} bottom. On the course’s holding table, which anchor is marked as holding well there?`, a.name, sample(no, 3).map(x => x.name), `${a.name} holds on ${b} (“yes” on the holding table). ${a.use}`), key: `anchor-bottom:${b}` }
}

/** Will you still float at low water? (tides/tides) */
export const afloatQ = (): Question => {
  const draft = between(3, 6)
  const yes = coin()
  const low = yes ? draft + between(1, 4) : draft - between(1, 2)
  const fall = between(4, 11)
  const high = low + fall
  const right = yes ? `Yes: about ${low} ft at low water, more than your ${draft} ft draft` : `No: only about ${low} ft at low water, less than your ${draft} ft draft`
  return { ...mc(`You anchor at high water in ${high} ft of water. Your boat draws ${draft} ft, and the tide will fall ${fall} ft by low water. Will you still be afloat at low water?`, right, [yes ? `No: only about ${low} ft at low water` : `Yes: about ${low} ft at low water`, 'It depends only on the scope you put out', 'You cannot tell without the next high tide'], `Depth at low water = ${high} − ${fall} = ${low} ft. Your boat needs ${draft} ft, so you ${yes ? 'float with room to spare' : 'would touch bottom'}. (Actual depth = charted depth + height of tide.)`), key: 'tide-afloat' }
}

const FIRE: { thing: string; cls: 'A' | 'B' | 'C' }[] = [
  { thing: 'burning cockpit cushions', cls: 'A' },
  { thing: 'a fire in paper charts', cls: 'A' },
  { thing: 'burning cloth in a locker', cls: 'A' },
  { thing: 'burning gasoline', cls: 'B' },
  { thing: 'a propane fire at the stove', cls: 'B' },
  { thing: 'burning oil in the bilge', cls: 'B' },
  { thing: 'a fire in live wiring', cls: 'C' },
  { thing: 'a burning battery charger', cls: 'C' },
]
const CLASS_TEXT = { A: 'Class A: ordinary combustibles (wood, paper, cloth)', B: 'Class B: flammable liquids and gases', C: 'Class C: electrical' } as const
/** What class is the fire, and does your 5BC cover it? (hazards/fire) */
export const fireClassQ = (): Question => {
  const f = pick(FIRE)
  if (coin()) return { ...mc(`There is a fire aboard: ${f.thing}. Which class of fire is it?`, CLASS_TEXT[f.cls], (['A', 'B', 'C'] as const).filter(c => c !== f.cls).map(c => CLASS_TEXT[c]), 'Fire classes: A is ordinary combustibles (wood, paper, cloth), B is flammable liquids and gases (gasoline, oil, propane), C is electrical (live wiring and equipment).'), key: 'fire-class' }
  const ok = f.cls !== 'A'
  return { ...mc(`${cap(f.thing)} is burning aboard and you have only the 5BC extinguisher Transport Canada requires. Is it rated for this fire?`, ok ? `Yes: a 5BC covers class ${f.cls}` : 'No: a 5BC covers classes B and C only', [ok ? 'No: a 5BC covers class A only' : 'Yes: a 5BC covers every class', 'Only if the engine is off', 'Only on deck, not below'].slice(0, 3), 'The 5BC that Transport Canada requires covers class B (flammable liquids and gases) and class C (electrical), not class A (ordinary combustibles).'), key: 'fire-5bc' }
}

/* ---------- items by section ---------- */

export const DEPTH: Record<string, BankItem[]> = {
  sailing: [
    ...lesson('circle', [pointActionQ, tackResultQ]),
    ...lesson('tacking', [
      mc('You are close-hauled on port tack and want to tack. What does the helm call first?', '“Prepare to tack!” (or “Ready about”), and the crew answers “Ready”', ['“Helm’s a-lee!”, and the crew answers “Ready”', '“Trim for close-hauled!”', '“Gybe-ho!”'], 'The tack starts with “Prepare to tack” and the crew’s “Ready”; the helm then calls “Helm’s a-lee” and pushes the tiller to leeward.'),
      mc('The helm calls “Helm’s a-lee!”. Which way does the helm push the tiller?', 'To leeward', ['To windward', 'Hold it centred', 'To the side of the boom'], 'Helm’s a-lee: the tiller goes to leeward and the bow swings up towards the wind.'),
      ord('Put the steps of a tack in order.', ['Helm calls “Prepare to tack”; crew answers “Ready”', 'Helm calls “Helm’s a-lee” and pushes the tiller to leeward', 'Bow passes through the wind; the crew releases the old jib sheet', 'The crew hardens the new sheet', 'Helm stops the turn and centres the tiller', 'Helm calls “Trim for close-hauled” and the crew trims'], 'The tack, step by step: prepare, helm’s a-lee, bow through the wind, sheet in on the new side, stop the turn, trim for close-hauled.', [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]),
      mc('Why does the crew put at least one clockwise wrap of the new sheet on the winch before the tack?', 'So the new sheet can be hardened the moment the jib crosses', ['So the old sheet cannot slip', 'To keep the winch from turning', 'It is only needed in a strong wind'], 'The tack’s preparation: put at least one clockwise wrap of the new sheet on the windward winch before the manoeuvre begins.'),
    ]),
    ...lesson('gybing', [
      mc('You are on a broad reach with the boom well out and want to gybe. What does the main trimmer do first?', 'Hauls the boom to the centreline before the boat changes course', ['Lets the boom out further', 'Waits until the stern passes through the wind', 'Cleats the mainsheet and takes the vang off'], 'On a broad reach the boom is far out. The main trimmer hauls it to the centreline at the “Prepare to gybe” call, so the boom only flicks a short way when the stern crosses the wind.'),
      ord('Put the steps of a gybe in order.', ['Main trimmer hauls the boom to the centreline; “Prepare to gybe”, “Ready”', 'Helm calls “Gybe-ho” and gently pushes the tiller to windward', 'The stern passes through the wind and the boom flicks across', 'The sails come across and the new jib sheet is hardened', 'Helm stops the turn and centres the tiller', 'Helm calls “Trim for broad reach” and the crew trims'], 'The gybe, step by step: centre the boom, gybe-ho with the tiller to windward, stern through the wind, sails across, stop the turn, trim.', [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]),
      mc('Why is the boom centred before a gybe, not after?', 'On a broad reach it is far out, so it would swing a long way with great force', ['Centred, it cannot catch the wind at all', 'The jib cannot cross unless the boom is centred', 'It saves the helm from calling “Gybe-ho”'], 'Centring first means that when the stern crosses the wind the boom only flicks a short way, instead of an uncontrolled swing.'),
      mc('In a gybe the helm pushes the tiller gently…', 'To windward, away from the boom', ['To leeward, towards the boom', 'Hard over, as in a tack', 'Not at all: the boat turns itself'], 'Gybe-ho: the tiller goes gently to windward and the bow bears away until the stern passes through the wind.'),
    ]),
  ],
  weather: [
    ...lesson('wind', [
      mc('You are on a boat in 16 knots of true wind, carrying a genoa and full main. What does the course’s sail table suggest?', 'A jib and full main, or the genoa with a reefed main', ['Keep both as they are', 'Drop to one sail only', 'Jib and reefed main'], 'The Section V table: 0–12 knots genoa and full main; 13–18 jib and full main, or genoa and reefed main; 19–26 jib and reefed main; 27–34 jib or reefed main, one sail only.'),
      mc('The wind has risen to 24 knots true. What does the sail table suggest?', 'Jib and reefed main', ['Genoa and full main', 'Jib and full main', 'No sail at all'], 'The Section V table: 19–26 knots, jib and reefed main.'),
      mc('You hear an Environment Canada strong wind warning for your area. What wind speeds does it mean today?', '20 to 33 knots', ['12 to 19 knots', '34 to 47 knots', '48 to 63 knots'], 'Environment Canada’s current definition of a strong wind warning starts at 20 knots (the course handout’s key says 22–33, which is also inside this range). A gale is 34 to 47, a storm 48 to 63.'),
    ]),
  ],
  rules: [
    ...lesson('giveway', [
      mc('You are motoring and another power-driven boat approaches from your port side, crossing, on a steady bearing. What do you do?', 'Stand on: hold course and speed, and keep watching it', ['Give way: alter course to starboard', 'Both alter course to starboard', 'Stop and wait for it to pass'], 'Rule 15: the vessel that has the other on its starboard side gives way. This boat is on your port side, so it must keep clear of you; you hold course and speed (Rule 17), ready to act if it does not.'),
      mc('You are sailing across a narrow channel and a large ship can only navigate safely inside it. What must you do?', 'Not impede it, and keep clear', ['Hold your course: sail gives way to nobody', 'Cross as slowly as you can in front of it', 'Anchor in the middle of the channel'], 'Rules 9 and 10: a sailing vessel, or any vessel under 20 m, must not impede a vessel that can only navigate safely inside a narrow channel or that is following a traffic lane.'),
      ord('You are the give-way vessel in a crossing situation. Put your actions in order.', ['Take a compass bearing or line the other boat up against a stanchion', 'See that the bearing is steady and the range closing: risk of collision', 'Alter course early and boldly, avoiding crossing ahead', 'Pass astern of the other vessel', 'Resume your course once past and clear'], 'Rule 7: a steady bearing with closing range means risk of collision. Rules 8 and 15–16: the give-way vessel acts early and substantially, and avoids crossing ahead of the other vessel.', [[0, 1], [1, 2], [2, 3], [3, 4]]),
      mt('Match each Rule to its subject.', [['Rule 12', 'Sailing vessels'], ['Rule 13', 'Overtaking'], ['Rule 14', 'Head-on situation'], ['Rule 15', 'Crossing situation'], ['Rule 16', 'Action by the give-way vessel'], ['Rule 17', 'Action by the stand-on vessel']], 'The Collision Regulations’ rules of the road for vessels in sight of one another: Rules 12 to 18.'),
      mc('Why must the stand-on vessel hold its course and speed?', 'So the give-way vessel can predict what it will do and keep clear', ['Because it has the right to hit anyone in its way', 'Because slowing down damages the engine', 'Because the give-way vessel cannot see it'], 'Rule 17: the stand-on vessel keeps its course and speed so the give-way vessel can judge how to keep clear; it may act if the other is not acting, and must when collision cannot be avoided by the other’s action alone.'),
      mc('Why does a power-driven vessel give way to a sailing vessel?', 'It can change course and speed whatever the wind does, while a sailboat depends on the wind', ['Sailboats are always bigger', 'Powerboats are always faster', 'Sailboats have no brakes'], 'Rule 18: a power-driven vessel underway keeps out of the way of a sailing vessel (except when overtaking it, Rule 13).'),
    ]),
    ...lesson('sound', [
      mt('Match each vessel to the fog signal it sounds.', [['A power-driven vessel making way', 'One prolonged blast'], ['A power-driven vessel stopped, not making way', 'Two prolonged blasts'], ['A sailing vessel underway', 'One prolonged blast and two short'], ['A vessel at anchor', 'A bell rung rapidly for about 5 seconds']], 'Rule 35: one prolonged every 2 minutes (making way); two prolonged (underway, stopped); one prolonged and two short (sailing, fishing, not under command, restricted, towing); a bell rung rapidly for about 5 seconds every minute (at anchor).'),
      mc('You are sailing in fog and hear one prolonged blast followed by two short. What could it be?', 'A sailing vessel, or one fishing, towing or not under command', ['A power-driven vessel making way', 'A power-driven vessel stopped', 'A vessel at anchor'], 'Rule 35: one prolonged blast and two short at intervals of not more than 2 minutes is made by a sailing vessel and by vessels not under command, restricted in their ability to manoeuvre, constrained by draft, fishing or towing.'),
      fogSignalQ,
    ]),
  ],
  regs: [
    ...lesson('acts', [
      list('Name any four of the federal laws and regulations a boater must know.', [['Canada Shipping Act, 2001', 'canada shipping act', 'canada shipping act 2001'], ['Small Vessel Regulations', 'small vessel regulations'], ['Collision Regulations', 'collision regulations'], ['Vessel Operation Restriction Regulations', 'vessel operation restriction regulations', 'VORR'], ['Competency of Operators of Pleasure Craft Regulations', 'competency of operators of pleasure craft regulations', 'COOPCR'], ['Contraventions Act', 'contraventions act'], ['Criminal Code', 'criminal code of canada', 'the criminal code']], 'Safety equipment is in the Small Vessel Regulations, the rules of the road in the Collision Regulations, local limits in the Vessel Operation Restriction Regulations, operator competence in the Competency of Operators of Pleasure Craft Regulations, tickets in the Contraventions Act and impaired operation in the Criminal Code, all under or alongside the Canada Shipping Act, 2001.', { noun: 'act or regulation', key: 'regs:name-four', pick: 4 }),
    ]),
    ...lesson('registration', [
      mc('A friend says the licence number on your boat only needs to be 5 cm high. What do you tell them?', 'It must be block characters at least 7.5 cm high', ['Five centimetres is fine if it contrasts with the hull', 'It must be at least 15 cm high', 'The height only matters on the Great Lakes'], 'Pleasure craft licence numbers go on both sides of the bow in block characters at least 7.5 cm (3 in) high, in a colour that contrasts with the hull.'),
    ]),
  ],
  gear: [
    ...lesson('tc', [
      multi('A 10.5 m sailboat carries the kit for a 6–9 m boat. Which changes does it need? (Select all that apply.)', ['12 flares instead of 6', '10BC extinguishers instead of 5BC', 'An anchor with 30 m of rode', 'Both a heaving line and a lifebuoy'], ['A life raft', 'An EPIRB', 'A VHF radio'], 'Over 9 m the course list changes in four ways: 12 flares, 10BC extinguishers, an anchor with 30 m of rode (no paddle option), and both a heaving line and a lifebuoy. A life raft, EPIRB and VHF are not on the list.'),
      mc('An 8 m auxiliary sailboat has the 6–9 m kit with one 5BC extinguisher, but it also has a propane stove. What is missing?', 'A second 5BC extinguisher, for the stove', ['A 10BC extinguisher', 'A fixed fire suppression system', 'Nothing: one extinguisher covers the whole boat'], 'A 6–9 m boat with a motor needs a 5BC, and a second 5BC if it has a fuel-burning cooking, heating or refrigerating appliance (Small Vessel Regulations, s. 208).'),
    ]),
  ],
  lights: [
    ...lesson('reading', [
      mt('Match each vessel to the lights it shows underway at night.', [['A sailboat under sail', 'Red and green sidelights and a white sternlight; no masthead light'], ['A sailboat motoring', 'Sidelights, sternlight and a white masthead light'], ['A sailboat with a masthead tricolour', 'Red, green and white sectors in one lantern at the masthead; nothing on the hull'], ['A vessel at anchor', 'One white all-round light']], 'Rules 21 to 25: lights show what a vessel is and what it is doing. Engine in gear makes a sailboat power-driven, so it adds the masthead light; a tricolour is for sailing only.'),
      mt('Match each light to the arc it shines over.', [['Each sidelight', '112.5°'], ['Sternlight', '135°'], ['Masthead light', '225°'], ['All-round light', '360°']], 'Rule 21: sidelights 112.5° each, sternlight 135°, masthead light 225°, all-round light 360°. The two sidelights and the sternlight add up to 112.5 + 112.5 + 135 = 360.'),
      ord('Put these lights in order by the size of their arc, smallest first.', ['Each sidelight (112.5°)', 'The sternlight (135°)', 'The masthead light (225°)', 'An all-round light (360°)'], 'Rule 21: sidelight 112.5°, sternlight 135°, masthead light 225°, all-round light 360°.'),
      ord('You are sailing at night and start the engine. Put the changes to your lights in order.', ['Start the engine and put it in gear', 'You are now a power-driven vessel', 'Switch off the tricolour (or the red over green)', 'Show the sidelights, sternlight and masthead light'], 'Engine in gear makes the boat power-driven (Rule 3). The tricolour and the all-round red over green are for sailing only (Rule 25), so they go off, and the power-driven vessel’s lights go on.', [[0, 1], [1, 2], [2, 3]]),
      mc('You are sailing an 8 m sailboat at night with a tricolour at the masthead. A crew member switches on the hull sidelights too. What is wrong?', 'You must show the tricolour or the hull lights, never both', ['Nothing: more lights are safer', 'The tricolour must be switched off, and no lights shown', 'The sidelights must be switched on but the sternlight off'], 'Rule 25: a sailing vessel under 20 m may show a tricolour at the masthead instead of the sidelights and sternlight, never together with them.'),
      mc('You are sailing at night with sidelights and a sternlight. You start your engine and put it in gear. What must you add?', 'A white masthead light', ['A flashing yellow light', 'An all-round red light', 'Nothing: you are still a sailboat'], 'Engine in gear makes you a power-driven vessel: add the masthead light (Rule 23).'),
      fill('At night you see only a white light that moves away from you at your speed. Which of a vessel’s lights is it likely to be?', ['sternlight', 'stern light', 'the sternlight', 'a sternlight', 'white sternlight'], 'A single white light moving away is probably a sternlight (a 135° arc), seen from astern. A single white light that does not move could be an anchor light.', 'Type the light'),
      mc('Why do the sidelights stop 22.5° abaft the beam?', 'So the sternlight’s 135° fills the rest of the circle: 112.5 + 112.5 + 135 = 360', ['So the sidelights do not blind the helm', 'Because the shrouds block the light there', 'To save power at night'], 'The arcs are chosen so that between them the hull lights cover the full circle with no gap and no overlap (Rule 21).'),
    ]),
  ],
  charts: [
    ...lesson('symbols', [
      soundingQ,
      mt('Match each chart tint to what it shows.', [['Green', 'Drying areas that cover and uncover with the tide'], ['Buff', 'Land'], ['Blue', 'Shallow water'], ['White', 'Deeper water']], 'Chart colours: green is the foreshore between the high and low water lines, buff is land, blue is shallow water, white is deeper water.'),
      mt('Match each chart scale to the distance 1 cm on the chart covers.', [['1:20 000', '200 m'], ['1:40 000', '400 m'], ['1:80 000', '800 m'], ['1:150 000', '1 500 m']], 'At 1:N, 1 cm on the chart is N cm on the water: 1:40 000 gives 40 000 cm = 400 m.'),
    ]),
    ...lesson('chart', [
      chartScaleQ,
      mc('You need to enter a small, crowded harbour. Which chart do you use?', 'The largest scale you have, such as 1:20 000', ['A small-scale 1:500 000 chart', 'The chart that covers the biggest area', 'Any chart, since the symbols are the same'], 'The smaller the number after the colon, the larger the scale and the more detail: use the largest-scale chart you have for harbours and close work.'),
    ]),
    ...lesson('position', [
      ord('You have a GNSS latitude and longitude. Put the steps for plotting it on a paper chart in order.', ['Find the latitude on the side scale', 'Find the longitude on the top or bottom scale', 'Draw (or lay dividers along) a line from each', 'Mark the position where the lines cross'], 'Finding your position: latitude on the side scale, longitude on the top or bottom scale, and draw each line until they cross.', [[0, 2], [1, 2], [2, 3]]),
      ord('Laying off a course from the compass rose: put the steps in order.', ['Line the parallel rules up through the rose’s centre and the bearing you want', 'Walk them across the chart to your position', 'Draw the course line'], 'To lay off a course: line the parallel rules up on the rose through its centre and the bearing, walk them across the chart to your position and draw the line.', [[0, 1], [1, 2]]),
      mc('Why do you measure distance on the latitude scale and never on the longitude scale?', 'The longitude scale shrinks as you go north', ['The latitude scale is printed larger', 'Longitude is only used for time', 'The two scales are always the same'], 'One minute of latitude is one nautical mile. Degrees of longitude get closer together towards the poles, so the longitude scale does not give distance.'),
      num('Your dividers span 3.5 minutes on the latitude scale beside two marks. How far apart are the marks, in nautical miles?', 3.5, 'nm', '1 minute of latitude is 1 nautical mile, so 3.5 minutes is 3.5 nm.', 0.05),
    ]),
  ],
  buoys: [
    ...lesson('lateral', [
      mt('Match each lateral mark to the side you keep it on when returning from sea (going upstream).', [['A red buoy', 'On your starboard side'], ['A green buoy', 'On your port side'], ['A starboard bifurcation buoy (red with a green band)', 'On your starboard side, to stay in the main channel'], ['A fairway buoy', 'Pass either side; keep it to port']], 'Red, right, returning: red marks go on your right (starboard) when returning from sea. Green are on your port side. A bifurcation buoy’s top colour tells you which side to keep it on to stay in the preferred channel; a fairway buoy may be passed on either side, but keep it to port.'),
    ]),
  ],
  tides: [
    ...lesson('tides', [
      afloatQ,
      ord('Find the depth of water at a given time: put the steps in order.', ['Convert your clock time to standard time (subtract an hour in summer)', 'Find the height of tide at that time in the table', 'Add the tide height to the charted depth'], 'Tables are printed in standard time, and actual depth = charted depth + height of tide.', [[0, 1], [1, 2]]),
      ord('Put the Point Perfection table’s four tides for 14 July in order through the day.', ['Early-morning low (0249 PST)', 'Morning high (0712 PST)', 'Afternoon low (1409 PST)', 'Evening high (2127 PST)'], 'Point Perfection, 14 July: low 0249 (9.2 ft), high 0712 (11.5 ft), low 1409 (4.9 ft), high 2127 (15.1 ft), all PST.'),
    ]),
  ],
  anchoring: [
    ...lesson('types', [
      anchorBottomQ,
      mt('Match each anchor to its typical use.', [['Fluke (Danforth)', 'A lunch hook or second (kedging) anchor'], ['Kedge (Fisherman)', 'Weedy or rocky bottoms; warping a boat or hauling off when aground'], ['Mushroom', 'Permanent moorings in soft mud'], ['Claw (Bruce)', 'Crowded anchorages, where you cannot let out much rode']], 'The course’s anchor types and what each is typically used for.'),
      mc('You are anchoring in a weedy bottom and your plough anchor is aboard. Is that a reasonable choice?', 'Yes: the plough holds in weed as well as mud and sand', ['No: a plough only holds in rock', 'No: only a fluke holds in weed', 'Only if you add a second anchor'], 'On the course’s holding table the plough is marked for mud, sand and weed.'),
    ]),
    ...lesson('setting', [
      mc('Why does the course use chain next to the anchor?', 'It makes the pull on the anchor more horizontal and acts as a snubber, and resists abrasion on the bottom', ['It makes the anchor lighter', 'It lets you anchor in less water', 'It replaces the need for a scope'], 'The advantages of a chain rode (Section IX slide 10).'),
      mc('Why do you let out more scope in high wind and waves?', 'It keeps the pull on the anchor close to horizontal, so it digs in', ['It makes the boat sit further from shore', 'It lowers the boat’s windage', 'It needs less rode in deep water'], 'More scope makes the pull on the anchor more horizontal, so it buries rather than lifts (course scope 3:1 for lunch, 5:1 overnight, 7:1 in high wind and waves).'),
    ]),
  ],
  seamanship: [
    ...lesson('aground', [
      ord('Your boat is aground on a soft bottom and you must wait for the water to return. Put the slides’ steps in order.', ['Lower and stow the sails', 'Close the port lights, hatches and seacocks', 'Heel her with the mast towards shore', 'Set the anchor out to seaward', 'Pad the hull where it will touch', 'When the water comes back, check for leaks and damage'], 'Section VII slides: sails down, close everything so she cannot flood, heel with the mast towards shore so returning waves cannot break into the cockpit, anchor out to seaward, pad the hull, then check for leaks when the water returns (on the Ottawa, with no tide, a commercial tow is the realistic next step).', [[0, 2], [1, 2], [2, 5], [3, 5], [4, 5]]),
      mc('You are aground on mud and motoring off. Why watch the engine temperature?', 'Stirred-up mud can block the cooling water intake', ['Mud makes the engine run cold', 'The propeller overheats in mud', 'The fuel boils in shallow water'], 'On a soft bottom, motor or sail off, but stirred-up mud can block the cooling water intake, so watch the temperature.'),
    ]),
    ...lesson('emergencies', [
      ord('The propeller is fouled. Put the slides’ steps in order.', ['Stop the engine', 'Sail to your destination or to a calm anchorage', 'With the engine off, turn the shaft by hand', 'Try to unwind whatever is wrapped round it'], 'Stop the engine; sail if you can; only try to clear it when it is safe, with the engine off. Do not send anyone into cold or rough water.', [[0, 1], [0, 2], [2, 3]]),
      mc('You are close-hauled and the windward shroud lets go. Why do you tack?', 'It puts the broken side to leeward, taking the load off it', ['It stops the boat so you can repair it', 'It lets the boom swing freely', 'It loads the other shroud less'], 'A shroud breaks: tack. Tacking puts the broken side to leeward and takes the load off it; then rig a halyard as a temporary shroud and reduce sail.'),
      mc('The forestay breaks. Why do you turn downwind?', 'Bearing away puts the load on the backstay', ['It makes the mast heavier', 'It takes the wind off the boom', 'It stops the boat sinking'], 'The forestay breaks: turn downwind. Bearing away puts the load on the backstay; use the jib halyard as a temporary forestay.'),
    ]),
  ],
  cold: [
    ...lesson('shock', [coldPhaseQ]),
    ...lesson('treating', [
      ord('A mildly hypothermic person is out of the water and conscious. Put the treatment in order.', ['Get them out of the wind, gently', 'Take off the wet clothes, handling them gently', 'Put on dry layers with a hat and scarf', 'Warm the core with warm objects at the chest, armpits and groin', 'Give a warm, sweet, non-alcoholic drink once they are fully alert'], 'Mild hypothermia: out of the wind, wet clothes off gently, dry layers and head covered, warm the core (40–45 °C objects at the chest, armpits and groin), then a warm sweet drink once alert. No alcohol, no rubbing, no warming the limbs.', [[0, 1], [1, 2], [2, 3], [3, 4]]),
      mc('A shivering crew member who fell in is out and says they are fine. What do you do?', 'Treat them anyway: judgement goes early in hypothermia', ['Take their word for it and carry on sailing', 'Give them a drink of whisky to warm up', 'Rub their arms and legs briskly'], 'Judgement goes early, so a mildly hypothermic person may insist they are fine. Get them out of the wind, change wet clothes and warm the core.'),
      mc('Why do you warm only the core, not the arms and legs?', 'Warming the limbs sends cold blood back to the core and makes afterdrop worse', ['The limbs cannot feel heat', 'It is quicker to warm the head', 'The limbs are not cold'], 'Afterdrop is the core temperature carrying on falling after the person is out of the water, as cold blood from the skin and limbs flows back to the core.'),
    ]),
  ],
  hazards: [
    ...lesson('fire', [
      fireClassQ,
      mc('You smell gasoline in the bilge before starting the engine. What do you do?', 'Ventilate the bilge and sniff again before starting', ['Start the engine to clear it', 'Close the hatches to keep the smell in', 'Use a lighter to check'], 'Prevention: sniff and ventilate the bilge before starting a gas engine. Gasoline vapour is heavier than air: it sinks into the bilge and waits for a spark.'),
      mc('You charge the batteries in a closed locker. What gas can build up there?', 'Hydrogen, which is explosive', ['Methane', 'Carbon dioxide only', 'Nitrogen'], 'Charging batteries gives off hydrogen, an often-overlooked explosion hazard. Ventilate.'),
    ]),
  ],
  distress: [
    ...lesson('harness', [
      mc('You are alone on deck at night in rough weather. What should you wear?', 'A harness that fits you, clipped to the boat', ['Nothing special: you are in a cockpit', 'A lifejacket only, undone', 'A harness clipped to the lifelines'], 'Wear a harness in rough weather, when sailing single-handed and on deck at night. It only works if it fits.'),
      mc('Where do you clip your harness tether?', 'A strong point or a jackline, never the lifelines', ['The lifelines, because they run all round', 'The stanchion nearest you', 'The boom'], 'Lifelines are not built for the load: clip to a strong point or a jackline, windward side preferred.'),
      mc('Why keep the harness tether short?', 'A long one lets you go over the side and be dragged alongside the hull', ['A long tether tangles in the winch', 'A short one is lighter to carry', 'It makes the harness easier to put on'], 'A long tether can be worse than being free: you go over the side and are dragged alongside the hull.'),
      mc('Where should you store a safety harness?', 'Away from fuel, bilge water and sunlight', ['In the engine compartment, with the tools', 'On deck, in the sun, to dry', 'In the bilge, where it is cool'], 'Fuel, bilge water and sunlight weaken the webbing.'),
    ]),
    ...lesson('capsize', [
      ord('The boat has capsized. Put the first actions in order.', ['Count heads', 'Stay with the boat', 'Put on PFDs if you are not wearing them', 'Signal for help'], 'Count heads first. Stay with the boat: it floats and is easier to see than heads in the water, and you can climb onto it to get out of the cold water. Put on PFDs and signal for help.', [[0, 1], [1, 2], [2, 3]]),
      mc('Your dinghy has capsized 300 m from shore and you are a good swimmer. What do you do?', 'Stay with the boat, climb on it and signal for help', ['Swim for shore', 'Let the boat go and swim to it later', 'Dive to recover the gear first'], 'Stay with the boat: every year people drown swimming ashore, while those who stay with the boat are rescued.'),
    ]),
  ],
  power: [
    ...lesson('engine', [
      ord('You have flooded the outboard. Put the steps to clear it in order.', ['Check the tank vent is open', 'Disconnect the fuel line', 'Close the choke', 'Throttle to maximum and pull a few times', 'Throttle down as soon as it starts', 'Reconnect the fuel line'], 'Flooded engine: check the vent is open, disconnect the fuel line, close the choke, throttle to maximum and pull a few times to clear it; throttle down as soon as it starts, then reconnect the fuel line.', [[1, 3], [2, 3], [3, 4], [4, 5]]),
      mc('Why does pulling repeatedly with the choke out stop the engine from starting?', 'It floods the engine with too much fuel', ['It drains the battery', 'It cools the plugs', 'It switches the kill cord off'], 'Pulling more than about three times with the choke out floods the engine: too much fuel.'),
    ]),
  ],
}
