import type { BankItem, Question } from '../quiz/types'
import { mc, num } from '../quiz/helpers'
import { pick } from '../lib/random'
import { lesson, mt, ord } from './extraHelpers'

/**
 * Scenario ("you are…, what do you do?") and why items for gear, cold, hazards, distress and regs (#340).
 * Facts come from the lesson text and, for equipment and licensing, the Small Vessel Regulations (SOR/2010-91).
 */

/** Generator: the least anchor rode a sailboat of this length must carry (Small Vessel Regulations, s. 206). */
export const rodeScenarioQ = (): Question => {
  const len = pick([6.5, 7, 8, 8.5, 9.5, 10, 11])
  const need = len <= 9 ? 15 : 30
  return {
    ...num(`You are checking a ${len} m sailboat that carries no paddle or other manual propelling device. At least how many metres of rode must its anchor have?`, need, 'metres', `${need} m: a boat of 6–9 m that has no manual propelling device needs an anchor with at least 15 m of rode, and one of 9–12 m needs an anchor with at least 30 m (Small Vessel Regulations, s. 206).`, 0),
    key: 'scn-safety:rode',
  }
}

/** Generator: does an outboard of this size, alone, bring a pleasure craft licence into play (Small Vessel Regulations, s. 100)? */
export const licenceHpQ = (): Question => {
  const hp = pick([5, 8, 15, 25, 40])
  const yes = hp >= 10
  return {
    ...mc(
      `You buy a small boat with a ${hp} hp outboard, and nothing else with an engine. Does it need a pleasure craft licence?`,
      yes ? 'Yes: it is 10 hp (7.5 kW) or more' : 'No: it is under 10 hp (7.5 kW)',
      yes ? ['No: licences are only for boats over 6 m', 'No: only sailboats are licensed', 'Only if the boat is kept in salt water'] : ['Yes: every motorboat must be licensed', 'Yes: any outboard needs one', 'Only if the boat is over 6 m'],
      `A pleasure craft licence is needed once the engines total 10 hp (7.5 kW) or more (Small Vessel Regulations, s. 100). ${hp} hp is ${yes ? 'over' : 'under'} that line.`,
    ),
    key: 'scn-safety:licence-hp',
  }
}

const GEAR: BankItem[] = [
  ...lesson('tc', [
    mc('You are fitting out a 7 m sailboat for a trip on open water, where you could be more than 1 nautical mile from shore, with no radio or beacon aboard. Besides the watertight flashlight, what visual signals must it carry?', 'Six flares, at most two of them smoke', ['Twelve flares, at most six of them smoke', 'Three flares, at most one of them smoke', 'No flares: the flashlight alone is enough'], 'A 6–9 m boat carries a watertight flashlight and six pyrotechnic distress signals, no more than two of them smoke (Small Vessel Regulations, s. 205). The exemption for a river, canal or lake never more than 1 nautical mile from shore does not cover open water.'),
    mc('Your 8 m sailboat has an outboard motor and no stove. Does it need a fire extinguisher?', 'Yes: one 5BC, as it is power-driven', ['No: only boats with a stove need one', 'No: sailboats are exempt, with or without a motor', 'Yes, but only while the motor is running'], 'A boat of 6–9 m needs a 5BC extinguisher if it is power-driven, and a second one if it also has a fuel-burning stove, heater or fridge (Small Vessel Regulations, s. 208). With a motor, a sailboat is power-driven.'),
    mc('Your sailboat’s stern is 0.7 m above the water. A crew member falls in and cannot pull themselves up. What equipment should have been aboard?', 'A reboarding device', ['A second anchor', 'A radar reflector', 'A sound-signalling device'], 'A reboarding device is required unless the climb to get back aboard is 0.5 m or less (Small Vessel Regulations, s. 204). At 0.7 m the person needs a ladder or similar help to get out of the water.'),
    mc('Your 8 m boat carries a heaving line only 12 m long and no lifebuoy. Is that enough?', 'No: it must be at least 15 m', ['Yes: 10 m is the minimum on a boat this size', 'Yes: any floating line will do', 'Only if the line is also knotted every metre'], 'The buoyant heaving line must be at least 15 m long (Small Vessel Regulations, s. 204). A short line falls short of a person drifting away.'),
    mc('Your 10 m sailboat carries an anchor with 20 m of rode and a paddle. Does that meet the requirement?', 'No: a 9–12 m boat needs at least 30 m of rode', ['Yes: the paddle replaces the anchor on any boat under 12 m', 'Yes: 15 m of rode is the rule for every boat under 12 m', 'Yes, as long as the rode is nylon'], 'A boat of 9–12 m must carry an anchor with at least 30 m of rode; the paddle alternative applies only to boats up to 9 m (Small Vessel Regulations, s. 206).'),
    mc('You are leaving the dock with six people aboard. You have five PFDs and two buoyant seat cushions. Can you go?', 'No: each person needs an approved PFD', ['Yes: a cushion that floats counts as a PFD', 'Yes: five is enough if the sixth person can swim', 'Yes, if the water is calm'], 'The regulations require a PFD or lifejacket of an appropriate size for each person on board (Small Vessel Regulations, s. 204). A cushion is not an approved PFD.'),
    mt('Match each situation to the piece of required equipment that helps.', [
      ['Water is coming aboard and you must scoop it out by hand', 'Bailer'],
      ['Someone is in the water beyond arm’s reach', 'Heaving line'],
      ['Your electrics fail and you must signal at night', 'Watertight flashlight'],
      ['A swimmer cannot climb the high stern', 'Reboarding device'],
    ], 'The bailer or manual bilge pump gets water out, the heaving line reaches a person in the water, the watertight flashlight lets you signal at night if the electrics fail, and the reboarding device gets a swimmer back aboard (Small Vessel Regulations, ss. 204, 205, 206).', 'scn-safety:gear-match'),
    mc('Your 8 m auxiliary sailboat, with a propane stove, has an extinguisher whose gauge sits in the red. What should you do?', 'Recharge or replace it before you sail', ['Leave it: the needle often sticks', 'Shake it, and sail if the needle moves', 'Use it only on electrical fires'], 'A required extinguisher must be kept fully charged (Small Vessel Regulations, s. 5(2)). Check the gauge before every season and before each trip.'),
    mc('Your electrics fail at night and you need to signal. Which required item is meant for that?', 'The watertight flashlight', ['The bailer', 'The reboarding device', 'The heaving line'], 'A watertight flashlight is on the required list, and when the electrics fail it may be your only way to signal at night (Small Vessel Regulations, s. 205).'),
    rodeScenarioQ,
  ]),
  ...lesson('pfd', [
    mc('You test a PFD in chest-deep water with the straps done up. Floating on your back, your mouth keeps going under. What do you do?', 'Stop relying on it and get one that holds your chin up', ['Loosen the straps so it can float higher', 'Carry on: it only has to keep your head near the surface', 'Add a second, bigger PFD underneath'], 'A PFD that fits and floats keeps your chin above the water so you can breathe easily. One that does not is not doing its job, and should be replaced (Course slides, Section II).'),
    mc('At the start of the season you find your PFD has a broken buckle and hardened foam. What do you do?', 'Replace it: a damaged PFD is not approved', ['Tape the buckle and wear it over a jacket', 'Keep it for the children, who weigh less', 'Use it as a fender or a cushion'], 'Look for rips, broken buckles and hardened or waterlogged foam. Transport Canada does not consider a ripped or badly worn device approved, so replace it (Course slides, Section II).'),
  ]),
  ...lesson('stowage', [
    mc('You discover the flares are buried at the bottom of a locker under the sails. Why is that a problem?', 'In an emergency nobody can reach them quickly', ['Sails will drain the charge from the flares', 'Flares work only when they are kept in the open', 'The regulations ban flares in the same locker as sails'], 'Anyone aboard should be able to find the flares, extinguisher or first-aid kit in the dark with no time to search (Course slides, Section II). Keep flares dry and where you can get to them.'),
    mc('You are packing the waterproof emergency (grab) bag. Which belong in it?', 'A handheld VHF radio and flares', ['A spare mainsail and a set of sheets', 'The anchor and its rode', 'The fenders and dock lines'], 'The grab bag holds what keeps you alive and findable if you leave the boat: a handheld VHF, flares and a whistle, a flashlight, a first-aid kit, water, a blanket and so on (Course slides, Section II).'),
  ]),
]

const COLD: BankItem[] = [
  ...lesson('shock', [
    mc('You are in 10 °C water in your PFD, and in the first minute you are gasping and breathing very fast. What should you focus on?', 'Controlling your breathing', ['Swimming hard to warm up', 'Taking off your wet jacket', 'Ducking under to get used to the cold'], 'The gasp passes in about a minute. Keep your face out of the water and slow your breathing on purpose: over-breathing can make you faint and then drown (Course slides, Section III).'),
    mc('You fall in 300 m from shore, wearing a PFD, and the water is 10 °C. Why should you not swim for shore?', 'Swimming pumps cold water past your skin', ['Kicking tears the PFD off your body', 'Cold water makes swimming illegal for a PFD wearer', 'Salt in the water stings the lungs when you swim'], 'Do not swim unless rescue is very close: swimming pumps cold water past your skin and your arms and legs soon stop working (Course slides, Section III).'),
    mc('Your boat capsizes. You are in the water in a PFD, and you have about 10 minutes of useful movement left. What do you do with them?', 'Get out of the water, even partly', ['Swim as far as you can toward shore', 'Take off your PFD to move more freely', 'Wait quietly until your fingers stop working'], 'The 1-10-1 principle gives about 10 minutes of meaningful movement before cold incapacitation. Use them to get out of the water, even partly, such as onto the hull (Course slides, Section III).'),
    mc('A friend falls in and, climbing out later, wants to take off his heavy wool sweater and boots “so they don’t drag me down”. What do you tell him?', 'Keep them on: they insulate and trap air that helps you float', ['Take them off: wet wool sinks you faster than a PFD can lift you', 'Take off only the boots: wool is warmer than shoes', 'Take them off so you can swim to shore'], 'Clothes insulate, the water trapped next to your skin warms up, and air inside them adds flotation. Keep your clothes, hat and shoes on in cold water (Course slides, Section III).'),
    ord('You fall into cold water beside your boat and you are wearing a PFD. Put your actions in order.', ['Keep calm and control your breathing', 'Get out of the water, even partly', 'Float in the HELP position if you cannot get out'], 'Control the first-minute gasp first, then use your limited useful movement to get out of the water (even onto the hull), and only if you cannot, hold the HELP position to lose less heat (Course slides, Section III).', [[0, 1], [1, 2]], 'scn-safety:cold-order'),
    mc('Your capsized dinghy floats upside down beside you and you are in a PFD. Why climb onto the hull even if you will still be wet?', 'Water draws heat from you far faster than air does', ['The hull is warmer than the water because of the sun', 'A wet person floats better out of the water', 'Rescuers can only pick up people who are on the boat'], 'Water pulls heat out of the body far faster than air at the same temperature, so every part of you out of the water slows the cooling (Course slides, Section III).'),
    mc('A lake at 15 °C and a day at 15 °C are the same temperature. Why does the lake cool you so much faster?', 'Water carries heat away far faster than air', ['Lake water is always colder than the thermometer reads', 'Wet skin stops you from shivering', 'The body makes less heat when it is wet'], 'Water conducts heat away from the body much faster than air at the same temperature, which is why a swim in 15 °C water is dangerous (Course slides, Section III).'),
    mc('You are a strong swimmer, and a friend says you need not wear a PFD on a cold-water sail. Why should you?', 'It holds your head up through the gasp reflex', ['It keeps you warm enough to swim to shore', 'Strong swimmers cannot float without one', 'It stops the water from reaching your skin'], 'Cold-water shock makes anyone gasp and over-breathe for about a minute, however well they swim. A PFD keeps your airway clear while you get your breathing under control (Course slides, Section III).'),
    mt('Match each situation to what is happening to the person in the water.', [
      ['Gasping and over-breathing in the first minute', 'Cold-water shock'],
      ['After about 10 minutes, cannot grip the hull', 'Cold incapacitation'],
      ['After about an hour, core temperature is falling', 'Hypothermia'],
      ['Out of the water, core still falls as cold blood returns', 'Afterdrop'],
    ], 'The 1-10-1 stages: cold-water shock (about 1 minute), cold incapacitation (about 10), hypothermia (about 1 hour). Afterdrop is the core carrying on falling after rescue as cold blood from the limbs returns to it.', 'scn-safety:cold-match'),
  ]),
  ...lesson('hypothermia', [
    mc('On a long, cold, drizzly sail a crew member is shivering hard, has numb hands and fumbles the sheet. What is happening?', 'Mild hypothermia', ['Cold-water shock', 'Carbon monoxide poisoning', 'Severe hypothermia'], 'Shivering and numb hands and feet are the signs of mild hypothermia. You do not have to fall in to get it: being damp and sitting still in the wind is enough (Handout, answer key).'),
  ]),
  ...lesson('treating', [
    mc('You pull a crew member from the water, shivering and cold, and they ask for a shot of whisky to warm up. What do you give?', 'A warm, sweet drink without alcohol', ['A cold drink, so the body works to warm itself', 'A small whisky once they stop shivering', 'Nothing until they reach a hospital'], 'Alcohol opens the blood vessels in the skin so the body loses heat faster. A fully alert person can have a warm, sweet, non-alcoholic drink (Handout, answer key).'),
    mc('A rescued crew member sits in a dry blanket draped over their wet clothes and is still shivering badly. What is wrong?', 'Wet clothes keep stealing heat: swap them for dry ones', ['A blanket should never be used on a cold person', 'Wet clothes are fine so long as the blanket on top is wool', 'They should be walked around the deck to warm up'], 'Take off the wet clothes, gently, and put on dry layers with a hat, then wrap them up and warm the core (Course slides, Section III).'),
  ]),
  ...lesson('co', [
    mc('You ran the cabin heater overnight with the hatches shut. At dawn two crew have a headache and nausea, and are drowsy. What should you suspect?', 'Carbon monoxide poisoning', ['Hypothermia from the cold night', 'Cold-water shock', 'Simple seasickness'], 'Carbon monoxide comes from burning fuel in an enclosed space, and its symptoms (headache, dizziness, nausea, fatigue) are easily mistaken for seasickness.'),
    mc('You run the generator at anchor and the exhaust blows back into the cockpit where the crew sit. What is the danger?', 'Carbon monoxide builds up where they breathe', ['Hydrogen collects in the cockpit', 'The engine overheats from its own exhaust', 'Fuel vapour sinks into the bilge'], 'Engines and generators make carbon monoxide, a colourless, odourless gas. Keep exhaust from blowing back into the cockpit, and keep clear of exhausts while engines or generators run.'),
  ]),
]

const HAZARDS: BankItem[] = [
  ...lesson('fire', [
    mc('You smell propane in the cabin as you go to light the stove. What do you do first?', 'Shut off the propane at the tank and ventilate', ['Light the stove to burn the gas off', 'Switch on the cabin lights to look for the leak', 'Close the hatches and wait for it to clear'], 'Propane is explosive and heavier than air, so it pools in the bilge. No flame, no switches: shut it off at the tank and ventilate (Course slides, Section III Part A, slide 33).'),
    mc('Why does a propane locker drain overboard rather than into the bilge?', 'Propane is heavier than air and would pool in the bilge', ['Propane is lighter than air and would rise into the cockpit', 'Water in the locker would cool the cylinder too much', 'The regulations require every locker to drain overboard'], 'Propane is heavier than air: leaks sink to the lowest part of the boat, where a spark could explode them. A locker that drains overboard sends a leak over the side.'),
    ord('A fire breaks out aboard. Put the first actions in the order the course gives them.', ['Sound the alarm and put everyone in PFDs', 'Shut off fuel and propane and stop the engine', 'Turn the boat so the fire is downwind of the crew', 'Fight the fire at the base of the flames', 'Call Mayday and prepare to abandon ship if it is not out fast'], 'Alert the crew, cut off what is feeding the fire, put the fire downwind, then attack the base of the flames. Mayday comes if it is not quickly out (Course slides, Section III Part A).', [[0, 1], [1, 2], [2, 3], [3, 4]], 'scn-safety:fire-order'),
    mc('You light the galley stove, then step on deck for a few minutes to adjust the sails. Which fire-prevention habit have you broken?', 'Never leave the stove unattended', ['Always cook with the hatches closed', 'Never use a stove while under sail', 'Always keep the propane valve open'], 'A galley stove is an open flame, and hot fat and flare-ups can start a fire in seconds. Never leave it unattended (Course slides, Section III Part A).'),
  ]),
  ...lesson('refuel', [
    mc('At the fuel dock a crew member is still in the cabin eating as you start fuelling. What do you do?', 'Stop, and have all passengers go ashore', ['Carry on: the cabin is far from the nozzle', 'Ask them to open the hatches for air', 'Ask them to keep the cabin lights off'], 'All passengers go ashore before fuelling, and the engines are off, flames out and hatches closed so vapour cannot get below (Course slides, Section III Part A, slides 35–37).'),
    mc('Your dinghy outboard has a portable fuel tank. Where do you fill it?', 'On the dock, after taking it off the boat', ['In the cockpit, with the hatches closed', 'In the dinghy, tied alongside the dock', 'Anywhere, as long as the engine has been running'], 'Portable tanks come off the boat and are filled on the dock, so spilled fuel and vapour do not collect in the hull (Course slides, Section III Part A, slides 35–37).'),
    mc('You spill some fuel on the deck while filling. What do you do?', 'Wipe it up and dispose of the rag', ['Wash it overboard with a bucket of water', 'Leave it to evaporate', 'Cover it with a towel and carry on'], 'Wipe up any spill and dispose of the rag or towel properly. Raw fuel badly harms the water, and its vapour is a fire hazard (Course slides, Section III Part A, slides 35–37).'),
    mc('You have finished fuelling and want to start the gasoline engine. What do you do before turning the key?', 'Run the blower 4 minutes and sniff its vent', ['Start the engine at once to blow any vapour out', 'Open the hatches and wait one minute', 'Light a match at the hatch to test for vapour'], 'Run the engine compartment blower for at least 4 minutes immediately before starting a gasoline engine, and check the air coming out of the vent for vapour or a fuel smell (Course slides, Section III Part A, slides 35–37).'),
  ]),
  ...lesson('local', [
    mc('Upstream, the river seems to drop in a smooth step across its width, with a boom and warning signs. What do you do?', 'Keep well clear: it may be a low-head dam', ['Pass slowly: it is only a shallow ledge', 'Anchor above it and wait for the water to rise', 'Cross where the water looks calmest'], 'A low-head dam can look harmless from upstream, but the current recirculating below it can trap a boat or a swimmer. Follow the signs and booms (Course slides, Section III Part B).'),
    mc('Your mast is 12 m above the water, and the chart shows a power line with 11 m of clearance. What do you do?', 'Do not pass under: the mast is taller than the clearance', ['Pass under quickly, since it matters only if you touch the line', 'Pass under slowly in the middle of the channel', 'Pass under only if the wind is light'], 'Electricity can arc to a mast that is not even touching the line, and the chief danger is electrocution. Know your mast height, antennas included, and check the charted clearance (Course slides, Section III Part B).'),
    mc('You see a red flag with a white diagonal stripe on a small float, and no boat or diver in sight. What do you do?', 'Slow down and give it a wide berth', ['Pass close to see where the divers are', 'Carry on at speed: nobody is there', 'Tie up to the float and wait'], 'In North America the red-and-white flag marks a diver in the water, often well away from the flag. Slow down, keep clear and watch for bubbles (Course slides, Section III Part A, slides 25–29).'),
    mc('The chart shows 20 m of water, then 4 m, along the coast you are sailing. What do waves do as the bottom comes up?', 'They get bigger and steeper, quickly', ['They get smaller and gentler as they slow down', 'They stay the same', 'They stop altogether'], 'Shoaling waves build bigger and steeper where the bottom rises, so a shoal can be dangerous even in modest seas (Course slides, Section III Part B).'),
    mc('You find a snug anchorage, but the chart shows a cable symbol across it. What do you do?', 'Anchor elsewhere: it could foul the cable', ['Anchor close to the cable: it is the sheltered side', 'Anchor over it: cables hold the bottom firm', 'Anchor there only if the tide is low'], 'Underwater cables are marked on the chart, and you do not anchor over them (Course slides, Section III Part B).'),
    mc('You are sailing a steep-sided inlet on a calm morning when a cold blast hits from the land. What is it?', 'An outflow wind, cold air pouring off the land', ['A strong current from a low-head dam upstream', 'A shoaling wave breaking in shallow water', 'A wake from a passing boat travelling at high speed'], 'Cold air pouring off the land, down valleys and inlets, can arrive suddenly and hard. Check the forecast and keep watching the sky (Course slides, Section III Part B).'),
  ]),
  ...lesson('compass', [
    mc('You have just fitted a new speaker beside the compass. What should you do about the deviation card?', 'Check the card again, and update it', ['Nothing: a deviation card never changes', 'Throw the card away: speakers cannot affect a compass', 'Wait for next season’s haul-out'], 'Check the deviation card again whenever you install new equipment near the compass, because magnetic and electrical things pull it off.'),
  ]),
]

const DISTRESS: BankItem[] = [
  ...lesson('rules', [
    mc('A passenger who has had several drinks offers to take the helm. What do you say?', 'No: it is as much an offence as in a car', ['Yes: boating has no impaired-driving rules', 'Yes, if there is no other traffic', 'Yes, on a sailboat, since the sails do the work'], 'The same impaired-driving rules apply to operating a boat as to driving a car, and the Criminal Code covers impaired operation of a vessel (Course slides, Section III Part A, slides 21–24).'),
    mc('A crew member says they will put the PFD on only if the weather turns bad. Why is that a poor plan?', 'It is hard to put on in the water', ['PFDs are for adults only', 'It is easy to put on in the water, so waiting costs little', 'Weather is never a problem on small boats'], 'A PFD is no use if it is not worn, and putting one on in cold water, waves or heavy clothes is much harder than on the dock (Course slides, Section II).'),
    mc('You have bought flares but plan to read the instructions only if you ever need to fire one. Which rule do you break?', 'Know your distress signals', ['Balance the load', 'Watch the weather', 'Never fend off with your arms or legs'], 'Know how to use your distress signals before an emergency, and read the maker’s instructions in advance (Course slides, Section III Part A, slides 21–24).'),
  ]),
  ...lesson('harness', [
    mc('A crewmate clips their tether to the lifeline. Why is that a mistake?', 'Lifelines are not built for that load', ['Lifelines are too slippery to hold a clip', 'A tether must go on the boom', 'Lifelines are only for dinghies'], 'Pulpits and lifelines are a fence and a handhold, not a harness anchor. Clip to a jackline or strong point (Course slides, Section III).'),
    mc('You are heading forward on a heeled boat in rough weather, clipped on. Which side do you prefer to clip to?', 'The windward side', ['The leeward side, near the water', 'Whichever side is shorter', 'The side with the most gear'], 'Prefer the windward side, to a strong point or jackline, with a short tether. On the high side you are less likely to slide into the water.'),
  ]),
  ...lesson('flares', [
    mc('It is midnight and you are in distress with a ship’s lights visible a few kilometres away. Which signal is unsuitable?', 'Orange smoke (Type D)', ['A parachute flare (Type A)', 'A hand-held flare (Type C)', 'A multi-star flare (Type B)'], 'The Type D smoke signal is for daytime use only. At night use a flare, which you can see in the dark (Course slides, Section III Part B, slides 17–20).'),
    mc('The wind is blowing from your starboard side. From which side do you hold a hand-held flare?', 'The port side: downwind, at arm’s length', ['The starboard side, so the smoke blows away', 'Over the cockpit, pointing at the sails', 'Straight up, over your head'], 'Hold hand-held and smoke flares at arm’s length, downwind and over the leeward side, pointing away from yourself, the boat and the sails. With the wind on the starboard side, the leeward side is port (Course slides, Section III Part B).'),
    mc('A person on a drifting dinghy slowly raises and lowers outstretched arms. What does it mean?', 'A recognized distress signal', ['A friendly wave', 'They are asking for directions', 'A signal for you to keep clear'], 'Slowly raising and lowering outstretched arms is one of the recognized distress signals (Collision Regulations, Annex IV).'),
    mc('Your flares are kept in an open locker beside the engine. What is the problem?', 'Heat and damp can spoil them', ['Flares must be stored where the sun can reach them', 'Flares must be stored loose so they can be counted', 'There is no problem: flares do not age'], 'Keep flares in a cool, dry place in a watertight container where you can reach them quickly in an emergency (Course slides, Section III Part B).'),
  ]),
  ...lesson('capsize', [
    mc('You return from a day sail at dusk, hours after the time on your float plan, and forget to tell the friend holding it. What may go wrong?', 'Rescuers may be sent to search for you', ['Nothing: a float plan expires on its own', 'The Coast Guard fines you for the unclosed plan', 'Your licence is cancelled'], 'A float plan tells someone responsible when to raise the alarm, so close it when you return, or searchers may be sent to look for you (Course slides, Section III).'),
    mc('Why does a float plan list the car and trailer description and where they are parked?', 'Searchers can tell where you launched', ['The Coast Guard collects the trailer fee', 'The marina needs it to bill parking', 'It proves the boat is licensed'], 'The float plan lists what searchers need: the boat, who is aboard, where you launched, your route and when you are due back. A car and trailer left at the ramp show where to start.'),
  ]),
]

const REGS: BankItem[] = [
  ...lesson('definitions', [
    mc('You have just earned your Basic Cruising standard and want an operator card. What do you do?', 'Apply for the PCOC, with no extra exam', ['Write the Transport Canada boating exam first', 'Wait a year for the card', 'Nothing: the standard is your card'], 'The Sail Canada standard lets candidates awarded Basic Cruising apply for a Pleasure Craft Operator Card without writing any additional exam (Standard).'),
  ]),
  ...lesson('licensing', [
    licenceHpQ,
    mc('You buy a licensed 9 m auxiliary on Saturday, and the licence is still in the seller’s name. Can you sail it on Sunday?', 'Yes, for up to 30 days, with the transfer documents aboard', ['No: you must wait for a new licence', 'Yes, with no papers aboard at all', 'Only if the seller is aboard'], 'A new owner may operate the boat for a limited period, up to 30 days, with the documents showing the transfer aboard while the licence is transferred (Small Vessel Regulations, s. 103).'),
    mc('A marine patrol stops you and you left the licence copy at home. Which requirement did you miss?', 'A copy of the licence must be aboard', ['The licence must be carried on your person', 'The licence must be kept at the marina', 'Nothing: only the bow number matters'], 'You may not operate a licensed craft unless a copy of the licence is on board (Small Vessel Regulations, s. 101).'),
  ]),
  ...lesson('acts', [
    mt('Match each question to the law or regulation that answers it.', [
      ['How many flares must my boat carry?', 'Small Vessel Regulations'],
      ['Who gives way when two boats meet?', 'Collision Regulations'],
      ['Is there a 10 km/h limit near this shore?', 'Vessel Operation Restriction Regulations'],
      ['Can an officer ticket me on the spot?', 'Contraventions Act'],
    ], 'Equipment is in the Small Vessel Regulations, right of way in the Collision Regulations, local speed limits and no-motor zones in the Vessel Operation Restriction Regulations, and tickets and fines in the Contraventions Act.', 'scn-safety:regs-match'),
    mc('You are cruising and find a boat’s crew in the water in distress. Which act includes the duty to help?', 'The Canada Shipping Act, 2001', ['The Contraventions Act', 'The Vessel Operation Restriction Regulations', 'The Competency of Operators of Pleasure Craft Regulations'], 'The Canada Shipping Act, 2001 is the main federal law for shipping and boating, and includes the duty to help people in danger.'),
    mc('At a lake you see a sign: “Maximum engine power 10 hp”. Which regulations make that rule?', 'The Vessel Operation Restriction Regulations', ['The Collision Regulations', 'The Small Vessel Regulations', 'The Competency of Operators of Pleasure Craft Regulations'], 'The Vessel Operation Restriction Regulations set speed limits, prohibited vessel types and engine power limits on particular waters.'),
  ]),
  ...lesson('speed', [
    mc('You approach a marina full of moored boats at just under planing speed, bow up. What do you do?', 'Slow right down, well before the marina', ['Stay just below planing: the wake is small', 'Speed up onto the plane to flatten the wake', 'Slow down only once you are inside the marina'], 'A boat pushing along just below planing speed can throw a bigger wake than one on the plane, and you are responsible for any damage your wake does. Slow right down, early (Course slides, Section IV Part B).'),
  ]),
]

export const SCENARIOS_SAFETY: Record<string, BankItem[]> = { gear: GEAR, cold: COLD, hazards: HAZARDS, distress: DISTRESS, regs: REGS }

