import type { Section } from './types'
import { Callout, Legend, Recall, Steps } from '../components/ui'
import { LightsExplorer, RowTrainer, SoundSignals } from '../components/widgets/Rules'
import { WindScale, windCategory } from '../components/widgets/Safety'
import { fill, glossary, mc, multiFrom, num, tf } from '../quiz/helpers'
import { between, pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import type { LightVessel } from '../visuals/spec'
import { rowCase, type RowKind } from '../visuals/rightOfWay'

/* ============ 7. Navigation lights ============ */

const LIGHT_CASES: { vessel: LightVessel; aspect: () => number; ans: string; why: string }[] = [
  { vessel: 'sail', aspect: () => 0, ans: 'A sailboat under sail, heading straight at you', why: 'Red and green together with no white masthead light above: a sailing vessel seen bow-on.' },
  { vessel: 'power', aspect: () => 0, ans: 'A power-driven vessel heading straight at you', why: 'Red and green with a white masthead light above: a power-driven vessel (which includes a sailboat motoring) bow-on.' },
  { vessel: 'sail', aspect: () => between(60, 100), ans: 'A sailboat under sail, crossing from your left to your right', why: 'Only green: you’re looking at its starboard side, so it’s moving from left to right. No masthead light, so it’s under sail.' },
  { vessel: 'sail', aspect: () => between(260, 300), ans: 'A sailboat under sail, crossing from your right to your left', why: 'Only red: you’re looking at its port side, so it’s moving from right to left. No masthead light, so it’s under sail.' },
  { vessel: 'power', aspect: () => between(60, 100), ans: 'A power-driven vessel, crossing from your left to your right', why: 'Green plus a white masthead light: a power-driven vessel showing you its starboard side.' },
  { vessel: 'power', aspect: () => between(260, 300), ans: 'A power-driven vessel, crossing from your right to your left', why: 'Red plus a white masthead light: a power-driven vessel showing you its port side.' },
  { vessel: 'anchor', aspect: () => between(0, 359), ans: 'A vessel at anchor, or a vessel seen from astern', why: 'A single white light could be an anchor light or a sternlight. Watch it: a sternlight moves away.' },
]

const lightQ = (): Question => {
  const c = pick(LIGHT_CASES)
  const wrong = sample(LIGHT_CASES.filter(x => x.ans !== c.ans), 3).map(x => x.ans)
  return mc('You see these lights at night. What are you looking at?', c.ans, wrong, c.why, { type: 'lights', vessel: c.vessel, aspect: c.aspect() })
}

export const lights: Section = {
  id: 'lights',
  title: 'Navigation lights',
  short: 'Navigation lights',
  summary: 'Which lights you show under sail, under power and at anchor, their arcs, and reading other boats at night.',
  standard: 'Ashore knowledge, Section III (item 7)',
  lessons: [
    {
      id: 'arcs',
      title: 'Lights and their arcs',
      body: (
        <>
          <p>Lights are shown from <strong>sunset to sunrise</strong>, and in restricted visibility (fog, heavy rain). Each one shines over a fixed arc, so the lights you can see tell you which way another boat is pointing.</p>
          <Legend
            items={[
              ['Sidelights', 'Red to port, green to starboard. Each covers 112.5°, from dead ahead to 22.5° abaft the beam.'],
              ['Sternlight', 'White, 135°, shining aft.'],
              ['Masthead light', 'White, 225°, shining forward. Only for power-driven vessels (including a sailboat motoring). Under 12 m, a power-driven vessel may show an all-round white light instead of the masthead light and sternlight.'],
              ['Anchor light', 'White, all-round (360°), where it can best be seen.'],
              ['Unpowered boat under 6 m', 'A small sailboat (under 7 m) or rowboat shows the sailing lights if practicable; if not, it must have a flashlight or lantern showing white light, ready to show in time to prevent a collision.'],
            ]}
          />
          <p>The sidelight and sternlight arcs add up to the full circle: 112.5 + 112.5 + 135 = 360. Move the observer around the boat and watch which lights appear.</p>
          <LightsExplorer />
        </>
      ),
    },
    {
      id: 'reading',
      title: 'Reading lights at night',
      body: (
        <>
          <Legend
            items={[
              ['Red and green together', 'It’s pointing straight at you.'],
              ['Green only', 'You’re on its starboard side. It’s crossing from your left to your right.'],
              ['Red only', 'You’re on its port side. It’s crossing from your right to your left.'],
              ['White above the coloured light', 'It’s power-driven.'],
              ['Single white light', 'You’re astern of it, or it’s at anchor.'],
            ]}
          />
          <Callout tone="note" title="Red means you may need to act">
            <p>When two power-driven vessels cross, the one that sees the other’s <strong>red</strong> sidelight is the give-way vessel (the other is on its starboard side). Seeing <strong>green</strong> means you’re normally the stand-on vessel, but stay alert.</p>
          </Callout>
          <Callout tone="exam" title="Sample exam answers">
            <p>Sailing vessel under sail: port sidelight (red, 112.5°), starboard sidelight (green, 112.5°), sternlight (white, 135°). Under power: the same plus a masthead light (white, 225°).</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...Array.from({ length: 8 }, () => lightQ),
      fill('Navigation lights are shown from sunset to _____ (and in restricted visibility).', ['sunrise', 'dawn']),
      num('Through how many degrees does each sidelight shine?', 112.5, '°', 'Each sidelight covers 112.5°, from dead ahead to 22.5° abaft the beam.', 0.01),
      num('Through how many degrees does the sternlight shine?', 135, '°', undefined, 0),
      num('Through how many degrees does the masthead light shine?', 225, '°', undefined, 0),
      mc('What colour is the port sidelight?', 'Red', ['Green', 'White', 'Yellow']),
      multiFrom('Which lights does a sailboat show when sailing (engine off)? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight'], ['White masthead light', 'All-round red light', 'Flashing yellow light']),
      multiFrom('Which lights does a sailboat show when motoring? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight', 'White masthead light (225°)'], ['All-round green over white', 'Blue flashing light']),
      mc('What light does a boat show at anchor?', 'One white all-round light', ['Red and green sidelights', 'A white masthead light only', 'Two red lights']),
      mc('A sailboat under 7 m (or a rowboat) that can’t show the proper lights must have what ready?', 'A flashlight or lantern showing a white light, to show in time to prevent a collision', ['A flare to fire every 2 minutes', 'Nothing; it may not go out at night', 'A radar reflector']),
      tf('A tricolour light at the masthead may be used when motoring.', false, 'The tricolour replaces the sidelights and sternlight only while sailing. Under power you need the regular lights plus the masthead light.'),
      mc('You’re motoring at night. Off your starboard bow you see a red sidelight with a white light above it, and the bearing isn’t changing. What should you do?', 'Keep clear: you’re the give-way vessel', ['Hold course and speed: you’re stand-on', 'Turn to port across its bow', 'Speed up to pass ahead']),
    ],
  },
}

/* ============ 8. Rules of the road ============ */

const rowQ = (kind?: RowKind) => (): Question => {
  const c = rowCase(kind)
  const options = c.kind === 'headon' ? ['Both alter course to starboard', 'Boat A keeps clear', 'Boat B keeps clear'] : [`Boat ${c.answer} keeps clear`, `Boat ${c.answer === 'A' ? 'B' : 'A'} keeps clear`, 'Both alter course to starboard']
  return { kind: 'mcq', prompt: c.stem, options, answer: 0, explain: c.explain, visual: { type: 'row', scenario: c.scenario } }
}

const RULE_TERMS: [string, string][] = [
  ['Rule 5: Lookout', 'Keep a proper lookout at all times, by sight and hearing and every other available means.'],
  ['Rule 6: Safe speed', 'Always go at a speed that lets you take proper action to avoid a collision and stop in time.'],
  ['Rule 7: Risk of collision', 'If an approaching vessel’s compass bearing doesn’t change appreciably, risk of collision exists. It can exist even when the bearing is changing, especially with a large vessel, a tow, or at close range.'],
  ['Rule 8: Action to avoid collision', 'Action should be positive, made in plenty of time, and large enough to be readily apparent to the other vessel: early, substantial and obvious.'],
  ['Rule 9: Narrow channels', 'Keep as near to the starboard side of the channel as is safe. Vessels under 20 m and sailing vessels must not impede a vessel that can only navigate safely within the channel.'],
  ['Rule 10: Traffic separation schemes', 'Go with the flow in the correct lane, avoid crossing lanes but cross as nearly as possible at right angles if you must, and (if under 20 m or under sail) don’t impede power-driven vessels following the lane.'],
]

export const rules: Section = {
  id: 'rules',
  title: 'Rules of the road',
  short: 'Rules of the road',
  summary: 'The Collision Regulations: lookout, safe speed, who gives way, sound signals, fog and shipping lanes.',
  standard: 'Ashore knowledge, Section IV (items 19, 21) and afloat items 11, 15',
  lessons: [
    {
      id: 'conduct',
      title: 'Rules 5 to 10: conduct in any visibility',
      body: (
        <>
          <p>The Collision Regulations are Canada’s version of the international COLREGs. Rules 5 to 10 apply all the time, in any visibility.</p>
          <Legend items={RULE_TERMS.map(([a, b]) => [a, b])} />
          <Callout tone="note" title="Checking risk of collision">
            <p>Line the other boat up against a stanchion or a fixed point on your boat (or take a compass bearing). If it stays put while the range closes, you’re on a collision course. Big ships close fast: take action early.</p>
          </Callout>
          <p>
            <strong>Safe speed</strong> depends on: visibility; traffic density; how quickly your boat can stop and turn; background lights at night; wind, waves, current and nearby hazards; and your draft compared with the depth available.
          </p>
        </>
      ),
    },
    {
      id: 'giveway',
      title: 'Rules 11 to 18: who gives way',
      body: (
        <>
          <Legend
            items={[
              ['Sail, opposite tacks (Rule 12)', 'Port tack keeps clear of starboard tack.'],
              ['Sail, same tack (Rule 12)', 'Windward boat keeps clear of leeward boat.'],
              ['Overtaking (Rule 13)', 'The overtaking vessel keeps clear, whatever kind of vessel it is. You’re overtaking if you approach from more than 22.5° abaft the other’s beam.'],
              ['Head-on, power (Rule 14)', 'Both alter course to starboard and pass port to port. There is no stand-on vessel.'],
              ['Crossing, power (Rule 15)', 'The vessel that has the other on its own starboard side keeps clear.'],
              ['Give-way vessel (Rule 16)', 'Take early and substantial action to keep well clear.'],
              ['Stand-on vessel (Rule 17)', 'Keep your course and speed. You may act once it’s clear the give-way vessel isn’t taking proper action, and you must act if collision can’t be avoided by its action alone. A power-driven stand-on vessel should not turn to port for a vessel on its own port side.'],
              ['Pecking order (Rule 18)', 'Power gives way to sail; both give way to vessels engaged in fishing (with gear that restricts their manoeuvrability, not trolling lines), vessels restricted in their ability to manoeuvre, and vessels not under command, and should avoid impeding a vessel constrained by its draft. Rules 9, 10 and 13 (channels, traffic lanes and overtaking) come first.'],
            ]}
          />
          <Callout tone="warn" title="Sail doesn’t always win">
            <p>A sailboat with its engine running is power-driven. Any sailing vessel, and any vessel under 20 m, must not impede a vessel that can only navigate safely inside a narrow channel. And size counts in practice: a freighter can’t stop or turn for you.</p>
          </Callout>
          <p>Practise on random situations. Wind is from the top of the picture.</p>
          <RowTrainer />
        </>
      ),
    },
    {
      id: 'sound',
      title: 'Sound signals and restricted visibility',
      body: (
        <>
          <SoundSignals />
          <p>
            <strong>In fog or restricted visibility:</strong>
          </p>
          <Recall
            title="Actions to take in reduced visibility"
            items={['Determine and plot your position', 'Turn on navigation lights', 'Turn on the depth sounder', 'Slow down to a safe speed', 'Post a lookout (and listen)', 'Make the correct sound signals', 'Hoist the radar reflector', 'Avoid shipping traffic and charted hazards', 'Anchor if it’s feasible', 'Everyone in PFDs']}
          />
          <p>Boats under 12 m don’t have to give the full fog signals, but if they don’t, they must make some other efficient sound signal at least every 2 minutes.</p>
          <p>
            <strong>Commercial traffic lanes:</strong> keep out of them where you can. If you must cross, cross at right angles and as quickly as possible. Vessels under 20 m and sailing vessels must not impede power-driven vessels following the lane. Monitor the local traffic channel and channel 16, stay visible, and remember ships have a blind zone that can stretch hundreds of metres ahead of the bow.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...Array.from({ length: 3 }, () => rowQ('opposite')),
      ...Array.from({ length: 2 }, () => rowQ('same')),
      rowQ('overtaking'),
      rowQ('headon'),
      rowQ('crossing'),
      rowQ('crossing'),
      rowQ('powersail'),
      ...glossary(RULE_TERMS, { noun: 'rule', fillable: false }),
      mc('Which is the preferred side when overtaking another vessel?', 'There is none; the overtaking vessel just has to keep clear', ['Always the port side', 'Always the starboard side', 'The windward side']),
      fill('There is no stand-on vessel when two _____ vessels meet head-on (on reciprocal or nearly reciprocal courses).', ['power driven', 'power', 'power-driven', 'motor', 'powered']),
      mc('How can you tell if risk of collision exists?', 'The other vessel’s compass bearing stays steady as the range closes', ['It is flying a flag', 'It sounds one short blast', 'Its bearing changes quickly']),
      mc('Action to avoid collision should be…', 'Early, substantial and obvious (positive, in ample time, readily apparent)', ['Late, small and subtle', 'Only taken by the stand-on vessel', 'Signalled by radio first']),
      mc('In a narrow channel, which side should you keep to?', 'Starboard', ['Port', 'The middle', 'Whichever side is deeper']),
      multiFrom('Which are factors in deciding safe speed? (Select all that apply.)', ['Visibility', 'Traffic density', 'Your boat’s stopping distance and turning ability', 'Wind, waves and current', 'Background lights at night', 'Draft compared with available depth'], ['The colour of your hull', 'How many people are aboard', 'Whether you are late for dinner']),
      mc('One prolonged blast followed by two short blasts in fog means…', 'A sailing vessel underway (or restricted, fishing, towing)', ['A power vessel making way', 'A vessel at anchor', 'I am altering course to port']),
      mc('A power-driven vessel making way in fog sounds…', 'One prolonged blast at least every 2 minutes', ['Two short blasts every minute', 'A rapid bell for 5 seconds', 'Five short blasts']),
      { kind: 'match', prompt: 'Match the manoeuvring signal to its meaning.', pairs: [['One short blast', 'Altering course to starboard'], ['Two short blasts', 'Altering course to port'], ['Three short blasts', 'Operating astern propulsion'], ['Five or more short', 'Doubt or danger']] },
      mc('You must cross a shipping lane. How?', 'At right angles, as quickly as possible', ['Diagonally to spend less time turning', 'Along the lane until you find a gap', 'Slowly, so ships can see you']),
      multiFrom('Actions in reduced visibility include… (Select all that apply.)', ['Plot your position', 'Turn on navigation lights', 'Slow down', 'Post a lookout', 'Make sound signals', 'Hoist the radar reflector'], ['Turn off the depth sounder to save power', 'Speed up to get home sooner', 'Go below to keep warm']),
      tf('A sailboat motoring with its sails down is a power-driven vessel under the rules.', true),
      tf('An overtaking sailboat has right of way over the slower motorboat it is passing.', false, 'An overtaking vessel always keeps clear, sail or power.'),
    ],
  },
}

/* ============ 9. Canadian regulations ============ */

const ACTS: [string, string][] = [
  ['Canada Shipping Act, 2001', 'The main federal law for shipping and boating, under which most boating regulations are made. Includes the duty to help people in danger.'],
  ['Small Vessel Regulations', 'Safety equipment, construction standards, capacity plates, licensing and safe operation of small boats.'],
  ['Collision Regulations', 'The rules of the road: lights, sound signals, and who gives way.'],
  ['Vessel Operation Restriction Regulations', 'Local restrictions on specific waters, such as speed limits, no-motor zones and rules on towing.'],
  ['Competency of Operators of Pleasure Craft Regulations', 'Proof of competency (such as the PCOC) and age and horsepower limits for operators.'],
  ['Contraventions Act', 'Lets officers issue tickets with fines for many regulatory offences instead of going to court.'],
  ['Criminal Code of Canada', 'Serious offences such as impaired or dangerous operation, and failing to stop and help at an accident.'],
]

const VESSEL_TERMS: [string, string][] = [
  ['Pleasure craft', 'A boat used for recreation or pleasure, not for commercial purposes.'],
  ['Power-driven vessel', 'Any vessel propelled by machinery, including a sailboat with its engine running.'],
  ['Sailing vessel', 'A vessel under sail, provided any machinery is not being used.'],
  ['Recommended gross load capacity', 'The maximum combined weight of people, engine, fuel and gear the boat should carry.'],
  ['Capacity plate', 'A label on boats up to 6 m designed for a motor, showing the recommended maximum load, number of people and engine power.'],
  ['Compliance notice', 'A builder’s label stating that the boat met Canadian construction standards when built.'],
  ['Recommended safe limit of engine power', 'The largest engine the boat is designed to carry safely.'],
]

export const regs: Section = {
  id: 'regs',
  title: 'Canadian regulations',
  short: 'Canadian regulations',
  summary: 'The laws that apply to boaters, vessel definitions, licensing, and the publications you need.',
  standard: 'Ashore knowledge, Section IV (items 20, 22)',
  lessons: [
    {
      id: 'definitions',
      title: 'Vessel definitions and labels',
      body: (
        <>
          <Legend items={VESSEL_TERMS.map(([a, b]) => [a, b])} />
          <Callout tone="note" title="Basic Cruising and the PCOC">
            <p>Once you’re awarded the Basic Cruising standard, you can apply for a Pleasure Craft Operator Card without writing another exam.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'licensing',
      title: 'Licensing',
      body: (
        <>
          <p>A pleasure craft licence is needed for any pleasure craft powered by one or more engines totalling <strong>10 hp (7.5 kW) or more</strong>, which includes many auxiliary sailboats. Since 31 December 2025, new, renewed and transferred licences are valid for <strong>5 years</strong> and cost a <strong>$24</strong> service fee (adjusted yearly for inflation); licences that had no expiry date have now been given one. Keep proof of the licence aboard and update it if your details change. (A boat registered in the Canadian Register of Vessels doesn’t need a licence; it follows the registry’s own marking rules instead.)</p>
          <Legend
            items={[
              ['Where', 'On both sides of the bow, as far forward as practical, above the waterline, where it can be easily seen.'],
              ['How', 'Block characters at least 7.5 cm (3 in) high, in a colour that contrasts with the hull.'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'acts',
      title: 'Acts, regulations and publications',
      body: (
        <>
          <Legend items={ACTS.map(([a, b]) => [a, b])} />
          <p>The Navigation Safety Regulations, 2020 (which replaced the old Charts and Nautical Publications Regulations) set the charts and publications a vessel must carry. A boat under 100 gross tonnage is exempt only if the person navigating has enough local knowledge of the routes, lights, buoys, hazards, tides, currents and weather. In unfamiliar waters you don’t, so a 10 m boat needs the most recent:</p>
          <Recall title="Charts and publications" items={['Charts for the area, at their largest scale (and the Canadian Hydrographic Service chart catalogue)', 'Annual edition of Notices to Mariners', 'Sailing Directions', 'Tide and Current Tables', 'List of Lights, Buoys and Fog Signals', 'Radio Aids to Marine Navigation (if the boat must carry a radio)']} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...glossary(ACTS, { noun: 'act or regulation', fillable: false }),
      ...glossary(VESSEL_TERMS, { noun: 'term', fillable: false, groups: [['Capacity plate', 'Compliance notice', 'Recommended gross load capacity', 'Recommended safe limit of engine power']] }),
      num('A pleasure craft licence is required when the boat’s engine power is at least how many horsepower?', 10, 'hp', '10 hp (7.5 kW) or more.', 0),
      num('Licence numbers must be at least how many centimetres high?', 7.5, 'cm', undefined, 0.01),
      num('Since 31 December 2025, how many years is a new or renewed pleasure craft licence valid for?', 5, 'years', 'New, renewed and transferred licences are valid for 5 years, with a $24 service fee.', 0),
      mc('Where must the licence number be displayed?', 'Both sides of the bow, above the waterline', ['On the transom only', 'On the mainsail', 'Inside the cabin']),
      mc('Which regulations set the safety equipment you must carry?', 'Small Vessel Regulations', ['Contraventions Act', 'Vessel Operation Restriction Regulations', 'Criminal Code']),
      mc('Impaired operation of a boat is an offence under…', 'The Criminal Code of Canada', ['The Small Vessel Regulations only', 'The Contraventions Act only', 'No law; it only applies to cars']),
      mc('Which act lets officers give you a ticket for a regulatory offence?', 'Contraventions Act', ['Canada Shipping Act, 2001', 'Collision Regulations', 'Competency of Operators of Pleasure Craft Regulations']),
      multiFrom('Which publications should a 10 m boat carry in unfamiliar waters? (Select all that apply.)', ['Charts at the largest scale', 'Sailing Directions', 'Tide and Current Tables', 'List of Lights, Buoys and Fog Signals', 'Annual edition of Notices to Mariners'], ['The owner’s manual for the stereo', 'A road atlas', 'A cookbook']),
      tf('A sailboat motoring with sails up but engine running is a sailing vessel.', false, 'Any vessel using its engine is power-driven.'),
      tf('After earning Basic Cruising you can apply for the PCOC without another exam.', true),
    ],
  },
}

/* ============ 10. Weather ============ */

const windQ = (): Question => {
  const kn = pick([8, 10, 14, 16, 18, 24, 28, 30, 38, 42, 52, 58])
  const cat = windCategory(kn)
  const all = ['Light winds', 'Moderate winds', 'Strong winds: strong wind warning', 'Gale warning', 'Storm warning']
  return mc(`The forecast calls for winds of ${kn} knots. Which category is that?`, cat.name, all.filter(a => a !== cat.name).slice(0, 3), `${cat.name}: ${cat.range}.`)
}

export const weather: Section = {
  id: 'weather',
  title: 'Weather',
  short: 'Weather',
  summary: 'Where to get forecasts, what the wind categories and warnings mean, and local hazards like thunderstorms.',
  standard: 'Ashore knowledge, Section V (items 23–25)',
  lessons: [
    {
      id: 'sources',
      title: 'Getting a forecast',
      body: (
        <>
          <Legend
            items={[
              ['Static forecasts', 'Text marine forecasts and warnings from Environment Canada: the website, the WeatherCAN app, and the continuous marine broadcast on VHF weather channels.'],
              ['Dynamic visualizations', 'Apps such as Windy or PredictWind that animate forecast models on a map, so you can see wind changing hour by hour.'],
              ['Other sources', 'Commercial radio, the airport weather office, weather websites, and your own eyes on the sky.'],
            ]}
          />
          <p>Before you go, decide: is it safe for this boat and this crew? What will change over the next six hours, and what does that mean for the plan? If the forecast says “increasing to 20 knots this afternoon”, plan to be home before then.</p>
        </>
      ),
    },
    {
      id: 'wind',
      title: 'Wind categories and warnings',
      body: (
        <>
          <WindScale />
          <Legend
            items={[
              ['Light winds', 'Under 12 knots.'],
              ['Moderate winds', '12 to 19 knots.'],
              ['Strong winds', '20 to 33 knots.'],
              ['Strong wind warning', '20 to 33 knots. Only issued for certain areas and seasons (on the Great Lakes, 1 May to 30 November).'],
              ['Gale warning', '34 to 47 knots.'],
              ['Storm warning', '48 to 63 knots.'],
              ['Hurricane force wind warning', '64 knots and over.'],
              ['Note', 'Warning speeds exclude gusts.'],
            ]}
          />
          <Callout tone="exam" title="Heads up on the answer key">
            <p>Environment Canada defines a strong wind warning as 20–33 knots. The sample answer key in the course handout lists 22–33. Ask your instructor which they’ll mark, but the gale (34–47) and storm (48–63) numbers match.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'local',
      title: 'Local weather hazards',
      body: (
        <>
          <Legend
            items={[
              ['Thunderstorms', 'Towering cumulonimbus with an anvil top, distant thunder, lightning, static on AM radio. Warning time: from under an hour to a few hours. Hazards: violent gusty winds, squalls, lightning, heavy rain or hail, poor visibility, waterspouts.'],
              ['Squall lines and gust fronts', 'A dark roll cloud and a line of whitecaps racing towards you. Warning time: minutes.'],
              ['Fog', 'Warm moist air over cold water, or cold air over warmer water. Can form quickly.'],
              ['Sea and lake breezes', 'Afternoon onshore winds that build on sunny days and die at evening.'],
              ['Funnelling and gusts', 'Wind accelerating between hills, islands and buildings.'],
            ]}
          />
          <Steps
            items={['Watch the sky and check forecasts and radar through the day.', 'Reef early, before the wind arrives.', 'Head for shelter or open water away from a lee shore.', 'Get everyone in PFDs, secure loose gear, close hatches.', 'In lightning, keep low and away from the mast and rigging.']}
          />
          <Recall title="Signs of deteriorating weather" items={['High cirrus clouds thickening and lowering', 'A halo around the sun or moon', 'Backing wind (shifting anticlockwise)', 'A falling barometer', 'Cumulus clouds building upwards']} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...Array.from({ length: 5 }, () => windQ),
      { kind: 'match', prompt: 'Match each warning to its wind speed.', pairs: [['Strong wind warning', '20–33 knots'], ['Gale warning', '34–47 knots'], ['Storm warning', '48–63 knots'], ['Hurricane force warning', '64+ knots']] },
      mc('What wind speed defines a gale warning?', '34 to 47 knots', ['20 to 33 knots', '48 to 63 knots', '12 to 19 knots']),
      mc('What wind speed defines a storm warning?', '48 to 63 knots', ['34 to 47 knots', '64 knots and over', '20 to 33 knots']),
      mc('What is the wind range for moderate winds?', '12 to 19 knots', ['Under 12 knots', '20 to 33 knots', '5 to 10 knots']),
      multiFrom('Which are reliable sources of marine weather? (Select all that apply.)', ['VHF weather broadcast', 'Environment Canada website', 'Commercial radio', 'Airport weather office', 'Windy or PredictWind'], ['A horoscope', 'The colour of the water at the dock']),
      multiFrom('Which hazards are associated with thunderstorms? (Select all that apply.)', ['Violent gusty winds', 'Lightning', 'Heavy rain or hail', 'Decreased visibility', 'Waterspouts'], ['Fog that lasts for days', 'Ice on the deck in summer', 'Very calm, steady winds']),
      multiFrom('Which are signs of deteriorating weather? (Select all that apply.)', ['Cirrus clouds thickening', 'A halo around the sun or moon', 'A backing wind', 'A falling barometer'], ['A rising barometer', 'Clear, cloudless skies all day', 'Seagulls sitting on the dock']),
      mc('Windy and PredictWind are examples of…', 'Dynamic visualization forecasts', ['Static text forecasts', 'Tide tables', 'Notices to Mariners']),
      mc('The Basic Cruising standard covers sailing in winds of about…', 'Under 15 knots', ['Under 25 knots', 'Under 35 knots', 'Any wind']),
      mc('How much warning do you usually get from a squall line?', 'Minutes', ['Days', 'About a week', 'None ever']),
      tf('When checking a forecast you should think about what will change over the next six hours.', true),
      tf('Fog only forms in the early morning.', false),
    ],
  },
}
