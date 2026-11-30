import type { BankItem, Question } from '../quiz/types'
import { mc, multi, num } from '../quiz/helpers'
import { pick } from '../lib/random'
import { lesson, mt } from './extraHelpers'

/**
 * Scenario ("you are…") and why items for the knots, distress, regulations, cold-water and parts-of-the-boat sections
 * (#340). Facts come from each lesson's text: Section VII Part D and the afloat items of the Sail Canada standard for
 * knots, Section III for safety and cold water, Section IV for the regulations, Section I for the parts of the boat.
 * Nothing here depends on an open question in instructorQuestions.ts: no licence marking size, tonnage line,
 * caffeine rule, heat-loss area list, treading water or aerial flare angle.
 */

/* ---------- generators ---------- */

/** Engines totalling 10 hp or more need a licence, even if each one alone is under 10 hp (Small Vessel Regulations, s. 100). */
const enginePairQ = (): Question => {
  const [a, b] = pick([[6, 5], [4, 5], [5, 5], [3, 6], [7, 4], [4, 4]])
  const total = a + b
  const yes = total >= 10
  const q = yes
    ? mc(`Your pleasure craft has two outboards on a bracket, ${a} hp and ${b} hp. Does it need a pleasure craft licence?`, 'Yes: the engines add up to 10 hp or more', ['No: each engine is under 10 hp on its own', 'No: only the larger engine is counted', 'No: a second engine never counts'], `A licence is needed for a pleasure craft powered by engines totalling 10 hp (7.5 kW) or more. ${a} + ${b} = ${total} hp. (Small Vessel Regulations, s. 100)`)
    : mc(`Your pleasure craft has two outboards on a bracket, ${a} hp and ${b} hp. Does it need a pleasure craft licence?`, 'No: together they are under 10 hp', ['Yes: any boat with two engines needs one', 'Yes: each engine is licensed separately', 'Yes: every outboard over 2 hp counts'], `A licence is needed for engines totalling 10 hp (7.5 kW) or more. ${a} + ${b} = ${total} hp, which is under the line. (Small Vessel Regulations, s. 100)`)
  return { ...q, key: 'regs:engine-pair' }
}

/** Pyrotechnic distress signals are valid for 4 years from the date of manufacture. */
const flareAgeQ = (): Question => {
  const age = pick([1, 2, 3])
  return { ...num(`Your flares were manufactured ${age} year${age === 1 ? '' : 's'} ago and have been kept in a cool, dry, watertight container. For how many more years are they valid, counting from the date stamped on them?`, 4 - age, 'years', `Flares are valid for 4 years from the date of manufacture stamped on each one: 4 − ${age} = ${4 - age}. Check the date before every season. (Small Vessel Regulations, s. 20)`, 0), key: 'distress:flare-age' }
}

/* ---------- items ---------- */

export const SCENARIOS_KNOTSREGS: Record<string, BankItem[]> = {
  knots: [
    ...lesson('knots', [
      mc('You need to join a thick dock line to a thin spare line to reach the cleat. A crewmate offers to tie a reef knot. Why is that a poor choice?', 'It suits lines of the same size, not unequal ones', ['It is too bulky to pass through a cleat or a fairlead afterwards', 'It can only be tied in the end of one single line, not two', 'It jams so hard that it can never be untied after a load'], 'A reef knot joins two ends of the same line, or two lines of the same size. For lines of unequal diameter use the double sheet bend: its extra turn makes it more secure. (Course slides, Section VII Part D)'),
      mc('You tie a reef knot in a sail tie and, pulled tight, the two ends do not lie beside their own standing parts. What have you tied?', 'A granny knot, which can slip', ['A double sheet bend, which is stronger', 'A clove hitch, which grips the boom', 'A bowline, which makes a loop'], 'In a true reef knot each end lies beside its own standing part: left over right, then right over left. If the ends sit on opposite sides, it is a granny and can slip or jam. (Course slides, Section VII Part D)'),
      mc('In the afloat test you tie a correct bowline, but it takes you 40 seconds. Do you meet the standard for that knot?', 'No: each knot, bend or hitch must be tied within 30 seconds', ['Yes: a correct knot passes, whatever the time it takes', 'Yes: the limit for each knot is 60 seconds', 'No: the limit for each knot is 15 seconds'], 'The standard asks you to tie each knot, bend and hitch within 30 seconds, and a knot you can tie that fast is one you can tie on a cold, wet deck. (Standard, afloat item 23)'),
      mc('You have hoisted the main and need to make the halyard fast on the mast cleat, so you can still ease it under load later. How do you finish?', 'A full turn at the base, figure eights, a locking hitch', ['Several turns round the base, then a bowline over one horn', 'A clove hitch on one horn, then a reef knot on the other', 'A round turn and two half hitches round the base only'], 'Belay to a cleat with a full turn round the base, figure eights over the horns, then a locking hitch. The turn at the base takes the load, so you can ease the line under strain. (Standard, afloat item 23)'),
      mt('On deck, the skipper calls out jobs. Match each job to the knot you use.', [['Stop a sheet’s end running out through a fairlead', 'Figure eight'], ['Add a thin spare line to a short dock line', 'Double sheet bend'], ['Hold the tiller centred while at anchor', 'Clove hitch'], ['Hang a fender from the lifelines', 'Round turn and two half hitches']], 'The figure eight is a stopper knot. The double sheet bend joins lines of different size or extends a line that is too short. The clove hitch holds the tiller centred. A round turn and two half hitches ties to a spar or rail, as for fenders. (Course slides, Section VII Part D)'),
    ]),
    ...lesson('lines', [
      mc('A jammed sheet on a winch is under load, and you need a spare line to take the strain off it. Which hitch grips the loaded sheet and holds the spare line on?', 'A rolling hitch', ['A reef knot', 'A bowline', 'A figure eight'], 'The rolling hitch is a friction hitch for attaching a line to another line or a pole under load, such as taking the strain off a jammed sheet or an override on a winch. A reef knot, bowline or figure eight will not grip along a loaded line. (Course slides, Section VII Part D)'),
      mc('A crewmate winding in the jib sheet wraps the tail round their hand “for a better grip”. What do you tell them?', 'Never: keep your hands flat and clear of the drum', ['That is fine once the sheet is on three turns', 'Do it only with gloves on and the handle out', 'Do it only when the load on the sheet is light'], 'A winch can hurt you badly. Keep your hands flat and well away from the drum, and never wrap the line around your hand: if the load comes on, it takes your hand with it. (Course slides, Section VII)'),
      mc('The jib sheet is on the winch with three turns and you are about to grind it in. When do you fit the winch handle, and when do you take it out?', 'Fit it after the line is loaded; take it out when you are done', ['Fit it before wrapping the line; leave it in all the time', 'Fit it when the sheet is slack; leave it in when you are done', 'Fit it once the line is cleated; leave it in for the next tack'], 'Fit the handle after the line is loaded and take it out when you are done, so it cannot spin or fly off. (Course slides, Section VII)'),
      mc('You have just cast off, and the boat is clear of the dock with the fenders still hanging over the side. What do you do?', 'Bring them aboard and stow them', ['Leave them hanging: you will need them at the next dock', 'Hang them higher on the lifelines so they miss the water', 'Trail them behind the boat on their lines to dry'], 'Bring fenders aboard once you leave the dock. Dangling fenders look sloppy and fall off. (Course slides, Section I Part B)'),
    ]),
    ...lesson('docking', [
      mc('You are tied alongside with breast lines and fenders, but the boat keeps surging forward and back along the dock with every wash. What do you add?', 'Spring lines, led at an angle', ['A second pair of breast lines at the bow and stern', 'More fenders along the whole length of the hull', 'A longer line from the stern to the nearest piling'], 'Breast lines hold the boat in against the dock and fenders only cushion the hull. Spring lines lead at an angle and cross near the middle of the boat, so they stop it moving forward and back. (Course slides, Section I Part B)'),
      mc('You are about to come alongside a dock. Where along the hull do you hang the fenders?', 'At the widest part of the hull, where it will meet the dock', ['At the bow and stern only, where the lines are made fast', 'Low down at the waterline, level with the dock cleats', 'Along the transom, where the boat will touch last'], 'Put fenders out at the widest part of the hull: that is the part that meets the dock. (Course slides, Section I Part B)'),
      mc('You are leaving an outboard-powered boat for the night, and you have just stopped the engine with the kill switch. What do you do with the fuel?', 'Close the vent, disconnect the fuel line', ['Leave the line connected so it is ready for the morning', 'Shift into neutral so it can idle for a moment first', 'Open the seacocks to drain the bilge before you go'], 'After you stop the engine, close the fuel tank vent, disconnect the fuel line and tilt the outboard up. (Standard, afloat item 22)'),
    ]),
  ],

  distress: [
    ...lesson('rules', [
      multi('You are about to take friends out for the afternoon. Which actions follow your Section III rules for keeping safe? (Select all that apply.)', ['Wearing your PFD, done up', 'Checking the weather again while you are out', 'Keeping heavy gear low and near the centre'], ['Having one drink to relax at the helm', 'Putting a foot out to fend off the dock', 'Reading the flare instructions only if you need them'], 'The rules: wear your PFD, keep watching the weather, balance the load low and central. No alcohol, never fend off with arms or legs, and know how to use your distress signals before you need them. (Course slides, Section III)'),
      mc('You and three friends are loading a small boat. Someone wants to put the heavy cooler on the cabin roof and sit up on the gunwale. What is the problem?', 'Weight high up or to one side makes it easier to capsize', ['The boat will sit too low in the water at the bow', 'The cooler will block the view of the other boats', 'The extra weight will use more fuel on the way out'], 'Balance the load: keep heavy items and passengers low and near the centre of the boat, so it stays stable. (Course slides, Section III)'),
    ]),
    ...lesson('harness', [
      mc('You are sailing alone on a calm, sunny afternoon, with no one else aboard to see you fall. Is it a time to wear a safety harness?', 'Yes: sailing single-handed is one of the times to wear one', ['No: harnesses are only for sailing at night', 'No: harnesses are only for rough weather', 'No: a PFD is enough when the sea is calm'], 'Wear a harness in rough weather, when sailing single-handed, and on deck at night. Alone, nobody is aboard to turn the boat round and pick you up. (Course slides, Section III)'),
      mc('You have gone over the side while clipped on and are being dragged alongside the hull. What should you have on you to deal with this?', 'A knife, to cut yourself free', ['A longer tether, so you can reach the cockpit', 'A second, spare harness to clip to', 'A flare, to signal your position'], 'Carry a knife in case you need to cut free. A long tether lets you go over the side and be dragged alongside, which can be worse than being free. (Course slides, Section III)'),
    ]),
    ...lesson('flares', [
      mc('You see a ship on the horizon, still a long way off, and want the signal that climbs the highest. Which flare do you fire?', 'Type A, the rocket parachute', ['Type B, the multi-star', 'Type C, the hand-held', 'Type D, the smoke'], 'A rocket parachute flare reaches about 300 m and burns at least 40 s. A multi-star goes about 100 m; hand-held and smoke signals work at the surface. (Course slides, Section III Part B)'),
      mc('On a quiet lake you hear a nearby boat sounding its horn continuously, one long unbroken sound, in clear weather. What should you do?', 'Treat it as a distress signal and go to help or call for it', ['Ignore it: it is the fog signal for a boat at anchor', 'Answer with two short blasts and carry on', 'Assume the horn is stuck and steer clear of it'], 'The continuous sounding of a horn or fog signal is one of the recognized distress signals. (Collision Regulations, Rule 37; Course slides, Section III Part B)'),
      flareAgeQ,
    ]),
    ...lesson('capsize', [
      multi('Your boat capsizes in a gust. Which of these should you do? (Select all that apply.)', ['Count heads first', 'Stay with the boat', 'Put on PFDs if you are not wearing them', 'Signal for help'], ['Swim for shore together, to get out of the cold', 'Dive under the hull to retrieve your valuables'], 'Count heads, stay with the boat (it floats and is easier to see than heads in the water), put PFDs on and signal for help. People drown trying to swim ashore. (Course slides, Section III)'),
      mc('You left a float plan with a friend and are now two hours overdue, with no word from you. Who does the plan tell your friend to call?', 'The JRCC or the police', ['The marina office, who will file a new plan', 'Your insurance company', 'The Transport Canada licensing office'], 'A float plan says who to call if you are overdue, the JRCC or the police, and when. File it with a friend, family member or marina office, not the Coast Guard. (Course slides, Section III)'),
      mc('Why use the same pre-departure checklist before every trip instead of going by memory?', 'It is the same every time, so a missed step stands out', ['It is a legal requirement to show an officer on request', 'It lets you skip the float plan when the weather is good', 'It replaces the need to carry safety equipment'], 'A checklist means nothing is forgotten on a busy dock: weather, safety gear, fuel, engine and steering, crew briefing and float plan. Because it never changes, a missed step stands out. (Course slides, Section III)'),
    ]),
  ],

  regs: [
    ...lesson('definitions', [
      mc('You are buying a new 8 m sailboat with a 20 hp auxiliary. Which label should the builder have fitted?', 'A conformity label, now called a compliance notice', ['A capacity label showing maximum load, people and engine power', 'No label: only boats under 5 m need one', 'A capacity plate approved by a US agency'], 'A capacity label is for boats up to 6 m. Bigger boats, like the 6–10 m keelboats on this course, carry a conformity label: today a compliance notice, certifying the build standard without capacity limits. (Course slides, Section IV Part A)'),
      mc('You are buying a new 5.5 m open boat that can take a 40 hp outboard. Which label must be on it?', 'A capacity label', ['A conformity label only, as for any new boat', 'A licence label with a number on it', 'No label, as it is under 6 m'], 'A capacity label is required on new boats up to 6 m that can take an engine of 7.5 kW (10 hp) or more. It gives the maximum engine power, people and load. (Course slides, Section IV Part A)'),
      mc('Why does Transport Canada’s labelling system have builders put a label on small boats?', 'A label tells the owner what the boat was built for', ['A label proves the boat has been licensed and registered', 'A label lets customs officers value the boat at the border', 'A label replaces the need to carry safety equipment aboard'], 'The labelling system exists to keep the small boats sold in Canada safe: the label tells the owner what the boat was built for, and for small boats its safe limits for people, load and engine. (Course slides, Section IV Part A)'),
    ]),
    ...lesson('licensing', [
      enginePairQ,
      mc('Your pleasure craft licence was issued years ago with no expiry date. What has changed since 31 December 2025?', 'It has now been given an expiry date', ['It stays valid with no expiry, as before', 'It was cancelled and must be bought again', 'It now expires every single year'], 'Licences that had no expiry date have now been given one, and new, renewed or transferred licences are valid for 5 years. (Small Vessel Regulations, s. 101)'),
    ]),
    ...lesson('registration', [
      mc('You are planning a cruise to a US port, but the boat’s papers are still at home on the kitchen table. What is the risk?', 'Delays clearing customs, and a possible fine', ['The US port will refuse you a berth until you register there', 'Your licence number is cancelled once you leave Canadian waters', 'Nothing: papers are only checked in Canadian waters'], 'Missing papers can mean delays clearing US–Canada customs, and a fine. Keep a copy of the licence or the certificate of registry aboard. (Course slides, Section IV Part A)'),
      mc('You have moved house and your licence still shows your old address. How long do you have to tell Transport Canada?', 'Within 30 days', ['Within 7 days', 'Within 90 days', 'Only at your next renewal, five years from now'], 'If you move or change your name, tell Transport Canada within 30 days, and keep the licence details up to date. (Course slides, Section IV Part A)'),
    ]),
    ...lesson('acts', [
      mc('You plan to cruise a coast you have never visited in your 10 m boat. A friend says to leave the charts ashore, as boats under 100 gross tonnage are exempt. Why is that wrong?', 'It needs local knowledge of the waters, and you have none', ['It covers only boats under 5 gross tonnage, and yours is larger', 'It ended when the old chart regulations were replaced', 'It applies only to boats with no engine fitted'], 'A boat under 100 gross tonnage is exempt only if the person navigating has enough local knowledge of the routes, lights, buoys, hazards, tides, currents and weather. In unfamiliar waters you do not. (Navigation Safety Regulations, 2020)'),
      mc('Your 10 m boat is heading for unfamiliar waters and has a VHF radio. You carry the charts, Notices to Mariners, Sailing Directions, and Tide and Current Tables. What required publications are still missing?', 'List of Lights, Buoys and Fog Signals; Radio Aids to Marine Navigation', ['Only Chart 1, the key to chart symbols and abbreviations', 'Only the Canadian Aids to Navigation System, which explains the buoys', 'Nothing is missing: Chart 1 and the Collision Regulations complete the list'], 'The required list also has the List of Lights, Buoys and Fog Signals, and Radio Aids to Marine Navigation if the boat must carry a radio. Chart 1, the Canadian Aids to Navigation System and the Collision Regulations are recommended, not required. (Navigation Safety Regulations, 2020)'),
    ]),
    ...lesson('speed', [
      mc('You are motoring along a canal and see a white buoy with an orange circle and the number 8 in it. What does it tell you?', 'A speed limit of 8 km/h applies here', ['The water is only 8 m deep here', 'No boat may pass within 8 m of the buoy', 'The area ahead is closed to all boats'], 'A speed limit is shown on a sign or on a white control buoy with an orange circle and the limit in km/h. Canals usually have their own posted limits instead of the shoreline rule. (Course slides, Section IV Part B)'),
      mc('You are approaching a marina and want to slow well before the breakwater. Why is that better than slowing only at the entrance?', 'The waves you made a minute ago are still travelling', ['A slower boat uses less fuel in a narrow entrance', 'The Collision Regulations forbid planing near any marina', 'Marina staff must see you slow before they let you in'], 'You are responsible for your wake and any damage it causes. Slow down early near docks, marinas, swimmers and anchored boats, because the waves you made a minute ago are still travelling. (Course slides, Section IV Part B)'),
    ]),
  ],

  cold: [
    ...lesson('shock', [
      mc('Two friends fall into the same cold lake wearing PFDs. One is a lean person in a T-shirt; the other is larger, with more body fat and a wool sweater. Who will probably last longer?', 'The larger one: clothing, body size and body fat all slow heat loss', ['The lean one: a lighter body floats better', 'The same: the water temperature alone decides', 'The lean one: less clothing means less to drag'], 'How long you last depends on your clothing, how much you move, body size and body fat, age and health, injury and the will to live. Clothes insulate, and larger or fatter bodies lose heat more slowly. (Course slides, Section III)'),
    ]),
    ...lesson('hypothermia', [
      mc('A crew member soaked by spray says they will be fine in their cotton hoodie. Why do you tell them to change into dry layers and a shell?', 'Wet clothing loses heat much faster than dry', ['Cotton is heavier and slows the boat down', 'A shell keeps the wind from drying their hair', 'Dry clothes are needed only if you fall in'], 'To prevent hypothermia, keep dry: wet clothing loses heat much faster. You do not have to fall in to get it. Dress in layers under a windproof, waterproof shell. (Course slides, Section III)'),
      mc('Why should you watch your crew for signs of cold rather than wait for each person to tell you they are in trouble?', 'Judgement goes early, so people rarely notice their own hypothermia', ['People always hide it so they are not left ashore next time', 'Hypothermia only affects the person at the helm', 'Crew members cannot feel cold when they wear a PFD'], 'A good skipper watches the crew and prevents hypothermia rather than reacting afterwards. Judgement goes early, so a mildly hypothermic person may insist they are fine. (Course slides, Section III)'),
    ]),
    ...lesson('treating', [
      mc('You have a shivering crew member in dry clothes and a hat, and you have heat packs and warm water bottles. Where do you put them?', 'Against the chest, armpits and groin', ['Along the arms and legs, so the limbs warm first', 'On the hands and feet, which feel the coldest', 'Only on the forehead and the back of the neck'], 'Warm the core with lukewarm objects (40–45 °C) at the chest, armpits and groin. Warming the arms and legs sends cold blood back to the core. (Course slides, Section III)'),
      mc('You rubbed the arms of a rescued swimmer hard to warm them. Ten minutes later they feel colder and shiver more. What has happened?', 'Afterdrop: cold blood from the skin and limbs has returned to the core', ['The rubbing has cured the cold and the shivers are only a reaction', 'Their body has stopped producing heat altogether', 'The blankets are too warm for them'], 'Afterdrop is the core temperature carrying on falling after rescue, as cold blood from the skin and limbs flows back to the core. Rubbing the skin or warming the limbs makes it worse, so warm only the core. (Course slides, Section III)'),
    ]),
    ...lesson('co', [
      mc('You want to heat the cabin cheaply with a camping heater from home, with the hatches shut. Why is that a bad idea?', 'It is not made for marine use and fills a shut cabin with carbon monoxide', ['It will use up the boat’s battery within about an hour', 'Carbon monoxide is only ever made by a boat’s engines', 'It will make the cabin far too hot to sleep in'], 'Anything that burns fuel makes carbon monoxide, especially in an enclosed space. Ventilate any space with a fuel-burning engine or appliance, and use only appliances certified or designed for marine use. (Course slides, Section III)'),
      mc('You are moored in a marina and a neighbour’s generator is running beside your cockpit. The kids want to play on your swim platform. What do you say?', 'Keep them away from the transom while the generator runs', ['It is fine: carbon monoxide only builds up below decks', 'Let them play, but only for a few minutes at a time', 'Let them play if the cabin hatches are all shut'], 'Keep away from the transom and from other boats’ exhausts while engines or generators run: carbon monoxide is colourless and odourless, and the fumes can reach people in the open. (Course slides, Section III)'),
    ]),
  ],

  parts: [
    ...lesson('rigging', [
      mc('You have lowered the mainsail and the end of the boom is drooping towards the cockpit. Which line holds the end of the boom up?', 'The topping lift', ['The boom vang', 'The outhaul', 'The jib halyard'], 'The topping lift runs from the masthead to the aft end of the boom and holds it up when the main is lowered. The vang pulls the boom down, and the outhaul pulls the clew out along it. (Course slides, Section I Part B)'),
      mc('The foot of your mainsail looks baggy and you want to flatten it. Which control do you tighten?', 'The outhaul', ['The topping lift', 'The boom vang', 'The jib sheet'], 'The outhaul pulls the clew of the mainsail out along the boom, and tightening it flattens the foot. (Course slides, Section I Part B)'),
      mc('You are checking the rig at the dock and the mast leans a little to port. Which fitting do you turn to set the tension in a shroud?', 'The turnbuckle', ['The gooseneck', 'The chainplate', 'The tang'], 'Turn the body of the turnbuckle at the bottom of the shroud to shorten or lengthen it and so set the tension. The chainplate is the strap in the hull, and the tang holds the top end. (Course slides, Section I Part B)'),
    ]),
    ...lesson('sails', [
      mc('You have pulled the first-reef cringles down to the boom, and loose cloth now hangs along the foot. What gathers it up?', 'The reef points, tied loosely round the sail', ['The battens, pulled tight along the boom', 'The tell-tales, tied under the boom', 'The hanks, clipped round the boom'], 'The row of reef points between the reef cringles gathers the loose sail. Tie them loosely: the cringles take the load, and tight points can tear the sail. (Course slides, Section I Part B)'),
    ]),
    ...lesson('headsailgear', [
      mc('A squall is coming, you are alone in the cockpit and the genoa is far too big. Which kind of headsail lets you reduce it from where you sit?', 'Roller furling: pull the furling line', ['Hanked-on: lower it from the cockpit by its halyard', 'Hanked-on: ease the sheet until it spills the wind', 'Either: both can be partly furled from the cockpit'], 'A roller-furling headsail rolls up round the forestay from the cockpit with a furling line, and partly furled it is a reefed headsail. A hanked-on sail must be lowered by hand on the foredeck. (Course slides, Section I)'),
    ]),
    ...lesson('sailtypes', [
      mc('The wind is light and you want more drive from your headsail. Why would you set a genoa rather than a working jib?', 'Its extra area, overlapping the main, gives more drive', ['It is made of heavier cloth, so it holds its shape in light air', 'It is smaller than a working jib, so it fills with less wind', 'It is set further aft, so it works only when sailing downwind'], 'A genoa is a big jib too large for the foretriangle, so it overlaps the mainsail. The extra area makes the boat faster in light to moderate winds. A working jib is smaller, for heavier winds. (Course slides, Section I)'),
    ]),
  ],
}
