import type { Section } from './types'
import { extend } from './extras'
import { rowNightQ, rowSpecialLightsQ, rowRuleQ, rowTypesQ, rowWhoQ } from './rowQ'
import { Link } from '../components/transitionLinks'
import { meta } from './meta'
import { ACTS, FOG_TERMS, GIVE_WAY, LIGHT_TERMS, READING_LIGHTS, REG_TERMS, RULE_TERMS, SPEED_TERMS, VESSEL_TERMS, WEATHER_HAZARDS, WIND_WORDS } from './terms'
import { Callout, HazardTable, Legend, Recall, Steps, ExamVsToday } from '../components/ui'
import { LightsExplorer, NightIdDrill, RowTrainer, SetYourLights, SoundSignals } from '../components/widgets/Rules'
import { SteadyBearing } from '../components/widgets/Bearing'
import { BalloonPuzzle } from '../components/widgets/Fleet'
import { WindScale, windCategory } from '../components/widgets/Safety'
import { FogFormation, SquallApproach } from '../components/widgets/Explainers'
import ForecastDecoder from '../components/widgets/ForecastDecoder'
import { SAIL_SELECTION, SAIL_SELECTION_TERMS, rowRange, rowWords } from './sails'
import { sailSelection } from '../visuals/sailArea'
import { CapacityPlateFigure } from '../visuals/CapacityPlate'
import { SpeedZone } from '../visuals/SpeedZone'
import { SHORE_KMH, SHORE_M, SHORE_RULE_WATERS, WATERS, shoreLegal, shoreVerdict } from '../visuals/speedRule'
import { LicenceCheckFigure } from '../visuals/LicenceCheck'
import { LicenceTreeFigure } from '../visuals/LicenceTree'
import { ActMatcher } from '../components/widgets/ActMatcher'
import { licenceQ } from './licenceQ'
import { labelLights, labelNotice, labelPlate, labelSky } from '../quiz/labels'
import { CloudExplorer, CumulusLifeCycle } from '../components/widgets/Explainers'
import { CLOUD, CLOUD_ALIASES, CLOUD_BANDS, CLOUD_GROUPS, CLOUD_TERMS, CLOUDS, NIMBOSTRATUS_NOTE, type Outlook } from './clouds'
import { capacityQ } from './capacityQ'
import { fill, glossary, list, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'
import { ACT_TOPICS, REG_TOPICS, RULE_TOPICS, SPEED_TOPICS, VESSEL_TOPICS } from './termTopics'
import { coin, pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import { LIGHT_CASES, lightWrongs } from '../visuals/lightCases'
import { DECK4B_CASES, DECK4B_SLIDE13A, HELM_CASES, type HelmCase, type RowCase, type RowKind } from '../visuals/rightOfWay'
import { BALLOON, explainBoat, FOUR_POWER, giveWayList, randomFleet, standOnOverAll } from '../visuals/fleet'
import type { FleetScenario } from '../visuals/spec'
import { hornListenQ, hornReverseQ } from './soundQuestions'
import { bearingActQ, bearingWatchQ, nightWatchItems } from './watchQuestions'

/* ============ 7. Navigation lights ============ */

/**
 * Actions in reduced visibility (#215): the handout's nine (exam Section C Q9, "list 6") and the Section V deck's
 * extras (slides 20 and 22, quiz Q2, "name five"), one entry per action, each with its usual wordings. #218 item 10:
 * the union counts until the instructor says otherwise.
 */
export const VISIBILITY_ACTIONS: string[][] = [
  ['determine and plot your position', 'plot your position', 'plot position', 'plot position on chart', 'plot your position on the chart', 'determine your position', 'fix your position', 'know your position', 'check your position', 'update navigation', 'update your navigation', 'update your position', 'keep your navigation up to date', 'navigate', 'position'],
  ['turn on navigation lights', 'navigation lights', 'nav lights', 'turn on nav lights', 'lights on', 'turn on lights', 'lights', 'running lights', 'navigation lights on', 'turn on the navigation lights', 'show navigation lights'],
  ['turn on the depth sounder', 'depth sounder', 'turn on depth sounder', 'depth sounder on', 'sounder', 'echo sounder', 'depth finder', 'fish finder', 'watch the depth', 'monitor depth'],
  ['slow down', 'reduce speed', 'safe speed', 'slow speed', 'proceed at a safe speed', 'go slow', 'slow', 'reduce your speed', 'slow down to a safe speed'],
  ['post a lookout', 'lookout', 'post lookout', 'keep a lookout', 'proper lookout', 'keep a proper lookout', 'post a look out', 'look out', 'post a bow lookout', 'bow lookout', 'watch'],
  ['make sound signals', 'sound signals', 'make the correct sound signals', 'make correct sound signals', 'fog signals', 'sound fog signals', 'sound the horn', 'horn', 'foghorn', 'fog horn', 'sound signals every 2 minutes', 'answer signals', 'respond to sound signals', 'answer sound signals', 'answer signals you hear', 'respond to signals'],
  ['hoist the radar reflector', 'radar reflector', 'hoist radar reflector', 'hoist a radar reflector', 'put up the radar reflector', 'raise the radar reflector', 'radar reflector up', 'deploy the radar reflector', 'deploy radar reflector'],
  ['avoid traffic and charted hazards', 'avoid traffic', 'avoid shipping', 'avoid shipping traffic', 'avoid charted hazards', 'avoid hazards', 'avoid shipping lanes', 'stay out of shipping lanes', 'avoid channels', 'keep clear of traffic', 'avoid traffic and hazards'],
  ['anchor if feasible', 'anchor', 'anchor if possible', 'anchor if it is feasible', 'anchor well clear of the channel', 'anchor away from the channel', 'anchor well away from the channel', 'anchor out of the channel', 'anchor clear of the channel', 'anchor well away from channel'],
  ['pfds on', 'put on pfds', 'wear pfds', 'everyone in pfds', 'crew in pfds', 'place crew in pfds', 'lifejackets on', 'put on lifejackets', 'wear lifejackets', 'pfd', 'pfds', 'life jackets on', 'everyone wears a pfd'],
  ['turn on radar', 'radar', 'radar on', 'use radar', 'radar watch', 'post a radar watch', 'keep a radar watch', 'turn on radar and post a radar watch', 'turn on radar if available', 'turn on the radar', 'watch the radar'],
  ['listen for sound signals', 'listen', 'listen for signals', 'listen for other vessels', 'listen for engines', 'listen for engine noise', 'listen for sound signals and engine noise', 'listen for other boats', 'listen for fog signals', 'post a listener', 'keep quiet and listen'],
]

const lightQ = (): Question => {
  const c = pick(LIGHT_CASES)
  const wrong = sample(lightWrongs(c), 3).map(x => x.ans)
  return mc('You see these lights at night. What are you looking at?', c.ans, wrong, c.why, { type: 'lights', vessel: c.vessel, aspect: c.aspect() })
}

export const lights: Section = {
  ...meta('lights'),
  lessons: [
    {
      id: 'arcs',
      title: 'Lights and their arcs',
      body: (
        <>
          <p>Lights tell other boats two things about you: <strong>where you are and what kind of vessel you are</strong> (sailing, under power, at anchor). Each light shines over a fixed arc, so the lights you can see also tell you which way another boat is pointing. You need to show the right ones on your own boat and read everyone else’s.</p>
          <Callout tone="exam" title="When must you show lights?">
            <p>Three circumstances (course answer): <strong>from sunset to sunrise</strong>, in <strong>reduced visibility</strong> (fog, heavy rain, snow) and <strong>at anchor</strong>. The Collision Regulations name only the first two; at anchor is about <em>which</em> lights: an anchored boat shows the white all-round anchor light instead of its running lights. (A boat under 7 m anchored well away from channels, fairways and anchorages doesn’t have to show one.) The handout’s answer is the first two.</p>
          </Callout>
          <h3>The lights and their arcs</h3>
          <Legend items={LIGHT_TERMS} />
          <p>The sidelight and sternlight arcs add up to the full circle: 112.5 + 112.5 + 135 = 360. Move the observer around the boat and watch which lights appear.</p>
          <h3>Sailing, motoring and small boats</h3>
          <Callout tone="exam" title="Engine in gear: you’re a powerboat">
            <p>However much sail is up, once the engine is running and in gear the boat is a <strong>power-driven vessel</strong>. Add the white masthead light, and turn off the tricolour and the all-round red over green. (The Collision Regulations say “propelled by machinery”, so motor-sailing counts; your course materials say “engine started and in gear”.)</p>
          </Callout>
          <Callout tone="note" title="Tricolour or hull lights, never both">
            <p>A sailing vessel under 20 m may show a <strong>tricolour</strong> at the top of the mast instead of the sidelights and sternlight on the hull. Being high up, it’s easier to see over waves. Use one set or the other, never both together and never with a masthead light. It is for sailing only: under power, switch to the hull sidelights and sternlight plus the masthead light.</p>
            <p>The optional <strong>all-round red over green</strong> goes at the masthead <em>as well as</em> the hull sidelights and sternlight, never with the tricolour, and again only under sail (Rule 25(c)). One of the Section III Part B slides says it may stay on under power; the regulation doesn’t allow that, because the red-over-green says “I am sailing”.</p>
          </Callout>
          <Callout tone="note" title="Canoes, kayaks, rowboats and small sailboats">
            <p>A canoe, kayak, rowboat or rowing shell, or a sailboat under 7 m, should show the sailing lights if it can. If it can’t, it must have a <strong>flashlight or lantern showing a white light</strong> ready to show in time to prevent a collision.</p>
          </Callout>
          <ExamVsToday
            topic="Small craft lights"
            exam="The course slides limit the canoe, kayak and rowboat rule to boats under 6 m, and word the light as a white light that shines all round (360°)."
            today="The Collision Regulations give no length limit for a vessel under oars, and say a flashlight or lantern showing white; either answer describes the same white light."
          />
          <h3>Try it</h3>
          <LightsExplorer />
          <p>
            Further reading: Transport Canada’s{' '}
            <a href="https://tc.canada.ca/en/marine-transportation/marine-safety/safe-boating-guide" target="_blank" rel="noreferrer">
              Safe Boating Guide
            </a>
            , which has the lights for every size of boat.
          </p>
        </>
      ),
    },
    {
      id: 'reading',
      title: 'Reading lights at night',
      body: (
        <>
          <Legend items={READING_LIGHTS} />
          <Callout tone="note" title="Red means you may need to act">
            <p>When two power-driven vessels cross, the one that sees the other’s <strong>red</strong> sidelight is the give-way vessel (the other is on its starboard side). Seeing <strong>green</strong> means you’re normally the stand-on vessel, but stay alert.</p>
          </Callout>
          <Callout tone="exam" title="Sample exam answers">
            <p>Sailing vessel under sail: port sidelight (red, 112.5°), starboard sidelight (green, 112.5°), sternlight (white, 135°). Under power: the same plus a masthead light (white, 225°).</p>
          </Callout>
          <h3>Drill: what’s that at night?</h3>
          <p>Only the lights show. Decide what kind of vessel it is and which way it’s heading, then check: the boat and its arcs appear.</p>
          <NightIdDrill />
          <h3>Drill: set your own lights</h3>
          <p>Switch on the lights your own boat should show in each situation, then check them.</p>
          <SetYourLights />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('arcs', [
        labelLights,
        // Section III Part B quiz (slide 41)
        { ...fill('Fill in the blank: a sailboat’s tricolour must be turned _____ when the boat is under power.', ['off', 'turned off', 'switched off', 'shut off', 'turn off', 'switch off', 'out'], 'Off (Course slides, Section III Part B, slide 36). The tricolour is for sailing only: once the engine is in gear you’re power-driven, so show the hull sidelights and sternlight plus the masthead light.', 'One word'), key: 'deck3B:tricolour-off' },
        list(
          'Under what three circumstances must navigation lights be shown?',
          [
            ['sunset to sunrise', 'from sunset to sunrise', 'between sunset and sunrise', 'night', 'at night', 'night time', 'nighttime', 'dark', 'darkness', 'after dark', 'dusk to dawn', 'sunset'],
            ['reduced visibility', 'restricted visibility', 'poor visibility', 'low visibility', 'fog', 'in fog', 'bad visibility', 'limited visibility'],
            ['at anchor', 'anchored', 'when anchored', 'anchor', 'while anchored', 'when at anchor', 'riding at anchor'],
          ],
          'Course answer (deck slide 27): from sunset to sunrise, in reduced visibility, and at anchor. The Collision Regulations name only the first two (the handout’s answer); at anchor is about which lights you show: the all-round white anchor light instead of running lights.',
          { key: 'deck3B:lights-when', noun: 'circumstance' },
        ),
        // recall items for the rest of the deck (slides 26–36)
        mc('Besides where a vessel is, what do its navigation lights tell you?', 'What kind of vessel it is and what it’s doing', ['How fast it is going and how far away it is from you', 'How many people are aboard, and who is steering the boat', 'Which port it is heading for and when it expects to arrive'], 'Lights show a vessel’s position and type (Course slides, Section III Part B, slide 26), and from which lights you can see, which way it’s pointing.'),
        multiFrom('The small-craft lighting rule (a white light ready to show) covers which boats? (Select all that apply.)', ['Canoe', 'Kayak', 'Rowboat', 'Rowing shell', 'Sailboat under 7 m'], ['A 10 m sailboat under sail', 'A power-driven vessel under 12 m', 'A 9 m sailboat at anchor'], 'Course slides, Section III Part B, slides 28–29: canoes, kayaks, rowboats and rowing shells (under 6 m in the deck), and sailboats under 7 m. Rule 25(d): show the sailing lights if practicable, otherwise a flashlight or lantern showing white, ready in time. A powerboat always needs its lights; a boat at anchor shows the anchor light.'),
        // Section III Part B slide 28; Rule 25(d)(ii) has no length limit for a boat under oars (#166 item 3)
        num('In the course materials, canoes, kayaks, rowboats and rowing shells under how many metres may use a white light instead of fixed navigation lights?', 6, 'm', 'Under 6 m (Course slides, Section III Part B, slide 28). The Collision Regulations give no length limit for a vessel under oars: any rowing boat may show a flashlight or lantern instead, if it can’t show the sailing lights.', 0),
        num('A sailboat under how many metres may show a white light (flashlight or lantern) instead of fixed navigation lights, if they aren’t practicable?', 7, 'm', 'Under 7 m (Collision Regulations, Rule 25(d) and Course slides, Section III Part B, slide 29). It should show the sailing lights if practicable; if not, a flashlight or lantern showing white, ready to show in time to prevent a collision.', 0),
        fill('Sails up, engine running and in gear: what kind of vessel are you under the Collision Regulations? (A _____ vessel.)', ['power-driven', 'power driven', 'powerdriven', 'power', 'powered', 'power-driven vessel', 'power driven vessel', 'powerboat', 'power boat', 'motor vessel', 'motorboat'], 'A power-driven vessel (Course slides, Section III Part B, slide 30: “a powerboat”), however much sail is up. Show the masthead light and keep clear as a powerboat would.', 'Type the kind'),
        list(
          'Name the four navigation lights a power-driven vessel shows underway.',
          [
            ['port sidelight', 'port side light', 'port light', 'red sidelight', 'red side light', 'red port light'],
            ['starboard sidelight', 'starboard side light', 'starboard light', 'green sidelight', 'green side light', 'green starboard light'],
            ['sternlight', 'stern light', 'white sternlight', 'white stern light'],
            ['masthead light', 'mast head light', 'masthead', 'steaming light', 'white masthead light'],
          ],
          'Course slides, Section III Part B, slide 32: port sidelight (red, 112.5°), starboard sidelight (green, 112.5°), sternlight (white, 135°) and masthead light (white, 225°).',
          { noun: 'light' },
        ),
        fill('What may a sailing vessel show at the top of its mast, in addition to its sidelights and sternlight? (Two all-round lights: _____ over _____.)', ['red over green', 'red green', 'red and green', 'red-over-green', 'all round red over green', 'all-round red over green', 'red over green lights'], 'All-round red over green (Collision Regulations, Rule 25(c); Course slides, Section III Part B, slide 34): optional, sailing only, never with the tricolour.', 'Colours, top first'),
        tf('A tricolour replaces the sidelights and sternlight on the hull: you show one set or the other.', true, 'True (Course slides, Section III Part B, slide 36). Never show both at once.'),
        tf('A tricolour may be shown together with a masthead (steaming) light.', false, 'False (Course slides, Section III Part B, slide 36). A masthead light says you’re under power, and the tricolour is for sailing only, so the two never go together.'),
        // #166 item 1: slide 36 says the red over green may stay on under power; Rule 25(c) says sailing only
        tf('A sailboat motoring with its engine in gear may keep its all-round red over green lights on.', false, 'False under the Collision Regulations: Rule 25(c) allows red over green only for a sailing vessel, and with the engine in gear you are power-driven. (One of the Section III Part B slides says they may be shown under power; the regulation doesn’t allow it.)'),
        fill('Navigation lights are shown from sunset to _____ (and in restricted visibility).', ['sunrise', 'dawn'], 'Handout, answer key: from sunset to sunrise, and in restricted visibility such as fog or heavy rain.'),
        num('Through how many degrees does each sidelight shine?', 112.5, '°', 'Each sidelight covers 112.5°, from dead ahead to 22.5° abaft the beam.', 0.6),
        num('Through how many degrees does the sternlight shine?', 135, '°', 'The white sternlight covers the 135° astern that the two sidelights don’t: 112.5 + 112.5 + 135 = 360.', 0),
        num('Through how many degrees does the masthead light shine?', 225, '°', 'The white masthead light shines forward over 225°, the same arc as both sidelights together (2 × 112.5°).', 0),
        mc('What colour is the port sidelight?', 'Red', ['Green', 'White', 'Yellow'], 'Port is red, starboard is green. “Port wine is red” and port and left both have four letters.'),
        mc('Each sidelight shines from dead ahead to how far aft?', '22.5° abaft the beam', ['Exactly abeam, 90° from dead ahead', 'Dead astern, 180° from dead ahead', '45° abaft the beam'], '90° to the beam plus 22.5° beyond it gives the 112.5° arc. Approaching from more than 22.5° abaft the beam you see only the sternlight, which is also the test for overtaking.'),
        multiFrom('Which lights does a sailboat show when sailing (engine off)? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight'], ['White masthead light', 'All-round red light', 'Flashing yellow light'], 'Handout, answer key: port sidelight (red, 112.5°), starboard sidelight (green, 112.5°) and sternlight (white, 135°). No masthead light while sailing.'),
        multiFrom('Which lights does a sailboat show when motoring? (Select all that apply.)', ['Red port sidelight', 'Green starboard sidelight', 'White sternlight', 'White masthead light (225°)'], ['All-round green over white', 'Blue flashing light'], 'Handout, answer key: as for sail, plus the masthead light (white, 225°). With the engine running it’s a power-driven vessel, even with sails up.'),
        mc('What light does a boat show at anchor?', 'One white all-round light', ['Red and green sidelights', 'A white masthead light only', 'Two red lights'], 'One white all-round (360°) light where it can best be seen. Sidelights and sternlight go off at anchor.'),
        mc('A sailboat under 7 m (or a rowboat) that can’t show the proper lights must have what ready?', 'A white flashlight or lantern, ready to show in time', ['A red flare, ready to fire early if a ship comes close to you', 'An all-round red light fixed at the masthead, shown only at night', 'A radar reflector, hoisted as high as possible, in place of lights'], 'It should show sidelights and a sternlight if practicable. If not, it must have a white flashlight or lantern ready to show in time to prevent a collision. This covers the unpowered boat under 6 m in the standard.'),
        tf('A tricolour light at the masthead may be used only while sailing.', true, 'The tricolour replaces the sidelights and sternlight only while sailing. Under power you need the regular lights plus the masthead light.'),
        tf('A sailing vessel under 20 m may combine its sidelights and sternlight into one tricolour lantern at the masthead.', true, 'Rule 25 allows it for sailing vessels under 20 m, while under sail only. Being high up, it’s easier to see over waves.'),
        mc('A power-driven vessel under 12 m may replace its masthead light and sternlight with what?', 'One all-round white light (with its sidelights)', ['A flashing yellow light at the stern, with its sidelights', 'A red all-round light shown above the sidelights at the masthead', 'A white strobe light on the bow pulpit, with its sidelights'], 'Rule 23: a power-driven vessel under 12 m may show sidelights plus a single all-round white light instead of the masthead light and sternlight.'),
      ]),
      ...inLesson('reading', [
        // the two night-watch generators take two of the eight snapshot slots (the snapshot is one template either way, #364)
        ...Array.from({ length: 6 }, () => lightQ),
        ...nightWatchItems,
        mc('You’re motoring at night. Off your starboard bow you see a red sidelight with a white light above it, and the bearing isn’t changing. What should you do?', 'Keep clear: you’re the give-way vessel', ['Hold course and speed: you’re stand-on', 'Turn to port across its bow', 'Speed up to pass ahead'], 'Red with a white masthead light is a power-driven vessel showing you its port side, and it’s on your starboard side on a steady bearing: risk of collision. Two power-driven vessels crossing: the one with the other on its starboard side gives way. Turn to starboard and pass astern of it.'),
        mc('At night you see red and green lights together at the very top of a mast, with no lights below them. What is it?', 'A sailboat under sail with a tricolour, heading towards you', ['A power-driven vessel under 12 m heading straight towards you', 'A sailboat motoring at night, seen from directly astern by a following boat', 'A vessel at anchor'], 'Coloured light at the masthead with nothing on the hull is a tricolour: a sailing vessel under 20 m, under sail. Seeing both red and green means it’s pointing at you.', { type: 'lights', vessel: 'tricolour', aspect: 0 }),
        mc('High on a mast you see an all-round red light above an all-round green light, and low down a single red sidelight. What is it?', 'A sailboat under sail showing its port side', ['A power-driven vessel showing its starboard side', 'A sailboat motoring, heading straight at you', 'A vessel at anchor in a channel'], 'Red over green at the masthead are the optional all-round lights of a sailing vessel (Collision Regulations, Rule 25(c)), shown with its sidelights and sternlight. The low red sidelight means you see its port side.', { type: 'lights', vessel: 'redgreen', aspect: 280 }),
        mc('A sailboat with a tricolour starts its engine and puts it in gear. What should its lights become?', 'Hull sidelights, sternlight and white masthead light; tricolour off', ['Tricolour at the masthead, with a white steaming light added below it', 'Tricolour at the masthead, with the hull sidelights added below it as well', 'The tricolour alone, unchanged'], 'Engine in gear makes it a power-driven vessel. The tricolour is for sailing only and never goes with a masthead light, so switch to the hull sidelights and sternlight and add the masthead light.'),
        mc('At night you see a single green light, with no white light above it, moving across your bow. What is it?', 'A sailboat under sail showing you its starboard side', ['A power-driven vessel heading straight at you, showing red and green', 'A vessel at anchor', 'A sailboat under sail seen from directly astern, showing a white light'], 'Green only means you see its starboard side; with no masthead light above it, it’s under sail.'),
      ]),
    ],
  },
}

/* ============ 8. Rules of the road ============ */

const rowOptions = (c: RowCase) =>
  c.kind === 'headon'
    ? ['Both alter course to starboard', 'Both alter course to port', 'Boat A keeps clear; B stands on', 'Boat B keeps clear; A stands on']
    : [`Boat ${c.answer} keeps clear`, `Boat ${c.answer === 'A' ? 'B' : 'A'} keeps clear`, 'Both alter course to starboard']

/** One of the course slides' right-of-way figures (Section IV Part B, slides 11–13) as a fixed question. */
const deckRowQ = (id: string): Question => {
  const c = DECK4B_CASES.find(x => x.id === id)!
  return { kind: 'mcq', key: id, prompt: `${c.stem} Source: ${c.source}.`, options: rowOptions(c), answer: 0, explain: c.explain, visual: { type: 'row', scenario: c.scenario, avoid: { kind: c.kind, answer: c.answer } } }
}

/** "You are at the helm" (course slides 14–16): stand on or give way, and which rule, in one choice. */
const HELM_Q: Record<string, { correct: string; wrong: string[]; explain: string; extra?: string }> = {
  'deck4B:helm-windward': {
    correct: 'Give way: on the same tack, the windward boat keeps clear (Collision Regulations, Rule 12)',
    wrong: ['Stand on: on the same tack, the windward boat holds its course (Collision Regulations, Rule 12)', 'Stand on: B is on port tack, so B keeps clear (Collision Regulations, Rule 12)', 'Give way: you are on port tack (Collision Regulations, Rule 12)'],
    explain: 'Give way. Both boats have the wind over their starboard side (same tack) and you are upwind of B, so you are the windward boat and keep clear (Collision Regulations, Rule 12(a)(ii)). The steady bearing means risk of collision exists (Collision Regulations, Rule 7): act early and obviously, for example bear away and pass astern of B.',
  },
  'deck4B:helm-starboard': {
    correct: 'Stand on: B is on port tack, so B keeps clear (Collision Regulations, Rule 12)',
    wrong: ['Give way: B is to leeward of you, so you keep clear (Collision Regulations, Rule 12)', 'Give way: on a steady bearing both boats alter to starboard (Collision Regulations, Rule 14)', 'Stand on: you are to windward of B (Collision Regulations, Rule 12)'],
    explain: 'Stand on. You are on starboard tack and B is on port tack, so B keeps clear (Collision Regulations, Rule 12(a)(i)). As the stand-on vessel you hold your course and speed (Collision Regulations, Rule 17): you may act once it is clear B isn’t keeping clear, and you must act if a collision can no longer be avoided by B alone.',
  },
  'deck4B:helm-unsure': {
    extra: ' You can’t tell which tack B is on.',
    correct: 'Give way: on port tack, keep clear of a boat to windward whose tack you can’t tell (Collision Regulations, Rule 12)',
    wrong: ['Stand on: B is downwind of you, so it keeps clear (Collision Regulations, Rule 12)', 'Stand on: a boat running before the wind always keeps clear (Collision Regulations, Rule 12)', 'Both alter course to starboard and pass port to port (Collision Regulations, Rule 14)'],
    explain: 'Give way. You are on port tack and B is to windward; when a port-tack boat can’t tell which tack a boat to windward is on, it keeps out of the way (Collision Regulations, Rule 12(a)(iii)). In doubt, assume risk of collision exists (Collision Regulations, Rule 7(a)). Note: Course slides, slide 16 says to hold course and speed until you can tell the other boat’s tack. That is only safe when you are on starboard tack (then B keeps clear whichever tack it is on); on port tack, the Collision Regulations say keep clear.',
  },
}

/** the situation each helm figure is, for the avoiding action played on the answer; you are Boat A */
const HELM_KIND: Record<string, RowKind> = { 'deck4B:helm-windward': 'same' }

const helmQ = (c: HelmCase): Question => {
  const q = HELM_Q[c.id]
  return {
    ...mc(`At the helm of Boat A (outlined), you watch Boat B approach on a steady bearing; wind from the top.${q.extra ?? ''} Are you the stand-on or the give-way vessel, and why? Source: ${c.source}.`, q.correct, q.wrong, q.explain, { type: 'row', scenario: c.scenario, avoid: { kind: HELM_KIND[c.id] ?? 'opposite', answer: c.answer === 'give way' ? 'A' : 'B' } }),
    key: c.id,
  }
}

const BALLOON_SETTING = 'All the boats are heading for the balloon at about the same speed; wind from the top. Cream hulls are power-driven (sails down: motoring).'

/** "Boat X gives way to which boats?" on the handout's balloon figure or a random fleet; "No one" is an option for every boat. */
const fleetQ = (scene: () => FleetScenario, source: string, setting = BALLOON_SETTING, key?: string) => (): Question => {
  const s = scene()
  const b = s.boats[Math.floor(Math.random() * s.boats.length)]
  const gw = giveWayList(b, s.boats)
  const others = s.boats.filter(o => o !== b).map(o => `Boat ${o.label}`)
  const correct = gw.length ? gw.map(l => `Boat ${l}`) : ['No one']
  const wrong = [...others.filter(o => !correct.includes(o)), ...(gw.length ? ['No one'] : [])]
  return {
    kind: 'multi',
    key,
    prompt: `${setting} Boat ${b.label} gives way to which boats? (Select all that apply.) Source: ${source.replace(/\.$/, '')}.`,
    options: [...correct, ...wrong],
    answers: correct.map((_, i) => i),
    explain: explainBoat(b, s.boats),
    visual: { type: 'fleet', scenario: s, focus: b.label },
  }
}

const standOnQ = (): Question => {
  const s = randomFleet()
  const top = standOnOverAll(s.boats)!
  return {
    kind: 'fill',
    prompt: 'These boats are all heading for the balloon at about the same speed; wind from the top. Cream hulls are power-driven. Which boat is the stand-on vessel over all the others? (Type its letter.)',
    accept: [top.label, `boat ${top.label}`],
    placeholder: 'Boat letter',
    explain: explainBoat(top, s.boats),
    visual: { type: 'fleet', scenario: s },
  }
}


export const rules: Section = {
  ...meta('rules'),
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
            <strong>Lookout (Rules 5 and 7):</strong> keep a proper lookout at all times, by sight and hearing and by every other means available, including radar if you have it and it works. Watch the bearing below: on a collision course the other boat stays put against your stanchion and just gets bigger.
          </p>
          <SteadyBearing />
          <p>
            <strong>Big ships.</strong> The course slides say small craft are responsible for keeping clear of large commercial vessels. The Collision Regulations put it more precisely: a sailing vessel, or any vessel under 20 m, must not <em>impede</em> a vessel that can only navigate safely inside a narrow channel or that is following a traffic lane (Rules 9 and 10). In open water the usual rules apply (power gives way to sail), but a ship can’t stop or turn quickly, may not see you, and good seamanship (Rule 2) says keep well clear early.
          </p>
          <p>
            <strong>Skipper and crew.</strong> The skipper is responsible for the safety of the boat and crew; the crew obey the skipper and help sail the boat safely (see <Link to={{ pathname: '/s/crew', search: '?lesson=duties' }}>Responsibilities</Link>). After a collision, offer help to the people on the other boat straight away, as long as it doesn’t endanger your own.
          </p>
          <p>
            <strong>Safe speed.</strong> The course gives five factors (slide 9): visibility; traffic density; wind; sea and current; and nearby navigational hazards. Rule 6 itself is a little longer: visibility; traffic density; how quickly your boat can stop and turn; background lights at night; wind, waves, current and nearby hazards; and your draft compared with the depth available.
          </p>
        </>
      ),
    },
    {
      id: 'giveway',
      title: 'Rules 11 to 18: who gives way',
      body: (
        <>
          <p>
            <strong>Rule 11</strong> sets the scope: the give-way rules that follow (Rules 12 to 18: sailing vessels, overtaking, head-on, crossing, and the pecking order) apply to vessels <strong>in sight of one another</strong>. In fog, when you can’t see the other vessel, Rule 19 applies instead: safe speed, and avoid turning towards a vessel forward of your beam.
          </p>
          <Legend items={GIVE_WAY} />
          <Callout tone="warn" title="Sail doesn’t always win">
            <p>
              A sailboat with its engine running is power-driven. And near big ships in a channel or traffic lane, a sailboat must not impede them: see <Link to={{ pathname: '/s/rules', search: '?lesson=conduct' }}>Rules 9 and 10</Link>.
            </p>
          </Callout>
          <h3>Practise</h3>
          <p>Practise on the course slides’ figures (slides 11 to 13), then on random situations. Wind is from the top of the picture. After you answer, watch the avoiding action: the give-way boat alters course early and by a lot, and passes astern of the stand-on boat, which holds its course and speed.</p>
          <RowTrainer />
          <h3>Several boats at once</h3>
          <p>
            <strong>Several boats at once.</strong> The handout’s exam has a puzzle (Section B, question 1): a scientific balloon lands in the water and eight boats race for it. For each boat, list every boat it must give way to. Work it pair by pair: power-driven gives way to sail (Rule 18); between sailboats, port tack gives way to starboard tack, and on the same tack the windward (upwind) boat gives way (Rule 12); two power-driven boats crossing: the one with the other on its starboard side gives way (Rule 15).
          </p>
          <BalloonPuzzle />
          <Callout tone="note" title="Course slides, slide 12: a loop">
            <p>The four power-driven boats on slide 12 have pairwise answers (A gives way to B, B to D, C to A and B, D to A and C), but A, B and D keep clear of each other in a circle. No boat is stand-on over all the others. With three or more boats, don’t count on anyone holding course: act early, make your intentions obvious, and keep a sharp lookout.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'sound',
      title: 'Sound signals and restricted visibility',
      body: (
        <>
          <SoundSignals />
          <Callout tone="local" title="On the Ottawa River: Rule 34(g)">
            <p>The signals above are Rule 34(a), which the course teaches. In the <strong>Great Lakes Basin</strong>, which the Collision Regulations define to include the Ottawa and St. Lawrence Rivers and their tributaries, Rule 34(g) applies instead when power-driven vessels in sight of one another meet or cross within half a mile: <strong>one short blast</strong> means “I intend to leave you on my port side”, <strong>two short blasts</strong> mean “I intend to leave you on my starboard side”, and the other vessel answers with the same signal to agree. Three short blasts still mean astern propulsion.</p>
          </Callout>
          <p>
            <strong>In fog or restricted visibility:</strong>
          </p>
          <Recall
            title="Actions to take in reduced visibility"
            items={[
              'Determine and plot your position, and keep your navigation up to date',
              'Turn on navigation lights',
              'Turn on the depth sounder',
              'Slow down to a safe speed',
              'Post a lookout',
              'Listen for other vessels’ sound signals and engines',
              'Make the correct sound signals, and answer any you hear',
              'Hoist the radar reflector',
              'Turn on radar if you have it, and keep a radar watch',
              'Avoid shipping traffic and charted hazards',
              'Anchor if it’s feasible, well clear of the channel',
              'Everyone in PFDs',
            ]}
          />
          <p>
            The handout lists nine of these (its exam asks for six); your Section V slides add PFDs, a radar watch, listening for engines and anchoring well clear of the channel (its quiz asks for five). Any from either list count. Why fog forms, and when to expect it: <Link to={{ pathname: '/s/weather', search: '?lesson=fog' }}>fog and reduced visibility</Link>.
          </p>
          <p>Boats under 12 m don’t have to give the full fog signals, but if they don’t, they must make some other efficient sound signal at intervals of not more than 2 minutes.</p>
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
        bearingWatchQ,
        bearingWatchQ,
        ...glossary(RULE_TERMS, { noun: 'rule', fillable: false, topics: RULE_TOPICS }),
        mc('How can you tell if risk of collision exists?', 'Its compass bearing stays steady as the range closes', ['Its compass bearing changes steadily as it closes', 'It sounds one short blast as it approaches', 'It is moving faster than you through the water'], 'Rule 7: a steady bearing with decreasing range means risk of collision. Even a changing bearing can be risky with a big ship, a tow, or at close range.'),
        mc('Action to avoid collision should be…', 'Early, large and obvious to the other vessel', ['Small and gradual, so as not to confuse anyone', 'Taken by the stand-on vessel at the last moment', 'Announced on VHF channel 16 before you turn'], 'Rule 8: positive, made in ample time and large enough to be readily apparent to the other vessel. Small, late changes of course are hard to see and confuse the other skipper.'),
        mc('In a narrow channel, which side should you keep to?', 'Starboard', ['Port', 'The middle', 'Whichever side is deeper'], 'Rule 9: keep as near to the starboard side of the channel as is safe and practicable, so oncoming traffic passes port to port.'),
        list(
          'Name the five factors the course gives for deciding a safe speed (Collision Regulations, Rule 6).',
          [
            ['visibility', 'state of visibility', 'the state of visibility', 'fog', 'poor visibility', 'restricted visibility'],
            ['traffic', 'traffic density', 'boat traffic', 'amount of traffic', 'amount of boat traffic', 'other vessels', 'fishing vessels', 'concentrations of fishing vessels', 'density of traffic'],
            ['wind', 'state of wind', 'the state of wind', 'wind conditions', 'wind strength'],
            ['sea and current', 'sea', 'sea state', 'state of the sea', 'waves', 'current', 'currents', 'tide', 'tides', 'sea conditions', 'wind waves and current', 'waves and current', 'wind and sea'],
            ['proximity of navigational hazards', 'navigational hazards', 'hazards', 'proximity of hazards', 'nearby hazards', 'hazards to navigation', 'shoals', 'rocks'],
            ['manoeuvrability', 'maneuverability', 'stopping distance', 'turning ability', 'stopping distance and turning ability', 'how quickly your boat can stop and turn', 'stopping and turning'],
            ['background lights', 'background lights at night', 'background light', 'shore lights', 'lights on shore'],
            ['draft', 'draught', 'depth', 'draft compared with depth', 'draft and depth', 'draft vs depth', 'depth of water', 'draught and depth'],
          ],
          'The course (Course slides, slide 9) gives five: the state of visibility; traffic density, including concentrations of fishing or other vessels; the state of wind; sea and current; and the proximity of navigational hazards. Rule 6 lists more, and they count here too: how your boat stops and turns, background lights at night, and your draft compared with the depth available.',
          { noun: 'factor', key: 'deck4B:safe-speed-five', pick: 5 },
        ),
        { ...fill('Fill in the blank: a power-driven vessel is any vessel propelled by _____.', ['machinery', 'an engine', 'engine', 'engines', 'a motor', 'motor', 'motors', 'an engine or motor'], 'Machinery (Course slides, slide 7; Collision Regulations, Rule 3): any vessel propelled by machinery, including a sailboat with its engine running, is power-driven.', 'One word'), key: 'deck4B:power-driven' },
        {
          ...mc('You are involved in a collision with another boat. What must you do first?', 'Offer assistance to the people on the other boat, as far as you can without endangering your own', ['Leave the scene at once and report the collision to the police from shore', 'Exchange insurance details before anything else, then offer help if it is needed', 'Return to your marina and photograph the damage for the insurance claim'], 'Course slides, slide 7: offer assistance to the occupants of the other vessel straight away, provided it doesn’t put the people on your own boat in danger. The Canada Shipping Act, 2001 requires it, and failing to stop and help after an accident is an offence under the Criminal Code.'),
          key: 'deck4B:accident',
        },
        { ...tf('If your boat has working radar, the Collision Regulations expect you to use it to help avoid collisions.', true, 'True (Course slides, slide 8; Collision Regulations, Rules 5 and 7(b)): keep a lookout by all available means, and use radar properly if it is fitted and working.'), key: 'deck4B:radar' },
        { ...tf('A proper lookout is only needed at night or in fog.', false, 'False (Course slides, slide 8; Collision Regulations, Rule 5): every vessel keeps a proper lookout by sight and hearing, and by all available means, at all times.'), key: 'deck4B:lookout' },
        {
          ...tf('A sailboat or any vessel under 20 m must not impede a large vessel that can navigate safely only within a narrow channel.', true, 'True (Collision Regulations, Rule 9(b); Rule 10(j) says the same for a vessel following a traffic lane). Course slides, slide 8 puts it as recreational craft keeping clear of large commercial vessels; the regulation’s word is “not impede”, and in open water the ordinary rules apply, though good seamanship says give ships a wide berth.'),
          key: 'deck4B:no-impede',
        },
        multiFrom('Which are factors in deciding safe speed? (Select all that apply.)', ['Visibility', 'Traffic density', 'Your boat’s stopping distance and turning ability', 'Wind, waves and current', 'Background lights at night', 'Draft compared with available depth'], ['The colour of your hull', 'How many people are aboard', 'The age of your boat'], 'Rule 6: visibility, traffic, how your boat stops and turns, background lights, wind, sea, current and hazards, and draft versus depth.'),
      ]),
      ...inLesson('giveway', [
        bearingActQ,
        rowWhoQ('opposite'),
        rowWhoQ('same'),
        rowWhoQ('overtaking'),
        rowWhoQ('headon', 'named'),
        rowWhoQ('headonMix'),
        rowWhoQ('crossing'),
        rowWhoQ('powersail'),
        rowTypesQ,
        rowTypesQ,
        ...Array.from({ length: 3 }, () => rowWhoQ(undefined, 'plain')),
        rowRuleQ,
        rowRuleQ,
        ...Array.from({ length: 3 }, () => rowNightQ),
        rowSpecialLightsQ,
        ...Array.from({ length: 3 }, () => fleetQ(() => BALLOON, 'The handout’s balloon puzzle (Section B, question 1).')),
        fill('In the handout’s balloon puzzle (8 boats converging on a balloon), which boat is the stand-on vessel over all the others and picks up the balloon first? (Type its letter.)', ['c', 'boat c'], 'Handout, answer key key: Boat C. It is on starboard tack and the most leeward of the starboard-tack boats, so every sailboat either is on port tack or is to windward of it, and the power-driven boats D and G keep clear of all sail.', 'Boat letter'),
        ...Array.from({ length: 2 }, () => fleetQ(randomFleet, 'A new scene, built the same way as the handout’s balloon puzzle.')),
        standOnQ,
        ...HELM_CASES.map(helmQ),
        deckRowQ('deck4B:s11-headon'),
        deckRowQ('deck4B:s11-crossing'),
        deckRowQ('deck4B:s11-overtaking'),
        deckRowQ('deck4B:s12-powersail'),
        deckRowQ('deck4B:s13b'),
        fleetQ(() => FOUR_POWER, 'Course slides, slide 12.', 'Four power-driven boats at about the same speed: C is coming up from dead astern of A on the same course, B and D are crossing ahead.', 'deck4B:s12-four'),
        {
          ...mc(
            'Four power-driven boats: A gives way to B, B to D, C to A and B, D to A and C. Which boat is the stand-on vessel over all the others? Source: Course slides, slide 12.',
            'None: A, B and D form a loop, so every boat has someone to keep clear of',
            ['Boat B, since A and C both give way to it', 'Boat A, since it is in the middle of the group', 'Boat C, since the boats ahead of it must keep clear'],
            'Pair by pair the answers come from Rule 15 (crossing: keep clear of a boat on your starboard side) and Rule 13 (C is overtaking A). But A keeps clear of B, B of D and D of A: a loop, so no boat can simply hold its course. With several boats, everyone acts early and substantially (Collision Regulations, Rule 8) and keeps a sharp lookout, ready to act under Rules 2 and 17.',
            { type: 'fleet', scenario: FOUR_POWER },
          ),
          key: 'deck4B:s12-loop',
        },
        {
          ...fill('Of four power-driven boats, which must keep clear of both A and B? (Type its letter.) Source: Course slides, slide 12.', ['c', 'boat c'], 'Boat C. It is coming up from dead astern of A on the same course, so it is overtaking A and keeps clear (Collision Regulations, Rule 13); B is on its starboard bow, so it keeps clear of B as well (Collision Regulations, Rule 15).', 'Boat letter'),
          key: 'deck4B:s12-c',
          visual: { type: 'fleet', scenario: FOUR_POWER, focus: 'C' },
        },
        { ...fill('Boat C is coming up from dead astern of Boat A. Under which rule (number) does C keep clear? Source: Course slides, slide 12.', ['13', 'rule 13', 'overtaking', 'rule 13 overtaking'], 'Rule 13, overtaking: a vessel coming up from more than 22.5° abaft the other’s beam keeps clear until it is past and clear. It is not a crossing (Collision Regulations, Rule 15): C sees A dead ahead.', 'Rule number'), key: 'deck4B:s12-rule13' },
        {
          ...fill('Wind from the top, both sailboats on starboard tack, B upwind of A. Which boat gives way? (Type its letter.) Source: Course slides, slide 13 (right).', ['b', 'boat b'], 'Boat B. On the same tack the windward boat keeps clear of the leeward boat (Collision Regulations, Rule 12(a)(ii)), and B is the windward one.', 'Boat letter'),
          key: 'deck4B:s13b-letter',
          visual: { type: 'row', scenario: DECK4B_CASES.find(c => c.id === 'deck4B:s13b')!.scenario },
        },
        tf('The give-way rules for crossing, overtaking and sailing vessels (Collision Regulations, Rules 12 to 18) apply only when vessels are in sight of one another.', true, 'Rule 11: the rules in Section II of Part B of the Collision Regulations apply to vessels in sight of one another. In restricted visibility, when you can’t see each other, Rule 19 applies instead.'),
        fill('On opposite tacks, the boat on _____ tack keeps clear.', ['port', 'port tack'], 'Rule 12: when two sailing vessels are on opposite tacks, the port-tack boat keeps clear of the starboard-tack boat.'),
        fill('Two sailboats on the same tack are converging. Which one keeps clear: the windward or the leeward boat?', ['windward', 'windward boat', 'the windward boat', 'upwind', 'upwind boat'], 'Rule 12: on the same tack, the windward boat keeps clear of the leeward boat.'),
        mc('Which is the preferred side when overtaking another vessel?', 'Neither; the overtaking vessel just keeps clear', ['The port side, leaving the other boat to starboard', 'The starboard side, leaving the other boat to port', 'The windward side, so you stay out of its wind shadow'], 'Handout, answer key: there is none, you just need to keep clear. Rule 13 makes the overtaking vessel responsible until it is past and clear, whichever side it passes.'),
        fill('There is no stand-on vessel when two _____ vessels meet head-on (on reciprocal or nearly reciprocal courses).', ['power driven', 'power', 'power-driven', 'motor', 'powered'], 'Handout, answer key: power-driven vessels on reciprocal or nearly reciprocal courses. Both alter course to starboard and pass port to port (Collision Regulations, Rule 14).'),
        mc('When are you overtaking another vessel?', 'When you come up on it from more than 22.5° abaft its beam', ['When you come up on it from anywhere aft of its beam', 'Whenever you are faster and within about 100 m of it', 'When you approach from less than 22.5° abaft its beam'], 'Rule 13: approaching from more than 22.5° abaft the beam, where at night you would see only its sternlight. Once overtaking, you keep clear until past and clear.'),
        {
          ...mc('You are the stand-on vessel. What must you do?', 'Hold course and speed, but act if the give-way vessel doesn’t', ['Alter course early and boldly to make room for the other', 'Slow right down and let the give-way vessel decide', 'Turn to port, away from the give-way vessel, in good time'], 'Rule 17: hold course and speed so the give-way vessel can predict you. You may act once it’s clear the other vessel isn’t, and must act if collision can’t be avoided by its action alone. (Course slides, slide 5 says the stand-on vessel is obliged to act as soon as the give-way vessel isn’t keeping clear; the regulation makes that a may, becoming a must only when the give-way vessel alone can no longer avoid a collision.)'),
          key: 'deck4B:rule17',
        },
        {
          ...mc(
            'Wind from the top; A is heading up to the right with the wind over its port side, B up to the left with the wind over its starboard side. Which is stand-on and which give-way? Source: the deck quiz figure, Course slides, slide 13 (left).',
            'B stands on, A gives way',
            ['A stands on, B gives way', 'Both alter course to starboard', 'Neither: no rule applies between two sailboats'],
            'B is on starboard tack and A on port tack. On opposite tacks the port-tack boat keeps clear (Collision Regulations, Rule 12(a)(i)), so A is the give-way vessel and B the stand-on vessel. A alters early, here by bearing away, and passes astern of B.',
            { type: 'row', scenario: DECK4B_SLIDE13A.scenario },
          ),
          key: 'deck4B:quiz-tacks',
        },
        {
          ...fill('In the figure from Course slides, slide 13 (left), which boat is the give-way vessel? (Type its letter.)', ['a', 'boat a'], 'Boat A: it is on port tack (wind over its port side) and B is on starboard tack, so A keeps clear (Collision Regulations, Rule 12(a)(i)).', 'Boat letter'),
          key: 'deck4B:quiz-tacks-letter',
          visual: { type: 'row', scenario: DECK4B_SLIDE13A.scenario },
        },
        { ...fill('Which vessel must keep its course and speed: the stand-on or the give-way vessel?', ['stand-on', 'standon', 'stand on', 'stand-on vessel', 'stand on vessel', 'the stand-on vessel'], 'The stand-on vessel keeps its course and speed (Collision Regulations, Rule 17), so the give-way vessel can predict what it will do (Course slides, slide 5).', 'Stand-on or give-way'), key: 'deck4B:stand-on' },
        { ...fill('Which vessel must take early and substantial action to keep well clear: the stand-on or the give-way vessel?', ['give-way', 'giveway', 'give way', 'give-way vessel', 'give way vessel', 'the give-way vessel'], 'The give-way vessel, so far as possible, takes early and substantial action to keep well clear (Collision Regulations, Rule 16; Course slides, slide 5).', 'Stand-on or give-way'), key: 'deck4B:give-way' },
        { ...fill('Two power-driven vessels meet head-on. Both alter course to _____.', ['starboard', 'right', 'to starboard', 'the right', 'starboard side'], 'Starboard: each alters course to starboard so they pass port to port (Collision Regulations, Rule 14; Course slides, slide 11). Neither is the stand-on vessel.', 'Port or starboard'), key: 'deck4B:headon-turn' },
        { ...fill('When crossing, the give-way vessel should avoid crossing ahead and pass _____ the stand-on vessel.', ['astern', 'astern of', 'behind', 'aft', 'astern of it', 'behind it', 'astern of the stand-on vessel'], 'Astern (behind) the stand-on vessel: Rule 15 says the give-way vessel should, if the circumstances allow, avoid crossing ahead. Course slides, slides 11 to 13 show the give-way boat altering course and passing behind.', 'Where'), key: 'deck4B:pass-astern' },
        mc('You are on port tack and can’t tell whether a boat to windward is on port or starboard tack. What do you do?', 'Keep clear of it', ['Hold your course; it must keep clear', 'Hail it and wait', 'Tack immediately onto starboard'], 'Rule 12: if a port-tack vessel sees a vessel to windward and can’t determine which tack it’s on, it keeps out of the way.'),
        mc('A sailboat under sail meets a vessel engaged in fishing with nets. Who keeps clear?', 'The sailboat', ['The fishing vessel', 'Both alter to starboard', 'Whichever is to windward'], 'Rule 18: a sailing vessel keeps out of the way of vessels not under command, restricted in their ability to manoeuvre, and engaged in fishing (with gear that restricts manoeuvrability; trolling lines don’t count).'),
        tf('A sailboat motoring with its sails down is a power-driven vessel under the rules.', true, 'Any vessel propelled by machinery is power-driven, so it follows the power-driven rules and shows a masthead light.'),
        tf('An overtaking sailboat has right of way over the slower motorboat it is passing.', false, 'An overtaking vessel always keeps clear, sail or power. Rule 13 comes before the power-gives-way-to-sail rule.'),
      ]),
      ...inLesson('sound', [
        hornListenQ,
        hornReverseQ,
        mc('One prolonged blast followed by two short blasts in fog means…', 'A sailing vessel underway (or restricted, fishing, towing)', ['A power-driven vessel making way through the water', 'A power-driven vessel underway but stopped', 'A vessel at anchor, warning of its position'], 'Rule 35: one prolonged and two short at intervals of not more than 2 minutes is sounded by sailing vessels, and by vessels not under command, restricted, constrained by draft, fishing or towing.', { type: 'horn', pattern: ['p', 's', 's'], mode: 'listen' }),
        mc('A power-driven vessel making way in fog sounds…', 'One prolonged blast at intervals of not more than 2 minutes', ['Two prolonged blasts at intervals of not more than 2 minutes', 'One prolonged and two short every 2 minutes', 'A rapid bell for 5 seconds every minute'], 'Rule 35: one prolonged blast (4 to 6 seconds) at intervals of not more than 2 minutes. Two prolonged means underway but stopped.', { type: 'horn', pattern: ['p'], mode: 'after' }),
        mc('In fog you hear a bell rung rapidly for about 5 seconds, once a minute. What is it?', 'A vessel at anchor', ['A sailing vessel underway', 'A power vessel making way', 'A vessel in distress'], 'Rule 35: a vessel at anchor rings a bell rapidly for about 5 seconds at intervals of not more than 1 minute.', { type: 'horn', pattern: 'bell', mode: 'listen' }),
        { ...num('In fog, a sailing vessel underway sounds one prolonged blast followed by how many short blasts?', 2, 'short blasts', 'Rule 35: one prolonged and two short, at intervals of not more than 2 minutes.', 0), visual: { type: 'horn', pattern: ['p', 's', 's'], mode: 'listen' } },
        num('In fog, how often (at most every how many minutes) does a power-driven vessel making way sound its prolonged blast?', 2, 'minutes', 'Rule 35: one prolonged blast at intervals of not more than 2 minutes.', 0),
        { ...fill('Name one action to take in reduced visibility (the handout lists nine).', VISIBILITY_ACTIONS.flat(), 'Handout, answer key: determine and plot your position, turn on navigation lights, turn on the depth sounder, slow down, post a lookout, make sound signals, hoist the radar reflector, avoid traffic and charted hazards, and anchor if feasible. On the exam you are asked for six. Your Section V slides add PFDs on, radar on with a radar watch, and listening for other vessels’ signals and engines.', 'One action'), keywords: [['plot', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['position', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['light', '!off$|dim$|out$|not$|dont|never|no$|without|ignore'], ['depth|sounder', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['slow|reduce|safe speed|moderate', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['lookout|look out', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['sound|horn|whistle|signal', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['radar', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['avoid', '!no$|not$|never|without|dont|nobod|none$'], ['anchor', '!raise|weigh|lift|up$|pull|haul|not$|dont|never|no$|off$'], ['pfd|lifejacket|life jacket', '!off$|remov|take|not$|dont|never|no$|without'], ['listen', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease']] },
        tf('A boat under 12 m doesn’t have to make the full fog signals, but must make some other efficient sound signal at intervals of not more than 2 minutes.', true, 'Rule 35 lets vessels under 12 m skip the prescribed signals, provided they make some other efficient sound signal at intervals of not more than 2 minutes.'),
        { kind: 'match', prompt: 'Match the manoeuvring signal to its meaning.', pairs: [['One short blast', 'Altering course to starboard'], ['Two short blasts', 'Altering course to port'], ['Three short blasts', 'Operating astern propulsion'], ['Five or more short', 'Doubt or danger']], explain: 'Rule 34, power-driven vessels in sight of one another: one short, altering to starboard; two short, altering to port; three short, operating astern propulsion. Five or more short and rapid blasts: I doubt your intentions.' , visual: { type: 'hornset', patterns: [['s'], ['s', 's'], ['s', 's', 's'], ['s', 's', 's', 's', 's']] } },
        mc('You must cross a shipping lane. How?', 'At right angles, as quickly as possible', ['Diagonally to spend less time turning', 'Along the lane until you find a gap', 'Slowly, so ships can see you'], 'Rule 10: avoid crossing lanes, but if you must, cross on a heading as nearly as practicable at right angles to the traffic flow, and get across without delay.'),
        multiFrom('What are your responsibilities near a commercial traffic lane? (Select all that apply.)', ['Don’t impede power-driven vessels following the lane', 'Cross at right angles if you must cross', 'Monitor channel 16 and the local traffic channel', 'Remember ships have a large blind zone ahead'], ['Ships must keep clear of sailboats in the lane', 'Sail along the middle of the lane for the best wind', 'Cross diagonally to save time'], 'Vessels under 20 m and sailing vessels must not impede vessels following the lane (Collision Regulations, Rule 10). Keep out where you can, cross at right angles, listen on the radio and stay visible.'),
        multiFrom('Actions in reduced visibility include… (Select all that apply.)', ['Plot your position', 'Turn on navigation lights', 'Slow down', 'Post a lookout', 'Make sound signals', 'Hoist the radar reflector', 'Turn on the depth sounder', 'Anchor if feasible'], ['Turn off the depth sounder to save power', 'Speed up to clear the fog bank quickly', 'Steer for the shipping lane, where it is deepest'], 'Handout, answer key: determine and plot your position, turn on navigation lights and the depth sounder, slow down, post a lookout, make sound signals, hoist the radar reflector, avoid traffic and charted hazards, and anchor if feasible.'),
        list(
          'Name five actions you should take in reduced visibility.',
          VISIBILITY_ACTIONS,
          'Course quiz, Section V Q2. Your course slides: slow down, update your navigation (plot your position), post a lookout, navigation lights on, sound signals (and answer any you hear), radar reflector up, PFDs on, radar on with a radar watch, depth sounder on, listen for other vessels’ signals and engines, and anchor well clear of the channel. The handout adds avoiding traffic and charted hazards. Any five count.',
          { noun: 'action', key: 'deck5:q2-visibility', pick: 5 },
        ),
        {
          kind: 'match',
          prompt: 'Match each action in reduced visibility to the reason for it.',
          pairs: [
            ['Slow down', 'More time to see, hear and react'],
            ['Post a lookout', 'Hear and see what the helm can’t'],
            ['Hoist the radar reflector', 'Show up on other vessels’ radar'],
            ['Make sound signals', 'Tell others where you are'],
          ],
          explain: 'Rule 6 (safe speed) and Rule 5 (lookout) apply in all conditions, and Rule 35 sets the fog signals. The radar reflector makes a small boat easier to pick up on radar. Together with navigation lights on and a plotted position, these are the handout’s actions for reduced visibility.',
          key: 'fog:action-reason',
        },
      ]),
    ],
  },
}

/* ============ 9. Canadian regulations ============ */

/** The speed-zone picture question (#197): a boat some metres off an Ontario shore at some speed. Is it legal? */
const speedZoneQ = (): Question => {
  const [dist, kmh] = pick([[20, 15], [12, 25], [25, 8], [15, 10], [45, 25], [60, 20], [28, 12], [8, 6]] as const)
  const legal = shoreLegal('lake', dist, kmh)
  return { ...tf(`This motorboat is ${dist} m off the shore of an Ontario lake, doing ${kmh} km/h, with no other limit posted. It is within the shoreline speed rule.`, legal, `${legal ? 'True' : 'False'}. ${shoreVerdict('lake', dist, kmh)}`, { type: 'speedzone', dist, kmh }), key: 'deck4B:speedzone' }
}




export const regs: Section = {
  ...meta('regs'),
  lessons: [
    {
      id: 'definitions',
      title: 'Vessel definitions and labels',
      body: (
        <>
          <Legend items={VESSEL_TERMS.map(([a, b]) => [a, b])} />
          <CapacityPlateFigure />
          <h3>Two labels</h3>
          <p>Transport Canada’s labelling system exists to keep the small boats sold in Canada safe: a label tells the owner what the boat was built for. Your course slides describe two:</p>
          <Legend
            items={[
              ['Capacity label (plate)', <>On new pleasure craft <strong>up to 6 m</strong> that can take an engine of <strong>7.5 kW (10 hp)</strong> or more. It gives the maximum engine power, the maximum number of people, and the maximum load (people, gear, fuel, supplies and motor), and confirms the boat was built to the Construction Standards for Small Vessels.</>],
              ['Conformity label', <>On every new or imported pleasure craft fitted with, or able to take, an engine that <strong>doesn’t need a capacity label</strong>: bigger boats like the 6–10 m keelboats you’ll sail on this course. It certifies the boat was built to the Construction Standards for Small Vessels (TP 1332), without the capacity limits.</>],
              ['Personal watercraft', <>A PWC built on or after <strong>1 January 1997</strong> needs a conformity label, plus the builder’s warning label about <strong>ventilating the engine compartment</strong>, where it can be easily seen.</>],
            ]}
          />
          <Callout tone="exam" title="The five items on a conformity label">
            <ol>
              <li>Manufacturer’s name</li>
              <li>Manufacturer’s identification code (MIC)</li>
              <li>Model type or number (or both)</li>
              <li>Label number</li>
              <li>Statement of compliance</li>
            </ol>
            <p>That’s the course answer. Today’s Small Vessel Regulations use one name, the <strong>compliance notice</strong>, for both labels. It shows the model, the builder’s or importer’s name and MIC, a compliance statement and the boat’s design limitations, plus the capacity details on boats of 6 m or less. A label number is no longer required.</p>
          </Callout>
          <Callout tone="warn" title="Canadian labels only">
            <p>A plate or label issued in another country (a US capacity plate, say) is <strong>not valid</strong> on a boat licensed or registered in Canada. Your slides say the label must come from the Canadian government; today the builder or importer fits it to Canadian standards.</p>
          </Callout>
          <p>The capacity label rule once stopped at 5 m. On <strong>1 April 1999</strong> it was extended to boats up to <strong>6 m</strong>; plates issued before then are still valid.</p>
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
          <LicenceCheckFigure />
        </>
      ),
    },
    {
      id: 'registration',
      title: 'Licence or registration?',
      body: (
        <>
          <p>Every boat should have its paperwork in order. Your course slides divide boats into two groups: those that are <strong>licensed</strong> and those that are <strong>registered</strong>. They are different processes and give the boat a different kind of identity.</p>
          <Legend
            items={[
              ['Licence', <>Course slides: a boat <strong>under 15 gross tons</strong> with engines of <strong>10 hp (7.5 kW)</strong> or more (it may be registered instead if the owner prefers). Issued by <strong>Transport Canada</strong>. Identified by its <strong>licence number</strong> on both sides of the bow.</>],
              ['Registration', <>Course slides: a boat of <strong>15 gross tons or more</strong> must be registered. Kept in the <strong>Canadian Register of Vessels</strong> (Transport Canada, Marine Safety). Identified by its <strong>name</strong> rather than a licence number, and its official number.</>],
            ]}
          />
          <ExamVsToday
            topic="Registration"
            rows={[
              {
                fact: 'Who must register',
                exam: <>A boat of <strong>15 gross tons or more</strong> is <strong>registered</strong>, a different process from licensing, and is identified by its <strong>name</strong> rather than a licence number. Every boat should be documented, <strong>especially a dinghy or tender</strong> that goes with a larger boat.</>,
                today: <>The 15-ton line comes from the old Canada Shipping Act. Under the Canada Shipping Act, 2001, registration is <strong>optional for a pleasure craft of any size</strong>, and a registered boat is marked with its name and its <strong>official number</strong>.</>,
              },
              {
                fact: 'Who issues licences',
                exam: 'Your 2014 slides name the Canada Border Services Agency as the licensing office.',
                today: <>Licences are now issued by <strong>Transport Canada</strong>. Use the course answers on the exam; this is the rule you’ll meet when you buy a boat.</>,
              },
            ]}
          />
          <p>
            <strong>Try it:</strong> answer a few questions about a boat and see whether it needs a licence, is registered instead, or needs neither, with the rule behind the answer.
          </p>
          <LicenceTreeFigure />
          {/* the licence and registration rows of REG_TERMS are covered by the comparison above */}
          <Legend items={REG_TERMS.filter(([t]) => !['Pleasure craft licence', 'Registration'].includes(t)).map(([a, b]) => [a, b])} />
          <Recall
            title="Papers and tenders"
            items={[
              'A tender with its own engine of 10 hp or more needs its own licence: the mother boat’s licence doesn’t cover it.',
              'Missing papers can mean delays clearing US–Canada customs, and a fine.',
              'Keep the boat’s papers (a copy of the licence, or the certificate of registry) aboard.',
              'Selling? Fill in the transfer details and give them to the new owner. They may operate the boat for up to 30 days with those documents aboard while the licence is transferred.',
              'Moved or changed your name? Tell Transport Canada within 30 days.',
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
          <p>
            <strong>Also worth carrying</strong> (Sail Canada recommends them; they aren’t on the required list above): <strong>Chart 1</strong>, the key to chart symbols and abbreviations; the <strong>Canadian Aids to Navigation System</strong>, which explains buoys and other aids; and the <strong>Collision Regulations</strong>.
          </p>
          <p>
            <strong>Try it:</strong> match each act or regulation to what it covers.
          </p>
          <ActMatcher />
        </>
      ),
    },
    {
      id: 'speed',
      title: 'Speed limits and your wake',
      body: (
        <>
          <p>
            Rule 6 of the Collision Regulations says you must always go at a <strong>safe speed</strong>. On top of that, the <strong>Vessel Operation Restriction Regulations</strong> (VORR) and local rules restrict boats on particular waters in three ways:
          </p>
          <Legend
            items={[
              ['Prohibited vessel types', SPEED_TERMS.find(([t]) => t === 'Prohibited vessel types')![1]],
              ['Speed limits', 'Standardized limits on particular waters, posted in km/h, plus the shoreline limit below.'],
              ['Engine power limits', SPEED_TERMS.find(([t]) => t === 'Engine power limits')![1]],
            ]}
          />
          <ExamVsToday
            topic="The regulation’s name"
            exam={<>Your 2014 slides call them the <strong>Boating Restriction Regulations</strong>. Either name should be understood.</>}
            today={<>Those were replaced by the <strong>Vessel Operation Restriction Regulations</strong> in 2008; the current name is the VORR.</>}
          />
          <h3>{SHORE_KMH} km/h within {SHORE_M} m of shore</h3>
          <p>
            The rule you’ll meet most around Ottawa: a power-driven or electric boat may not go faster than <strong>{SHORE_KMH} km/h within {SHORE_M} m of shore</strong>. It isn’t Canada-wide (Quebec isn’t on the list). It applies in:
          </p>
          <ul>
            {SHORE_RULE_WATERS.map(w => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p>
            It <strong>doesn’t apply</strong> when towing a water-skier on a course straight out from shore, in <strong>rivers under 100 m wide</strong>, <strong>canals</strong> and <strong>buoyed channels</strong>, or where another speed limit is posted. Canals and narrow rivers usually have their own posted limits instead: on the Rideau Canal, Parks Canada posts the limits. A speed limit is shown on a sign or on a white <strong>control buoy</strong> with an orange circle and the limit in km/h.
          </p>
          <SpeedZone />
          <h3>Your wake</h3>
          <p>
            You are <strong>responsible for your wake</strong> and any damage or injury it causes. Operating without due care and attention, or without reasonable consideration for others, is an offence under the Small Vessel Regulations. Slow down <strong>early</strong> near docks, marinas, swimmers, paddlers, anchored boats and shorelines: the waves you made a minute ago are still travelling. And slower isn’t always smaller: a powerboat pushing along just below planing speed, bow up, can throw a bigger wake than one on the plane.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('definitions', [
        labelPlate,
        labelNotice,
        capacityQ,
        ...glossary(VESSEL_TERMS, { noun: 'term', fillable: false, groups: [['Capacity plate', 'Compliance notice', 'Conformity label', 'Recommended gross load capacity', 'Recommended safe limit of engine power']], topics: VESSEL_TOPICS }),
        // Section IV Part A slides 13–20 and quiz slide 24 Q1 (#198); deck-vs-SVR differences are #194 items 4–7
        list(
          'Name the 5 pieces of information on a conformity label.',
          [
            ['Manufacturer’s name', 'manufacturers name', 'manufacturer name', 'name of manufacturer', 'name of the manufacturer', 'manufacturer', 'builder', 'builders name', 'builder name', 'name of builder', 'maker', 'makers name'],
            ['Manufacturer’s identification code (MIC)', 'MIC', 'manufacturers identification code', 'manufacturer identification code', 'manufacturers id code', 'manufacturer id code', 'manufacturer code', 'identification code', 'manufacturers identification code mic'],
            ['Model type or number', 'model', 'model number', 'model type', 'model name', 'model type or number', 'model type and number', 'model type or number or both'],
            ['Label number', 'label no', 'label serial number', 'serial number of the label', 'label id', 'label identification number'],
            ['Statement of compliance', 'compliance statement', 'statement of conformity', 'certification', 'compliance', 'certificate of compliance', 'declaration of compliance', 'statement of compliance with construction standards'],
          ],
          'The course answer (Course slides, Section IV, slide 15): manufacturer’s name, manufacturer’s identification code (MIC), model type or number, label number, and statement of compliance. Today’s Small Vessel Regulations (s. 802) call it a compliance notice and list the model, the builder’s or importer’s name and MIC, a compliance statement and design limitations (plus capacity details on boats 6 m or less).',
          { noun: 'item', key: 'deck4a:conformity' },
        ),
        tf('A capacity plate issued in the United States is valid on a Canadian-licensed boat.', false, 'False. Plates and labels from another country aren’t valid on a boat licensed or registered in Canada (Course slides, Section IV, slides 14 and 18).'),
        mc('Which new pleasure craft must carry a capacity label?', 'Up to 6 m and able to take a 7.5 kW (10 hp) engine', ['Every sailboat, whatever its length or engine', 'Only boats over 6 m that can take an engine', 'Any boat with a motor, whatever its length'], 'Boats up to 6 m that can be fitted with an engine of 7.5 kW (10 hp) or more (Course slides, Section IV, slide 19). Bigger boats get a conformity label instead.'),
        tf('A 5.5 m boat’s capacity plate issued in 1998, before the rule changed from 5 m to 6 m, is still valid.', true, 'True. The requirement moved from 5 m to 6 m on 1 April 1999, and plates issued before that date remain valid (Course slides, Section IV, slide 19).'),
        mc('Personal watercraft built on or after which date must have a conformity label?', '1 January 1997', ['1 April 1999', '1 January 2000', '1 April 2010'], 'From 1 January 1997, along with the builder’s warning label about ventilating the engine compartment (Course slides, Section IV, slide 17). 1 April 1999 is when the capacity label rule went from 5 m to 6 m.'),
        multiFrom('A capacity label’s maximum load includes… (Select all that apply.)', ['People', 'Equipment', 'Fuel', 'Supplies', 'The motor'], ['The boat’s own hull weight', 'Water the boat is floating in', 'The trailer'], 'Everything aboard: people, equipment, fuel, supplies and the motor (Course slides, Section IV, slide 20). The hull itself and the trailer aren’t load.'),
        fill('A personal watercraft must also display the builder’s warning label about ventilating which part of the craft?', ['engine compartment', 'the engine compartment', 'engine', 'engine bay', 'engine room', 'motor compartment', 'engine space'], 'The engine compartment: fuel vapour can collect there (Course slides, Section IV, slide 17).', 'Which part'),
        tf('A sailboat motoring with sails up but engine running is a sailing vessel.', false, 'Any vessel using its engine is power-driven, even with sails up.'),
        tf('After earning Basic Cruising you can apply for the PCOC without another exam.', true, 'The Sail Canada standard says candidates awarded Basic Cruising may apply for a Pleasure Craft Operator Card without any additional examination.'),
      ]),
      ...inLesson('licensing', [
        licenceQ,
        num('A pleasure craft licence is required when the boat’s engine power is at least how many horsepower?', 10, 'hp', '10 hp (7.5 kW) or more in total, which includes many auxiliary sailboats. From 31 December 2027, sailboats over 6 m will need a licence whatever their engine.', 0),
        num('Licence numbers must be at least how many centimetres high?', 7.5, 'cm', 'Block characters at least 7.5 cm (3 in) high, in a colour that contrasts with the hull.', 0.01),
        num('Since 31 December 2025, how many years is a new or renewed pleasure craft licence valid for?', 5, 'years', 'New, renewed and transferred licences are valid for 5 years, with a $24 fee (indexed to inflation each April).', 0),
        mc('Where must the licence number be displayed?', 'Both sides of the bow, above the waterline', ['On the transom, under the boat’s name', 'Both sides of the stern, above the waterline', 'On the cabin top, readable from the air'], 'On both sides of the bow, as far forward as practical, above the waterline and where it can easily be seen.'),
        fill('Where on the boat must the licence number be displayed?', ['both sides of the bow', 'on both sides of the bow', 'both sides of the bow above the waterline', 'on both sides of the bow above the waterline', 'bow', 'on the bow', 'each side of the bow', 'either side of the bow'], 'On both sides of the bow, as far forward as practical, above the waterline, in block characters at least 7.5 cm high that contrast with the hull.', 'Where'),
        tf('A sailboat over 6 m with no engine will never need a pleasure craft licence.', false, 'Amendments to the Small Vessel Regulations (SOR/2025-272) require a licence for wind-powered pleasure craft over 6 m from 31 December 2027, whatever their engine power.'),
      ]),
      // Section IV Part A deck slides 6–12 and quiz slide 24 Q2–Q3 (#196); the deck's 15 GT and CBSA points are flagged in #194
      ...inLesson('registration', [
        ...glossary(REG_TERMS, { noun: 'term', fillable: false, topics: REG_TOPICS }),
        { ...tf('All vessels must be documented, especially dinghies or tenders that accompany a larger boat.', true, 'True (Course slides, Section IV, slides 7, 12 and quiz). A tender with its own engine of 10 hp (7.5 kW) or more needs a licence of its own, and missing papers can mean delays at US–Canada customs and a fine.'), key: 'deck4a:documented' },
        {
          ...fill('Vessels of 15 gross tons or more must be _____, which is a different process from licensing.', ['registered', 'register', 'registration', 'be registered', 'registered vessels'], 'Registered (Course slides, Section IV, slide 8 and quiz): entered in the Canadian Register of Vessels. That is the course answer. Under the Canada Shipping Act, 2001, registration is now optional for a pleasure craft of any tonnage.', 'One word'),
          key: 'deck4a:registered',
        },
        {
          ...fill('A vessel of 15 gross tons or more is identified by a _____ rather than a licence number.', ['name', 'its name', 'a name', 'vessel name', 'the vessel name', 'vessel’s name', 'registered name', 'boat name', 'the boat’s name', 'its registered name'], 'Its name (Course slides, Section IV, slide 8 and quiz). Today a registered vessel is marked with its name and its official number from the Canadian Register of Vessels.', 'One word'),
          key: 'deck4a:name',
        },
        tf('A dinghy with a 15 hp outboard is covered by the licence of the larger boat it goes with.', false, 'False. A tender with its own engine of 10 hp (7.5 kW) or more must be licensed separately (Course slides, Section IV, slide 7).'),
        mc('Who issues pleasure craft licences today?', 'Transport Canada', ['Canada Border Services Agency', 'Canadian Coast Guard', 'Your provincial government'], 'Transport Canada (Small Vessel Regulations, s. 101). Your 2014 course slides name the Canada Border Services Agency, which handled licences before Transport Canada took them over.'),
        num('After buying a licensed boat, for up to how many days may the new owner operate it with the transfer documents aboard?', 30, 'days', 'Up to 30 days, with documents showing the new owner’s name and address and the date of transfer aboard, while the licence is transferred (Small Vessel Regulations, s. 103).', 0),
        tf('You should keep your boat’s papers aboard.', true, 'True. Keep a copy of the licence (or the certificate of registry) with the boat (Course slides, Section IV, slide 9).'),
        mc('Selling your licensed boat: what should you do with the licence?', 'Complete the transfer details and give them to the new owner', ['Cancel it and keep the number for your next boat', 'Nothing: the licence stays with the boat automatically', 'Return it to the Canada Border Services Agency'], 'Complete the transfer information and give it to the new owner, who applies to transfer the licence (Course slides, Section IV, slide 9).'),
      ]),
      // Section IV Part B slides 9–10 (#197); the deck's "Boating Restriction Regulations" name is #194 item B5
      ...inLesson('speed', [
        speedZoneQ,
        ...glossary(SPEED_TERMS, { noun: 'rule', fillable: false, groups: [['Shoreline speed limit', 'Exceptions to the shoreline limit']], topics: SPEED_TOPICS }),
        { ...num('In Ontario, what is the maximum speed within 30 m of shore (no other limit posted)?', SHORE_KMH, 'km/h', `${SHORE_KMH} km/h for power-driven and electric boats, under the Vessel Operation Restriction Regulations.`, 0), key: 'deck4B:shore-kmh' },
        { ...num('The 10 km/h shoreline speed limit applies within how many metres of shore?', SHORE_M, 'm', `Within ${SHORE_M} m of shore, in all waters of Ontario, Manitoba, Saskatchewan and Alberta, rivers and lakes in BC and Nova Scotia, and other listed waters.`, 0), key: 'deck4B:shore-m' },
        { ...tf('The 10 km/h within 30 m of shore rule applies in a canal.', false, `False. ${WATERS.canal.why}`), key: 'deck4B:canal' },
        tf('Towing a water-skier on a course straight out from shore is an exception to the shoreline speed limit.', true, `True. ${WATERS.ski.why}`),
        tf('The 10 km/h within 30 m of shore rule applies everywhere in Canada.', false, 'False. It applies in all waters of Ontario, Manitoba, Saskatchewan and Alberta, rivers and lakes in British Columbia and Nova Scotia, and other listed waters. Quebec isn’t on the list.'),
        mc('In which province does the 10 km/h within 30 m of shore rule apply to all waters?', 'Ontario', ['Quebec', 'New Brunswick', 'Newfoundland and Labrador'], 'Ontario, along with Manitoba, Saskatchewan and Alberta. In British Columbia and Nova Scotia it covers rivers and lakes.'),
        { ...mc('Your wake rocks a moored boat against the dock and damages it. Who is responsible?', 'You, the operator', ['The owner of the moored boat', 'The marina', 'Nobody: wakes are a normal hazard'], 'You are responsible for your wake and any damage or injury it causes. Operating without due care or reasonable consideration for others is an offence under the Small Vessel Regulations.'), key: 'deck4B:wake' },
        tf('Slowing down from planing to just below planing speed always makes your wake smaller.', false, 'False. A boat pushing along just below planing speed, bow up, can throw a bigger wake than one on the plane. Slow right down, early.'),
        list('Name the 3 kinds of restriction the Vessel Operation Restriction Regulations can set on particular waters.', [
          ['Prohibited vessel types', 'prohibited vessels', 'prohibited vessel type', 'vessel types', 'types of vessel', 'banned vessel types', 'no motorboats', 'no motor zones', 'no power driven vessels', 'vessel prohibitions', 'prohibited types of vessels'],
          ['Speed limits', 'speed limit', 'standardized speed limits', 'speed restrictions', 'speed', 'maximum speed'],
          ['Engine power limits', 'maximum engine power', 'engine power', 'horsepower limits', 'horsepower', 'power limits', 'maximum power', 'engine power restrictions', 'horsepower restrictions', 'engine size limits', 'max engine power'],
        ], 'Prohibited vessel types, standardized speed limits and maximum engine power, on particular waters (Course slides, Section IV, slide 10).', { noun: 'restriction', key: 'deck4B:vorr-three' }),
        {
          ...fill('Which regulations set speed limits, prohibited vessel types and engine power limits on particular Canadian waters?', ['vessel operation restriction regulations', 'vessel operation restriction regulation', 'vorr', 'the vorr', 'boating restriction regulations', 'boating restriction regulation'], 'The Vessel Operation Restriction Regulations (VORR). Your 2014 slides use the older name, the Boating Restriction Regulations, which the VORR replaced in 2008; both are accepted here.', 'Name the regulations'),
          key: 'deck4B:vorr-name',
        },
      ]),
      ...inLesson('acts', [
        ...glossary(ACTS, { noun: 'act or regulation', fillable: false, topics: ACT_TOPICS }),
        mc('Which regulations set the safety equipment you must carry?', 'Small Vessel Regulations', ['Contraventions Act', 'Vessel Operation Restriction Regulations', 'Criminal Code'], 'The Small Vessel Regulations (under the Canada Shipping Act, 2001) list the required safety equipment by boat type and length.'),
        mc('Impaired operation of a boat is an offence under…', 'The Criminal Code of Canada', ['The Small Vessel Regulations', 'The Contraventions Act', 'The Collision Regulations'], 'Impaired or dangerous operation of a vessel is a Criminal Code offence, with the same penalties as driving a car.'),
        mc('Which act lets officers give you a ticket for a regulatory offence?', 'Contraventions Act', ['Canada Shipping Act, 2001', 'Collision Regulations', 'Competency of Operators of Pleasure Craft Regulations'], 'The Contraventions Act lets many regulatory offences be handled with a ticket and fine instead of going to court.'),
        mc('Speed limits and no-motor zones on a particular lake come from which regulations?', 'Vessel Operation Restriction Regulations', ['Collision Regulations', 'Small Vessel Regulations', 'Competency of Operators of Pleasure Craft Regulations'], 'The Vessel Operation Restriction Regulations set local restrictions on specific waters: speed limits, no-motor or no-power zones, and towing rules.'),
        multiFrom('Which publications should a 10 m boat carry in unfamiliar waters? (Select all that apply.)', ['Charts at the largest scale', 'Sailing Directions', 'Tide and Current Tables', 'List of Lights, Buoys and Fog Signals', 'Annual edition of Notices to Mariners'], ['The engine’s service manual', 'A list of marinas and fuel docks', 'The boat’s builder’s manual'], 'Without local knowledge, the Navigation Safety Regulations, 2020 require the most recent charts at the largest scale, Sailing Directions, Tide and Current Tables, the List of Lights, Buoys and Fog Signals, and the annual Notices to Mariners. Radio Aids to Marine Navigation is also required if the boat must carry a radio.'),
        fill('Which regulations (under the Canada Shipping Act, 2001) list the safety equipment a pleasure craft must carry?', ['small vessel regulations', 'small vessel regulation', 'svr', 'the small vessel regulations'], 'The Small Vessel Regulations: required safety equipment by boat type and length, plus construction standards, capacity plates and licensing.', 'Name the regulations'),
        fill('Impaired or dangerous operation of a boat is an offence under which law?', ['criminal code', 'criminal code of canada', 'the criminal code'], 'The Criminal Code of Canada, with the same penalties as impaired driving.', 'Name the law'),
        fill('Name the law that lets an officer give you a ticket and fine for a boating offence instead of going to court.', ['contraventions act', 'the contraventions act'], 'The Contraventions Act lets many regulatory offences be handled with a ticket.', 'Name the act'),
        fill('Name the publication that explains the symbols and abbreviations used on Canadian charts.', ['chart 1', 'chart one', 'chart no 1', 'chart no. 1', 'chart number 1', 'chart #1', 'chart1'], 'Chart 1 (Symbols, Abbreviations and Terms). Sail Canada recommends carrying it, with the Canadian Aids to Navigation System and the Collision Regulations.', 'Name it'),
        multiFrom('Which publications does Sail Canada recommend carrying, beyond the required charts and publications? (Select all that apply.)', ['Chart 1 (symbols and abbreviations)', 'The Canadian Aids to Navigation System', 'The Collision Regulations'], ['The Contraventions Act', 'The Criminal Code', 'The boat’s insurance policy'], 'Sail Canada adds Chart 1, the Canadian Aids to Navigation System and the Collision Regulations to the publications the Navigation Safety Regulations, 2020 require.'),
        tf('A small boat is exempt from carrying charts and publications only if the person navigating has enough local knowledge of the waters.', true, 'Vessels under 100 gross tonnage are exempt only when the person navigating knows the local routes, lights, buoys, hazards, tides, currents and weather well enough. In unfamiliar waters, you don’t.'),
      ]),
    ],
  },
}

/* ============ 10. Weather ============ */

/** Short option labels, so the strong-wind answer isn't given away by being the longest option. */
const WIND_LABEL: Record<string, string> = { 'Strong winds: strong wind warning': 'Strong wind warning' }

const windQ = (): Question => {
  // 20 and 21 knots are left out: the handout (22–33) and Environment Canada (20–33) disagree there
  const kn = pick([8, 10, 14, 16, 18, 24, 28, 30, 38, 42, 52, 58])
  const cat = windCategory(kn)
  const label = WIND_LABEL[cat.name] ?? cat.name
  const all = ['Light winds', 'Moderate winds', 'Strong wind warning', 'Gale warning', 'Storm warning']
  const band = cat.name.startsWith('Strong') ? '22 to 33 knots band (the handout’s answer for a strong wind warning; Environment Canada’s range starts at 20)' : `${cat.range} band`
  return mc(`The forecast calls for winds of ${kn} knots. Which category is that?`, label, sample(all.filter(a => a !== label), 3), `${kn} knots falls in the ${band}: ${label.toLowerCase()}.${kn >= 15 ? ' That is beyond the Basic Cruising scope of under 15 knots.' : ''}`)
}

const DIRS = ['southwest', 'west', 'northwest', 'south', 'north', 'northeast', 'east', 'southeast']
const WHEN = [
  { p: 'late this morning', at: 'late morning' },
  { p: 'early this afternoon', at: 'early afternoon' },
  { p: 'late this afternoon', at: 'late afternoon' },
] as const

/** A marine forecast in Environment Canada's format, built from parts, and the decision a Basic Cruising crew should make. */
const forecastQ = (): Question => {
  const d = pick(DIRS)
  const style = pick(['calm', 'builds', 'builds', 'strong'] as const)
  let wind = ''
  let max = 0
  const when = pick(WHEN)
  if (style === 'calm') {
    wind = `Wind light increasing to ${d} 5 to 10 knots ${when.p}.`
    max = 10
  } else if (style === 'builds') {
    const [a, b] = pick([[10, 15], [15, 20], [20, 25], [25, 30]])
    wind = `Wind ${pick(['light', `${d} 5 to 10 knots`])} increasing to ${d} ${a} to ${b} knots ${when.p}.`
    max = b
  } else {
    const [a, b] = pick([[15, 20], [20, 25]])
    wind = `Wind ${d} ${a} to ${b} knots.`
    max = b
  }
  const warning = max >= 20 ? 'Strong wind warning in effect.\n' : ''
  const waves = max <= 10 ? 'Waves less than 1 metre.' : max <= 20 ? 'Waves 1 metre.' : 'Waves building to 1 to 2 metres.'
  const text = `Western Lake Ontario\nIssued 5:00 a.m. EDT Saturday 14 June.\n${warning}${wind}\n${waves} Visibility fair in showers.`
  // the forecast text is built from parts, so it is two questions for the review history, not one per forecast
  if (coin()) {
    return { ...num(`Read this marine forecast:\n\n${text}\n\nWhat is the strongest wind speed (in knots) it calls for?`, max, 'knots', `The wind line gives the range; the top of it is ${max} knots${max >= 15 ? ', beyond the Basic Cruising scope of under 15 knots' : ''}.${warning ? ' The “Strong wind warning in effect” line at the top applies to the whole forecast period, even while the morning is light.' : ''}`, 0), key: 'forecast:max' }
  }
  const goBack = `Go this morning, and be in before the wind builds ${when.p}`
  const goAll = 'Go: the wind stays under 15 knots for the whole day'
  const stay = 'Stay ashore: it is already beyond the Basic Cruising limit'
  const reef = 'Go, and tuck in a reef if the wind reaches 20 knots'
  const answer = style === 'calm' ? goAll : style === 'strong' ? stay : goBack
  const why =
    style === 'calm'
      ? 'The wind tops out at 10 knots, inside the Basic Cruising scope of under 15 knots, and no warning is in effect.'
      : style === 'strong'
        ? `The wind is already ${max - 5} to ${max} knots, beyond the Basic Cruising scope of under 15 knots${warning ? ', and a strong wind warning is in effect' : ''}. Reefing doesn’t make it a Basic Cruising day.`
        : `The morning is within the Basic Cruising scope, but the wind is forecast to reach ${max} knots ${when.p}${max >= 15 ? ', beyond the under-15-knot limit' : ''}. Use the six-hour outlook to plan: be back in harbour before the change.${warning ? ' The strong wind warning in the header applies to the whole period, even though the morning is light.' : ''}`
  return { ...mc(`Read this marine forecast:\n\n${text}\n\nYou plan a day sail with a Basic Cruising crew (winds under 15 knots). What is the best plan?`, answer, [goBack, goAll, stay, reef].filter(o => o !== answer).slice(0, 3), why), key: 'forecast:plan' }
}

/* ---- clouds (#212) ---- */

const BAND_OPTION = { high: 'High clouds', middle: 'Middle clouds', low: 'Low clouds', vertical: 'Clouds with vertical development' } as const

/** Show a close-up of a cloud and ask its name; the other names are the options. */
const whichCloudQ = (): Question => {
  const c = pick(CLOUDS)
  const others = CLOUDS.filter(x => x.id !== c.id).map(x => x.name)
  return { ...mc('Which cloud is this?', c.name, sample(others, 3), `${c.name}: ${c.looks}`, { type: 'cloud', cloud: c.id }), key: 'cloud:which' }
}

const SIGNAL_OPTION: Record<Outlook, string> = {
  fair: 'Fair weather, for now at least',
  change: 'Weather getting worse within about a day',
  rain: 'Rain or drizzle, now or soon',
  storm: 'A thunderstorm, possibly within half an hour',
}

/** What does this cloud usually mean? (Towering cumulus is left out: it means showers and a possible thunderstorm.) */
const cloudSignalQ = (): Question => {
  const c = pick(CLOUDS.filter(x => x.id !== 'congestus'))
  const right = SIGNAL_OPTION[c.outlook]
  return { ...mc('What does a sky with this cloud usually tell a sailor?', right, Object.values(SIGNAL_OPTION).filter(o => o !== right), `${c.name}: ${c.signal}`, { type: 'cloud', cloud: c.id }), key: 'cloud:signal' }
}

/** Which band of the course's cloud chart a cloud is in. */
const cloudBandQ = (): Question => {
  const c = pick(CLOUDS)
  const right = BAND_OPTION[c.band]
  const note = c.id === 'nimbostratus' ? ` ${NIMBOSTRATUS_NOTE}` : ''
  return { ...mc(`On your course’s cloud chart, where is ${c.name.toLowerCase()}?`, right, Object.values(BAND_OPTION).filter(o => o !== right), `${c.name} is with the ${CLOUD_BANDS[c.band].name.toLowerCase()}: ${CLOUD_BANDS[c.band].height}.${note}`), key: 'cloud:band' }
}

const accepts = (id: keyof typeof CLOUD) => [CLOUD[id].name, ...CLOUD[id].aka]

/** Typed answers for "What is advection fog and how is it caused?" (Section V quiz Q4): the deck's idea in the usual wordings. */
const ADVECTION_ANSWERS = (() => {
  // kept to a few hundred spellings: the bank checks every accepted spelling against the grader
  const air = ['warm moist air', 'warm humid air', 'moist air', 'warm air']
  const move = ['over', 'moving over', 'blowing over', 'blown over', 'moves over']
  const surface = ['cold water', 'colder water', 'cool water', 'a cold surface', 'a colder surface', 'cooler land']
  const out: string[] = []
  for (const a of air) for (const m of move) for (const s of surface) for (const e of ['', ' and cooled below its dew point', ' cooled below its dew point']) out.push(`${a} ${m} ${s}${e}`)
  return [...out, 'warm air cooled below its dew point by cold water', 'warm moist air cooled by cold water', 'warm moist air cooled below its dew point by a colder surface', 'air cooled below its dew point by cold water']
})()

/** Section V quiz Q3, "What is the expected wind speed in a gale?": the slides' 34 knots, or the handout's range (#218 item 2). */
const GALE_ANSWERS = ['34', '34 knots', '34 kn', '34 kts', 'over 34', 'over 34 knots', 'more than 34 knots', 'more than 34', 'above 34 knots', 'exceeding 34 knots', '34 and over', '34 knots and over', '34 or more', '34+', '34-47', '34 to 47', '34-47 knots', '34 to 47 knots', '34 47']

/** Middle-of-band wind speeds, away from the table's edges. */
const SAIL_KN = SAIL_SELECTION.flatMap(r => [r.from + 1, Math.round((r.from + r.to) / 2), r.to - 1]).filter((k, i, a) => k > 0 && a.indexOf(k) === i)

/** "True wind is N knots. Which sails does the course table suggest?" (Section V slide 24, #216). */
const sailQ = (): Question => {
  const kn = pick(SAIL_KN)
  const sel = sailSelection(kn)!
  const others = SAIL_SELECTION.filter(r => r !== sel.row).map(rowWords)
  return {
    ...mc(`True wind is ${kn} ${kn === 1 ? 'knot' : 'knots'}. Which sails does the course table (Course slides, Section V) suggest?`, rowWords(sel.row), others, `Course slides, slide 24: ${rowRange(sel.row)}, ${rowWords(sel.row).toLowerCase()}.${kn >= 15 ? ' That wind is beyond the Basic Cruising scope of under 15 knots.' : ''}`),
    key: 'deck5:sails-table',
  }
}


/** Wind words the weather/wind lesson shows in its On the exam box instead of the legend (#274). */
const IN_THE_WARNING_BOX = ['Strong wind warning', 'Small craft warning']
export const weather: Section = {
  ...meta('weather'),
  lessons: [
    {
      id: 'sources',
      title: 'Getting a forecast',
      body: (
        <>
          <Legend
            items={[
              ['Static forecasts', 'Text marine forecasts and warnings from Environment Canada: weather.gc.ca, the WeatherCAN app, and the Canadian Coast Guard’s Continuous Marine Broadcast on VHF (where it reaches; Radio Aids to Marine Navigation lists the channel for each area).'],
              ['Dynamic visualizations', 'Apps such as Windy or PredictWind that animate forecast models on a map, so you can see wind changing hour by hour.'],
              ['Other sources', 'Commercial radio, the airport weather office, weather websites, and your own eyes on the sky.'],
            ]}
          />
          <ExamVsToday
            topic="Where to get the weather"
            exam="Your course slides, from 2014, also list a TV weather channel, phoning Environment Canada, weather fax and the newspaper."
            today="Environment Canada discontinued Weatheradio (the 162 MHz broadcasts a radio’s WX key tunes to) and its Hello Weather phone line in 2026. Around Ottawa a WX channel may now be silent: use weather.gc.ca, WeatherCAN, or the Coast Guard broadcast where you can receive it. The phone numbers on the slides are out of date, a weather fax is a ship’s service, and a newspaper is too old for a go/no-go decision."
          />
          <p>Before you go, decide: is it safe for this boat and this crew? What will change over the next six hours, and what does that mean for the plan? If the forecast says “increasing to 20 knots this afternoon”, plan to be home before then.</p>
        </>
      ),
    },
    {
      id: 'reading',
      title: 'Reading a marine forecast',
      body: (
        <>
          <p>Environment Canada’s marine forecasts are written in a fixed, compact format. This one is a made-up example in that format for western Lake Ontario. The Ottawa River has no marine forecast area of its own: locally, use the public forecast for Ottawa (and watch the sky), or the marine forecast for the lake you’re sailing on.</p>
          <blockquote className="forecast-sample">
            <p>
              <strong>Western Lake Ontario</strong>
              <br />
              Issued 5:00 a.m. EDT Saturday 14 June.
              <br />
              <strong>Strong wind warning in effect.</strong>
              <br />
              Wind light increasing to southwest 15 to 20 knots early this afternoon then to 20 to 25 late this afternoon. Wind diminishing to west 10 knots late this evening.
              <br />
              Waves building to 1 to 2 metres. Visibility fair in showers.
            </p>
          </blockquote>
          <Legend
            items={[
              ['Area and issue time', 'Check it’s your area and the latest issue. Forecasts are updated through the day.'],
              ['Warning line', 'Any warning in effect is listed first, and it covers the whole forecast period, even if the morning is light.'],
              ['Wind', 'Direction it blows from, then speed in knots. A range (15 to 20) means expect the top of it, and gusts above that.'],
              ['Change words', '“Increasing” and “diminishing” are speed changes. “Veering” is a clockwise shift (south to west); “backing” is anticlockwise (south to east), often a sign of worsening weather.'],
              ['Timing words', '“This morning” is until noon, “early this afternoon” about noon to 3, “late this afternoon” about 3 to 6, “this evening” 6 to midnight.'],
              ['Waves and visibility', 'Wave height in metres, and visibility (good, fair, poor) with its cause, such as showers or fog.'],
            ]}
          />
          <Callout tone="exam" title="Using it">
            <p>For this example: the morning is light and inside the Basic Cruising scope (under 15 knots), but the wind builds past 15 early this afternoon and a strong wind warning is in effect. Sail in the morning and be back in before noon, or stay in.</p>
          </Callout>
          <h3>Try it: decode a forecast</h3>
          <p>Here is another made-up forecast for an invented area. Tap each phrase to see what it means, then decide whether you would go.</p>
          <ForecastDecoder />
        </>
      ),
    },
    {
      id: 'wind',
      title: 'Wind categories and warnings',
      body: (
        <>
          <WindScale />
          <Legend items={WIND_WORDS.filter(([t]) => !IN_THE_WARNING_BOX.includes(t))} />
          <ExamVsToday
            topic="Warning wind speeds"
            rows={[
              {
                fact: 'Strong wind warning',
                exam: <>The course handout’s answer key gives <strong>22–33 knots</strong>, so that is the answer for this course’s written exam. Your Section V slides give it under its old name, the <strong>small craft warning</strong>: winds expected to exceed 20 knots.</>,
                today: <>Environment Canada’s current definition starts lower, at <strong>20–33 knots</strong>, so on the water treat a forecast of 20 knots as a strong-wind day. It’s only issued for certain areas and seasons (on the Great Lakes, 1 May to 30 November).</>,
              },
              {
                fact: 'Gale warning',
                exam: <>Your Section V slides give each warning as the wind it is expected to <em>exceed</em>: a gale over <strong>34 knots</strong> (a storm over 47, a hurricane over 64). So if a quiz asks “what is the expected wind speed in a gale?”, <strong>34 knots</strong> (and over) is the answer.</>,
                today: '34–47 knots, in the handout and Environment Canada alike, which says the same; the storm warning is 48–63 in both.',
              },
            ]}
          />
          <h3>Which sails for the wind</h3>
          <p>The Section V course table matches the sails to the true wind speed: change down from the genoa to the jib, then reef the main, and above about 26 knots carry one sail only. Above 34 knots (a gale) the table stops. Most of it is far beyond Basic Cruising (under 15 knots), but it shows the order you reduce sail in. The wind scale above and the <Link to={{ pathname: '/s/parts', search: '?lesson=sailtypes' }}>headsail explainer</Link> both draw the sails it suggests.</p>
          <Legend items={SAIL_SELECTION_TERMS} />
        </>
      ),
    },
    {
      id: 'clouds',
      title: 'Reading the clouds',
      body: (
        <>
          <p>Clouds are weather you can see coming. Your course sorts them by height into three bands, plus the heap clouds that grow upwards through all of them. The names are built from a few Latin words: <em>cirro-</em> (a curl of hair) for the high ones, <em>alto-</em> for the middle ones, <em>stratus</em> for a flat layer, <em>cumulus</em> for a heap, and <em>nimbus</em> for a cloud that brings rain.</p>
          <CloudExplorer />
          <Recall title="The cloud chart, band by band" items={['High (above about 7000 m, 23 000 ft): cirrus, cirrostratus, cirrocumulus', 'Middle (about 2000 to 7000 m): altostratus, altocumulus', 'Low (below about 2000 m, 6500 ft): stratus, stratocumulus, nimbostratus', 'Vertical development: cumulus, cumulus congestus, cumulonimbus']} />
          <h3>How a summer cumulus grows</h3>
          <p>On a warm day the sun heats the land, the air above it rises and cools, and by late morning its moisture condenses into small fair-weather cumulus. Most days they fade as the land cools in the late afternoon. On a hot, humid day they can keep building instead: first into towering cumulus congestus, then into a cumulonimbus, the thunderstorm cloud, with its flat anvil top.</p>
          <CumulusLifeCycle />
          <Callout tone="exam" title="Signs in the sky">
            <p>
              <strong>Change coming (about 6 to 24 hours):</strong> after fair weather, thin cirrus that thickens and lowers, a halo round the sun or moon (cirrostratus), then lower, thicker cloud.
            </p>
            <p>
              <strong>Thunderstorm coming:</strong> cumulus still growing taller by early afternoon. A cumulonimbus, with its dark base and anvil top, can reach you in 15 to 30 minutes: get the sails down early.
            </p>
            <p>
              <strong>Steady or showery:</strong> nimbostratus brings steady rain for hours; cumulus congestus and cumulonimbus bring showers.
            </p>
          </Callout>
          <Callout title="Heights on the chart">
            <p>The heights are rough guides: the bands overlap, and clouds sit lower in winter and nearer the poles. {NIMBOSTRATUS_NOTE}</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'local',
      title: 'Local weather hazards',
      body: (
        <>
          <p>For each hazard the standard asks how you’d identify it, how much warning you normally get, and what to do. The warning times are your course slides’: a front gives you hours, a thunderstorm minutes.</p>
          <h3>Each hazard at a glance</h3>
          <HazardTable rows={WEATHER_HAZARDS} caption="Local weather hazards: how to identify each, the normal warning time, and what to do" />
          <h3>Reading the signs</h3>
          <Legend
            items={[
              ['Gust or squall?', 'Both are short-lived increases in wind speed. A gust lasts a few seconds; a squall lasts a few minutes.'],
              ['Backing or veering?', 'A backing wind (anticlockwise, west through south to east) often heralds poor weather; a veering wind (clockwise) usually means it’s improving.'],
              ['When?', 'On the lakes of central Canada thunderstorms are usually an afternoon event (they are less common on the Atlantic and Pacific coasts). They pass quickly but are violent while they last.'],
            ]}
          />
          <Recall title="Signs of deteriorating weather" items={['High cirrus clouds thickening and lowering', 'A halo around the sun or moon', 'Backing wind (shifting anticlockwise)', 'A falling barometer', 'Cumulus clouds building upwards']} />
        </>
      ),
    },
    {
      id: 'thunderstorms',
      title: 'Thunderstorms and squalls',
      body: (
        <>
          <p>A thunderstorm is the local hazard that gives you least time: on the table in <Link to={{ pathname: '/s/weather', search: '?lesson=local' }}>Local weather hazards</Link>, 15 to 30 minutes from the first towers, and only minutes once the squall line is in sight.</p>
          <p>As a thunderstorm approaches:</p>
          <Steps
            items={['Get all sail down quickly and start the motor. (Reef early for wind that builds steadily; a thunderstorm’s gust front comes too fast for that.)', 'Get everyone into PFDs, secure loose gear, close hatches.', 'Head for shelter, or open water well away from a lee shore.', 'Lightning: nowhere on an open boat is safe, so aim to be in before it arrives. If you are caught, keep low and away from the mast and shrouds.']}
          />
          <Callout tone="note" title="Squall and waterspout warnings">
            <p>Environment Canada now also issues squall watches and warnings (gusts of 34 knots or more with a line or organized area of thunderstorms) and waterspout watches and warnings. Strong wind, gale and storm ranges are for sustained winds, so gusts can be far stronger than the warning says.</p>
          </Callout>
          <Callout tone="local" title="Around Ottawa (to confirm with your instructor)">
            <p>On Lac Deschênes, storms usually arrive from the west or north-west across the river. Expect gusts and sudden shifts close to wooded or built-up shores.</p>
          </Callout>
          <h3>Watch one come in</h3>
          <p>Step through a thunderstorm approaching across open water, from the first towers in the west to the gust front and the rain. Decide at each stage what to do, and see what the gust front does to a boat that kept its sails up.</p>
          <SquallApproach />
        </>
      ),
    },
    {
      id: 'fog',
      title: 'Fog and reduced visibility',
      body: (
        <>
          <p>
            All air holds some invisible water vapour, even over a desert, and <strong>warm air can hold more than cold air</strong>. Air that can hold no more is <strong>saturated</strong>. Cool air far enough and it reaches its <strong>dew point</strong>, the temperature at which it is saturated: the vapour condenses into droplets you can see. <strong>Fog</strong> is a mass of those droplets floating at the surface, a cloud sitting on the land or the water. Every fog comes from the same meeting: the air’s temperature falling to its dew point (or, in steam fog, the dew point rising to meet the temperature).
          </p>
          <FogFormation />
          <h3>Kinds of fog</h3>
          <Legend items={FOG_TERMS} />
          <Callout tone="exam" title="Course quiz: what is advection fog and how is it caused?">
            <p>
              <strong>Warm, moist air moving over a colder surface</strong>, usually cold water, is cooled below its dew point. Unlike radiation fog it can form in any season and at any time of day or night, it comes <strong>with wind</strong>, and it can persist for a long time. Your course slides also describe it the other way round: moist air from over the water turning to fog as it flows over cooler land. Either way, it is moving air cooled by a colder surface.
            </p>
          </Callout>
          <h3>When to expect it, and what to do</h3>
          <p>
            <strong>When to expect it:</strong> radiation fog after a clear, calm night in late summer or fall, thickest around dawn and burning off by mid-morning (later over cold water); advection fog when warm, humid air blows over cold water, often in spring and early summer when the water is still cold, and it won’t clear until the wind or the air changes. Check the forecast’s visibility line before you go.
          </p>
          <Steps
            items={[
              'As soon as visibility drops, slow down and fix your position on the chart.',
              <>
                Then work through the full list of actions (lights, sound signals, lookout, radar reflector, PFDs, listening) in{' '}
                <Link to={{ pathname: '/s/rules', search: '?lesson=sound' }}>sound signals and restricted visibility</Link>.
              </>,
              <>
                Get the radar reflector up high, in the catch-rain position, and keep it clear of a wet sail:{' '}
                <Link to={{ pathname: '/s/hazards', search: '?lesson=compass' }}>radar reflectors</Link>.
              </>,
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('sources', [
        multiFrom('Which are reliable sources of marine weather? (Select all that apply.)', ['VHF weather broadcast', 'Environment Canada website', 'Commercial radio', 'Airport weather office', 'Windy or PredictWind'], ['The tide and current tables', 'A long-range almanac forecast'], 'Handout, answer key: VHF radio, commercial radio stations, the airport weather office, weather websites and the Environment Canada website. Windy and PredictWind are the dynamic visualizations named in the standard.'),
        mc('Windy and PredictWind are examples of…', 'Dynamic visualization forecasts', ['Static text forecasts from a weather office', 'Tide and current prediction services', 'Official marine weather warnings'], 'They animate forecast models on a map so you can see the wind change hour by hour. Environment Canada’s text forecasts are static forecasts.'),
        mc('When reading the forecast before you go, which time window does the standard ask you to think about?', 'The next six hours', ['The next 15 minutes', 'The next week', 'Only the current conditions'], 'Decide whether it’s safe to set sail now, then what will change over the next six hours and what that means for the day’s plan.'),
        mc('The forecast says “winds light, increasing to 20 knots this afternoon”. What is the best plan for a Basic Cruising crew?', 'Plan to be back, or reefed and near shelter, before the wind arrives', ['Go out in the afternoon, when there is more wind to sail with', 'Go as planned; afternoon forecasts are often wrong', 'Go out, and put in a reef if it reaches 20 knots'], '20 knots is beyond the Basic Cruising scope of under 15 knots. Use the forecast to time the day so you’re home before conditions build.'),
        tf('When checking a forecast you should think about what will change over the next six hours.', true, 'The standard asks you to decide what changes are forecast over the next six hours and how they affect the day’s plans.'),
        { ...fill('Name one reliable source of marine weather information.', ['vhf', 'vhf radio', 'vhf weather', 'vhf weather channel', 'weather radio', 'radio', 'commercial radio', 'commercial radio station', 'airport', 'airport weather office', 'weather website', 'website', 'internet', 'online', 'environment canada', 'environment canada website', 'weathercan', 'weathercan app', 'windy', 'predictwind', 'marine forecast', 'continuous marine broadcast', 'coast guard broadcast', 'weather.gc.ca', 'local radio', 'local radio station', 'weather network', 'the weather network', 'weather network channel', 'weather channel', 'tv', 'television', 'tv weather channel', 'telephone', 'phone', 'phone environment canada', 'telephone environment canada', 'weather fax', 'weatherfax', 'newspaper'], 'Handout, answer key (any four for the exam): VHF radio, commercial radio stations, the airport weather office, weather websites, and the Environment Canada website. Your course slides also list the Weather Network TV channel, phoning Environment Canada, weather fax and the newspaper. Windy and PredictWind are dynamic visualizations.', 'One source'), keywords: [['vhf|radio|broadcast', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['environment canada|weathercan|weather.gc|weather office|weather service|eccc|meteo', '!no$|not$|never|without|dont|nobod|none$'], ['website|internet|online|web$|app$|apps$|application', 'weather|forecast|environment|canada|marine'], ['windy|predictwind'], ['airport', 'weather|forecast|office|met'], ['weather network|weather channel'], ['tv$|television', 'weather|forecast|marine'], ['phone|telephone', 'environment|weather|forecast|canada|coast guard'], ['fax'], ['newspaper'], ['coast guard', '!no$|not$|never|without|dont|nobod|none$']] },
        mc('Environment Canada’s Weatheradio service (the 162 MHz WX broadcasts) is…', 'Shut down in 2026', ['Broadcast hourly on channel 16', 'The official Ottawa River forecast', 'Only on radios with DSC'], 'Environment Canada shut down Weatheradio and its Hello Weather phone line in 2026. Marine forecasts still go out on the Canadian Coast Guard’s Continuous Marine Broadcast, and on weather.gc.ca and the WeatherCAN app.'),
      ]),
      ...inLesson('reading', [
        ...Array.from({ length: 4 }, () => forecastQ),
        tf('A strong wind warning at the top of a marine forecast applies even if the morning wind is light.', true, 'The warning line covers the whole forecast period. Light morning winds with a warning in effect usually mean it builds later, so plan to be in before it does.'),
        fill('A wind that shifts anticlockwise (for example from south to east) is said to be _____.', ['backing', 'back', 'backs'], 'Backing: an anticlockwise shift. A clockwise shift (south to west) is veering. A backing wind is one of the handout’s signs of deteriorating weather.', 'One word'),
        fill('A wind that shifts clockwise (for example from south to west) is said to be _____.', ['veering', 'veer', 'veers'], 'Veering: a clockwise shift. An anticlockwise shift is backing.', 'One word'),
        mc('In a marine forecast, “late this afternoon” means roughly…', '3 p.m. to 6 p.m.', ['Noon to 3 p.m.', '6 p.m. to midnight', '1 p.m. to 4 p.m.'], 'Environment Canada splits the afternoon (noon to 6 p.m.) into early (about noon to 3) and late (about 3 to 6). “This evening” is 6 p.m. to midnight.'),
      ]),
      ...inLesson('wind', [
        ...Array.from({ length: 5 }, () => windQ),
        { kind: 'match', prompt: 'Match each warning to its wind speed (as on the handout’s exam).', pairs: [['Strong wind warning', '22–33 knots'], ['Gale warning', '34–47 knots'], ['Storm warning', '48–63 knots'], ['Hurricane force warning', '64+ knots']], explain: 'Handout, answer key key: strong wind warning 22–33 knots, gale 34–47, storm 48–63; hurricane force is 64 and over (sustained winds, not gusts). Environment Canada’s current strong wind warning range is 20–33; the other ranges match.' },
        fill('Winds for a strong wind warning are expected to be _____ knots. (Give the range.)', ['22-33', '22 to 33', '22-33 knots', '22 to 33 knots', '22 33'], 'Handout, answer key key: 22–33 knots, so write that on the exam. Environment Canada’s current definition is 20–33 knots.', 'e.g. 10-20'),
        fill('Winds for a gale warning are expected to be _____ knots. (Give the range.)', ['34-47', '34 to 47', '34-47 knots', '34 to 47 knots', '34 47', '34 and over', '34 or more', 'over 34', '34+'], 'Gale warning: 34–47 knots (handout and Environment Canada agree). Your Section V slides put it as winds expected to exceed 34 knots.', 'e.g. 10-20'),
        { ...fill('What is the expected wind speed in a gale?', GALE_ANSWERS, 'Course quiz, Section V Q3: 34 knots. The course slides give a gale warning as winds expected to exceed 34 knots; the handout and Environment Canada give the range, 34 to 47 knots.', 'Knots'), key: 'deck5:q3-gale' },
        { kind: 'match', prompt: 'Match each warning to the wind your Section V slides say it is expected to exceed.', pairs: [['Small craft warning', '20 knots'], ['Gale warning', '34 knots'], ['Storm warning', '47 knots'], ['Hurricane', '64 knots']], explain: 'Course slides, slide 23. “Small craft warning” is the old name: Environment Canada now issues a strong wind warning for 20–33 knots (the handout’s exam answer is 22–33). Gale 34–47, storm 48–63, hurricane force 64 and over.', key: 'deck5:q3-exceed' },
        { ...mc('“Small craft warning”, the name on your 2014 course slides, is the old name for…', 'A strong wind warning', ['A gale warning', 'A storm warning', 'A waterspout warning'], 'Environment Canada now calls it a strong wind warning: 20–33 knots (the handout’s exam answer is 22–33). The slides give it as winds over 20 knots.'), key: 'deck5:small-craft' },
        ...Array.from({ length: 3 }, () => sailQ),
        { ...tf('Above about 26 knots of true wind, the course table drops to a single sail: a jib or a reefed main.', true, 'Course slides, slide 24: 27–34 knots, jib or reefed main. Up to 26 knots it is a headsail and a main (reefed from 19).'), key: 'deck5:sails-one' },
        { ...mc('According to the course table, which sails suit 0 to 12 knots of true wind?', 'Genoa and full main', ['Jib and reefed main', 'Jib and full main', 'Reefed main alone'], 'Course slides, slide 24: light winds, up to 12 knots, call for the most sail: the genoa and the full main.'), key: 'deck5:sails-light' },
        fill('Winds for a storm warning are expected to be _____ knots. (Give the range.)', ['48-63', '48 to 63', '48-63 knots', '48 to 63 knots', '48 63'], 'Storm warning: 48–63 knots (handout and Environment Canada agree). 64 and over is a hurricane force wind warning.', 'e.g. 10-20'),
        mc('What wind speed defines a gale warning?', '34 to 47 knots', ['20 to 33 knots', '48 to 63 knots', '12 to 19 knots'], 'Gale warning: 34 to 47 knots (handout and Environment Canada agree).'),
        mc('What wind speed defines a storm warning?', '48 to 63 knots', ['34 to 47 knots', '64 knots and over', '20 to 33 knots'], 'Storm warning: 48 to 63 knots. 64 and over is a hurricane force wind warning.'),
        mc('Environment Canada issues a strong wind warning for sustained winds of…', '20 to 33 knots', ['12 to 19 knots', '34 to 47 knots', '48 to 63 knots'], 'Environment Canada’s definition is 20 to 33 knots. On this course’s written exam, give the handout’s answer: 22 to 33 knots.'),
        mc('What is the wind range for moderate winds?', '12 to 19 knots', ['Under 12 knots', '20 to 33 knots', '5 to 10 knots'], 'Light is under 12 knots, moderate 12 to 19, strong 20 to 33.'),
        mc('What wind speed does Environment Canada call “light”?', 'Under 12 knots', ['12 to 19 knots', '20 to 33 knots', 'Under 5 knots only'], 'Light winds are under 12 knots; moderate is 12 to 19.'),
        tf('Warning wind speeds include gusts.', false, 'Warning ranges are for sustained winds and exclude gusts, which can be much stronger.'),
        tf('On the Great Lakes, strong wind warnings are issued only during the boating season (1 May to 30 November).', true, 'Strong wind warnings are only issued in some areas and seasons; for the Great Lakes, from 1 May to 30 November.'),
        mc('What is the wind limit for the Basic Cruising standard?', 'Under 15 knots', ['Under 25 knots', 'Under 35 knots', 'No limit'], 'The handout’s pathway chart: Basic Cruising is skipper or crew on a 6–10 m boat, by day in familiar waters, in winds under 15 knots. Intermediate Cruising goes to 25.'),
      ]),
      ...inLesson('clouds', [
        labelSky,
        ...Array.from({ length: 3 }, () => whichCloudQ),
        ...Array.from({ length: 2 }, () => cloudSignalQ),
        ...Array.from({ length: 2 }, () => cloudBandQ),
        mc('Which cloud puts a halo round the sun or moon?', 'Cirrostratus', ['Altostratus', 'Cirrocumulus', 'Nimbostratus'], 'Cirrostratus: a thin, milky veil of ice crystals high up. The crystals bend the light into a ring round the sun or moon. A halo followed by lower, thicker cloud means deteriorating weather within about 6 to 24 hours.'),
        mc('Through which cloud does the sun look dim, as if through frosted glass, with no halo?', 'Altostratus', ['Cirrostratus', 'Stratocumulus', 'Cumulus'], 'Altostratus: a grey sheet at middle height. The sun shows dimly through it with no halo (a halo is cirrostratus). It often means rain within hours.'),
        mc('Steady rain that lasts for hours usually falls from…', 'Nimbostratus', ['Cumulonimbus', 'Cumulus congestus', 'Cirrostratus'], 'Nimbostratus, the thick dark layer, gives steady rain. Heap clouds with vertical development (cumulus congestus and cumulonimbus) give showers: short and heavy.'),
        mc('Short, heavy showers usually come from…', 'Heap clouds that grow tall: cumulus congestus and cumulonimbus', ['Flat layer clouds such as nimbostratus, which bring steady rain', 'High ice-crystal clouds such as cirrus and cirrostratus', 'Middle-level grey sheets such as altostratus and altocumulus'], 'Showery rain comes from clouds with vertical development. Layer clouds such as nimbostratus give steady rain.'),
        mc('What does “nimbus” (or “nimbo-”) in a cloud’s name tell you?', 'It brings rain', ['It is very high', 'It is made of ice crystals', 'It forms only over land'], 'Nimbus means a rain cloud: nimbostratus brings steady rain, cumulonimbus heavy showers and thunderstorms.'),
        mc('On your course’s cloud chart, the line between low and middle clouds is at about…', '2000 m (6500 ft)', ['7000 m (23 000 ft)', '500 m (1600 ft)', '12 000 m (40 000 ft)'], 'Low clouds sit below about 2000 m (6500 ft), middle clouds from there to about 7000 m (23 000 ft), and high clouds above that.'),
        mc('On your course’s cloud chart, high clouds start at about…', '7000 m (23 000 ft)', ['2000 m (6500 ft)', '1000 m (3300 ft)', '15 000 m (50 000 ft)'], 'High clouds (cirrus, cirrostratus, cirrocumulus) sit above about 7000 m (23 000 ft), where they are made of ice crystals.'),
        mc('When do fair-weather cumulus usually form on a summer day?', 'Late in the morning, as the land heats up', ['Just before dawn, as the land cools', 'Only in the evening', 'At night over cold water'], 'The sun heats the land, warm air rises and cools until its moisture condenses: small cumulus with flat bases by late morning. They usually fade as the land cools in the late afternoon.'),
        tf('Fair-weather cumulus usually fade away in the late afternoon as the land cools.', true, 'As the sun gets lower the land cools, the rising air dies away and the cumulus shrink. If they keep growing taller instead, watch for showers and thunderstorms.'),
        tf('A thin veil of high cirrus after a spell of fair weather is a sign the weather will improve.', false, 'Thin cirrus that thickens and lowers is the first sign of deteriorating weather, about 6 to 24 hours ahead.'),
        tf('Several towering cumulus can grow into each other and form a line of towering clouds.', true, 'Cumulus congestus is usually a single cloud, but several can merge into a line. Precipitation from them is showery.'),
        { kind: 'order', prompt: 'Put the stages of a summer cumulus growing into a thunderstorm in order.', items: ['Fair-weather cumulus', 'Cumulus congestus (towering cumulus)', 'Cumulonimbus with an anvil top'], explain: 'Small fair-weather cumulus form by late morning; on a hot, humid day they keep building into towering cumulus congestus, then into a cumulonimbus whose top spreads into an anvil.' },
        multiFrom('Which are high clouds on your course’s cloud chart? (Select all that apply.)', ['Cirrus', 'Cirrostratus', 'Cirrocumulus'], ['Altostratus', 'Altocumulus', 'Stratocumulus', 'Nimbostratus'], 'High clouds start with cirro-: cirrus, cirrostratus and cirrocumulus, above about 7000 m (23 000 ft). Alto- clouds are middle clouds.'),
        multiFrom('Which are low clouds on your course’s cloud chart? (Select all that apply.)', ['Stratus', 'Stratocumulus', 'Nimbostratus'], ['Cirrus', 'Altocumulus', 'Cirrostratus', 'Altostratus'], `Low clouds, below about 2000 m (6500 ft): stratus, stratocumulus and nimbostratus. ${NIMBOSTRATUS_NOTE}`),
        fill('Name the thunderstorm cloud.', accepts('cumulonimbus'), 'Cumulonimbus: a huge tower with a very dark base, rain beneath and a flat anvil top. Violent gusts, squalls, lightning and heavy showers.', 'Cloud name'),
        fill('A huge cloud with a dark, flat base and a flat top spreading out into an anvil is a _____.', accepts('cumulonimbus'), 'Cumulonimbus, the thunderstorm cloud: the anvil forms where the tower reaches the top of the weather and spreads downwind.', 'Cloud name'),
        fill('Tall, cauliflower-headed heap clouds with showers are called towering cumulus, or cumulus _____.', ['congestus', 'cumulus congestus'], 'Cumulus congestus (towering cumulus): it may keep growing into a cumulonimbus.', 'One word'),
        fill('Rows of tiny white ripples high up, the “mackerel sky”, are which cloud?', accepts('cirrocumulus'), 'Cirrocumulus: tiny ripples of ice cloud in rows, like the scales on a mackerel.', 'Cloud name'),
        fill('Which cloud gives steady rain for hours?', accepts('nimbostratus'), 'Nimbostratus: a thick, dark grey layer that hides the sun. Heap clouds (cumulonimbus) give showers instead.', 'Cloud name'),
        fill('What are high, thin, wispy “mares’ tails” clouds called?', accepts('cirrus'), 'Cirrus: wisps of ice crystals high up. After fair weather, cirrus thickening and lowering is the first sign of a change 6 to 24 hours away.', 'Cloud name'),
        fill('Which word at the start of a cloud’s name marks a middle-level cloud (as in altocumulus)?', ['alto'], 'Alto-: altocumulus and altostratus are the middle clouds, about 2000 to 7000 m. Cirro- marks the high ones.', 'Prefix'),
        ...glossary(CLOUD_TERMS, { noun: 'cloud', groups: CLOUD_GROUPS, aliases: CLOUD_ALIASES }),
      ]),
      ...inLesson('thunderstorms', [
        multiFrom('Which hazards are associated with thunderstorms? (Select all that apply.)', ['Violent gusty winds', 'Lightning', 'Heavy rain or hail', 'Decreased visibility', 'Waterspouts', 'Squalls'], ['Fog that lasts for days', 'A steady, gentle breeze', 'A rising barometer and clearing sky'], 'Handout, answer key: violent gusty winds, squalls, lightning, heavy rain or hail, decreased visibility and waterspouts.'),
        multiFrom('How can you spot an approaching thunderstorm? (Select all that apply.)', ['Towering cumulonimbus cloud with an anvil top', 'Distant thunder or lightning', 'Static crashes on AM radio'], ['A rising barometer and clearing sky', 'Fair-weather cumulus that stay small', 'A steady light breeze'], 'Watch for towering cumulonimbus with an anvil top (usually building to the west), a sudden wind shift then a calm, a line of dark water, thunder and lightning, and static on AM radio. Course slides: about 15 to 30 minutes of warning.'),
        mc('How much warning do you usually get from a squall line?', 'Minutes', ['Several hours', 'About a day', 'Up to a week'], 'A dark roll cloud and a line of whitecaps racing towards you give only minutes of warning. Get the sails down as soon as you see it.'),
        multiFrom('A thunderstorm is approaching. Which actions should you take? (Select all that apply.)', ['Get all sail down quickly and motor', 'Get everyone into PFDs', 'Secure loose gear and close hatches', 'Keep low and away from the mast and rigging'], ['Hoist more sail to outrun it', 'Head for a lee shore for shelter', 'Stand at the mast to keep watch'], 'Course slides: at the approach of a thunderstorm, get all sail down quickly. Get PFDs on, secure the boat, head for shelter or open water away from a lee shore, and in lightning keep low and away from the mast and rigging.'),
        { ...fill('Name one hazard associated with thunderstorms (the handout lists six).', ['violent gusty winds', 'gusty winds', 'gusts', 'strong gusts', 'strong winds', 'squalls', 'squall', 'lightning', 'heavy rain', 'hail', 'heavy rain or hail', 'decreased visibility', 'reduced visibility', 'poor visibility', 'waterspouts', 'waterspout'], 'Handout, answer key: violent gusty winds, squalls, lightning, heavy rain or hail, decreased visibility and waterspouts.', 'One hazard'), keywords: [['wind|gust|squall', '!calm|light|gentle|no$|not$|little|die|drop|never|without'], ['lightning', '!no$|not$|never|without|dont|nobod|none$'], ['rain|hail|downpour', '!light|gentle|no$|not$|little|never|without'], ['visib', '!good|clear|improv|increas|better|no$|not$|never|without'], ['waterspout|tornado|funnel', '!no$|not$|never|without|dont|nobod|none$']] },
        { ...mc('How much warning does an approaching thunderstorm usually give, according to your course slides?', '15 to 30 minutes', ['6 to 24 hours', 'A few seconds', 'Two to three hours'], 'Course slides, slide 13: from the towering cloud in the west to the storm arriving is usually 15 to 30 minutes. Don’t wait for the gusts to start getting the sails down.'), key: 'deck5:q1-ts-time' },
        { ...mc('On the lakes of central Canada, from which direction do thunderstorms usually build?', 'The west', ['The east', 'The north-east', 'Directly overhead, without warning'], 'Course slides, slide 13: thunderstorms develop to the west, as single clouds or a wall of cloud. Keep an eye on the western sky through the afternoon.'), key: 'deck5:ts-west' },
        { ...mc('A thunderstorm is approaching. What is the first thing to do with the sails?', 'Get all sail down quickly', ['Reef the main and keep sailing', 'Shake out any reef to reach shelter faster', 'Ease the sheets and wait for the first gust'], 'Course slides, slide 15: at the approach of a thunderstorm, get all sails down quickly and motor. The gust front arrives too fast and too hard to sail through.'), key: 'deck5:ts-sails' },
        { ...mc('In the lake areas of central Canada, thunderstorms are most often…', 'An afternoon event', ['An early-morning event', 'A midnight event', 'A winter event'], 'Course slides, slide 15: they usually occur in the afternoon, after the day’s heating, and less often on the Atlantic and Pacific coasts.'), key: 'deck5:ts-afternoon' },
      ]),
      ...inLesson('local', [
        multiFrom('Which are signs of deteriorating weather? (Select all that apply.)', ['Cirrus clouds thickening', 'A halo around the sun or moon', 'A backing wind', 'A falling barometer'], ['A rising barometer', 'Clear, cloudless skies all day', 'Fair-weather cumulus that stay small'], 'Handout, answer key: cirrus cloud, a halo around the sun or moon, and a backing wind. A falling barometer also signals an approaching low.'),
        { ...fill('Name one sign of deteriorating weather (the handout lists three).', ['cirrus', 'cirrus cloud', 'cirrus clouds', 'thickening cirrus', 'halo', 'halo around the sun', 'halo around the moon', 'halo around sun or moon', 'halo around the sun or moon', 'backing wind', 'backing', 'wind backing', 'falling barometer', 'dropping barometer', 'barometer falling', 'falling pressure'], 'Handout, answer key: cirrus cloud, a halo around the sun or moon, and a backing wind. A falling barometer also signals an approaching low.', 'One sign'), keywords: [['cirrus', '!no$|not$|never|without|dont|nobod|none$'], ['halo', '!no$|not$|never|without|dont|nobod|none$'], ['backing', '!no$|not$|never|without|dont|nobod|none$'], ['pressure|baromet', 'fall|drop|low|decreas|lower|sink|dip', '!rising|rise|high|up$|steady|not$|no$|never|without']] },
        { kind: 'match', prompt: 'Match each hazard to the warning time your course slides give.', pairs: [['Deteriorating weather', '6 to 24 hours'], ['Thunderstorm', '15 to 30 minutes'], ['Squall line', 'A few minutes'], ['Sea breeze', 'Builds through the day']], explain: 'Course slides, slides 12–13: cirrus, a halo and a backing wind give 6 to 24 hours of warning; an approaching thunderstorm 15 to 30 minutes. The line of whitecaps under a squall line gives only minutes. A sea breeze builds predictably on sunny afternoons.', key: 'deck5:q1-warning' },
        { kind: 'match', prompt: 'Match each hazard to how you’d spot it.', pairs: [['Deteriorating weather', 'Cirrus, then a halo, then lower cloud; wind backing'], ['Thunderstorm', 'Anvil-topped cumulonimbus, a calm, static on the radio'], ['Squall line', 'A dark roll cloud and a line of whitecaps'], ['Waterspout', 'A spinning funnel from cloud base to water']], explain: 'Course slides, slides 12–14. Deteriorating weather: high cirrus, a halo round the sun or moon, lower thicker cloud, a backing wind. Thunderstorm: towering cumulonimbus with an anvil top, a wind shift then a calm, a fast-approaching line of dark water, heavy radio static. A waterspout is like a tornado over water, usually less violent.', key: 'deck5:q1-signs' },
        list(
          'Name three local weather hazards.',
          [
            ['deteriorating weather', 'worsening weather', 'bad weather coming', 'frontal weather', 'a front', 'cold front', 'warm front', 'approaching front', 'storm front'],
            ['thunderstorm', 'thunderstorms', 'thunder storm', 'lightning', 'electrical storm'],
            ['squall', 'squalls', 'line squall', 'line squalls', 'squall line', 'gust front'],
            ['gusts', 'gust', 'gusty winds', 'strong gusts'],
            ['waterspout', 'waterspouts', 'water spout'],
            ['fog', 'reduced visibility', 'poor visibility'],
            ['sea breeze', 'lake breeze', 'sea breezes', 'lake breezes', 'onshore breeze'],
            ['funnelling', 'funneling', 'wind funnelling', 'acceleration zones'],
          ],
          'Course quiz Q1. Deteriorating weather (cirrus, a halo, a backing wind; 6 to 24 hours); thunderstorm (anvil-topped cumulonimbus, a calm, a line of dark water, radio static; 15 to 30 minutes); squall line (dark roll cloud, line of whitecaps; minutes); gusts (dark patches on the water; seconds); waterspouts; fog; sea breezes; funnelling. Any three count.',
          { noun: 'hazard', key: 'deck5:q1-three', pick: 3 },
        ),
        { ...mc('High cirrus, a halo round the sun and a backing wind give about how much warning of deteriorating weather?', '6 to 24 hours', ['15 to 30 minutes', 'Only a few minutes', 'Two to three days'], 'Course slides, slide 12: these signs after a spell of fair weather give 6 to 24 hours. Watch the rate of change and consider heading for harbour.'), key: 'deck5:q1-det-time' },
        { ...fill('Gusts and squalls are both short increases in wind speed. A gust lasts a few _____.', ['seconds', 'second', 'secs'], 'Course slides, slide 14: a gust lasts a few seconds; a squall lasts a few minutes.', 'One word'), key: 'deck5:gust' },
        { ...fill('A squall is a temporary increase in wind speed that lasts a few _____.', ['minutes', 'minute', 'mins'], 'Course slides, slide 14: a squall lasts a few minutes; a gust only a few seconds.', 'One word'), key: 'deck5:squall' },
        { ...tf('A veering wind (shifting clockwise) usually signals deteriorating weather.', false, 'False. Course slides, slide 12: a backing wind (anticlockwise) often heralds poor weather; a veering wind is considered a sign of improvement.'), key: 'deck5:veering' },
      ]),
      ...inLesson('fog', [
        tf('Fog only forms in the early morning.', false, 'False. Radiation fog is thickest around dawn after a clear, calm night, but advection fog (warm, moist air moving over colder water) can form in any season and at any time of day or night, and it can roll in quickly.'),
        { ...fill('What is advection fog and how is it caused?', ADVECTION_ANSWERS, 'Course quiz, Section V Q4: fog formed when warm, moist air moves over a colder surface (usually cold water) and is cooled below its dew point. It can form at any time, comes with wind and can last a long time.', 'e.g. warm moist air over…'), keywords: [['warm|moist|humid>over|across|moving|passing|blowing|flows?|flowing>cold|cool|chill']], key: 'deck5:q4-advection' },
        { ...fill('Advection fog forms when warm, moist air moves over a _____ surface and is cooled below its dew point.', ['colder', 'cold', 'cooler', 'cool', 'colder water', 'cold water', 'cooler water'], 'Colder: warm, moist air moving over a colder surface (usually cold water) is cooled below its dew point (Course slides, slides 17 and 19).', 'One word'), key: 'deck5:q4-surface' },
        { ...mc('What causes advection fog?', 'Warm, moist air moving over a colder surface', ['The ground chilling the air on a clear, calm night', 'Very cold air moving over much warmer water', 'Warm rain falling into colder air below a front'], 'Advection means carried by the wind: warm, moist air moving over a colder surface (usually cold water) is cooled below its dew point (Course quiz, Section V Q4). The clear, calm night is radiation fog; cold air over warm water is steam fog.'), key: 'deck5:q4-mc' },
        { ...mc('Radiation fog forms…', 'Over land on a clear, calm night', ['Over cold water on a windy afternoon', 'Over land on a cloudy, windy night', 'Over warm water on a frosty morning'], 'Course slides, slides 17–18: on a clear night the ground radiates its heat away to the sky and chills the air just above it below its dew point. It needs calm air: wind mixes in warmer air from above.'), key: 'deck5:radiation' },
        { ...tf('Radiation fog forms most readily on nights with strong winds.', false, 'False (Course slides, slide 18): wind mixes the air and stops a cool layer forming next to the ground, so radiation fog needs a calm (or nearly calm), clear night.'), key: 'deck5:radiation-wind' },
        { ...tf('Advection fog can develop in any season and at any time of the day or night.', true, 'True (Course slides, slide 19). It needs only warm, moist air moving over a colder surface, and it can come with wind and persist for a long time.'), key: 'deck5:advection-any' },
        { ...tf('Radiation fog that spreads out over cold water can be slow to burn off.', true, 'True (Course slides, slide 18): the sun burns it off the land as it climbs, but cold water keeps the air over it below its dew point for longer.'), key: 'deck5:radiation-water' },
        { ...mc('The dew point is…', 'The temperature at which air becomes saturated', ['The temperature of the water at the surface', 'The temperature at which the dew evaporates', 'The coldest temperature reached overnight'], 'Course slides, slide 17: the dew point is the temperature at which the air becomes saturated, so its invisible vapour condenses into visible droplets. When the air temperature falls to it, fog (or dew) forms.'), key: 'deck5:dew-point' },
        { ...fill('Cool air to its _____ and it becomes saturated: the water vapour condenses into visible droplets.', ['dew point', 'dewpoint', 'dew-point'], 'The dew point (Course slides, slide 17). Fog forms when the air temperature and the dew point meet near the surface.', 'Two words'), key: 'deck5:dew-point-fill' },
        { ...tf('Cold air can hold more water vapour than warm air.', false, 'False (Course slides, slide 17): warm air can hold more. That is why cooling air, without adding any water, can saturate it and make fog.'), key: 'deck5:warm-air' },
        { ...fill('Fog that forms over land on clear, calm nights in late summer and fall is called _____ fog.', ['radiation', 'radiation fog'], 'Radiation fog (Course slides, slide 17): the ground radiates its heat to the clear sky and chills the air just above it.', 'One word'), key: 'deck5:radiation-name' },
        { ...mc('On a frosty fall morning, wisps of fog rise off a river much warmer than the air. This is…', 'Steam fog', ['Advection fog', 'Radiation fog', 'Frontal fog'], 'Steam fog: very cold air over much warmer water. The water evaporates into the cold air and saturates it, so fog rises like steam. Advection fog is the opposite: warm air over cold water.'), key: 'deck5:steam' },
      ]),
      // the thunderstorm approach explainer (#214): picture questions from its stages, and the order of the signs
      ...inLesson('thunderstorms', [
        { ...mc('You’re sailing and see this to the west, with a dark line of ruffled water under the cloud racing towards you, and the breeze has just died. What is about to happen?', 'A gust front: a sudden blast of strong wind', ['A long spell of calm, settled weather', 'Thick fog rolling in for the afternoon', 'A slow, steady build of the sea breeze'], 'The calm before the storm, then the dark line of water: the cold outflow from the thunderstorm (the gust front) is minutes away, with violent gusts and a big wind shift, then rain.', { type: 'squall', step: 2 }), key: 'squall:next' },
        { ...mc('An anvil is spreading towards you and your AM radio crackles with static. What should you do now?', 'Get the sails down, motor on, PFDs on, hatches shut', ['Keep sailing: it’s still sunny where you are', 'Reef the main and carry on to windward', 'Head under full sail for the nearest lee shore'], 'Course slides, slide 15: at the approach of a thunderstorm, get all sail down quickly. Do it now, while it’s still calm enough to work on deck.', { type: 'squall', step: 1 }), key: 'squall:do' },
        { ...mc('These towers are building fast in the west. Roughly how long have you got before the thunderstorm arrives?', 'About 15 to 30 minutes', ['About 6 to 24 hours', 'A few seconds', 'Two or three hours'], 'Course slides, slide 13: an approaching thunderstorm gives about 15 to 30 minutes of warning. Use it to get the sails down and head for shelter.', { type: 'squall', step: 0 }), key: 'squall:time-towers' },
        { ...mc('The wind has died and a line of dark water and whitecaps is racing across the lake towards you. How much warning is left?', 'A few minutes at most', ['About 15 to 30 minutes', 'About an hour', 'Half a day'], 'The dark line is the gust front itself, arriving: minutes at most. If a sail is still up, get it down now.', { type: 'squall', step: 2 }), key: 'squall:time-line' },
        { kind: 'order', prompt: 'Put the signs of an approaching thunderstorm in the order you’d usually see them.', items: ['Towering cloud building in the west', 'Anvil spreading overhead and static on the radio', 'The wind dies: the calm before the storm', 'A dark line of water racing towards you', 'Violent gusts, then heavy rain'], explain: 'Course slides, slides 8–15: cumulus grows into towers (congestus), then a cumulonimbus with an anvil; static on the radio; a wind shift and a calm; a fast-approaching line of dark water; then the gust front, rain and lightning. Get the sails down at the first signs.', key: 'squall:order' },
      ]),
    ],
  },
}

extend({ lights, rules, regs, weather })
