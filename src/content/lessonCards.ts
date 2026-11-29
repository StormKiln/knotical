import { HEEL_COSTS_PROSE, LEE_SHORE, WEATHER_HELM } from './seamanship'

/**
 * Flashcards for lessons whose key points were not in any term list (#342), one entry per card, worded from the
 * lesson text so each lesson can be drilled. Each card is tagged with its lesson; the deck builder (flash/decks.ts)
 * adds them to their section. A back over 220 characters is split by the deck builder, and a test checks the limit.
 */
export interface ExtraCard {
  term: string
  meaning: string
  lesson: string
  termLabel: string
  meaningLabel?: string
  /** a second line on the back */
  more?: string
}

type Row = readonly [term: string, meaning: string]
const group = (lesson: string, termLabel: string, rows: readonly Row[], meaningLabel?: string): ExtraCard[] => rows.map(([term, meaning]) => ({ term, meaning, lesson, termLabel, ...(meaningLabel ? { meaningLabel } : {}) }))

export const EXTRA_CARDS: Record<string, ExtraCard[]> = {
  gear: [
    ...group('tc-conditions', 'Equipment condition', [
      ['Navigation lights: when required', 'Only if you operate between sunset and sunrise or in reduced visibility.'],
      ['Radar reflector: who needs one', 'Boats under 20 m or built mostly of non-metallic materials: almost every Basic Cruising boat. It can be left off if the boat is too small to fit or use one, operates away from radar navigation, or sails only in limited traffic, by day and in good conditions.'],
      ['Bailer or pump: when not needed', 'A boat that can’t hold enough water to capsize, or whose watertight compartments are sealed and not readily accessible.'],
      ['Where flares are required', 'Everywhere except a river, canal or lake where you can never be more than 1 nautical mile from shore. Carry them on any ocean, or on a river that flows into open water.'],
      ['Compass exemption', 'The handout (the exam answer): a boat of 8 m or less “in sight of navigation lights”. The Small Vessel Regulations, s. 215, say “within sight of seamarks”, by day as well as night.'],
    ]),
    ...group('stowage', 'Stowage and maintenance', [
      ['Why everything has a place', 'Loose gear becomes a projectile on a heeling boat, and in an emergency there is no time to search: anyone aboard should find the flares, extinguisher or first-aid kit in the dark.'],
      ['Soft wooden plugs', 'Tapered bungs that can be hammered into a failed through-hull. Keep one tied to each through-hull fitting so it is right there when needed.'],
      ['Before every sail', 'Check the bilge, the engine (fuel, kill cord), rigging pins and turnbuckles, and the safety gear.'],
      ['Waterproof grab bag', 'Handheld VHF, flares and whistle, flashlight, first-aid kit, water and food, knife, thermal blanket, charged phone in a waterproof case, key documents and contacts, medication.'],
    ]),
  ],
  cold: group('treating', 'Treating hypothermia', [
    ['Mild hypothermia: treatment', 'Out of the wind, wet clothes off, dry layers on with a hat and scarf. Warm the core with heat packs or lukewarm objects (40–45 °C) at chest, armpits and groin, and give a warm, sweet, non-alcoholic drink.'],
    ['Warming: what not to do', 'Don’t warm the arms and legs, give alcohol, or massage or handle them roughly. Warming the limbs sends cold blood back to the core, and alcohol makes the body lose heat faster.'],
    ['Severe hypothermia: treatment', 'Handle very gently and keep them lying flat. Wrap the torso and warm only the core. Call the Coast Guard and head for medical aid; give rescue breathing or CPR if needed.'],
  ]),
  hazards: group('compass', 'Compass and radar reflector', [
    ['Protecting the compass', 'Keep anything magnetic or electrical well away from it: phones, speakers, radios, steel tools and knives, steel cans and wiring. Check it against known bearings.'],
    ['Deviation card', 'Lists the compass error caused by the boat’s own engine, wiring and metal, heading by heading. Keep a current one aboard and update it when you add equipment near the compass.'],
    ['Radar reflector: mounting', 'As high as possible (at least 4 m up) and in the catch-rain position, with an open corner facing up. An octahedral reflector works much better than the tubular type.'],
    ['Radar reflector: limits', 'A wet sail can block it, heavy seas and heeling weaken the echo, and a ship having radar doesn’t mean it sees you. It never replaces a proper lookout.'],
  ]),
  distress: [
    ...group('harness', 'Harness and lifelines', [
      ['When to wear a harness', 'If the weather is rough, if you are single-handed, and on deck at night.'],
      ['Where to clip the tether', 'To a jackline or a strong point, never to the lifelines or stanchions, which aren’t built for the load. Keep the tether short.'],
      ['A long tether', 'A long tether lets you go over the side and be dragged alongside the hull, which can be worse than being free. Carry a knife in case you need to cut free.'],
      ['Pulpits and lifelines', 'A fence and a handhold that help stop crew falling overboard. They aren’t strong enough to be a harness anchor.'],
    ]),
    ...group('capsize', 'Capsize and planning', [
      ['If you capsize', 'Count heads first and stay with the boat: it floats and is easier to see than heads in the water. Climb up on it, put on PFDs if you aren’t wearing them, and signal for help.'],
      ['Float plan', 'Tells someone responsible where you’re going and when to raise the alarm. File it with a friend, family member or marina office, not the Coast Guard, and close it when you get back.'],
      ['Pre-departure checklist', 'Weather checked, safety gear aboard and working, fuel, engine and steering checked, crew briefed, float plan filed. It is the same every time, so a missed step stands out.'],
    ]),
  ],
  weather: [
    ...group('sources', 'Forecast source', [
      ['Static forecasts', 'Text marine forecasts and warnings from Environment Canada (weather.gc.ca, the WeatherCAN app) and the Canadian Coast Guard’s Continuous Marine Broadcast on VHF.'],
      ['Dynamic visualizations', 'Apps such as Windy or PredictWind that animate forecast models on a map, so you can see the wind changing hour by hour.'],
      ['Before you go', 'Decide: is it safe for this boat and this crew, and what will change over the next six hours? If the forecast says “increasing to 20 knots this afternoon”, plan to be home before then.'],
    ]),
    ...group('reading', 'Marine forecast', [
      ['Warning line', 'Any warning in effect is listed first, and it covers the whole forecast period, even if the morning is light.'],
      ['Wind in a forecast', 'The direction it blows from, then the speed in knots. A range (15 to 20) means expect the top of it, and gusts above that.'],
      ['Veering and backing', 'Veering is a clockwise shift (south to west); backing is anticlockwise (south to east), often a sign of worsening weather. “Increasing” and “diminishing” are speed changes.'],
      ['Timing words', '“This morning” is until noon, “early this afternoon” about noon to 3, “late this afternoon” about 3 to 6, and “this evening” 6 to midnight.'],
    ]),
    ...group('thunderstorms', 'Thunderstorm', [
      ['Squall watch or warning', 'Environment Canada issues them for gusts of 34 knots or more with a line or organized area of thunderstorms. Waterspout watches and warnings are issued too.'],
      ['Warning ranges and gusts', 'Strong wind, gale and storm ranges are for sustained winds, so gusts can be far stronger than the warning says.'],
    ]),
  ],
  seamanship: [
    ...group('reef', 'Reducing sail', [
      ['When to reef', 'Reef when you first think about it. The two signs are excessive heel and strong weather helm.'],
      ['Weather helm', WEATHER_HELM],
      ['Why too much heel is slow', HEEL_COSTS_PROSE],
      ['Sail reduction sequence', 'Depower; reduce the headsail; first reef; second reef and reduce the headsail further; then storm sails or drop the main. The order depends on the boat and rig.'],
      ['Jiffy (slab) reef', 'Lower the main a little, pull the luff reef cringle down to the gooseneck and the leech cringle down to the boom, then gather the loose sail with the reef points.'],
    ]),
    ...group('lee', 'Lee shore', [
      ['Lee shore', LEE_SHORE.what],
      ['Why a lee shore is dangerous', LEE_SHORE.why],
      ['Telling which shore is the lee shore', 'Ask “if I stopped now, where would I drift?” That shore is your lee shore. The names flip with the wind.'],
      ['In the lee of the shore', 'The land is upwind of you, sheltering you from big waves: the opposite of a lee shore. The wind there can still bend round the land and arrive from another direction.'],
    ]),
    ...group('aground', 'Aground and steering', [
      ['Aground: ways off', 'Motor or sail off, a quick gybe or tack, kedging, heeling and lightening ship. Watch the engine temperature: stirred-up mud can block the cooling water intake.'],
      ['Aground and can’t get off', 'Wait for the water to come back. Lower the sails, close hatches and seacocks, heel her mast towards shore, set an anchor to seaward and pad the hull; check for leaks when afloat.'],
      ['A tow as a last resort', 'A tow from another pleasure boat is the very last resort: few have the skills or gear, boats get damaged and a snapping line can injure the crew. Call a commercial towing company.'],
      ['Steering has failed', 'The first action is to devise another way to control the boat: the emergency tiller, steering with the outboard, steering with the sails, or (downwind only) a trailing weighted line.'],
    ]),
  ],
  charts: [
    ...group('chart', 'Chart', [
      ['What a chart shows', 'The depth of the water, the aids to navigation, underwater hazards, the type of bottom, and any other information you need to navigate safely.'],
      ['Chart scale', 'A ratio such as 1:40 000. The bigger the second number, the smaller the scale: more area, less detail. Use the largest-scale chart for close work near hazards and harbours.'],
      ['Chart datum: where depths start', 'The low-water level depths are measured down from; the water seldom falls below it. In tidal waters Canadian charts use Lower Low Water, Large Tide (LLWLT).'],
      ['Chart colours', 'Buff or yellow is land, blue is shallow water and white is deeper water. Green is the drying area between high and low water.'],
    ]),
    ...group('position', 'Distance and position', [
      ['Measuring distance', 'Use the latitude scale on the side edges: 1 minute of latitude = 1 nautical mile, 1 degree = 60 nm. Never use the longitude scale: it shrinks as you go north.'],
      ['Plotting a position', 'Find the latitude on the side scale and the longitude on the top or bottom scale, and draw a line from each until they cross.'],
      ['Compass rose', 'The outer ring is in degrees true (000 is true north). The inner ring is in degrees magnetic, turned by the local variation printed in the middle.'],
      ['Electronic chart position', 'Treat GNSS as one source: cross-check it against buoys, landmarks and the sounder, zoom in near hazards, and keep a paper chart in case the power or signal fails.'],
    ]),
  ],
  anchoring: [
    ...group('where', 'Choosing an anchorage', [
      ['The four things to weigh', 'Water depth, bottom type, obstructions and swing room.'],
      ['Shelter', 'Shelter from the wind, waves and current for as long as you plan to stay, including any forecast shift.'],
      ['Other boats at anchor', 'Note how the boats already there are anchored (one anchor or two, short or long scope), so you swing the way they do.'],
      ['Tide or water-level range', 'You must stay afloat at low water and have scope enough at high. Keep a clear way out if things change.'],
    ]),
    ...group('setting', 'Setting the anchor', [
      ['Before you anchor', 'Get a forecast, check the chart and tide table, lower and bag the headsail, and furl the main (or leave it fully eased).'],
      ['Lowering the anchor', 'The helm turns head to wind, stops, tells the crew the depth and calls “Lower the anchor”. The crew lowers it under control, never thrown, and says when it is on the bottom.'],
      ['The set test', 'With the rode taut, half throttle astern for about 30 seconds. If the boat keeps creeping back or the rode bumps, raise the anchor and anchor again.'],
      ['After anchoring', 'Shut off the engine, take bearings so you’ll know if the anchor drags, show the all-round white light overnight, and let out more scope if the weather calls for it.'],
    ]),
  ],
  undersail: [
    ...group('prelims', 'Afloat preliminaries', [
      ['Bending on a hanked jib', 'Shackle the tack to the stem fitting, clip the hanks onto the forestay from the bottom up, shackle on the halyard, then lead the sheets through the fairleads and tie them to the clew.'],
      ['Bending on the mainsail', 'Feed the foot into the boom and attach the tack and clew, slide the luff slides into the mast track, fit the battens, and attach the halyard to the head.'],
      ['Checking the boat', 'Check the gear against Transport Canada’s requirements and the Sail Canada Cruising Boat Checklist, a fuller pre-departure list of the boat’s gear and systems.'],
    ]),
    ...group('sails', 'Sail handling', [
      ['Trimming', 'Ease the sheet until the sail just starts to luff, then bring it back in a little. Heading up means harden; bearing away means ease.'],
      ['Reading the jib telltales', 'Windward (inside) one lifting: trim in, or bear away. Leeward (outside) one fluttering: ease, or head up. Both streaming aft evenly: the air is flowing smoothly.'],
      ['Heaving to', 'Tack without releasing the jib sheet, so the jib is backed, then put the tiller to leeward and lash it. The boat sits almost stopped: a good way to pause, reef or deal with a problem.'],
      ['Dousing', 'Head to wind under power or at anchor, lower or furl the headsail, then the main, flake it on the boom and tie it with sail ties.'],
    ]),
  ],
  regs: group('licensing', 'Licensing', [
    ['Who needs a pleasure craft licence', 'Any pleasure craft powered by engines totalling 10 hp (7.5 kW) or more. From 31 December 2027, sailboats over 6 m will also need one, whatever their engine power.'],
    ['Licence term and fee', 'New, renewed and transferred licences are valid for 5 years and cost a $24 service fee (adjusted yearly for inflation).'],
    ['Where the licence number goes', 'On both sides of the bow, as far forward as practical and above the waterline, in block characters at least 7.5 cm (3 in) high, in a colour that contrasts with the hull.'],
  ]),
}
