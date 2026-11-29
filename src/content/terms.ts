/**
 * Terminology and “first action” data for the lessons’ Legend lists, the flashcard decks and the glossary question banks.
 * Lessons render these arrays and the flashcards read them, so each wording lives in exactly one place.
 */
import { FLARE_SPECS } from '../visuals/SafetyKit'

export const DIRS: [string, string][] = [
  ['Ahead', 'The area in front of the boat, in the water beyond the bow.'],
  ['Astern', 'The area behind the boat, in the water beyond the stern.'],
  ['Abeam', 'Out to the side in the water, at right angles to the boat.'],
  ['Forward', 'Towards the bow (the front), on board.'],
  ['Amidships', 'On board, roughly in the middle of the boat: about where the mast and shrouds are.'],
  ['Aft', 'Towards the stern (the back), on board.'],
]

export const SAIL_TERMS: [string, string][] = [
  ['Port', 'The left side of the boat as you face the bow. At night it shows a red sidelight.'],
  ['Starboard', 'The right side of the boat as you face the bow. At night it shows a green sidelight.'],
  ['Windward', 'Towards the direction the wind is blowing from; also called upwind or to weather. On board, the side nearest the wind.'],
  ['Leeward', 'Away from the direction the wind is blowing from; also called downwind or lee. On board, the side away from the wind.'],
  ['Tacking', 'Turning the bow through the wind to change from one tack to the other.'],
  ['Gybing', 'Turning the stern through the wind to change tacks.'],
  ['Close-hauled', 'Headed up as close to the wind as the boat will go while still making way (from the edge of the no-go zone to about 50° off it), sails pulled in tight.'],
  ['Port tack', 'Sailing with the wind coming over the port side (boom out to starboard).'],
  ['Starboard tack', 'Sailing with the wind coming over the starboard side (boom out to port).'],
  ['Leeway', 'The sideways drift of a boat to leeward, caused by the wind pushing on its sails and hull. The slower it moves through the water, the more it drifts.'],
  ['Heading', 'The direction the bow is pointing: the course you mean to steer.'],
  ['Course over ground', 'The track the boat actually makes over the bottom. With leeway it slides off downwind of where the bow points.'],
  ['Lee of shore', 'Sheltered water just downwind of land, protected from big waves (the land is then a weather shore). The wind may be lighter, but can bend round or over the land.'],
  ['Wash', 'The waves a moving boat sends out to the sides.'],
  ['Wake', 'The track of disturbed water left behind a moving boat.'],
  ['Underway', 'Free to move: the vessel is afloat and clear of its anchor, of any line made fast to the shore, and of the bottom.'],
  ['No way', 'Stopped: the boat has no speed through the water.'],
  ['In irons', 'Stopped head to wind in the no-go zone, where the sails can’t drive the boat, with no steerage.'],
  ['Beating', 'Sailing towards the wind in a zigzag of tacks.'],
  ['Sailing by the lee', 'Running with the wind coming over the same side the boom is on, risking an accidental gybe.'],
  ['Running', 'Sailing with the wind from behind.'],
  ['Wing on wing', 'On a run, the jib (foresail) set out on the opposite side from the mainsail.'],
  ['Luffing', 'A sail flapping along its front edge because it isn’t trimmed in enough, or the boat is too close to the wind.'],
  ['Heading up', 'Turning the bow towards the direction the wind is coming from.'],
  ['Bearing away', 'Turning the bow away from the direction the wind is coming from.'],
  ['Points of sail', 'The five named directions a boat can sail relative to the wind, the same on each tack: close-hauled, close reach, beam reach, broad reach and run.'],
  ['Reaching', 'Sailing with the wind roughly across the boat, between close-hauled and a run: a close, beam or broad reach.'],
  ['On a tack', 'Sailing with the wind on one side or the other; every sailing boat is on either port or starboard tack.'],
]

/** Where each SAIL_TERMS entry is taught in the sailing section; everything else is in 'circle'. Wind terms follow Section I Part D. */
export const SAIL_LESSON: Record<string, string> = {
  Port: 'directions',
  Starboard: 'directions',
  Tacking: 'tacking',
  Gybing: 'gybing',
  Windward: 'wind',
  Leeward: 'wind',
  Leeway: 'wind',
  Heading: 'wind',
  'Course over ground': 'wind',
  'Lee of shore': 'wind',
  'Heading up': 'wind',
  'Bearing away': 'wind',
  Wash: 'tacking',
  Wake: 'tacking',
  Underway: 'tacking',
  'No way': 'tacking',
  Luffing: 'tacking',
}

/** Other names the typed glossary question accepts for a SAIL_TERMS entry (the deck and everyday sailors use all of these). */
export const SAIL_ALIASES: Record<string, string[]> = {
  Windward: ['upwind', 'to weather', 'weather side'],
  Leeward: ['downwind', 'lee', 'lee side'],
  'Heading up': ['head up', 'luff up', 'luffing up'],
  'Bearing away': ['bear away', 'bearing off', 'bear off'],
  'Lee of shore': ['in the lee of shore', 'in the lee of the shore', 'lee of the shore', 'in the lee of the land', 'in the lee'],
  'Wing on wing': ['wing and wing', 'goosewinged', 'goose winged', 'goosewinging', 'wing-on-wing'],
  'Points of sail': ['the points of sail', 'five points of sail', 'point of sail'],
  'Course over ground': ['COG', 'ground track', 'track over the ground'],
}

/** sectionsA lesson “pfd” */
/** Putting on a PFD in the water (afloat item 1a). One list for gear/pfd and the quiz items that order it (#273). */
export const PFD_IN_WATER: { short: string; long: string }[] = [
  { short: 'Hug it to your chest and get your breathing under control', long: 'Grab it and hug it to your chest so it floats you, and get your breathing under control first.' },
  { short: 'Spread it open in front of you, inside facing you, collar up', long: 'Spread it open in front of you, inside facing you and the collar up by your chin.' },
  { short: 'Put your arms through the armholes', long: 'Put one arm through its armhole, then the other (or lean back into it).' },
  { short: 'Fasten the zips and buckles and tighten the straps', long: 'Fasten every zip and buckle and tighten the straps; get help from a crewmate if your fingers are numb.' },
  { short: 'Adopt the HELP position and wait for pickup', long: 'Then stay still in the HELP position, or huddle with the others, and wait for pickup.' },
]

/** Using a heaving line (afloat item 1b). Taught in undersail/prelims; gear/pfd and the COB lesson link to it (#273). */
export const HEAVING_LINE: string[] = [
  'Coil or flake the line so it runs free; many people split it into two coils, one to throw and one to pay out.',
  'Keep hold of the bitter end, or stand on it, so you don’t throw the whole line away.',
  'Shout to get the person’s attention.',
  'Throw past them and upwind (or up-current), so the line drifts down onto them.',
  'Once they have it, pull them in steadily, hand over hand.',
]

export const PFD_CARE: [string, string][] = [
        ['Fit', 'Snug when fastened. Lift it by the shoulders: it shouldn’t ride up past your ears or chin.'],
        ['Inspect', 'Look for rips, tears, broken zips or buckles, and waterlogged or hardened foam. Inflatables: check the cylinder and indicator.'],
        ['Straps and fastenings', 'Keep straps, buckles and zips clean and working. Tug each strap to check it’s firmly attached and shows no wear.'],
        ['Clean and dry', 'Wash with mild soap and running water (never dry-clean it), rinse in fresh water, and air-dry it in the open, away from direct heat.'],
        ['Store', 'Somewhere dry, well ventilated and easy to reach, not buried at the bottom of a locker.'],
        ['Don’t', 'Use it as a fender, cushion or kneeling pad; dry-clean it; or leave it baking in the sun.'],
        ['Replace', 'Anything damaged, altered or that no longer floats you properly.'],
]

/** sectionsA lesson “tc”: the Transport Canada required items (6–9 m list, with the 9–12 m differences) */
export const REQUIRED_GEAR: [string, string][] = [
        ['PFD or lifejacket', 'One approved and of the right size for each person aboard. A ripped or badly worn one no longer counts as approved.'],
        ['Buoyant heaving line', 'At least 15 m long, to throw to someone in the water. 6–9 m: this or a lifebuoy; 9–12 m: both.'],
        ['Lifebuoy', 'A life ring attached to a 15 m buoyant line. 6–9 m: this or a heaving line; 9–12 m: both.'],
        ['Reboarding device', 'A ladder or similar, needed when the freeboard (the climb from the water to the deck) is over 0.5 m.'],
        ['Manual propelling device', 'A paddle or oars. A 6–9 m boat can carry one instead of the anchor; a 9–12 m boat can’t.'],
        ['Anchor and rode', 'At least 15 m of rode (6–9 m, or a paddle instead) or 30 m (9–12 m), of rope, chain or cable in any combination.'],
        ['Bailer or manual bilge pump', 'To get water out without power. Not needed if the boat can’t hold enough water to capsize, or its watertight compartments are sealed and not readily accessible.'],
        ['Watertight flashlight', 'If the electrics fail, it may be your only way to signal for help.'],
        ['Flares', 'Six (6–9 m) or twelve (9–12 m) of Type A, B, C or D, no more than 2 (6–9 m) or 6 (9–12 m) of them smoke, within 4 years of manufacture.'],
        ['Sound-signalling device', 'A horn or whistle, to signal in fog, give manoeuvring signals and call for help.'],
        ['Navigation lights', 'Required on a 6–9 m boat if it’s out between sunset and sunrise or in poor visibility; always on a 9–12 m boat.'],
        ['Magnetic compass', 'Not needed on a boat of 8 m or less operating within sight of navigation marks (the handout says navigation lights).'],
        ['Radar reflector', 'Not needed if the boat is too small or far from radar navigation for one to be practical, or it sails in light traffic, by day and in good conditions.'],
        ['5BC or 10BC extinguisher', 'One if the boat has a motor, another if it has a fuel-burning stove, heater or fridge: 5BC for 6–9 m, 10BC for 9–12 m.'],
]

/** sectionsB lesson “shock” */
export const COLD_SHOCK: [string, string][] = [
        ['Signs of cold-water shock', 'Gasping, rapid breathing (hyperventilation), muscle spasms, raised heart rate and blood pressure, confusion, disorientation, and possibly loss of consciousness.'],
        ['Why it’s deadly', 'An involuntary gasp underwater means inhaling water, and the strain on the heart can trigger cardiac arrest. Many cold-water deaths happen in the first two stages (cold shock and cold incapacitation), long before hypothermia has time to set in.'],
        ['Cold incapacitation', 'The muscles and nerves in the arms and legs cool until they stop working properly. Within about 10 minutes you may be unable to grip, swim or climb (swim failure).'],
]

/** sectionsB lesson “shock”: surviving in cold water (Section III Part A slides 13–20) */
export const COLD_SURVIVAL: [string, string][] = [
        ['Survival time', 'Water draws heat away far faster than air at the same temperature. How long you last depends on clothing, activity, body mass, body fat, age and health, injury, and the will to live.'],
        ['Control your breathing', 'The first shock makes you over-breathe. You can inhale water, and the low carbon dioxide in your blood can make you faint and then drown. It passes in about a minute: don’t panic.'],
        ['HELP in detail', 'Elbows tight to your sides with your arms crossed in front, thighs together, knees bent, lower legs crossed, and your head out of the water.'],
        ['Keep clothes, hat and shoes on', 'They insulate, and air trapped inside them adds some flotation. Do your PFD up snugly.'],
        ['Get out, even partly', 'Climb onto anything floating, even if only part of you gets out of the water, and do it early, before you lose the strength.'],
        ['No PFD: tread water', 'The course answer. It keeps your head out, but you cool about 35% faster than holding still in a PFD. (Current advice: hold onto anything that floats, or float still on your back.)'],
        ['Drownproofing', 'Floating face down and lifting your head every 10–15 seconds to breathe. Don’t use it in cold water: with your head in the water you lose heat fast, an express route to hypothermia.'],
]

/** sectionsB lesson “hypothermia” (handout key; deck-only points from Section III Part A slides 7–12) */
export const HYPOTHERMIA: [string, string][] = [
        ['Mild', 'Shivering, numb hands and feet, clumsiness, pale cold skin. Your Section III slides add an intense feeling of cold, impaired judgement, fatigue, weakness and loss of coordination.'],
        ['Moderate to severe', 'Shivering slows or stops, stiffness, confusion and slurred speech, apathy, exhaustion and drowsiness, weak slow pulse and breathing, unconsciousness. They may appear dead (little or no breathing, dilated pupils, cold waxy skin): start care anyway.'],
        ['Main areas of heat loss', 'The groin, and the armpits and sides of the chest (the handout’s exam answer). Your Section III slides also list the head, so wear a hat and keep your head out of the water.'],
        ['Afterdrop', 'The core temperature keeps falling after rescue as cold blood from the skin and limbs returns to the core. Rubbing the skin or warming the limbs makes it worse.'],
]

/** sectionsB lesson “co” */
export const CO_POISONING: [string, string][] = [
        ['Signs and symptoms', 'Headache, dizziness, nausea, fatigue, irritated eyes, confusion, then collapse. It is easily mistaken for seasickness.'],
        ['Where it comes from', 'Incomplete combustion of fuel: cooking, heating, or an engine or generator left running, especially in an enclosed space. CO is also flammable.'],
        ['Prevention', 'Fit and test a marine CO alarm. Ventilate any enclosed space with a fuel-burning engine or appliance, and use only engines and appliances certified or designed for marine use. Maintain exhaust systems. Don’t let exhaust blow back into the cockpit (the “station wagon effect” when motoring), and keep away from the transom and other boats’ exhausts while engines or generators run.'],
        ['Treatment', 'Get the person into fresh air, shut off the source, give oxygen if available, call for medical help, and start CPR if they aren’t breathing.'],
]

/** sectionsB lesson “fire” */
export const FIRE_SOURCES: [string, string][] = [
        ['Gasoline vapour', 'Heavier than air: it sinks into the bilge and waits for a spark.'],
        ['Propane', 'Also heavier than air. Leaks collect low in the boat, in the bilge, which is why a propane locker drains overboard.'],
        ['Galley stoves', 'Open flames, hot fat, and flare-ups when lighting alcohol stoves.'],
        ['Electrical faults', 'Chafed wiring, loose connections and overloaded circuits.'],
        ['Hydrogen', 'Given off by charging batteries. Often overlooked.'],
        ['Methane', 'Given off by the head (toilet) and holding tank. Often overlooked.'],
        // Section III Part A slide 33 lists “gasoline or diesel”; diesel is kept as the course answer pending the instructor (#166 item 7).
        ['Diesel', 'Your Section III slides list gasoline or diesel fuel as an explosion hazard. Diesel vapour is far less volatile than gasoline (Transport Canada’s guidance focuses on gasoline), but leaking or spilled diesel still burns.'],
]

/** sectionsB lesson “fire”: the four explosion hazards (Section III Part A slide 33) */
export const EXPLOSION_HAZARDS: [string, string][] = [
        ['Hydrogen', 'from charging batteries'],
        ['Methane', 'from the holding tank'],
        ['Propane', 'in the bilge'],
        ['Gasoline or diesel', 'fuel and its vapour'],
]

/** sectionsB lesson “refuel”: the 13-step refuelling procedure, in the order of the Section III Part A slides (35–37) */
export const REFUEL_STEPS: [string, string][] = [
        ['Refuelling step 1', 'Moor the boat securely, so it can’t move and spill fuel.'],
        ['Refuelling step 2', 'Shut off all engines.'],
        ['Refuelling step 3', 'Have all passengers go ashore.'],
        ['Refuelling step 4', 'Put out all open flames (stoves, heaters, pilot lights).'],
        ['Refuelling step 5', 'No smoking while refuelling.'],
        ['Refuelling step 6', 'Turn off electrical switches and the battery switches, and don’t use electrical devices.'],
        ['Refuelling step 7', 'Close all windows, ports, hatches and cabin doors, so vapour can’t get below.'],
        ['Refuelling step 8', 'Take portable tanks off the boat and fill them on the dock.'],
        ['Refuelling step 9', 'Keep the nozzle grounded against the fill pipe (to prevent a static spark).'],
        ['Refuelling step 10', 'Know your tank’s capacity and don’t overfill it: you have a duty to keep fuel out of the hull and the water.'],
        ['Refuelling step 11', 'Wipe up any spill, and dispose of the rag or towel properly.'],
        ['Refuelling step 12', 'Run the engine compartment blower for at least 4 minutes, immediately before starting a gasoline engine.'],
        ['Refuelling step 13', 'Check the air coming out of the blower vent for vapour or a fuel smell before you start the engine.'],
]

/** sectionsB lesson “compass”: the two diving flags (Section III Part A slides 25–29) */
export const DIVE_FLAGS: [string, string][] = [
        ['Red flag with a white diagonal stripe', 'A diver is in the water. In North America it’s used on dive boats and on the floats or buoys marking a dive area.'],
        ['Code flag A (Alpha), blue and white', '“I have a diver down; keep well clear at slow speed.” The Collision Regulations require a rigid replica, at least 1 m high, on a vessel engaged in diving operations.'],
        ['Seeing either flag', 'Slow down and give a wide berth: the divers may be well away from the flag.'],
]

/** sectionsB lesson “rules”: rules for keeping safe (Section III Part A slides 21–24) */
export const SAFE_RULES: [string, string][] = [
        ['No alcohol or drugs', 'You’re driving the boat, and the same impaired-driving rules apply.'],
        ['Stay with the boat', 'Every year people drown trying to swim ashore, while those who stay with the boat are rescued.'],
        ['Watch the weather', 'Check it before you head out and keep watching it: it can change fast and hit hard if you aren’t prepared.'],
        ['Be prepared', 'Leave a float plan with a responsible person and run a pre-departure checklist.'],
        // 86 % is the slides’ (2014) figure; kept as the course number pending the instructor (#166 item 6).
        ['Wear your PFD', 'An approved PFD or lifejacket of the right size, worn and done up: it’s no use if it isn’t worn or comes off in the water. Your slides’ figure: in 86% of boating drownings the victim wasn’t wearing one.'],
        ['Balance the load', 'Keep heavy items, and passengers, low and near the centre of the boat.'],
        ['Know your distress signals', 'Know how to use them before you need them: read the maker’s instructions.'],
        ['Never fend off with arms or legs', 'Even in a small boat the forces can cause severe injury. Keep hands and feet inside the boat when casting off or coming alongside a dock or another boat.'],
]

/**
 * sectionsB lesson “flares”. Heights and burn times come from FLARE_SPECS (Section III Part B slides 17–20), the same
 * data the flare figure draws, so the legend, the flashcards and the figure can't drift apart. The single-star Type B
 * rule is the 2014 deck's, kept pending the instructor (#166 item 7).
 */
export const FLARE_TYPES: [string, string][] = FLARE_SPECS.map(f => [
        `Type ${f.type}`,
        `${f.name} flare. ${f.heightM ? `Reaches ${f.height} and burns ${f.burn}` : `Used at the surface; lasts ${f.burn}`}. ${f.note}`,
])

/** sectionsB lesson “local”: hazards to plan around (Section III Part B slides 6–13). Also the source for the deck quiz's “name five hazards”. */
export const LOCAL_HAZARDS: [string, string][] = [
        ['Overhead obstacles and bridges', 'Check the chart’s clearance against your mast height, antennas included. Hitting an overhead hazard can kill or wreck the boat.'],
        ['Overhead power lines', 'Electrocution: current can arc to a mast that isn’t even touching the line.'],
        ['Underwater cables', 'Marked on the chart. Don’t anchor over them.'],
        ['Shoals and shoaling waves', 'Waves get bigger and steeper, quickly, where the bottom comes up.'],
        ['Tides and currents', 'Find out the local times and directions from tide tables and current atlases.'],
        ['Sudden winds, such as outflow winds', 'Cold air pouring off the land, down valleys and inlets, can arrive suddenly and hard.'],
        ['Swimming areas', 'Keep clear: even a canoe can injure a swimmer.'],
        ['Being too close to shore', 'Rocks, shallows, swimmers and overhead hazards, with little room to get out of trouble.'],
        ['Low-head dams', 'A small dam or weir with a powerful current recirculating below it that can trap a boat or a swimmer. Ask locals where they are.'],
        ['Rapids and white water', 'Fast, broken water over rocks. Ask locals where they are if the area isn’t charted.'],
]

export const RULE_TERMS: [string, string][] = [
  ['Rule 5: Lookout', 'Keep a proper lookout at all times, by sight and hearing and every other available means.'],
  ['Rule 6: Safe speed', 'Always go at a speed that lets you take proper action to avoid a collision and stop in time.'],
  ['Rule 7: Risk of collision', 'If an approaching vessel’s compass bearing doesn’t change appreciably, risk of collision exists. It can exist even when the bearing is changing, especially with a large vessel, a tow, or at close range.'],
  ['Rule 8: Action to avoid collision', 'Action should be positive, made in plenty of time, and large enough to be readily apparent to the other vessel: early, substantial and obvious.'],
  ['Rule 9: Narrow channels', 'Keep as near to the starboard side of the channel as is safe. Vessels under 20 m and sailing vessels must not impede a vessel that can only navigate safely within the channel.'],
  ['Rule 10: Traffic separation schemes', 'Go with the flow in the correct lane, avoid crossing lanes but cross as nearly as possible at right angles if you must, and (if under 20 m or under sail) don’t impede power-driven vessels following the lane.'],
]

export const ACTS: [string, string][] = [
  ['Canada Shipping Act, 2001', 'The main federal law for shipping and boating, under which most boating regulations are made. Includes the duty to help people in danger.'],
  ['Small Vessel Regulations', 'Safety equipment, construction standards, capacity plates, licensing and safe operation of small boats.'],
  ['Collision Regulations', 'The rules of the road: lights, sound signals, and who gives way.'],
  ['Vessel Operation Restriction Regulations', 'Local restrictions on specific waters, such as speed limits, no-motor zones and rules on towing, including 10 km/h within 30 m of shore in many provinces. They replaced the Boating Restriction Regulations in 2008.'],
  ['Competency of Operators of Pleasure Craft Regulations', 'Proof of competency (such as the PCOC) and age and horsepower limits for operators.'],
  ['Contraventions Act', 'Lets officers issue tickets with fines for many regulatory offences instead of going to court.'],
  ['Criminal Code of Canada', 'Serious offences such as impaired or dangerous operation, and failing to stop and help at an accident.'],
]

export const VESSEL_TERMS: [string, string][] = [
  ['Pleasure craft', 'A boat used for recreation or pleasure, not for commercial purposes.'],
  ['Power-driven vessel', 'Any vessel propelled by machinery, including a sailboat with its engine running.'],
  ['Sailing vessel', 'A vessel under sail, provided any machinery is not being used.'],
  ['Recommended gross load capacity', 'The maximum combined weight of people, engine, fuel and gear the boat should carry.'],
  ['Capacity plate', 'A label on boats up to 6 m designed for a motor, showing the recommended maximum load, number of people and engine power.'],
  ['Compliance notice', 'A builder’s label stating that the boat met Canadian construction standards when built.'],
  ['Recommended safe limit of engine power', 'The largest engine the boat is designed to carry safely.'],
  // Section IV Part A slides 14–17 (#198): the deck's name for the label on boats that don't carry a capacity plate
  ['Conformity label', 'The Section IV Part A slides’ name for the label certifying that a new or imported boat able to take an engine was built to Canadian construction standards (TP 1332), where no capacity label is required.'],
  ['Manufacturer’s identification code (MIC)', 'The code Transport Canada assigns to a boat builder or importer, shown on the boat’s label and built into its hull serial number.'],
]

/**
 * sectionsC lesson “registration” (Section IV Part A deck slides 6–12, #196). The deck's 15-gross-ton line is the
 * course answer; today registration is optional for a pleasure craft of any tonnage (Canada Shipping Act, 2001 s. 46–47, #194).
 */
export const REG_TERMS: [string, string][] = [
  ['Pleasure craft licence', 'The document Transport Canada issues for a pleasure craft with engines of 10 hp (7.5 kW) or more. Its number goes on both sides of the bow.'],
  ['Registration', 'Entry in the Canadian Register of Vessels: a title document that proves ownership, a different process from licensing. The Section IV Part A slides require it at 15 gross tons or more.'],
  ['Gross tonnage', 'A measure of a vessel’s total enclosed volume, not its weight. The Section IV Part A slides put the line between a licence and registration at 15.'],
  ['Official number', 'The number the Canadian Register of Vessels gives a vessel, marked on it with the vessel’s name.'],
  ['Tender', 'A dinghy that goes with a larger boat. With its own engine of 10 hp or more, it needs a licence of its own.'],
]

/** sectionsC lesson “speed” (Section IV Part B slide 10, #197). Figures pinned by speedRule.test.ts against src/visuals/speedRule.ts. */
export const SPEED_TERMS: [string, string][] = [
  ['Shoreline speed limit', '10 km/h within 30 m of shore for power-driven and electric boats: in all waters of Ontario, Manitoba, Saskatchewan and Alberta, rivers and lakes in British Columbia and Nova Scotia, and other listed waters.'],
  ['Exceptions to the shoreline limit', 'Towing a water-skier on a course straight out from shore; rivers under 100 m wide, canals and buoyed channels; and waters with another posted speed limit.'],
  ['Prohibited vessel types', 'Waters where some kinds of boat are banned outright, such as no motorboats or no power-driven vessels at all.'],
  ['Engine power limits', 'Waters where engines over a set power (in kW or hp) are not allowed.'],
  ['Your wake', 'The waves your boat makes. You are responsible for any damage or injury they cause; slow down early near docks, swimmers, paddlers, anchored boats and shorelines.'],
]

/** sectionsC lesson “arcs” */
export const LIGHT_TERMS: [string, string][] = [
        ['Sidelights', 'Red to port, green to starboard. Each covers 112.5°, from dead ahead to 22.5° abaft the beam.'],
        ['Sternlight', 'White, 135°, shining aft.'],
        ['Masthead light', 'White, 225°, shining forward. Only for power-driven vessels (including a sailboat motoring). Under 12 m, a power-driven vessel may show an all-round white light instead of the masthead light and sternlight.'],
        // Rule 25(b); course deck slides 35–36
        ['Tricolour', 'Red, green and white sectors in one lantern at the top of the mast, with the same arcs as the sidelights and sternlight. A sailing vessel under 20 m may show it instead of the hull sidelights and sternlight, never as well as them, and never with a masthead light. Under sail only: turn it off when the engine goes in gear.'],
        // Rule 25(c); course deck slide 34. Slide 36 says these may stay on under power; the regulation says sailing only (#166).
        ['All-round red over green', 'Two all-round (360°) lights at or near the masthead, red above green. Optional for a sailing vessel, in addition to its sidelights and sternlight; never with the tricolour. Sailing vessels only, so they go off under power.'],
        ['Anchor light', 'White, all-round (360°), where it can best be seen.'],
        // Rule 25(d). Course deck slides 28–29 word this as “a white light visible all round” (#166).
        ['Unpowered boat under 6 m', 'Canoes, kayaks, rowboats and rowing shells (the Section III Part B slides say under 6 m), and sailboats under 7 m. They show the sailing lights if practicable; if not, a flashlight or lantern showing white light, ready in time to prevent a collision (the Section III Part B slides: a white light that shines all round).'],
]

/** sectionsC lesson “reading” */
export const READING_LIGHTS: [string, string][] = [
        ['Red and green together', 'It’s pointing straight at you.'],
        ['Green only', 'You’re on its starboard side. It’s crossing from your left to your right.'],
        ['Red only', 'You’re on its port side. It’s crossing from your right to your left.'],
        ['White above the coloured light', 'It’s power-driven.'],
        ['Single white light', 'You’re astern of it, or it’s at anchor.'],
]

/** sectionsC lesson “giveway” */
export const GIVE_WAY: [string, string][] = [
        ['Sail, opposite tacks (Rule 12)', 'Port tack keeps clear of starboard tack.'],
        ['Sail, same tack (Rule 12)', 'Windward boat keeps clear of leeward boat.'],
        ['Overtaking (Rule 13)', 'The overtaking vessel keeps clear, whatever kind of vessel it is. You’re overtaking if you approach from more than 22.5° abaft the other’s beam.'],
        ['Head-on, power (Rule 14)', 'Both alter course to starboard and pass port to port. There is no stand-on vessel.'],
        ['Crossing, power (Rule 15)', 'The vessel that has the other on its own starboard side keeps clear.'],
        ['Give-way vessel (Rule 16)', 'Take early and substantial action to keep well clear.'],
        ['Stand-on vessel (Rule 17)', 'Keep your course and speed. You may act once it’s clear the give-way vessel isn’t taking proper action, and you must act if collision can’t be avoided by its action alone. A power-driven stand-on vessel acting under Rule 17(a)(ii) in a crossing situation with another power-driven vessel should, if it can, avoid turning to port for one on its port side (Collision Regulations, Rule 17(c)).'],
        ['Pecking order (Rule 18)', 'Power gives way to sail. Both give way to vessels engaged in fishing (with gear that restricts their manoeuvrability, not trolling lines), vessels restricted in their ability to manoeuvre, and vessels not under command. Both should also avoid impeding a vessel constrained by its draft. Rules 9, 10 and 13 (channels, traffic lanes and overtaking) come first.'],
]

/** sectionsC lesson “wind” */
export const WIND_WORDS: [string, string][] = [
        ['Light winds', 'Under 12 knots.'],
        ['Moderate winds', '12 to 19 knots.'],
        ['Strong winds', '20 to 33 knots (Environment Canada).'],
        ['Strong wind warning', '22 to 33 knots: the handout’s answer key, so write this on the exam. Environment Canada’s current definition is 20 to 33 knots. Only issued for certain areas and seasons (on the Great Lakes, 1 May to 30 November).'],
        ['Gale warning', '34 to 47 knots.'],
        ['Storm warning', '48 to 63 knots.'],
        ['Hurricane force wind warning', '64 knots and over.'],
        ['Small craft warning', 'The old name, used in the 2014 course slides, for what Environment Canada now calls a strong wind warning; the slides give it as winds expected to exceed 20 knots.'],
        ['Note', 'Warning speeds exclude gusts.'],
]

/** One row of the local-hazards table (standard item 25: how it's identified, the normal warning time, what to do). */
export interface WeatherHazard {
  hazard: string
  /** how you identify it */
  signs: string
  /** the normal warning time, as the course deck gives it where it gives one */
  warning: string
  /** what to do to reduce or avoid it */
  action: string
}

/**
 * sectionsC lesson “local”. Section V deck slides 12–15 (paraphrased): deteriorating weather 6–24 h, thunderstorm
 * 15–30 min, gust = seconds vs squall = minutes, sails down as a thunderstorm approaches. The handout's six
 * thunderstorm hazards stay in the thunderstorm row. Lightning follows current ECCC safety advice, not slide 15 (#218).
 */
export const WEATHER_HAZARDS: WeatherHazard[] = [
  {
    hazard: 'Deteriorating weather',
    signs: 'A thin, see-through veil of high, wispy cirrus, then a halo round the sun or moon, then lower, thicker cloud. The wind backs (anticlockwise, west through south to east) and the barometer falls.',
    warning: '6 to 24 hours',
    action: 'Watch how fast it is changing and plan to be in harbour before it arrives; it may stay just grey and unsettled, or bring heavy rain and strong south or east winds. A veering (clockwise) wind usually means the weather is improving.',
  },
  {
    hazard: 'Thunderstorms',
    signs: 'Towering cumulonimbus with a dark, flat base and an anvil top, usually building to the west as one cloud or a wall of cloud. A big wind shift, often a calm, then a fast-approaching line of dark water. Heavy static on AM radio; thunder and lightning. Brings violent gusty winds, line squalls, lightning, heavy rain or hail, poor visibility and waterspouts.',
    warning: '15 to 30 minutes',
    action: 'Get all sail down quickly and motor; PFDs on, loose gear secured, hatches shut. Head for shelter, or open water clear of a lee shore. No place on an open boat is safe from lightning: get in before the storm arrives, and if caught, keep low and away from the mast and shrouds.',
  },
  {
    hazard: 'Squall lines and gust fronts',
    signs: 'A dark roll or shelf cloud along the front of the storm, and a line of whitecaps racing across the water towards you.',
    warning: 'Minutes',
    action: 'Sails down now. If there is no time, ease the sheets right out (or round up into the wind) as it hits. A squall lasts minutes, and the wind shifts sharply.',
  },
  {
    hazard: 'Gusts and squalls',
    signs: 'Dark patches (cat’s paws) moving across the water from upwind. Both are temporary increases in wind speed: a gust lasts a few seconds, a squall a few minutes.',
    warning: 'Seconds',
    action: 'In a gust, ease the mainsheet or feather up into the wind until it passes. If gusts keep overpowering the boat, reef.',
  },
  {
    hazard: 'Waterspouts',
    signs: 'A funnel of spinning cloud and spray reaching from the cloud base down to the water: like a tornado, though usually less violent.',
    warning: 'Minutes',
    action: 'Avoid it: steer away at right angles to its track. Environment Canada issues waterspout watches and warnings for the Great Lakes.',
  },
  {
    hazard: 'Fog',
    signs: 'Warm, moist air over cold water, or a calm, clear night cooling the land. Visibility closes in.',
    warning: 'Can form quickly',
    action: 'Slow down, post a lookout, nav lights and sound signals on, fix your position (see the fog lesson).',
  },
  {
    hazard: 'Sea and lake breezes',
    signs: 'Onshore winds that build on sunny afternoons and die at evening.',
    warning: 'Builds through the day',
    action: 'Expect more wind in the afternoon than the morning; plan to be in, or reefed, before it peaks.',
  },
  {
    hazard: 'Funnelling',
    signs: 'Wind speeding up between hills, islands and buildings, with sudden shifts close to high shores.',
    warning: 'Little',
    action: 'Reef before you sail into a gap, and give high shores a wide berth.',
  },
]

/** sectionsC lesson “fog” (Section V deck slides 17–19, #215) */
export const FOG_TERMS: [string, string][] = [
        ['Saturated air', 'Air holding as much water vapour as it can at its temperature. Warm air can hold more than cold air.'],
        ['Dew point', 'The temperature at which air becomes saturated: cool it to its dew point and the invisible vapour condenses into visible droplets.'],
        ['Fog', 'Countless tiny water droplets, condensed from the air, floating at the surface: a cloud at ground or water level.'],
        ['Radiation fog', 'Forms over land on clear, calm nights (late summer and fall): the ground radiates its heat away and chills the air just above it below its dew point. Wind prevents it; it burns off as the sun climbs, more slowly over cold water.'],
        ['Advection fog', 'Warm, moist air moving over a colder surface, usually cold water, is cooled below its dew point. Any season, day or night; it comes with wind and can persist for a long time.'],
        ['Steam fog', 'Very cold air over much warmer water: the water evaporates into the cold air and saturates it, and wisps rise like steam. Also called sea smoke.'],
]


/** sectionsD lesson “commands” */
export const COMMAND_WORDS: [string, string][] = [
        ['Ease', 'Let a sheet out.'],
        ['Harden', 'Pull a sheet in.'],
        ['Helm’s a-lee', 'The tiller is being pushed to leeward and the boat is turning into the wind now.'],
        ['Gybe-ho', 'The stern is crossing the wind and the boom is coming across. Heads down.'],
        ['Trim for …', 'Called by the helm after a tack or gybe, naming the new point of sail (“Trim for close-hauled”, “Trim for broad reach”): the crew set the sails for it until the telltales fly.'],
]

/** sectionsD lesson “symbols” */
export const CHART_MARKS: [string, string][] = [
        ['A plain number', 'A sounding: depth below chart datum.'],
        ['Underlined number', 'A drying height: how far something sticks up above chart datum.'],
        ['Number in brackets', 'Out of position: it refers to a spot nearby.'],
        ['Letters', 'The bottom: S sand, M mud, R rock, G gravel, Cy or Cl clay, Wd weed. Mixed bottoms combine them, like SM.'],
        ['Feathered arrow', 'Flood current (feathers = flood). Plain arrow: ebb. The number is its rate in knots.'],
        ['Shoal', 'An area of shallow water, a hazard to navigation. Look for blue tint, small soundings and often a dotted danger line round it.'],
        ['Crib', 'A timber frame filled with stone, used for old docks, booms and breakwaters. Many on the Ottawa River and in Ontario harbours are now broken down and submerged, where they can hole a hull. Charts mark them (often “Crib” or “Ruins”); give them a wide berth.'],
]

/** sectionsD lesson “symbols” */
export const LIGHT_CHARACTERS: [string, string][] = [
        ['F', 'Fixed: a steady light that doesn’t flash.'],
        ['Fl', 'Flashing: one flash, then a longer dark period. In every flashing light the total light is shorter than the total dark.'],
        ['Fl(3) or GpFl(3)', 'Group flashing: a group of 3 flashes, then a pause.'],
        ['Fl(2+1)', 'Composite group flashing: a group of 2 flashes, a pause, 1 flash, then the long dark. Used on junction (bifurcation) buoys.'],
        ['LFl, Mo(A)', 'Long flashing: one flash lasting 2 seconds or longer. Mo(A) is Morse code “A” (short-long), used on fairway buoys.'],
        ['Q (and VQ)', 'Quick flashing, 50 to 79 flashes a minute, usually 50 or 60. Very quick (VQ): 80 to 159, usually 100 or 120. Canadian charts may print QkFl.'],
        ['Q(3)', 'Group quick: a group of 3 quick flashes, then a pause. The east cardinal buoy’s light.'],
        ['IQ or Int Qk Fl', 'Interrupted quick: quick flashes broken by a regular long dark spell.'],
        ['Oc or Occ', 'Occulting: the light is on for longer than it is off. A steady light broken by short eclipses.'],
        ['Oc(2) or GpOcc(2)', 'Group occulting: two short eclipses close together, then a long spell of light.'],
        ['Oc(2+3)', 'Composite group occulting: a group of 2 eclipses, then a group of 3, then the long spell of light.'],
        ['Iso or E Int', 'Isophase: light and dark last exactly as long as each other.'],
        ['R, G, W, Y', 'Colour: red, green, white, yellow. No letter usually means white.'],
        ['4s', 'Period: one complete cycle of the pattern takes 4 seconds. “Fl G 4s” is one green flash every 4 seconds.'],
]

/* ---------- Anchor types (Section VII Part B, slides 5–9; #232) ---------- */

export type AnchorId = 'fluke' | 'plough' | 'claw' | 'kedge' | 'grapnel' | 'mushroom'
export type AnchorBottom = 'mud' | 'sand' | 'weed' | 'rock'
/** slide 9's table: yes, fair, or blank (–) */
export type Holding = 'yes' | 'fair' | 'no'

export interface AnchorType {
  id: AnchorId
  /** the card and flashcard name (stable: flashcard history ids hash it) */
  name: string
  /** one-line description, the flashcard back */
  desc: string
  /** strengths, weaknesses and typical use, for the lesson cards */
  good: string
  poor: string
  use: string
  /** slide 9's bottom-by-bottom holding; the grapnel is "mainly dinghy use" */
  bottoms: Record<AnchorBottom, Holding>
  /** typed-answer spellings: type and brand names */
  accept: string[]
  /** one of the deck's five types (the mushroom is the app's extra, for moorings) */
  deck: boolean
  /** how the Section IX deck (slide 5) sums it up, paraphrased; two cells differ from slide 9's table (#267) */
  sec9?: string
}

export const ANCHOR_TYPES: AnchorType[] = [
  {
    id: 'fluke',
    name: 'Fluke (Danforth)',
    desc: 'Light, with great holding in sand and mud. Can struggle to dig into weed or rock and may not reset when the wind shifts.',
    good: 'High holding for its weight; easy to lift and stows flat on deck. The pivoting flukes bury in sand, mud and clay.',
    poor: 'Poor in rock and weed, and picks up debris. Needs more scope than other types; may not reset if the boat swings round.',
    use: 'A lunch hook or second (kedging) anchor.',
    bottoms: { mud: 'yes', sand: 'yes', weed: 'no', rock: 'no' },
    accept: ['fluke', 'flukes', 'danforth', 'fortress', 'pivoting fluke', 'twin fluke', 'pivoting twin fluke', 'lightweight', 'lightweight anchor', 'fluke anchor', 'danforth anchor', 'fluke danforth', 'danforth fluke', 'hooker'],
    deck: true,
    sec9: 'A good lightweight anchor for soft bottoms (sand, mud and clay); not effective in weed or rock.',
  },
  {
    id: 'plough',
    name: 'Plough (CQR, Delta)',
    desc: 'Plough-shaped blade on a hinged or fixed shank. Good general-purpose holding in sand, mud and weed, and it buries deeper as the load builds.',
    good: 'Rights itself and ploughs in; holds under heavy loads in most bottoms. Stows on the bow roller.',
    poor: 'About twice the weight of a fluke anchor for the same holding. May be slow to set in thick weed, and poor on large rocks.',
    use: 'A primary (working) anchor for cruising boats.',
    bottoms: { mud: 'yes', sand: 'yes', weed: 'yes', rock: 'no' },
    accept: ['plough', 'plow', 'cqr', 'delta', 'spade', 'plough anchor', 'plow anchor', 'cqr anchor', 'delta anchor', 'plough cqr', 'plow cqr', 'cqr plough', 'cqr plow'],
    deck: true,
    sec9: 'A good all-round anchor, best in mud and clay and fairly good in weed, but not great in sand or rock.',
  },
  {
    id: 'claw',
    name: 'Claw (Bruce)',
    desc: 'Sets quickly in many bottoms including some rock and resets well; less holding for its weight in soft mud.',
    good: 'No moving parts. Sets quickly, holds at short scope, and resets when the wind or tide turns the boat.',
    poor: 'Can grab a loose rock and fail to set, and can drag under very high loads.',
    use: 'A primary anchor; good in crowded anchorages where you can’t let out much rode.',
    bottoms: { mud: 'yes', sand: 'yes', weed: 'yes', rock: 'fair' },
    accept: ['claw', 'bruce', 'tri point', 'tripoint', 'tri-point', 'claw anchor', 'bruce anchor', 'claw bruce', 'bruce claw'],
    deck: true,
    sec9: 'A good all-round anchor that does well in silt and may hold in rock, but not well in weed.',
  },
  {
    id: 'kedge',
    name: 'Kedge (Fisherman)',
    desc: 'The traditional anchor: small flukes at right angles to a stock. Heavy and awkward to stow, but it bites in weed and rock.',
    good: 'Grips weedy and rocky bottoms where burying anchors can’t dig in.',
    poor: 'Heavy and bulky for the holding it gives, and hard to stow; the upturned arm can foul the rode.',
    use: 'Weed or rock; a secondary anchor; warping (kedging) a boat from one berth to another, or hauling off when aground.',
    bottoms: { mud: 'no', sand: 'no', weed: 'yes', rock: 'yes' },
    accept: ['kedge', 'fisherman', 'fishermans', 'fisherman anchor', 'fishermans anchor', 'yachtsman', 'yachtsmans', 'yachtsman anchor', 'admiralty', 'admiralty anchor', 'kedge anchor', 'luke', 'kedge fisherman', 'fisherman kedge', 'traditional', 'traditional anchor', 'stock anchor'],
    deck: true,
    sec9: 'Good in rock and weed; carried as a secondary anchor.',
  },
  {
    id: 'grapnel',
    name: 'Grapnel',
    desc: 'Small folding anchor for dinghies and rocky bottoms.',
    good: 'Folds small; its tines hook into rock.',
    poor: 'Little holding in sand or mud; mainly for small boats.',
    use: 'Dinghies and small boats; a rocky bottom; a secondary anchor, and grappling for lost gear.',
    bottoms: { mud: 'no', sand: 'no', weed: 'no', rock: 'yes' },
    accept: ['grapnel', 'grapnell', 'grappling', 'grappling hook', 'grapple', 'folding grapnel', 'grapnel anchor', 'folding anchor', 'dinghy anchor'],
    deck: true,
    sec9: 'Good in rock, and handy for grappling for lost gear; carried as a secondary anchor.',
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    desc: 'For permanent moorings in soft mud, where it gradually buries itself.',
    good: 'Sinks deep into soft mud over time and holds a mooring for years.',
    poor: 'Useless as a boat’s working anchor: it needs time and soft mud to bury.',
    use: 'Permanent moorings.',
    bottoms: { mud: 'yes', sand: 'no', weed: 'no', rock: 'no' },
    accept: ['mushroom', 'mushroom anchor', 'mooring anchor'],
    deck: false,
  },
]
export const anchorType = (id: AnchorId) => ANCHOR_TYPES.find(a => a.id === id)!
/** name / description pairs for the Legend and the flashcards */
export const ANCHORS: [string, string][] = ANCHOR_TYPES.map(a => [a.name, a.desc])
export const BOTTOM_LABEL: Record<AnchorBottom, string> = { mud: 'Mud or clay', sand: 'Sand', weed: 'Weed', rock: 'Rock' }

/** The deck's four considerations (slide 11), with the wordings a student might type; then the extras (slide 12). */
export const ANCHORAGE_FOUR: { name: string; accept: string[] }[] = [
  { name: 'Water depth', accept: ['depth', 'water depth', 'depth of water', 'depth of the water', 'sufficient depth', 'sufficient water depth', 'enough depth', 'enough water', 'adequate depth', 'the depth', 'deep enough', 'depth at low tide', 'enough depth at low tide'] },
  { name: 'Bottom type', accept: ['bottom', 'bottom type', 'type of bottom', 'bottom types', 'the bottom', 'holding', 'holding ground', 'good holding', 'good holding ground', 'bottom composition', 'seabed', 'sea bed', 'nature of the bottom', 'bottom quality', 'bottom condition', 'bottom conditions'] },
  { name: 'Obstructions', accept: ['obstructions', 'obstruction', 'obstacles', 'obstacle', 'hazards', 'underwater hazards', 'underwater obstructions', 'rocks', 'wrecks', 'reefs', 'no obstructions', 'rocks and wrecks', 'cables', 'no cables'] },
  { name: 'Swing room', accept: ['swing room', 'swinging room', 'room to swing', 'swing radius', 'swing circle', 'space to swing', 'enough room to swing', 'room', 'swing', 'swinging circle', 'swing space', 'scope and swing room'] },
]
export const ANCHORAGE_EXTRAS: { name: string; accept: string[] }[] = [
  { name: 'Shelter from wind, waves and current', accept: ['shelter', 'protection', 'shelter from wind', 'shelter from the wind', 'protection from wind', 'protection from the wind', 'shelter from wind and waves', 'protection from wind and waves', 'protection from wind waves and current', 'protection from wind waves and currents', 'wind', 'wind direction', 'weather', 'exposure', 'current', 'currents'] },
  { name: 'Tide (water-level) range', accept: ['tide', 'tides', 'tide range', 'tidal range', 'range of tide', 'tide height', 'water level'] },
  { name: 'How other boats are anchored', accept: ['other boats', 'other boats anchored', 'how other boats are anchored', 'other vessels', 'boats already anchored', 'traffic'] },
]

/**
 * Scope ratios: the one place they live (#233). `course` is the Section VII Part B deck's figure (slide 10) and the
 * exam answer; `common` is the more conservative rule of thumb many sailors use, kept as a note. If the instructor
 * keys different figures (#240, item B1), change them here.
 */
export interface ScopeRule {
  id: 'lunch' | 'overnight' | 'rough'
  /** short label, e.g. for a button */
  label: string
  /** for a sentence: “anchoring for …” */
  phrase: string
  course: number
  common: number
}
export const SCOPE_RULES: ScopeRule[] = [
  { id: 'lunch', label: 'Lunch stop', phrase: 'a lunch stop', course: 3, common: 5 },
  { id: 'overnight', label: 'Overnight', phrase: 'an overnight stay', course: 5, common: 7 },
  { id: 'rough', label: 'High wind and waves', phrase: 'high wind and waves', course: 7, common: 10 },
]
export const scopeRule = (id: ScopeRule['id']) => SCOPE_RULES.find(r => r.id === id)!
/** “3:1” */
export const ratio = (r: number) => `${r}:1`
/** “lunch stop 3:1, overnight 5:1, high wind and waves 7:1” (or the conservative figures) */
export const scopeSummary = (which: 'course' | 'common' = 'course') => SCOPE_RULES.map(r => `${r.label.toLowerCase()} ${ratio(r[which])}`).join(', ')
/** The deck's worked example (slide 10): 20 ft charted + 5 ft tide + 5 ft to the bow chock = 30 ft. */
export const SCOPE_EXAMPLE = { charted: 20, tide: 5, bow: 5 } as const
/** Rode needed: (charted depth + tide or water-level rise + bow height) × ratio. */
export const rodeNeeded = (charted: number, tide: number, bow: number, r: number) => (charted + tide + bow) * r
/** The advantages of a chain rode (slide 10). */
export const CHAIN_ADVANTAGES = ['It makes the pull on the anchor more horizontal', 'It acts as a snubber, damping the boat’s surges', 'It resists abrasion on the bottom'] as const

/** Section IX slide 8 (#264): before you anchor. */
export const BEFORE_ANCHORING = ['Get a weather forecast', 'Check the chart and the tide table', 'Lower and bag the headsail, and push the bag up to the pulpit to clear the foredeck', 'Furl the main now, or leave it fully eased while you anchor and furl it once you’re settled'] as const
/** Section IX slides 9–11 (#264): who does what, and the calls, as you anchor. */
export const ANCHOR_CALLS: { who: 'Helm' | 'Crew'; call?: string; does: string }[] = [
  { who: 'Helm', does: 'Starts the engine and the depth sounder, then calls:', call: 'Ready to lower the anchor' },
  { who: 'Crew', does: 'Goes forward and gets the anchor ready: the bitter end made fast to the boat, the rode free to run. Answers:', call: 'Ready' },
  { who: 'Helm', does: 'Turns head to wind and stops on the spot, tells the crew the depth (so they know how much scope they’ll need; it isn’t paid out yet) and calls:', call: 'Lower the anchor' },
  { who: 'Crew', does: 'Lowers it to the bottom under control, never thrown, keeping it off the bow and lifting with care for their back. Tells the helm when it’s on the bottom.' },
  { who: 'Helm', does: 'Puts the engine in reverse and motors slowly astern.' },
  { who: 'Crew', does: 'Pays out the scope as the boat moves astern, cleats it to a large bow cleat, and tells the helm it’s all out.' },
  { who: 'Helm', does: 'Once the rode is taut: half throttle astern for about 30 seconds, watching abeam to see the boat stop. You often feel it bite as a sudden jerk on the tiller or wheel.' },
  { who: 'Crew', does: 'Keeps a hand on the rode. Setting: the rode ahead lifts out of the water and goes taut. Not setting: you can feel it bumping along the bottom.' },
]
/** Section IX slide 12 (#264): once she has settled to her anchor. */
export const AFTER_ANCHORING = ['Shut off the engine, and lower and furl the main if it’s still up', 'Take bearings so you’ll know if the anchor drags', 'Staying the night? Show the all-round white (anchor) light', 'Let out more scope if the weather calls for it'] as const

/** sectionsE lesson “tides” */
export const TIDE_TERMS: [string, string][] = [
        ['Flood tide', 'The tide rising, between low and high water.'],
        ['Ebb tide', 'The tide falling, between high and low water.'],
        ['Range', 'The difference between a high and a low. On 14 July: 15.1 − 4.9 = 10.2 ft. That’s how much more water you’ll have by the evening high if you anchor at the afternoon low.'],
]

/** sectionsE lesson “currents” */
export const CURRENT_TERMS: [string, string][] = [
        ['Flood current', 'As the tide rises, water moves towards the shore. Shown with a + sign.'],
        ['Ebb current', 'As the tide falls, water moves away from the shore. Shown with a − sign.'],
        ['Slack water (turn)', 'The moment the current stops and reverses. The safe time to go through a narrow pass.'],
        ['Maximum', 'The strongest current between two turns, usually about midway between them. The table gives its time and rate in knots.'],
]

/** sectionsE lesson “lines” */
export const COIL_STYLES: [string, string][] = [
        ['Perfect coil', 'Loops laid the same way round, each the same size.'],
        ['Figure-eight coil', 'Loops laid in a figure eight, which keeps twists from building up in the line.'],
]

/** sectionsE lesson “lines” */
export const COIL_SECURING: [string, string][] = [
        ['Temporary', 'A couple of quick turns of the tail round the coil, tucked so it holds while you work. Fast to undo.'],
        ['Sea-coil', 'The tail wrapped several times round the top of the coil, then a loop pushed through the coil and back over its top, so it can’t shake loose at sea.'],
        ['Pull-through', 'For a line already made fast to a cleat: reach through the coil, pull a loop of the cleated part back through, twist it and hang it over the cleat.'],
]

/** sectionsE lesson “basics” */
export const VHF_BASICS: [string, string][] = [
        ['Channel 16', 'The international distress, safety and calling channel. Monitor it whenever you’re underway.'],
        ['Weather broadcast', 'The Canadian Coast Guard’s Continuous Marine Broadcast: forecasts, warnings and conditions, repeating around the clock on the VHF channel listed for your area in Radio Aids to Marine Navigation. On the Great Lakes, for example, it is 21B or 83B. Environment Canada’s separate Weatheradio service (162 MHz) was shut down in 2026, so around Ottawa a radio’s WX key may now be silent.'],
        ['Licence', 'In Canada you need a Restricted Operator Certificate (Maritime), the ROC(M), to operate a marine VHF.'],
        ['DSC', 'Digital Selective Calling. A radio programmed with your MMSI number can send a distress alert at the press of its red button, including your position if it’s connected to GPS.'],
]

/** sectionsE lesson “basics” */
export const VHF_WORDS: [string, string][] = [
        ['MAYDAY', 'Grave and imminent danger to a vessel or person; immediate help needed.'],
        ['PAN-PAN', 'Urgent, but no immediate danger to life: for example a medical problem, or a disabled engine drifting towards hazards.'],
        ['SÉCURITÉ', 'Safety information for others, such as a navigation hazard or a weather warning.'],
]

/** sectionsE lesson “mayday” */
export const VHF_CALLS: [string, string][] = [
        ['Pan-Pan call', '“PAN-PAN, PAN-PAN, PAN-PAN. All stations, all stations, all stations. This is (boat name ×3)”, then position, the problem, the help you need, and “Over”.'],
        ['Sécurité call', '“SÉCURITÉ ×3. All stations ×3. This is (boat name ×3)”, then the hazard or warning. Long messages are announced on 16 and read on a working channel.'],
        ['Who answers', 'In Canada, Canadian Coast Guard Marine Communications and Traffic Services (MCTS) stations keep watch on channel 16 and DSC channel 70, and pass distress traffic to the Joint Rescue Coordination Centre.'],
]

/** sectionsE lesson “manoeuvres” */
export const POWER_HANDLING: [string, string][] = [
        ['Steerage', 'The rudder only works with water flowing past it. Slow is good; dead stopped means no steering.'],
        ['Prop walk', 'In reverse, the propeller pulls the stern sideways (to port with a typical right-handed prop). Learn which way your boat kicks and use it.'],
        ['Stopping', 'There are no brakes: stop with reverse. The afloat test asks you to stop with the bow half a boat length from a buoy, keeping a straight course, to learn your stopping distance.'],
        ['Wind and current', 'Approach into whichever is stronger. It slows you down and gives you more control.'],
]

/**
 * Getting a crew overboard back aboard (#258, #260). The first four are the Section VIII deck's examples (slide 13);
 * the rescue sling is the standard's usual extra (item 18e asks for at least two methods). `accept` = typed spellings.
 */
export interface ReboardMethod {
  id: 'ladder' | 'loop' | 'dinghy' | 'jib' | 'sling'
  name: string
  deck: boolean
  accept: string[]
  short: string
}
export const REBOARD_METHODS: ReboardMethod[] = [
  { id: 'ladder', name: 'Boarding ladder', deck: true, short: 'A swim or boarding ladder, often on the transom, that the person climbs.', accept: ['boarding ladder', 'ladder', 'swim ladder', 'swimming ladder', 'reboarding ladder', 're-boarding ladder', 'transom ladder', 'stern ladder', 'swim platform', 'rope ladder'] },
  { id: 'loop', name: 'A line draped over the hull to stand on', deck: true, short: 'A bight of line hung over the side as a step; the person stands in it and the crew shorten it.', accept: ['line draped over the hull', 'line over the hull', 'line over the side', 'rope over the side', 'rope over the hull', 'line to stand on', 'rope to stand on', 'loop of line', 'loop of rope', 'rope loop', 'line loop', 'a loop over the side', 'rope step', 'line step', 'draped line', 'bight of line', 'stirrup'] },
  { id: 'dinghy', name: 'Partially inflated dinghy', deck: true, short: 'A dinghy alongside, only partly blown up, so they can roll over its soft side and climb up from it.', accept: ['partially inflated dinghy', 'partly inflated dinghy', 'half inflated dinghy', 'semi inflated dinghy', 'deflated dinghy', 'dinghy', 'inflatable dinghy', 'inflatable', 'tender', 'inflatable tender', 'life raft', 'liferaft'] },
  { id: 'jib', name: 'The jib used as a sling', deck: true, short: 'Lower the jib over the side, float them into its belly and haul on the halyard: the sail rolls them up the side (parbuckling).', accept: ['jib as a sling', 'jib sling', 'using the jib as a sling', 'jib', 'sail as a sling', 'sail sling', 'headsail sling', 'headsail as a sling', 'parbuckle', 'parbuckling', 'parbuckling with a sail', 'parbuckling with the jib', 'lowered sail', 'roll them up in the jib', 'roll them up in a sail'] },
  { id: 'sling', name: 'Rescue sling on a halyard', deck: false, short: 'A horseshoe sling (such as a Lifesling) round their chest, lifted with a halyard on a winch.', accept: ['rescue sling', 'lifesling', 'life sling', 'sling', 'halyard and winch', 'halyard', 'winch them up', 'hoist with a halyard', 'lift with a halyard', 'sling and halyard', 'harness and halyard', 'bosuns chair', 'bosun chair'] },
]
export const reboard = (id: ReboardMethod['id']) => REBOARD_METHODS.find(m => m.id === id)!

/** sectionsE lesson “cob” */
export const COB_RECOVERY: [string, string][] = [
        ['Getting them aboard', `Carry some kind of re-boarding device. Your course slides give four ways: ${REBOARD_METHODS.filter(m => m.deck).map(m => m.name.toLowerCase()).join('; ')}. A rescue sling (such as a Lifesling) hauled up with a halyard on a winch works the same way as the jib sling.`],
        ['Recovery under power', 'Bring the boat into irons, make sure no lines are trailing in the water, then start the engine and lower or furl the sails, so nothing can foul the prop. Approach from downwind, slowly; shift to neutral and coast the last part, and switch the engine off when you reach them.'],
        ['Two-person crew', 'The person left aboard must keep sight of the victim, throw buoyancy, stop the boat (heave to or tack immediately), send a Mayday or DSC alert, and return under power or sail.'],
]

/** Who does what in a crew overboard (Section VIII deck, slides 5–6 and 9–10). */
export const COB_ROLES: [string, string][] = [
  ['Spotter', 'Whoever sees the person go shouts “Crew overboard!” and becomes the spotter (the standard calls this the lookout). Keep your eyes on the person, with an arm pointing at them, until they’re back at the boat. Also keep the helm told where they are, without blocking the helm’s view. Keep the same spotter all the way through; spare crew can be extra spotters.'],
  ['Helm', 'Turns straight onto a beam reach without waiting for the sails to be trimmed, keeps the person in sight, calls each step of the manoeuvre, and brings the boat back almost stopped beside them.'],
  ['Crew', 'Throw buoyant things at once and shout “Are you OK?”; trim the sails to each call; get the heaving line ready on the windward side and throw it; then bring the person alongside and get them aboard.'],
]

/** The deck's five effective techniques, each with its reason (slides 5–8). */
export const COB_TECHNIQUES: { title: string; why: string }[] = [
  { title: 'Raise the alarm at once, and keep talking', why: '“Crew overboard!” tells the whole crew, and the spotter keeps the helm told where the person is.' },
  { title: 'Throw buoyant things straight away', why: 'A PFD, lifebuoy, cushion, anything that floats: it helps them stay up and marks the spot.' },
  { title: 'Stay close while you manoeuvre', why: 'You mustn’t lose sight of them, and cold water quickly brings shock and hypothermia, which leave them less able to help with their own rescue.' },
  { title: 'Stay in control: tack rather than gybe', why: 'In the confusion crew may be standing or off balance; a tack is the controlled turn, especially in rough weather.' },
  { title: 'Keep them to windward; come up from downwind, almost stopped', why: 'A close reach lets you control your speed best. Over about 1 knot they may not be able to hold a heaving line. With them to windward the boat isn’t pushed down onto them, you can come closer, and the helm judges the approach better.' },
]

/** Using the engine (slide 12), in order. */
export const COB_ENGINE: string[] = ['Make sure no lines are trailing in the water', 'Start the engine', 'Motor round to approach from downwind', 'Shift to neutral and coast up to them', 'Switch the engine off when you reach them']

/** What decides which method to use (slide 4); `accept` = typed spellings. */
export const COB_FACTORS: { name: string; accept: string[] }[] = [
  { name: 'The competence of the crew left aboard', accept: ['competency of the crew', 'competence of the crew', 'crew competency', 'crew competence', 'crew experience', 'experience of the crew', 'crew skill', 'crew skills', 'skill of the crew', 'the crew', 'crew', 'crew left on the boat', 'competency of the crew left on the boat', 'how many crew', 'number of crew', 'crew ability'] },
  { name: 'The circumstances', accept: ['circumstances', 'the situation', 'situation', 'conditions', 'weather', 'the conditions', 'wind and waves', 'sea state', 'weather conditions'] },
  { name: 'How manoeuvrable the boat is', accept: ['manoeuvrability of the boat', 'maneuverability of the boat', 'manoeuvrability', 'maneuverability', 'boat manoeuvrability', 'boat maneuverability', 'the boat', 'boat', 'how the boat handles', 'boat handling', 'type of boat', 'the boat’s handling'] },
]

/**
 * Commands (from the skipper or helm), the crew response and the helm's alert, as the commands lesson's table shows them.
 * The Section I Part F slides add “Prepare to tack” / “Prepare to gybe” as equivalents and the “Trim for …” call.
 */
export const COMMANDS: [command: string, response: string, alert: string][] = [
  ['“Ready about”', '“Ready”', '“Helm’s a-lee”'],
  ['“Prepare to tack”', '“Ready”', '“Helm’s a-lee”'],
  ['“Ready to gybe”', '“Ready”', '“Gybe-ho”'],
  ['“Prepare to gybe”', '“Ready”', '“Gybe-ho”'],
  ['“Trim for …” (e.g. “Trim for close-hauled”)', '', ''],
  ['“Head up”', '', ''],
  ['“Bear away”', '', ''],
  ['“Ease sheets”', '', ''],
  ['“Harden sheets”', '', ''],
]

/** sectionsA lesson “bythelee” (Section I Part F, slides 17–21) */
export const BY_THE_LEE: [string, string][] = [
  ['Sailing by the lee', 'Running with the wind on the same side as the boom, usually from inattention or waves pushing the stern round.'],
  ['Accidental (uncontrolled) gybe', 'The wind gets behind the mainsail and throws the boom across without warning. It can injure crew or damage the boat.'],
  ['Tiller towards the boom', 'The fix when you find yourself by the lee: move the tiller quickly towards the boom, which brings the wind back to the side opposite the boom before it gybes.'],
  ['Keep the wind opposite the boom', 'Running downwind the wind creeps towards the stern. Watch your course so it stays on the side opposite the boom.'],
]

/** sectionsA lesson “recommended”: Sail Canada's recommended equipment beyond the Transport Canada minimum (Section II deck, slides 8–13) */
export const RECOMMENDED_GEAR: [string, string][] = [
  ['Headlamp or personal light', 'Handy for night work and can flash SOS. Carry a spare bulb and batteries.'],
  ['First-aid kit', 'Check the supplies regularly, and stock it for the conditions you expect to sail in.'],
  ['Tools and spare parts', 'Spares of the parts you can’t do without. A good multi-tool saves space.'],
  ['Softwood plugs', 'Tapered bungs, one tied to each through-hull, ready to hammer into a failed fitting.'],
  ['Safety harness and tether', 'For strong wind or waves, at night, or alone on deck. It must fit you, and be stored away from fuel, bilge water and sunlight.'],
  ['Radar reflector, well mounted', 'High in the rigging, in the catch-rain position. On a small boat a sectional panel type works best and folds flat.'],
  ['Emergency steering', 'Know where it is and how it fits. Try it before you need it, and improve an awkward setup.'],
  ['Charts and publications', 'A large-scale chart of your area, Sailing Directions, Chart 1, the Canadian Aids to Navigation System, the List of Lights, Buoys and Fog Signals, Radio Aids to Marine Navigation, and the Collision Regulations.'],
  ['VHF radio', 'One that receives the Coast Guard weather broadcast. The operator needs a ROC(M) certificate by law.'],
  ['Compass and deviation card', 'A compass with a current deviation card for the boat.'],
  ['Depth sounder or lead line', 'Electronics are fine, but a lead line works too if you know how to use it.'],
  ['A qualified crew member', 'At least one other person aboard who can sail the boat and help in an emergency.'],
]

/* ---------- Section VI: duties of the skipper and crew (#225, #226) ---------- */

/** Who a duty belongs to, in the Basic Cruising standard (item 26) and the Section VI slides. */
export type DutyOwner = 'skipper' | 'crew'

export interface Duty {
  id: string
  who: DutyOwner
  /** short wording, as a card in the sorter and a line in the lesson */
  text: string
  /** where it comes from: the standard (item 26) or the Section VI slides */
  src: string
  /** one line shown when it’s put in the wrong pile */
  why: string
  /** typed answers accepted for it in the deck-quiz lists */
  accept: string[]
}

/**
 * The skipper’s responsibilities: the standard’s six (the handout’s exam list) first, then the functions the
 * Section VI slides add (slides 5 and 7). sectionsD lessons “duties”, the DutySorter, and deck quiz Q5.
 */
export const SKIPPER_DUTIES: Duty[] = [
  {
    id: 'safety',
    who: 'skipper',
    text: 'The safety of the crew and the boat',
    src: 'Standard 26 a; slide 5',
    why: 'Above everything else, safety aboard is the skipper’s responsibility.',
    accept: ['safety of the crew and the boat', 'safety of crew and boat', 'safety of the boat and crew', 'safety of boat and crew', 'crew and boat safety', 'boat and crew safety', 'safety of crew and vessel', 'safety of the crew and vessel', 'safety', 'crew safety', 'safety of the crew', 'safety of everyone aboard', 'safe operation of the boat', 'safe operation of the vessel', 'safety of crew and safe operation of the boat', 'keep everyone safe', 'keep the crew safe'],
  },
  {
    id: 'brief',
    who: 'skipper',
    text: 'Brief everyone on where the safety gear is and how to use it, before getting underway',
    src: 'Standard 26 b; slide 6',
    why: 'The skipper gives the safety briefing; the crew’s part is to listen and ask.',
    accept: ['safety briefing', 'brief the crew', 'crew briefing', 'brief the crew on safety equipment', 'brief the crew on safety gear', 'brief crew on safety equipment', 'briefing on safety equipment', 'briefing on lifesaving and safety equipment', 'show the crew where the safety equipment is', 'show crew where safety gear is', 'make sure the crew knows where the safety equipment is', 'make sure crew know where safety gear is and how to use it', 'ensure crew knows where safety equipment is', 'ensure crew knows where safety equipment is and how to use it', 'safety equipment briefing'],
  },
  {
    id: 'assign',
    who: 'skipper',
    text: 'Assign duties',
    src: 'Standard 26 c',
    why: 'Handing out the jobs is the skipper’s call; doing them well is the crew’s.',
    accept: ['assign duties', 'assigning duties', 'assign jobs', 'assign tasks', 'give the crew jobs', 'give jobs', 'delegate', 'delegate tasks', 'assign roles'],
  },
  {
    id: 'teach',
    who: 'skipper',
    text: 'Teach the crew to use the boat’s equipment safely',
    src: 'Standard 26 d; slide 7',
    why: 'The skipper teaches the crew the skills to help safely.',
    accept: ['instruction in safe use of equipment', 'instruct crew in safe use of equipment', 'teach the crew', 'teach crew to use equipment safely', 'teach safe use of equipment', 'train the crew', 'instruct the crew', 'give the crew the skills to help', 'provide crew with skills', 'teach the crew skills', 'get crew to assist', 'get the crew to help', 'get crew to assist with safe handling of the boat'],
  },
  {
    id: 'aid',
    who: 'skipper',
    text: 'Go to the aid of an accident or a vessel in distress',
    src: 'Standard 26 e; slide 5',
    why: 'The legal duty to help others falls on the skipper, as far as it can be done safely.',
    accept: ['help a vessel in distress', 'help vessels in distress', 'assist a vessel in distress', 'go to the aid of a vessel in distress', 'aid a vessel in distress', 'assist boaters in distress', 'help boaters in distress', 'render assistance', 'obligations to a vessel in distress', 'obligations on observing an accident or vessel in distress', 'help at an accident', 'respond to distress signals', 'assist others in distress', 'help others in need', 'come to the aid of other boaters'],
  },
  {
    id: 'respect',
    who: 'skipper',
    text: 'Show respect for other boaters and their property',
    src: 'Standard 26 f',
    why: 'Setting the boat’s behaviour towards others is the skipper’s job.',
    accept: ['respect for other boaters', 'respect other boaters', 'respect other boaters and their property', 'respect for other boaters and their property', 'respect others property', 'respect others', 'courtesy to other boaters', 'watch your wake'],
  },
  {
    id: 'lead',
    who: 'skipper',
    text: 'Lead the crew: communicate clearly and give the orders',
    src: 'Slide 5',
    why: 'Leadership and giving orders are the skipper’s; the crew answer and act on them.',
    accept: ['leadership', 'lead the crew', 'communicate with the crew', 'communication', 'give orders', 'give the orders', 'give orders to the crew', 'communicate and give orders', 'good leadership', 'leadership and communication', 'interpersonal skills'],
  },
  {
    id: 'navigate',
    who: 'skipper',
    text: 'Navigate the boat and know the hazards',
    src: 'Slide 7',
    why: 'The crew help with navigation, but navigating the boat is the skipper’s job.',
    accept: ['navigate', 'navigation', 'navigate the boat', 'navigate the vessel', 'navigate the boat and know the hazards', 'be aware of navigational hazards', 'know the hazards', 'aware of hazards', 'avoid hazards', 'navigate safely'],
  },
  {
    id: 'care',
    who: 'skipper',
    text: 'Warn the crew about the dangers aboard',
    src: 'Slide 7',
    why: 'Part of the skipper’s standard of care: telling everyone where the dangers are.',
    accept: ['standard of care', 'good standard of care', 'provide a good standard of care', 'warn the crew of dangers', 'warn crew of dangers', 'make crew aware of dangers', 'make the crew aware of dangers', 'point out dangers', 'make crew aware of potential sources of danger', 'care for those aboard', 'well being of the crew', 'look after the crew'],
  },
  {
    id: 'decide',
    who: 'skipper',
    text: 'Make the final decisions on the boat’s care and the crew’s well-being',
    src: 'Slide 7',
    why: 'Anyone can steer, but only the skipper makes the final call.',
    accept: ['make final decisions', 'make all final decisions', 'make the final decisions', 'final decisions', 'final decision', 'make decisions', 'decision making', 'final say', 'be in command', 'in command'],
  },
]

/** The crew’s responsibilities: the standard’s two, then the slide 10 ways crew help aboard. The DutySorter and deck quiz Q3. */
export const CREW_DUTIES: Duty[] = [
  { id: 'obey', who: 'crew', text: 'Obey the skipper', src: 'Standard 26, crew a', why: 'Following the skipper’s orders is the crew’s first duty.', accept: ['obey the skipper', 'obey', 'follow orders', 'follow the skippers orders'] },
  { id: 'assist', who: 'crew', text: 'Assist the skipper', src: 'Standard 26, crew b; slide 9', why: 'The crew’s job is to help the skipper run the boat safely.', accept: ['assist the skipper', 'assist', 'help the skipper', 'help'] },
  { id: 'stow', who: 'crew', text: 'Put away the dock lines and other gear', src: 'Slide 10', why: 'Stowing lines and gear is a crew job; the skipper checks it’s all where it belongs.', accept: ['put away dock lines', 'put away the dock lines', 'stow dock lines', 'stow the dock lines', 'stow lines', 'put away lines', 'put away dock lines and equipment', 'put away gear', 'stow gear', 'stow equipment', 'put away equipment', 'dock lines', 'coil and stow lines', 'handle dock lines', 'lines and fenders', 'stow lines and fenders', 'put away fenders'] },
  { id: 'helm', who: 'crew', text: 'Take a turn at the helm', src: 'Slide 10', why: 'Crew steer too; steering isn’t the same as being in command.', accept: ['take a turn at the helm', 'take the helm', 'helm', 'steer', 'steering', 'helming', 'steer the boat', 'take a turn steering', 'drive the boat'] },
  { id: 'sheets', who: 'crew', text: 'Tend the sheets', src: 'Slide 10', why: 'Trimming and tending sheets is a crew job.', accept: ['tend the sheets', 'tend sheets', 'tending sheets', 'trim the sails', 'trim sails', 'trim', 'sheets', 'handle sheets', 'trim the sheets', 'work the sheets', 'winch', 'work the winches', 'sail trim'] },
  { id: 'anchor', who: 'crew', text: 'Help anchor the boat', src: 'Slide 10', why: 'Crew handle the anchor and rode at the bow when asked.', accept: ['help anchor the boat', 'help with anchoring', 'help anchoring', 'anchoring', 'anchor', 'anchor the boat', 'help anchor', 'drop the anchor', 'set the anchor', 'raise the anchor'] },
  { id: 'cook', who: 'crew', text: 'Share the cooking', src: 'Slide 10', why: 'Sharing the galley is one of the slide’s crew jobs.', accept: ['share the cooking', 'share cooking', 'cooking', 'cook', 'help cook', 'help with cooking', 'cooking duties', 'share cooking duties', 'make meals', 'galley', 'make lunch'] },
  { id: 'assistNav', who: 'crew', text: 'Help with navigation', src: 'Slide 10', why: 'The crew help with navigation; the skipper is responsible for navigating the boat.', accept: ['help with navigation', 'assist with navigation', 'assist with the navigation', 'help with the navigation', 'help navigate', 'navigation', 'navigate', 'help with the chart', 'help navigating', 'assisting with navigation'] },
  { id: 'emergency', who: 'crew', text: 'Help in an emergency', src: 'Slide 10', why: 'Every crew member helps in an emergency, under the skipper’s direction.', accept: ['help in an emergency', 'help in emergencies', 'assist in emergencies', 'assist in emergency situations', 'assisting in emergency situations', 'help in emergency situations', 'emergencies', 'emergency', 'help in an emergency situation', 'assist in an emergency'] },
]

/**
 * Pairs that sound alike but belong to different people (the DutySorter always deals both halves together):
 * the skipper navigates and the crew help with it, the skipper decides and the crew take a turn steering, and so on.
 */
export const DUTY_PAIRS: [skipper: string, crew: string][] = [
  ['navigate', 'assistNav'],
  ['decide', 'helm'],
  ['assign', 'obey'],
  ['teach', 'sheets'],
]

/** The skipper’s four jobs before leaving the dock (slide 6) and the related steps from the standard. Deck quiz Q2. */
export const BEFORE_DOCK: [task: string, detail: string, accept: string[]][] = [
  ['Check the safety gear', 'Everything in good working order and stowed in its proper place.', ['check the safety gear', 'check safety gear', 'check safety equipment', 'safety equipment in good working order', 'make sure safety equipment is in good working order', 'safety gear working and stowed', 'check safety equipment is stowed', 'stow safety equipment', 'safety equipment check', 'safety check', 'check the safety equipment', 'make sure safety equipment works', 'check equipment', 'gear check']],
  ['Brief the crew on it', 'Make sure everyone knows where the safety gear is and how to use it.', SKIPPER_DUTIES[1].accept],
  ['Get the marine forecast, and keep monitoring it', 'Before you leave, and all the time you’re out.', ['get a marine forecast', 'get the marine forecast', 'marine forecast', 'check the forecast', 'check the weather', 'get the forecast', 'get a forecast', 'weather', 'forecast', 'weather forecast', 'check the marine forecast', 'get a marine forecast and monitor it', 'monitor the weather', 'monitor the forecast', 'get the weather']],
  ['Do a pre-trip checkout', 'Review the charts, the tide table (water levels, on the Ottawa River) and the itinerary, and check the boat’s systems, including the thru-hulls.', ['pre trip checkout', 'pre trip check', 'do a pre trip checkout', 'pre departure check', 'pre departure checklist', 'checklist', 'review charts', 'review the charts', 'check charts', 'charts', 'tide table', 'tide tables', 'check the tide table', 'water levels', 'check water levels', 'itinerary', 'review itinerary', 'check boat systems', 'boat systems', 'check thru hulls', 'check through hulls', 'thru hulls', 'through hulls', 'check the engine', 'check the boat']],
  ['Assign the jobs', 'Who’s on the helm, the sheets, the lines and fenders, and lookout (standard 26 c).', SKIPPER_DUTIES[2].accept],
  ['Leave a float plan', 'With someone responsible ashore (Section III slides).', ['float plan', 'file a float plan', 'leave a float plan', 'file float plan']],
  ['Confirm the boat and crew are fit for the trip', 'Afloat item 3: the plan suits this boat and these people in today’s weather.', ['confirm the boat and crew are fit', 'confirm vessel and crew are fit', 'make sure boat and crew are fit', 'confirm fitness', 'check crew is fit', 'confirm the vessel and crew are fit for the planned activities']],
]

/** “Don’t become a statistic”: the usual contributing factors in reported boating incidents (slide 8). Deck quiz Q1. */
export const INCIDENT_FACTORS: [factor: string, meaning: string, accept: string[]][] = [
  ['Lack of judgement', 'Poor decisions, like not wearing a PFD when conditions turn bad.', ['lack of judgement', 'lack of judgment', 'poor judgement', 'poor judgment', 'bad judgement', 'bad judgment', 'judgement', 'judgment', 'not wearing a pfd', 'no pfd', 'not wearing a lifejacket', 'no lifejacket', 'not wearing pfd in adverse conditions', 'poor decisions', 'bad decisions']],
  ['Alcohol', 'Drinking dulls judgement, balance and reactions. Impaired operation of a boat is a Criminal Code offence, as it is in a car.', ['alcohol', 'drinking', 'drinking alcohol', 'booze', 'alcohol use', 'alcohol consumption', 'impairment', 'impaired operation', 'drunk', 'drinking and boating', 'alcohol and drugs', 'drugs and alcohol']],
  ['Excessive speed', 'Going too fast for the conditions, the traffic or the visibility.', ['excessive speed', 'speed', 'speeding', 'too fast', 'going too fast', 'high speed', 'unsafe speed', 'excess speed']],
  ['Lack of familiarity with the boat', 'Not knowing the boat, or not having enough knowledge or skill for the trip.', ['lack of familiarity with the vessel', 'lack of familiarity with the boat', 'lack of familiarity', 'unfamiliarity with the boat', 'unfamiliar with the boat', 'unfamiliar with the vessel', 'not knowing the boat', 'not knowing your boat', 'insufficient knowledge', 'insufficient skills', 'insufficient knowledge or skills', 'lack of knowledge', 'lack of skills', 'lack of knowledge or skills', 'lack of experience', 'inexperience', 'inexperienced']],
]

/* ---------- Extra flashcards for the smallest decks (#276), worded from their lessons ---------- */

/** tides: the key ideas of the tide and current tables lessons that aren't in TIDE_TERMS / CURRENT_TERMS. */
export const TIDE_CARDS: [string, string, 'tides' | 'currents'][] = [
  ['Chart datum', 'The level tide-table heights are measured above, so actual depth = charted depth + height of tide.', 'tides'],
  ['Actual depth', 'Charted depth + height of tide. Chart shows 11 ft and the tide is 9.2 ft? You have 20.2 ft of water.', 'tides'],
  ['Standard time', 'Tide and current tables are printed in standard time. In summer, add one hour for daylight saving time.', 'tides'],
  ['Current table', 'The horizontal movement of water at a reference station: its speed in knots and its direction, with the flood and ebb directions in degrees true.', 'currents'],
]

/** anchoring: ground tackle, rode and scope (the scope figures come from SCOPE_RULES). */
export const ANCHORING_CARDS: [string, string][] = [
  ['Ground tackle', 'All your anchoring gear: anchor, chain and line, sized to the size and weight of the boat.'],
  ['Rode', 'Everything between the boat and the anchor: the chain, cable or rope (usually nylon) fastened to it.'],
  ['Scope', 'The ratio of rode length to the height from the seabed to your bow: charted depth + the tide (or water-level) rise + the height of the bow chock.'],
  ['Chain next to the anchor', `${CHAIN_ADVANTAGES.map((c, i) => (i ? c.charAt(0).toLowerCase() + c.slice(1) : c)).join('; ')}.`],
  ...SCOPE_RULES.map((r): [string, string] => [`Scope for ${r.phrase}`, `${ratio(r.course)} on the course (many skippers use ${ratio(r.common)}).`]),
]

/** power: starting the outboard and handling at the dock. */
export const POWER_CARDS: [string, string, 'engine' | 'manoeuvres'][] = [
  ['Kill cord', 'Attach the red kill cord to the kill switch before you start, and before every restart.', 'engine'],
  ['Primer bulb', 'Squeeze it 2–3 times until firm before you start. A soft bulb is one reason the engine won’t start.', 'engine'],
  ['Choke', 'All the way out for a first start, pushed in once it’s running. Pulling with the choke out more than about three times floods the engine.', 'engine'],
  ['Flooded engine', 'Too much fuel. Check the tank vent is open, disconnect the fuel line, close the choke, throttle to maximum and pull a few times to clear it; throttle down as soon as it starts, then reconnect the fuel line.', 'engine'],
  ['Why it won’t start', 'Kill cord not attached, fuel line not clicked in or kinked, bulb not firm, tank empty or vent closed, or, most often, flooded.', 'engine'],
  ['Leaving the dock', 'Brief the crew, start and check the engine, look around, take off lines in the order the skipper calls, push off or spring off, then bring lines and fenders aboard once clear.', 'manoeuvres'],
  ['Coming alongside', 'Fenders and lines ready on the correct side; approach slowly at about 20–30°; stop parallel with reverse, no more than two feet off; crew step, never jump, ashore with the lines.', 'manoeuvres'],
]
