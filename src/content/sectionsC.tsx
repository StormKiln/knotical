import type { Section } from './types'
import { Callout, Legend, Recall, Steps } from '../components/ui'
import { LightsExplorer, RowTrainer, SoundSignals } from '../components/widgets/Rules'
import { WindScale, windCategory } from '../components/widgets/Safety'
import { fill, glossary, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'
import { explainGlossary } from './explain'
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
      ...inLesson('arcs', [
        fill('Navigation lights are shown from sunset to _____ (and in restricted visibility).', ['sunrise', 'dawn'], 'Handout answer: from sunset to sunrise, and in restricted visibility such as fog or heavy rain.'),
        num('Through how many degrees does each sidelight shine?', 112.5, '°', 'Each sidelight covers 112.5°, from dead ahead to 22.5° abaft the beam.', 0.01),
        num('Through how many degrees does the sternlight shine?', 135, '°', 'The white sternlight covers the 135° astern that the two sidelights don’t: 112.5 + 112.5 + 135 = 360.', 0),
        num('Through how many degrees does the masthead light shine?', 225, '°', 'The white masthead light shines forward over 225°, the same arc as both sidelights together (2 × 112.5°).', 0),
        mc('What colour is the port sidelight?', 'Red', ['Green', 'White', 'Yellow'], 'Port is red, starboard is green. “Port wine is red” and port and left both have four letters.'),
        mc('Each sidelight shines from dead ahead to how far aft?', '22.5° abaft the beam', ['Exactly abeam', 'Dead astern', '45° abaft the beam'], '90° to the beam plus 22.5° beyond it gives the 112.5° arc. Approaching from more than 22.5° abaft the beam you see only the sternlight, which is also the test for overtaking.'),
        multiFrom('Which lights does a sailboat show when sailing (engine off)? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight'], ['White masthead light', 'All-round red light', 'Flashing yellow light'], 'Handout answer: port sidelight (red, 112.5°), starboard sidelight (green, 112.5°) and sternlight (white, 135°). No masthead light while sailing.'),
        multiFrom('Which lights does a sailboat show when motoring? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight', 'White masthead light (225°)'], ['All-round green over white', 'Blue flashing light'], 'Handout answer: as for sail, plus the masthead light (white, 225°). With the engine running it’s a power-driven vessel, even with sails up.'),
        mc('What light does a boat show at anchor?', 'One white all-round light', ['Red and green sidelights', 'A white masthead light only', 'Two red lights'], 'One white all-round (360°) light where it can best be seen. Sidelights and sternlight go off at anchor.'),
        mc('A sailboat under 7 m (or a rowboat) that can’t show the proper lights must have what ready?', 'A flashlight or lantern showing a white light, to show in time to prevent a collision', ['A flare to fire every 2 minutes', 'Nothing; it may not go out at night', 'A radar reflector'], 'It should show sidelights and a sternlight if practicable. If not, it must have a white flashlight or lantern ready to show in time to prevent a collision. This covers the unpowered boat under 6 m in the standard.'),
        tf('A tricolour light at the masthead may be used when motoring.', false, 'The tricolour replaces the sidelights and sternlight only while sailing. Under power you need the regular lights plus the masthead light.'),
        tf('A sailing vessel under 20 m may combine its sidelights and sternlight into one tricolour lantern at the masthead.', true, 'Rule 25 allows it for sailing vessels under 20 m, while under sail only. Being high up, it’s easier to see over waves.'),
        mc('A power-driven vessel under 12 m may replace its masthead light and sternlight with what?', 'One all-round white light (with its sidelights)', ['Nothing; it needs no white light', 'A flashing yellow light', 'A second pair of sidelights'], 'Rule 23: a power-driven vessel under 12 m may show sidelights plus a single all-round white light instead of the masthead light and sternlight.'),
      ]),
      ...inLesson('reading', [
        ...Array.from({ length: 8 }, () => lightQ),
        mc('You’re motoring at night. Off your starboard bow you see a red sidelight with a white light above it, and the bearing isn’t changing. What should you do?', 'Keep clear: you’re the give-way vessel', ['Hold course and speed: you’re stand-on', 'Turn to port across its bow', 'Speed up to pass ahead'], 'Red with a white masthead light is a power-driven vessel showing you its port side, and it’s on your starboard side on a steady bearing: risk of collision. Two power-driven vessels crossing: the one with the other on its starboard side gives way. Turn to starboard and pass astern of it.'),
        mc('At night you see a single green light, with no white light above it, moving across your bow. What is it?', 'A sailboat under sail showing you its starboard side', ['A power-driven vessel heading straight at you', 'A vessel at anchor', 'A sailboat seen from astern'], 'Green only means you see its starboard side; with no masthead light above it, it’s under sail.'),
      ]),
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
      ...inLesson('conduct', [
        ...explainGlossary(glossary(RULE_TERMS, { noun: 'rule', fillable: false }), RULE_TERMS),
        mc('How can you tell if risk of collision exists?', 'The other vessel’s compass bearing stays steady as the range closes', ['It is flying a flag', 'It sounds one short blast', 'Its bearing changes quickly'], 'Rule 7: a steady bearing with decreasing range means risk of collision. Even a changing bearing can be risky with a big ship, a tow, or at close range.'),
        mc('Action to avoid collision should be…', 'Early, substantial and obvious (positive, in ample time, readily apparent)', ['Late, small and subtle', 'Only taken by the stand-on vessel', 'Signalled by radio first'], 'Rule 8: positive, made in ample time and large enough to be readily apparent to the other vessel. Small, late changes of course are hard to see and confuse the other skipper.'),
        mc('In a narrow channel, which side should you keep to?', 'Starboard', ['Port', 'The middle', 'Whichever side is deeper'], 'Rule 9: keep as near to the starboard side of the channel as is safe and practicable, so oncoming traffic passes port to port.'),
        multiFrom('Which are factors in deciding safe speed? (Select all that apply.)', ['Visibility', 'Traffic density', 'Your boat’s stopping distance and turning ability', 'Wind, waves and current', 'Background lights at night', 'Draft compared with available depth'], ['The colour of your hull', 'How many people are aboard', 'Whether you are late for dinner'], 'Rule 6: visibility, traffic, how your boat stops and turns, background lights, wind, sea, current and hazards, and draft versus depth.'),
      ]),
      ...inLesson('giveway', [
        ...Array.from({ length: 3 }, () => rowQ('opposite')),
        ...Array.from({ length: 2 }, () => rowQ('same')),
        rowQ('overtaking'),
        rowQ('headon'),
        rowQ('crossing'),
        rowQ('crossing'),
        rowQ('powersail'),
        mc('Which is the preferred side when overtaking another vessel?', 'There is none; the overtaking vessel just has to keep clear', ['Always the port side', 'Always the starboard side', 'The windward side'], 'Handout answer: there is none, you just need to keep clear. Rule 13 makes the overtaking vessel responsible until it is past and clear, whichever side it passes.'),
        fill('There is no stand-on vessel when two _____ vessels meet head-on (on reciprocal or nearly reciprocal courses).', ['power driven', 'power', 'power-driven', 'motor', 'powered'], 'Handout answer: power-driven vessels on reciprocal or nearly reciprocal courses. Both alter course to starboard and pass port to port (Rule 14).'),
        mc('When are you overtaking another vessel?', 'When you come up on it from more than 22.5° abaft its beam', ['Whenever you are faster', 'Only when you pass on its port side', 'When you are within 100 m of it'], 'Rule 13: approaching from more than 22.5° abaft the beam, where at night you would see only its sternlight. Once overtaking, you keep clear until past and clear.'),
        mc('You are the stand-on vessel. What must you do?', 'Keep your course and speed, but act if the give-way vessel isn’t taking proper action', ['Alter course early to make room', 'Speed up to get clear', 'Always turn to port'], 'Rule 17: hold course and speed so the give-way vessel can predict you. You may act once it’s clear the other vessel isn’t, and must act if collision can’t be avoided by its action alone.'),
        mc('You are on port tack and can’t tell whether a boat to windward is on port or starboard tack. What do you do?', 'Keep clear of it', ['Hold your course; it must keep clear', 'Hail it and wait', 'Tack immediately onto starboard'], 'Rule 12: if a port-tack vessel sees a vessel to windward and can’t determine which tack it’s on, it keeps out of the way.'),
        mc('A sailboat under sail meets a vessel engaged in fishing with nets. Who keeps clear?', 'The sailboat', ['The fishing vessel', 'Both alter to starboard', 'Whoever is faster'], 'Rule 18: a sailing vessel keeps out of the way of vessels not under command, restricted in their ability to manoeuvre, and engaged in fishing (with gear that restricts manoeuvrability; trolling lines don’t count).'),
        tf('A sailboat motoring with its sails down is a power-driven vessel under the rules.', true, 'Any vessel propelled by machinery is power-driven, so it follows the power-driven rules and shows a masthead light.'),
        tf('An overtaking sailboat has right of way over the slower motorboat it is passing.', false, 'An overtaking vessel always keeps clear, sail or power. Rule 13 comes before the power-gives-way-to-sail rule.'),
      ]),
      ...inLesson('sound', [
        mc('One prolonged blast followed by two short blasts in fog means…', 'A sailing vessel underway (or restricted, fishing, towing)', ['A power vessel making way', 'A vessel at anchor', 'I am altering course to port'], 'Rule 35: one prolonged and two short at least every 2 minutes is sounded by sailing vessels, and by vessels not under command, restricted, constrained by draft, fishing or towing.'),
        mc('A power-driven vessel making way in fog sounds…', 'One prolonged blast at least every 2 minutes', ['Two short blasts every minute', 'A rapid bell for 5 seconds', 'Five short blasts'], 'Rule 35: one prolonged blast (4 to 6 seconds) at intervals of not more than 2 minutes. Two prolonged means underway but stopped.'),
        mc('In fog you hear a bell rung rapidly for about 5 seconds, once a minute. What is it?', 'A vessel at anchor', ['A sailing vessel underway', 'A power vessel making way', 'A vessel in distress'], 'Rule 35: a vessel at anchor rings a bell rapidly for about 5 seconds at intervals of not more than 1 minute.'),
        tf('A boat under 12 m doesn’t have to make the full fog signals, but must make some other efficient sound signal at least every 2 minutes.', true, 'Rule 35 lets vessels under 12 m skip the prescribed signals, provided they make some other efficient sound signal at intervals of not more than 2 minutes.'),
        { kind: 'match', prompt: 'Match the manoeuvring signal to its meaning.', pairs: [['One short blast', 'Altering course to starboard'], ['Two short blasts', 'Altering course to port'], ['Three short blasts', 'Operating astern propulsion'], ['Five or more short', 'Doubt or danger']], explain: 'Rule 34, power-driven vessels in sight of one another: one short, altering to starboard; two short, altering to port; three short, operating astern propulsion. Five or more short and rapid blasts: I doubt your intentions.' },
        mc('You must cross a shipping lane. How?', 'At right angles, as quickly as possible', ['Diagonally to spend less time turning', 'Along the lane until you find a gap', 'Slowly, so ships can see you'], 'Rule 10: avoid crossing lanes, but if you must, cross on a heading as nearly as practicable at right angles to the traffic flow, and get across without delay.'),
        multiFrom('What are your responsibilities near a commercial traffic lane? (Select all that apply.)', ['Don’t impede power-driven vessels following the lane', 'Cross at right angles if you must cross', 'Monitor channel 16 and the local traffic channel', 'Remember ships have a large blind zone ahead'], ['Ships must keep clear of sailboats in the lane', 'Sail along the middle of the lane for the best wind', 'Cross diagonally to save time'], 'Vessels under 20 m and sailing vessels must not impede vessels following the lane (Rule 10). Keep out where you can, cross at right angles, listen on the radio and stay visible.'),
        multiFrom('Actions in reduced visibility include… (Select all that apply.)', ['Plot your position', 'Turn on navigation lights', 'Slow down', 'Post a lookout', 'Make sound signals', 'Hoist the radar reflector', 'Turn on the depth sounder', 'Anchor if feasible'], ['Turn off the depth sounder to save power', 'Speed up to get home sooner', 'Go below to keep warm'], 'Handout answer: determine and plot your position, turn on navigation lights and the depth sounder, slow down, post a lookout, make sound signals, hoist the radar reflector, avoid traffic and charted hazards, and anchor if feasible.'),
      ]),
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
          <p>A pleasure craft licence is needed for any pleasure craft powered by one or more engines totalling <strong>10 hp (7.5 kW) or more</strong>, which includes many auxiliary sailboats. Since 31 December 2025, new, renewed and transferred licences are valid for <strong>5 years</strong> and cost a <strong>$24</strong> service fee (adjusted yearly for inflation); licences that had no expiry date have now been given one. Keep proof of the licence aboard and update it if your details change. From <strong>31 December 2027</strong>, sailboats (wind-powered pleasure craft) <strong>over 6 m</strong> will also need a licence, whatever their engine power. (A boat registered in the Canadian Register of Vessels doesn’t need a licence; it follows the registry’s own marking rules instead.)</p>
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
      ...inLesson('definitions', [
        ...explainGlossary(glossary(VESSEL_TERMS, { noun: 'term', fillable: false, groups: [['Capacity plate', 'Compliance notice', 'Recommended gross load capacity', 'Recommended safe limit of engine power']] }), VESSEL_TERMS),
        tf('A sailboat motoring with sails up but engine running is a sailing vessel.', false, 'Any vessel using its engine is power-driven, even with sails up.'),
        tf('After earning Basic Cruising you can apply for the PCOC without another exam.', true, 'The Sail Canada standard says candidates awarded Basic Cruising may apply for a Pleasure Craft Operator Card without any additional examination.'),
      ]),
      ...inLesson('licensing', [
        num('A pleasure craft licence is required when the boat’s engine power is at least how many horsepower?', 10, 'hp', '10 hp (7.5 kW) or more in total, which includes many auxiliary sailboats. From 31 December 2027, sailboats over 6 m will need a licence whatever their engine.', 0),
        num('Licence numbers must be at least how many centimetres high?', 7.5, 'cm', 'Block characters at least 7.5 cm (3 in) high, in a colour that contrasts with the hull.', 0.01),
        num('Since 31 December 2025, how many years is a new or renewed pleasure craft licence valid for?', 5, 'years', 'New, renewed and transferred licences are valid for 5 years, with a $24 fee (indexed to inflation each April).', 0),
        mc('Where must the licence number be displayed?', 'Both sides of the bow, above the waterline', ['On the transom only', 'On the mainsail', 'Inside the cabin'], 'On both sides of the bow, as far forward as practical, above the waterline and where it can easily be seen.'),
        tf('A sailboat over 6 m with no engine will never need a pleasure craft licence.', false, 'Amendments to the Small Vessel Regulations (SOR/2025-272) require a licence for wind-powered pleasure craft over 6 m from 31 December 2027, whatever their engine power.'),
      ]),
      ...inLesson('acts', [
        ...explainGlossary(glossary(ACTS, { noun: 'act or regulation', fillable: false }), ACTS),
        mc('Which regulations set the safety equipment you must carry?', 'Small Vessel Regulations', ['Contraventions Act', 'Vessel Operation Restriction Regulations', 'Criminal Code'], 'The Small Vessel Regulations (under the Canada Shipping Act, 2001) list the required safety equipment by boat type and length.'),
        mc('Impaired operation of a boat is an offence under…', 'The Criminal Code of Canada', ['The Small Vessel Regulations only', 'The Contraventions Act only', 'No law; it only applies to cars'], 'Impaired or dangerous operation of a vessel is a Criminal Code offence, with the same penalties as driving a car.'),
        mc('Which act lets officers give you a ticket for a regulatory offence?', 'Contraventions Act', ['Canada Shipping Act, 2001', 'Collision Regulations', 'Competency of Operators of Pleasure Craft Regulations'], 'The Contraventions Act lets many regulatory offences be handled with a ticket and fine instead of going to court.'),
        mc('Speed limits and no-motor zones on a particular lake come from which regulations?', 'Vessel Operation Restriction Regulations', ['Collision Regulations', 'Small Vessel Regulations', 'Competency of Operators of Pleasure Craft Regulations'], 'The Vessel Operation Restriction Regulations set local restrictions on specific waters: speed limits, no-motor or no-power zones, and towing rules.'),
        multiFrom('Which publications should a 10 m boat carry in unfamiliar waters? (Select all that apply.)', ['Charts at the largest scale', 'Sailing Directions', 'Tide and Current Tables', 'List of Lights, Buoys and Fog Signals', 'Annual edition of Notices to Mariners'], ['The owner’s manual for the stereo', 'A road atlas', 'A cookbook'], 'Without local knowledge, the Navigation Safety Regulations, 2020 require the most recent charts at the largest scale, Sailing Directions, Tide and Current Tables, the List of Lights, Buoys and Fog Signals, the annual Notices to Mariners and Radio Aids to Marine Navigation.'),
        tf('A small boat is exempt from carrying charts and publications only if the person navigating has enough local knowledge of the waters.', true, 'Vessels under 100 gross tonnage are exempt only when the person navigating knows the local routes, lights, buoys, hazards, tides, currents and weather well enough. In unfamiliar waters, you don’t.'),
      ]),
    ],
  },
}

/* ============ 10. Weather ============ */

const windQ = (): Question => {
  const kn = pick([8, 10, 14, 16, 18, 24, 28, 30, 38, 42, 52, 58])
  const cat = windCategory(kn)
  const all = ['Light winds', 'Moderate winds', 'Strong winds: strong wind warning', 'Gale warning', 'Storm warning']
  const note = cat.name.startsWith('Strong') ? ' (Environment Canada’s range; the handout answer key says 22–33 for a strong wind warning)' : ''
  return mc(`The forecast calls for winds of ${kn} knots. Which category is that?`, cat.name, sample(all.filter(a => a !== cat.name), 3), `${kn} knots falls in the ${cat.range} band${note}: ${cat.name.toLowerCase()}.${kn >= 15 ? ' That is beyond the Basic Cruising scope of under 15 knots.' : ''}`)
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
              ['Strong wind warning', '20 to 33 knots. Only issued for certain areas and seasons (on the Great Lakes, 1 May to 30 November). The handout’s answer key says 22–33.'],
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
      ...inLesson('sources', [
        multiFrom('Which are reliable sources of marine weather? (Select all that apply.)', ['VHF weather broadcast', 'Environment Canada website', 'Commercial radio', 'Airport weather office', 'Windy or PredictWind'], ['A horoscope', 'The colour of the water at the dock'], 'Handout answer: VHF radio, commercial radio stations, the airport weather office, weather websites and the Environment Canada website. Windy and PredictWind are the dynamic visualizations named in the standard.'),
        mc('Windy and PredictWind are examples of…', 'Dynamic visualization forecasts', ['Static text forecasts', 'Tide tables', 'Notices to Mariners'], 'They animate forecast models on a map so you can see the wind change hour by hour. Environment Canada’s text forecasts are static forecasts.'),
        mc('When reading the forecast before you go, which time window does the standard ask you to think about?', 'The next six hours', ['The next 15 minutes', 'The next week', 'Only the current conditions'], 'Decide whether it’s safe to set sail now, then what will change over the next six hours and what that means for the day’s plan.'),
        mc('The forecast says “winds light, increasing to 20 knots this afternoon”. What is the best plan for a Basic Cruising crew?', 'Plan to be back, or reefed and near shelter, before the wind arrives', ['Go out in the afternoon when the wind is better', 'Ignore it; forecasts are often wrong', 'Wait for the gale warning before deciding'], '20 knots is beyond the Basic Cruising scope of under 15 knots. Use the forecast to time the day so you’re home before conditions build.'),
        tf('When checking a forecast you should think about what will change over the next six hours.', true, 'The standard asks you to decide what changes are forecast over the next six hours and how they affect the day’s plans.'),
      ]),
      ...inLesson('wind', [
        ...Array.from({ length: 5 }, () => windQ),
        { kind: 'match', prompt: 'Match each Environment Canada warning to its wind speed.', pairs: [['Strong wind warning', '20–33 knots'], ['Gale warning', '34–47 knots'], ['Storm warning', '48–63 knots'], ['Hurricane force warning', '64+ knots']], explain: 'Environment Canada: strong wind 20–33 knots, gale 34–47, storm 48–63, hurricane force 64 and over (sustained winds, not gusts). The handout’s answer key gives 22–33 for a strong wind warning; the gale and storm ranges match.' },
        mc('What wind speed defines a gale warning?', '34 to 47 knots', ['20 to 33 knots', '48 to 63 knots', '12 to 19 knots'], 'Gale warning: 34 to 47 knots (handout and Environment Canada agree).'),
        mc('What wind speed defines a storm warning?', '48 to 63 knots', ['34 to 47 knots', '64 knots and over', '20 to 33 knots'], 'Storm warning: 48 to 63 knots. 64 and over is a hurricane force wind warning.'),
        mc('Environment Canada issues a strong wind warning for sustained winds of…', '20 to 33 knots', ['12 to 19 knots', '34 to 47 knots', '48 to 63 knots'], 'Environment Canada’s range is 20 to 33 knots. The handout’s sample answer says 22–33; ask your instructor which they’ll mark.'),
        mc('What is the wind range for moderate winds?', '12 to 19 knots', ['Under 12 knots', '20 to 33 knots', '5 to 10 knots'], 'Light is under 12 knots, moderate 12 to 19, strong 20 to 33.'),
        mc('What wind speed does Environment Canada call “light”?', 'Under 12 knots', ['12 to 19 knots', '20 to 33 knots', 'Under 5 knots only'], 'Light winds are under 12 knots; moderate is 12 to 19.'),
        tf('Warning wind speeds include gusts.', false, 'Warning ranges are for sustained winds and exclude gusts, which can be much stronger.'),
        tf('On the Great Lakes, strong wind warnings are issued only during the boating season (1 May to 30 November).', true, 'Strong wind warnings are only issued in some areas and seasons; for the Great Lakes, from 1 May to 30 November.'),
        mc('The Basic Cruising standard covers sailing in winds of about…', 'Under 15 knots', ['Under 25 knots', 'Under 35 knots', 'Any wind'], 'The handout’s pathway chart: Basic Cruising is skipper or crew on a 6–10 m boat, by day in familiar waters, in under 15 knots. Intermediate Cruising goes to 25.'),
      ]),
      ...inLesson('local', [
        multiFrom('Which hazards are associated with thunderstorms? (Select all that apply.)', ['Violent gusty winds', 'Lightning', 'Heavy rain or hail', 'Decreased visibility', 'Waterspouts', 'Squalls'], ['Fog that lasts for days', 'Ice on the deck in summer', 'Very calm, steady winds'], 'Handout answer: violent gusty winds, squalls, lightning, heavy rain or hail, decreased visibility and waterspouts.'),
        multiFrom('How can you spot an approaching thunderstorm? (Select all that apply.)', ['Towering cumulonimbus cloud with an anvil top', 'Distant thunder or lightning', 'Static crashes on AM radio'], ['A rising barometer and clearing sky', 'Fair-weather cumulus that stay small', 'A steady light breeze'], 'Watch for towering cumulonimbus with an anvil top, thunder and lightning, and static on AM radio. Warning time ranges from under an hour to a few hours.'),
        multiFrom('Which are signs of deteriorating weather? (Select all that apply.)', ['Cirrus clouds thickening', 'A halo around the sun or moon', 'A backing wind', 'A falling barometer'], ['A rising barometer', 'Clear, cloudless skies all day', 'Seagulls sitting on the dock'], 'Handout answer: cirrus cloud, a halo around the sun or moon, and a backing wind. A falling barometer also signals an approaching low.'),
        mc('How much warning do you usually get from a squall line?', 'Minutes', ['Days', 'About a week', 'None ever'], 'A dark roll cloud and a line of whitecaps racing towards you give only minutes of warning. Reef and prepare as soon as you see it.'),
        multiFrom('A thunderstorm is approaching. Which actions should you take? (Select all that apply.)', ['Reef early, before the wind arrives', 'Get everyone into PFDs', 'Secure loose gear and close hatches', 'Keep low and away from the mast and rigging'], ['Hoist more sail to outrun it', 'Head for a lee shore for shelter', 'Stand at the mast to keep watch'], 'Reef early, get PFDs on, secure the boat, head for shelter or open water away from a lee shore, and in lightning keep low and away from the mast and rigging.'),
        tf('Fog only forms in the early morning.', false, 'Fog can form any time warm, moist air passes over colder water (or cold air over warmer water), and it can roll in quickly.'),
      ]),
    ],
  },
}
