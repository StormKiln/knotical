import type { Section } from './types'
import { extend } from './extras'
import { meta } from './meta'
import { BEFORE_DOCK, CHART_MARKS, COMMANDS, COMMAND_WORDS, CREW_DUTIES, INCIDENT_FACTORS, LIGHT_CHARACTERS, SKIPPER_DUTIES } from './terms'
import { Callout, Figure, Legend, Recall, Steps, ExamVsToday } from '../components/ui'
import { Link } from '../components/transitionLinks'
import { BuoyGallery, CardinalExplorer, LightCharExplorer, RangeExplorer, SymbolGallery } from '../components/widgets/Navigation'
import { BriefingWalkthrough, ChartMeasure, DutySorter, JiffyReef } from '../components/widgets/Explainers'
import { ChartExcerpt } from '../components/widgets/ChartExcerpt'
import { fill, inLesson, list, mc, multi, multiFrom, num, tf } from '../quiz/helpers'
import { between, coin, pick, sample, shuffle } from '../lib/random'
import { labelReef, labelSymbols } from '../quiz/labels'
import type { Question } from '../quiz/types'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from './buoys'
import type { BuoyKind, ChannelRoute, ChartSym } from '../visuals/spec'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import { CompassRose } from '../visuals/ChartPieces'
import { describe, family, parseCharacter } from '../visuals/lightRhythm'
import { LIGHT } from '../visuals/Buoy'
import { primaryCharacter } from '../visuals/buoyBlink'
import { lampQ } from './lampQuestions'
import { rangeView } from '../visuals/range'
import { REEF_DEFINITION, REEF_TIGHTNESS } from './sails'
import { CANT_FREE_EXTRA, CANT_FREE_STEPS, EMERGENCIES, HEEL_COSTS, HEEL_COSTS_PROSE, LEE_SHORE, REEF_SIGNS, REEF_STEPS, STEERING_LAST, STEERING_METHODS, WEATHER_HELM, firstActionDistractors, followUp, lower } from './seamanship'
import { COMPASS_WORD, SIDE_LETTER, compass, downwind, norm, sideFor } from '../visuals/leeShore'
import { heelState, type SailPlanId } from '../visuals/heel'
import { HeelHelm } from '../components/widgets/HeelHelm'
import { LeeShore } from '../components/widgets/LeeShore'
import { EmergencyDrill } from '../components/widgets/EmergencyDrill'
import { LiveChart } from '../components/widgets/LiveChart'
import { SailSteer } from '../components/widgets/SailSteer'
import { callFrames } from '../visuals/tackGybe'
import CrewCommands from '../components/widgets/CrewCommands'

/* ============ 11. Skipper & crew ============ */

/** Slide 10’s ways the crew help, without the standard’s “obey” and “assist”. */
const CREW_HELP = CREW_DUTIES.filter(d => d.id !== 'obey' && d.id !== 'assist')

/** Short incident stories for the four contributing factors on slide 8 (own examples, not from the slides). */
const FACTOR_SCENES: [factor: string, scene: string][] = [
  ['Lack of judgement', 'The wind builds to 25 knots with whitecaps, and the crew leave their PFDs in the locker because they’re uncomfortable.'],
  ['Lack of judgement', 'A thunderstorm is forecast for the afternoon, and the skipper heads across the open lake anyway without a plan to get off the water.'],
  ['Alcohol', 'After a long lunch at anchor with a few beers, the skipper motors back through a busy channel.'],
  ['Alcohol', 'The crew share a bottle of wine while under way, and the helm misjudges the gap between two moored boats.'],
  ['Excessive speed', 'Late for dinner, a skipper motors at full throttle through a crowded anchorage at dusk.'],
  ['Excessive speed', 'Powering hard down a narrow channel, a boat can’t stop in time when a tour boat appears round the bend.'],
  ['Lack of familiarity with the boat', 'A first-time charterer heads out without finding out where the seacocks or the fire extinguisher are.'],
  ['Lack of familiarity with the boat', 'A skipper borrows a friend’s keelboat without learning how its reefing works, and can’t shorten sail when the wind rises.'],
]

const factorScene = (): Question => {
  const [factor, scene] = pick(FACTOR_SCENES)
  const meaning = INCIDENT_FACTORS.find(([f]) => f === factor)?.[1] ?? ''
  return {
    ...mc(`Which of the four incident factors on your Section VI slides is at work here? ${scene}`, factor, INCIDENT_FACTORS.map(([f]) => f).filter(f => f !== factor), `${factor}: ${meaning} The four on slide 8 are lack of judgement, alcohol, excessive speed, and lack of familiarity with the boat.`),
    key: 'deck6:factor-scene',
  }
}

/** “Which of these are the crew’s (or the skipper’s) duties?”, drawn from the same lists as the sorter. */
const whoseDuties = (who: 'skipper' | 'crew') => (): Question => {
  const mine = who === 'crew' ? CREW_DUTIES : SKIPPER_DUTIES
  const theirs = who === 'crew' ? SKIPPER_DUTIES : CREW_DUTIES
  const nt = 2 + Math.floor(Math.random() * 2)
  return {
    ...multi(`Which of these are the ${who}’s duties, on your course slides and the standard? (Select all that apply.)`, sample(mine, nt).map(d => d.text), sample(theirs, 5 - nt).map(d => d.text), who === 'crew' ? 'The crew obey and assist the skipper; the ways to help (Course slides, slide 10) are stowing lines and gear, a turn at the helm, tending sheets, anchoring, cooking, helping with navigation and helping in emergencies. Navigating, briefing, assigning duties and the final decisions are the skipper’s.' : 'The skipper is responsible for safety, the briefing, assigning duties, teaching the crew, helping others in distress, respect for other boaters, leading and giving orders, navigating, warning of dangers and the final decisions. Tending sheets, cooking and taking a turn at the helm are crew jobs.'),
    key: `deck6:whose-${who}`,
  }
}

export const crew: Section = {
  ...meta('crew'),
  lessons: [
    {
      id: 'duties',
      title: 'Responsibilities',
      body: (
        <>
          <p>The skipper’s main responsibility is the <strong>safety of the crew and the boat</strong>. Everything else flows from that.</p>
          <Recall
            title="The skipper’s responsibilities"
            items={['Safety of crew and boat', 'Briefing everyone on where the lifesaving and safety gear is, and how it works, before getting underway', 'Assigning duties', 'Teaching safe use of the boat’s equipment while underway', 'Meeting obligations when you see an accident or a vessel in distress', 'Showing respect for other boaters and their property']}
          />
          <p>
            Your Section VI slides add what a good skipper does from day to day (slides 5 and 7). It takes <strong>leadership and people skills</strong> to talk with the crew and give clear orders. The skipper gets the crew helping to handle the boat and gives them the skills to do it safely, <strong>navigates</strong> and keeps track of the hazards, gives everyone a good <strong>standard of care</strong> (which includes warning the crew where the dangers are aboard), and makes the <strong>final decisions</strong> about the boat and the crew’s well-being.
          </p>
          <h3>The crew</h3>
          <p>
            The crew’s job is simpler: <strong>obey the skipper</strong> and <strong>assist the skipper</strong>. Your slides put it as helping the skipper run the boat safely, and a crew who can pitch in makes the day more fun, more relaxed and safer (slide 9). If you see something the skipper hasn’t, say so clearly, but there’s one decision-maker on a boat.
          </p>
          <Recall title="Ways the crew can help (Course slides, slide 10): how many can you name?" items={CREW_HELP.map(d => d.text)} />
          <DutySorter />
          <Callout tone="exam" title="Naming the skipper’s responsibilities">
            <p>The handout’s exam list is the standard’s six above, and its sample answer for the <em>main</em> responsibility is the safety of the crew and the boat. The slides’ quiz asks you to name any four; in this app either list counts. Ask your instructor which one your exam marks.</p>
          </Callout>
          <h3>Beyond the boat</h3>
          <p>
            <strong>Where this course takes you:</strong> the handout’s Sailing for Life chart says Basic Cruising prepares you to act as skipper or crew of a <strong>6–10 m boat in familiar waters, by day, in winds under 15 knots</strong>. Start Keelboat Sailing is crew only (6–12 m, under 20 knots); Intermediate Cruising goes to 9–12 m boats in coastal and inland waters under 25 knots; Advanced Cruising to 10–15 m boats within 100 miles of shore, by day and night.
          </p>
          <Callout tone="note" title="Duty to help">
            <p>Under the Canada Shipping Act, 2001, you must help anyone in danger at sea as far as you can without seriously endangering your own boat and crew. If you’re involved in or see a collision, stop, help, and exchange details.</p>
            <p>Your Section VI slides put it simply: if you see a distress signal or a boater who needs help, the law requires you to go to their aid, as long as you can do it without risking your life or your boat (slide 5).</p>
          </Callout>
          <p>
            <strong>Respecting others</strong> looks like: watching your wake near docks and small boats, keeping noise down in anchorages, not anchoring on top of someone, and leaving moorings and docks as you found them.
          </p>
        </>
      ),
    },
    {
      id: 'briefing',
      title: 'Before getting underway',
      body: (
        <>
          <p>Your Section VI slides give the skipper four jobs before leaving the dock (slide 6):</p>
          <Legend items={BEFORE_DOCK.slice(0, 4).map(([task, detail]) => [task, detail])} />
          <p>The standard’s afloat skills (item 3) put the same preparation in order, and add assigning the jobs:</p>
          <Steps
            items={['Get the weather and decide if the trip suits this boat and crew.', 'Check the boat: safety gear, bilge, engine, rigging, fuel.', 'Brief the crew: PFDs, where the safety gear is, how to use the radio, crew-overboard drill, heads, hand holds, “one hand for you, one for the boat”.', 'Assign jobs: helm, sheets, lines and fenders, lookout.', 'Confirm the boat and everyone aboard are fit for what you’ve planned.']}
          />
          <BriefingWalkthrough />
          <p>
            The forecast isn’t finished with once you’re out: keep monitoring it. And leave a <Link to={{ pathname: '/s/distress', search: '?lesson=capsize' }}>float plan</Link> with someone ashore before you go.
          </p>
          <Callout tone="local" title="On the Ottawa River">
            <p>There are no tides to look up here. The slides’ tide table becomes a check of the river’s water level and flow, which the Ottawa River Regulating Committee publishes. High water in spring changes the currents, the depths and what’s floating down the river.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'statistic',
      title: 'Don’t become a statistic',
      body: (
        <>
          <p>Your Section VI slides close the skipper’s part with a warning: most reported boating incidents come down to one of four things (slide 8). A responsible, knowledgeable skipper keeps all four off the boat.</p>
          <Recall title="Four factors behind boating incidents: can you name them?" items={INCIDENT_FACTORS.map(([factor]) => factor)} />
          <Legend items={INCIDENT_FACTORS.map(([factor, meaning]) => [factor, meaning])} />
          <p>
            The same ideas run through the rest of the course: the <Link to={{ pathname: '/s/distress', search: '?lesson=rules' }}>rules for keeping safe</Link> (no alcohol or drugs, wear your PFD), a <Link to={{ pathname: '/s/rules', search: '?lesson=conduct' }}>safe speed</Link> under the Collision Regulations, and getting to know a boat, through the pre-trip checkout and this course, before you take it out.
          </p>
        </>
      ),
    },
    {
      id: 'commands',
      title: 'Commands and responses',
      body: (
        <>
          <p>Clear, standard words mean nobody has to guess. The skipper or helm calls, the crew answers when ready, and the alert tells everyone it’s happening now. “Prepare to tack” means the same as “Ready about”, and “Prepare to gybe” the same as “Ready to gybe”; your course slides use both. After the manoeuvre the helm calls “Trim for …” with the new point of sail. The <Link to={{ pathname: '/s/sailing', search: '?lesson=tacking' }}>tacking</Link> and <Link to={{ pathname: '/s/sailing', search: '?lesson=gybing' }}>gybing</Link> lessons step through who does what.</p>
          <div className="cmd-table" role="table" aria-label="Commands, responses and alerts">
            <div className="cmd-row head" role="row">
              <span role="columnheader">Command</span>
              <span role="columnheader">Response</span>
              <span role="columnheader">Alert</span>
            </div>
            {COMMANDS.map(r => (
              <div className="cmd-row" role="row" key={r[0]}>
                {r.map((c, i) => (
                  <span role="cell" key={i}>
                    {c}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <Legend items={COMMAND_WORDS} />
          <CrewCommands />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('duties', [
        mc('What is the main responsibility of the skipper?', 'Safety of the crew and the boat', ['Getting the boat to its destination on time', 'Steering and navigating the boat', 'Keeping the boat and gear in good repair'], 'The handout’s sample exam answer: the skipper’s main responsibility is the safety of the crew and the boat. Everything else flows from it.'),
        multiFrom('Which are the skipper’s responsibilities? (Select all that apply.)', ['Briefing the crew on safety gear before getting underway', 'Assigning duties', 'Instructing crew in safe use of equipment', 'Helping a vessel in distress', 'Showing respect for other boaters and their property'], ['Doing every crew job personally', 'Checking each crew member’s boating licence', 'Filing the float plan with the Coast Guard'], 'The standard lists safety of crew and boat, the safety briefing before getting underway, assigning duties, instruction in safe use of equipment, obligations to an accident or vessel in distress, and respect for other boaters and their property.'),
        multiFrom('What are the crew’s responsibilities? (Select all that apply.)', ['Obey the skipper', 'Assist the skipper'], ['Choose the destination', 'Decide when to reef', 'Plan the route and the passage', 'Brief the other crew on safety gear'], 'The standard gives the crew exactly two responsibilities: obey the skipper and assist the skipper.'),
      ]),
      ...inLesson('commands', [
        { kind: 'order', prompt: 'Put the tacking calls in order.', items: ['“Ready about”', '“Ready”', '“Helm’s a-lee”'], explain: 'The skipper commands “Ready about”, the crew answers “Ready” when prepared, and the helm calls “Helm’s a-lee” as the tiller goes over.', frames: callFrames('tack', 3) },
        { kind: 'order', prompt: 'Put the gybing calls in order.', items: ['“Ready to gybe”', '“Ready”', '“Gybe-ho”'], explain: 'Command “Ready to gybe”, response “Ready”, then the alert “Gybe-ho” as the stern crosses the wind and the boom comes across.', frames: callFrames('gybe', 3) },
        { kind: 'order', prompt: 'Put the calls for a whole tack in order, as your course slides give them.', items: ['“Prepare to tack”', '“Ready”', '“Helm’s a-lee”', '“Trim for close-hauled”'], explain: 'The helm warns “Prepare to tack” (or “Ready about”), the crew answer “Ready”, the helm calls “Helm’s a-lee” as the tiller goes to leeward, and after the tack “Trim for close-hauled” (Course slides, Section I Part F, slides 7–9).', frames: callFrames('tack', 4) },
        { kind: 'order', prompt: 'Put the calls for a whole gybe in order, as your course slides give them.', items: ['“Prepare to gybe”', '“Ready”', '“Gybe-ho”', '“Trim for broad reach”'], explain: 'The helm warns “Prepare to gybe” (or “Ready to gybe”), the jib crew and main trimmer each answer “Ready”, the helm calls “Gybe-ho” as the tiller goes to windward, then “Trim for broad reach” (Course slides, Section I Part F, slides 13–16).', frames: callFrames('gybe', 4) },
        fill('After a tack, what does the helm call to tell the crew which point of sail to set the sails for? (Two words, then the point of sail.)', ['Trim for', 'trim for close-hauled', 'trim for close hauled'], '“Trim for …”, e.g. “Trim for close-hauled”: the crew trim until the telltales fly correctly (Course slides, Section I Part F, slide 9).', 'Type the call'),
        mc('What is the alert called when the helm is put over for a tack?', '“Helm’s a-lee”', ['“Prepare to gybe”', '“Ready about”', '“Lee-ho-ho”'], '“Helm’s a-lee” is the alert that the tiller has been pushed to leeward and the boat is turning into the wind now.'),
        mc('What does “harden sheets” mean?', 'Pull the sheets in', ['Let the sheets out', 'Tie off the sheets', 'Coil the sheets'], 'Harden means pull in; ease means let out.'),
        mc('What does “ease sheets” mean?', 'Let the sheets out', ['Pull the sheets in', 'Cleat the sheets', 'Change sheets'], 'Ease means let the sheet out; harden means pull it in.'),
        fill('What does the crew reply to “Ready about” when prepared?', ['ready'], 'The response to both “Ready about” and “Ready to gybe” is simply “Ready”, given only when the crew is actually set.'),
        fill('What does the helm call (the alert) as the tiller goes over for a tack?', ['Helm’s a-lee', 'helms a lee', 'helms alee', 'helm a lee', 'helm alee', 'helmsa lee'], 'Command “Ready about”, response “Ready”, alert “Helm’s a-lee” as the tiller is pushed to leeward.', 'Type the alert'),
        fill('What does the helm call (the alert) as the stern crosses the wind in a gybe?', ['Gybe-ho', 'gybe ho', 'jibe ho', 'jibe-ho', 'gybeho', 'jibeho'], 'Command “Ready to gybe”, response “Ready”, alert “Gybe-ho” as the boom comes across.', 'Type the alert'),
        fill('What command does the skipper or helm give to warn the crew that a tack is coming?', ['Ready about', 'Prepare to tack'], '“Ready about” (or “Prepare to tack”, as the Section I slides also put it) is the command; the crew answer “Ready”, and the helm calls “Helm’s a-lee” as the boat turns.', 'Type the command'),
        fill('What command does the skipper or helm give to warn the crew that a gybe is coming?', ['Ready to gybe', 'Prepare to gybe', 'ready to jibe', 'prepare to jibe'], '“Ready to gybe” or “Prepare to gybe” (Course slides, Section I Part F, slide 13). The crew answer “Ready”, then the helm calls “Gybe-ho”.', 'Type the command'),
        fill('What does the crew reply to “Ready to gybe” when prepared?', ['ready'], 'Same as for a tack: the crew answers “Ready” once they are in position, then the helm alerts “Gybe-ho”.'),
      ]),
      ...inLesson('duties', [
        tf('You must help someone in danger at sea even if it seriously endangers your own boat and crew.', false, 'False. Under the Canada Shipping Act, 2001 you must render assistance to anyone in danger, as long as doing so doesn’t put your own boat and crew in serious danger.'),
      ]),
      ...inLesson('briefing', [
        mc('When should the skipper brief the crew on the location and use of safety gear?', 'Before getting underway', ['Once you’re out of the harbour', 'Only if there’s an emergency', 'At the end of the day'], 'The standard says the briefing on lifesaving and safety equipment happens prior to getting underway, while there is time to show everyone.'),
      ]),
      ...inLesson('commands', [
        { kind: 'match', prompt: 'Match each command to what the helm or crew does.', pairs: [['“Head up”', 'Turn towards the wind'], ['“Bear away”', 'Turn away from the wind'], ['“Ease sheets”', 'Let the sheets out'], ['“Harden sheets”', 'Pull the sheets in']], explain: 'These four commands have no spoken response in the standard’s table; the crew simply does them.' },
        mc('What is the “Gybe-ho” alert warning everyone about?', 'The stern is crossing the wind and the boom is coming across', ['The bow is crossing the wind and the jib is about to back across the foredeck', 'The boat is heeling too far and the sheets must be eased at once to flatten her', 'The skipper wants the crew ready to tack in a moment, with the sheets in hand'], 'In a gybe the stern passes through the wind and the boom can come across hard, so “Gybe-ho” means heads down, now.'),
      ]),
      ...inLesson('briefing', [
        { kind: 'order', prompt: 'Put the skipper’s preparation of the vessel and crew in order (afloat item 3).', items: ['Obtain and interpret the weather forecast', 'Complete a crew briefing', 'Confirm the vessel and crew are fit for the planned activities'], requires: [[0, 1], [0, 2]], explain: 'Standard, afloat item 3: get and apply a weather forecast, brief the crew, then confirm the boat and everyone aboard are fit for the plan.' },
        multiFrom('What belongs in a crew briefing before leaving the dock? (Select all that apply.)', ['Where the PFDs and safety gear are and how to use them', 'The crew-overboard drill', 'How to use the VHF radio', 'Who does which job'], ['The boat’s purchase price and insurer', 'The tide tables for the whole month', 'How to tune the rig and adjust the shrouds'], 'A briefing covers safety gear and how to use it, emergency drills including crew overboard, the radio, and assigned jobs.'),
        // the pre-departure walkthrough (#227)
        { ...mc('Who should the skipper brief on where the safety gear is and how to use it?', 'Everyone aboard, experienced crew included', ['Only crew who are new to boats', 'Only the person who will be on the helm', 'Only the crew member put in charge of the gear'], 'Everyone gets the briefing before getting underway (standard 26 b; Course slides, Section VI, slide 6). Even experienced crew need it: every boat keeps its gear in different places.'), key: 'deck6:brief-everyone' },
        { ...mc('Why does the skipper show the crew the thru-hulls (seacocks) during the briefing?', 'So they can close them, or plug a failed fitting, if water comes in', ['So they can open them to drain the cockpit if the boat takes on rainwater', 'So they know where the boat takes on fuel and where the fuel gauge is fitted', 'So they can check the engine oil level through them each morning'], 'If water is coming in, close the seacocks; if a fitting fails, hammer in the soft wooden plug tied beside it. A handle across the pipe is closed, in line with it is open.'), key: 'deck6:brief-seacocks' },
        { ...mc('This morning’s forecast: light winds, increasing to 15–20 knots early this afternoon. You’re a new Basic Cruising skipper. What’s the best plan?', 'Sail this morning, be back before the wind builds, and keep checking the forecast', ['Sail all afternoon as planned, since you can always reef if it gets windy later on', 'Cancel the sail altogether, since any wind in the forecast means you should stay in port', 'Go out once the wind arrives in the afternoon, for the practice in stronger conditions'], 'Basic Cruising prepares you for winds under 15 knots. Use the light morning, plan to be in before it builds, and keep monitoring the forecast while you’re out (Course slides, Section VI, slide 6).'), key: 'deck6:brief-forecast' },
      ]),
      ...inLesson('duties', [
        mc('Which of these shows respect for other boaters?', 'Slowing down to cut your wake near docks and small boats', ['Anchoring as close as possible to another boat so you can chat with them', 'Playing loud music in a quiet anchorage, as long as it is before dark', 'Tying up to someone else’s mooring without asking, if they aren’t aboard'], 'Respecting others means watching your wake, keeping noise down, giving anchored boats room, and leaving moorings and docks as you found them.'),
        tf('If you are involved in a collision, you should stop, offer help and exchange details.', true, 'Part of the skipper’s obligations on an accident: stop, help as far as you safely can, and give your name and your boat’s details.'),
        mc('The handout’s Sailing for Life chart says Basic Cruising prepares you to act as skipper or crew of what?', 'A 6–10 m boat, in familiar waters, by day, in winds under 15 knots', ['A 9–12 m boat in coastal and inland waters, in under 25 knots', 'A 10–15 m boat within 100 miles of shore, by day and night', 'A 6–12 m boat as crew only, by day, in winds under 20 knots'], 'Basic Cruising: skipper or crew of a 6–10 m keelboat in familiar waters by day in under 15 knots. The others are Intermediate Cruising, Advanced Cruising and Start Keelboat Sailing.'),
        fill('Name the skipper’s main responsibility.', ['safety of the crew and the boat', 'safety of crew and boat', 'safety of the crew and boat', 'safety of the boat and crew', 'safety of boat and crew', 'safety of the boat and the crew', 'crew and boat safety', 'boat and crew safety', 'safety of crew and vessel', 'safety of the crew and vessel', 'safety of everyone aboard and the boat', 'crew safety and boat safety', 'safety'], 'The handout’s sample exam answer: the safety of the crew and the boat.', 'Type the responsibility'),
        fill('The crew has two responsibilities: obey the skipper and _____ the skipper.', ['assist', 'help', 'support', 'assist the skipper', 'help the skipper'], 'The standard: the crew obey the skipper and assist the skipper.'),
        mc('Who makes the final decisions aboard?', 'The skipper', ['Whoever is steering', 'The most experienced crew member', 'A vote of everyone aboard'], 'There’s one decision-maker on a boat. Crew should speak up clearly about anything the skipper may have missed, then obey and assist.'),
      ]),
      // Section VI quiz (slide 13) and slides 5–10 (#225, #226)
      ...inLesson('duties', [
        list('Name four main responsibilities of a skipper.', SKIPPER_DUTIES.map(d => d.accept), 'Any four. The standard’s six (the handout’s list): safety of the crew and boat; the safety briefing before getting underway; assigning duties; teaching safe use of the equipment; helping at an accident or a vessel in distress; respect for other boaters and their property. Your Section VI slides add leadership and giving orders, navigating and knowing the hazards, warning the crew of dangers aboard, and making the final decisions.', { noun: 'responsibility', key: 'deck6:q5-skipper', pick: 4 }),
        list('Name three ways your crew can assist you.', [...CREW_HELP.map(d => d.accept), ['keep a lookout', 'lookout', 'be a lookout', 'act as lookout', 'keep watch', 'watch for hazards', 'look out']], 'Course slides, slide 10: put away the dock lines and gear, take a turn at the helm, tend the sheets, help anchor, share the cooking, help with navigation, and help in an emergency. Keeping a lookout (from the briefing’s job list) counts too.', { noun: 'way', key: 'deck6:q3-crew', pick: 3 }),
        list(
          'As skipper, you see a distress signal or a boat in trouble. What are your legal obligations? Give both parts: what you must do, and how far it goes.',
          [
            ['go to their aid', 'come to their aid', 'go to the aid of the other boater', 'help them', 'help', 'assist them', 'assist', 'render assistance', 'give assistance', 'provide assistance', 'offer assistance', 'go and help', 'help the boater', 'assist the vessel', 'help the vessel', 'respond', 'respond and help', 'you must help', 'you must assist', 'must help', 'must assist', 'help anyone in danger', 'help people in danger'],
            ['without risking your life or your boat', 'without risking your life or the safety of your boat', 'without risking your own life or boat', 'without endangering yourself', 'without endangering your boat', 'without endangering your boat or crew', 'without endangering your own boat or crew', 'without endangering your own vessel', 'without serious danger to your boat', 'without serious danger to your boat or crew', 'without seriously endangering your own boat and crew', 'without seriously endangering your boat', 'without putting yourself in danger', 'without putting your boat in danger', 'without risking your own safety', 'as long as it doesnt endanger your boat', 'as long as it doesnt endanger you or your boat', 'as long as you dont endanger your boat or crew', 'as long as its safe', 'as long as it is safe', 'if it is safe', 'if its safe', 'if safe', 'if safe to do so', 'only if safe to do so', 'if you can do so safely', 'if you can do it safely', 'safely', 'as far as you safely can', 'as far as you can safely'],
          ],
          'The law requires you to go to their aid, as long as you can do so without risking your life or your boat (Course slides, slide 5). The Canada Shipping Act, 2001 puts it as helping anyone in danger as far as you can without serious danger to your own boat and the people aboard.',
          { noun: 'part', key: 'deck6:q4-distress' },
        ),
        whoseDuties('crew'),
        whoseDuties('skipper'),
        { ...tf('On your Section VI slides, navigating the boat and knowing the hazards is the crew’s responsibility, not the skipper’s.', false, 'False. Navigating the boat, and knowing the hazards, is the skipper’s responsibility (Course slides, slide 7). The crew can help with the navigation (Course slides, slide 10).'), key: 'deck6:crew-nav' },
        { ...mc('According to your Section VI slides, what does a skipper need in order to communicate with the crew and give them orders?', 'Leadership and people skills', ['A licence endorsement for each crew member', 'A loud hailer and a set of hand signals', 'More sea miles than anyone else aboard'], 'Course slides, slide 5: a good skipper has leadership and interpersonal skills to talk with the crew and give orders.'), key: 'deck6:leadership' },
        { ...mc('Which of these is part of the skipper’s “standard of care” on your Section VI slides?', 'Warning the crew about the dangers aboard', ['Taking every turn at the helm personally', 'Tending the sheets on every tack', 'Deciding nothing without a crew vote'], 'Course slides, slide 7: a good standard of care for everyone aboard, including making the crew aware of anything aboard that could hurt them.'), key: 'deck6:care' },
      ]),
      ...inLesson('briefing', [
        list('Name four things that you, as skipper, are responsible for completing before you leave the dock.', BEFORE_DOCK.map(([, , accept]) => accept), 'Course slides, slide 6: four things. Check the safety gear is working and stowed in its place; make sure the crew know where it is and how to use it; get a marine forecast and keep monitoring it; and do a pre-trip checkout (charts, tide table or water levels, itinerary, boat systems including thru-hulls). Assigning jobs, leaving a float plan and confirming the boat and crew are fit also count.', { noun: 'task', key: 'deck6:q2-before-dock', pick: 4 }),
        { ...tf('Your Section VI slides say to get a marine forecast before leaving the dock, and then keep monitoring it.', true, 'Course slides, slide 6: get a marine forecast before you leave and keep monitoring it while you’re out; weather can change quickly.'), key: 'deck6:monitor' },
        { ...mc('Which of these is part of the skipper’s pre-trip checkout on your Section VI slides?', 'Checking the boat’s systems, including the thru-hulls', ['Firing a flare to make sure they work', 'Re-registering the boat with Transport Canada', 'Taking the sails off to inspect them'], 'Course slides, slide 6: review the charts, the tide table and the itinerary, and check the boat’s systems, including the thru-hulls.'), key: 'deck6:checkout' },
        multiFrom('Which are part of the pre-trip checkout on your Section VI slides? (Select all that apply.)', ['Review the charts', 'Check the tide table (water levels, on the Ottawa River)', 'Go over the itinerary', 'Check the boat’s systems, including the thru-hulls'], ['Fire a flare to test it', 'Re-tune the rig', 'Book a slip for the return', 'Re-register the boat'], 'Course slides, slide 6: charts, tide table, itinerary, and the boat’s systems including the thru-hulls.'),
      ]),
      ...inLesson('statistic', [
        list('Name the four factors that often contribute to boating incidents.', INCIDENT_FACTORS.map(([, , accept]) => accept), 'Course slides, slide 8: lack of judgement (such as not wearing a PFD in bad conditions), alcohol, excessive speed, and lack of familiarity with the boat (or not enough knowledge or skill).', { noun: 'factor', key: 'deck6:q1-factors' }),
        factorScene,
        { ...mc('Which is the slides’ example of “lack of judgement”?', 'Not wearing a PFD when conditions are bad', ['Not knowing where the boat’s seacocks are', 'Motoring too fast through an anchorage', 'Having a few drinks before sailing'], 'Course slides, slide 8 gives not wearing a PFD in adverse conditions. The others are the other three factors: unfamiliarity with the boat, excessive speed and alcohol.'), key: 'deck6:judgement' },
        { ...tf('Your Section VI slides list excessive speed as one of the usual contributing factors in boating incidents.', true, 'Course slides, slide 8: lack of judgement, alcohol, excessive speed, and lack of familiarity with the boat.'), key: 'deck6:speed' },
      ]),
    ],
  },
}

/* ============ 12. Seamanship ============ */

const firstActionQ = (): Question => {
  const e = pick(EMERGENCIES)
  return mc(`What is the FIRST action if ${lower(e.what)}?`, e.first, firstActionDistractors(e), `${e.what}: first, ${lower(e.first)}. ${followUp(e)}`, { type: 'emergency', id: e.id })
}

/** Typed recall of the handout's "Name the FIRST action" list (Section C Q12), for the answers short enough to type. */
const firstTypedQ = (): Question => {
  const e = pick(EMERGENCIES.filter(x => x.typed))
  return { ...fill(`Name the FIRST action if ${lower(e.what)}.`, e.typed!, `The handout’s answer key (Section C Q12): ${e.typedWhy}`, 'Type the first action'), visual: { type: 'emergency', id: e.id } }
}

/** A near-cardinal wind for the lee shore pictures, so each side of the bay is unambiguous. */
const quizWind = () => norm(pick([0, 90, 180, 270]) + between(-15, 15))

const leeShoreQ = (): Question => {
  const wind = quizWind()
  const weather = coin()
  const side = sideFor(weather ? wind : downwind(wind))
  const answer = `Shore ${SIDE_LETTER[side]}`
  const others = (['N', 'E', 'S', 'W'] as const).filter(x => x !== side).map(x => `Shore ${SIDE_LETTER[x]}`)
  const from = COMPASS_WORD[compass(wind)]
  return mc(
    weather ? 'The arrow shows the wind. Which is the weather shore for the boat in the middle?' : 'The arrow shows the wind. Which is the lee shore for the boat in the middle?',
    answer,
    others,
    weather
      ? `The wind blows from the ${from}, so the weather shore is ${answer}, upwind of you: the wind blows off it. The lee shore is the one opposite, downwind, where you’d drift if the engine failed.`
      : `The wind blows from the ${from} towards ${answer}, so that’s the lee shore: downwind of you, where you’d be blown if the engine failed. The shore upwind is the weather shore.`,
    { type: 'leeshore', wind },
  )
}

const leeTypedQ = (): Question => {
  const wind = quizWind()
  const letter = SIDE_LETTER[sideFor(downwind(wind))]
  return {
    ...fill(`The arrow shows the wind. If the boat lost its engine, it would drift onto shore ${letter}. What kind of shore is shore ${letter} to this boat?`, ['lee shore', 'leeward shore', 'a lee shore', 'a leeward shore'], `Shore ${letter} is downwind: the wind blows from the boat towards it, so it’s a lee shore, the dangerous one. (Not just “lee”: being “in the lee” of a shore means the opposite, sheltered behind it.)`, 'Type the kind of shore'),
    visual: { type: 'leeshore', wind },
  }
}

/** Heel-and-helm pictures: clearly comfortable or clearly overpowered, never borderline. */
const reefSignsQ = (): Question => {
  const over = coin()
  const kn = over ? between(21, 26) : between(9, 13)
  const sail: SailPlanId = over ? pick(['full', 'depower'] as const) : 'full'
  const s = heelState(kn, sail)
  return tf(
    'The picture shows a boat close-hauled, from astern and from above. It shows both signs that it’s time to reduce sail.',
    over,
    over
      ? `True: it’s heeled ${Math.round(s.heel)}° (excessive heel) and the tiller is held ${Math.round(s.helm)}° to windward (strong weather helm). Those are the handout’s two signs: depower, then reef.`
      : `False: at ${Math.round(s.heel)}° of heel with the tiller only ${Math.round(s.helm)}° to windward the boat is comfortable. Reduce sail when you see excessive heel and strong weather helm.`,
    { type: 'heel', kn, sail },
  )
}

export const seamanship: Section = {
  ...meta('seamanship'),
  lessons: [
    {
      id: 'reef',
      title: 'Reducing sail',
      body: (
        <>
          <p>
            <strong>Reefing</strong>: {REEF_DEFINITION.charAt(0).toLowerCase() + REEF_DEFINITION.slice(1)} Less sail, less force, less heel, and usually a more comfortable and often faster boat.
          </p>
          <h3>When to reef</h3>
          <p>Reef when you first think about it. Two signs say it’s time: <strong>{REEF_SIGNS[0].toLowerCase()}</strong> and <strong>{REEF_SIGNS[1].toLowerCase()}</strong>.</p>
          <Legend
            items={[
              ['Weather helm', WEATHER_HELM],
              ['Why too much heel is slow', HEEL_COSTS_PROSE],
            ]}
          />
          <p>Raise the wind and watch both signs appear: the boat heels, the tiller has to come further to windward, the track slides off to leeward and the speed drops. Then work down the sail plan.</p>
          <HeelHelm />
          <h3>How to reduce sail</h3>
          <p>A typical sequence as the wind builds (the exact order depends on the boat and rig):</p>
          <Steps items={REEF_STEPS.map(r => r.long)} />
          <p>Each reef in the mainsail is a jiffy (slab) reef: lower the main a little, pull the first-reef cringle at the luff down to the gooseneck, haul the first-reef cringle at the leech down to the boom, then gather the loose sail with the row of reef points. The second reef uses the next row of cringles and reef points up the sail.</p>
          <JiffyReef />
          <Callout tone="exam" title="Loose points, tight corners">
            <p>{REEF_TIGHTNESS.points} {REEF_TIGHTNESS.lines} {REEF_TIGHTNESS.why}</p>
          </Callout>
          <Callout tone="note" title="Check with your instructor">
            <p>On a masthead rig with a big genoa, the headsail usually comes in first. On some boats you reef the main first. Learn the order for the boat you’re sailing.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'lee',
      title: 'The lee shore',
      body: (
        <>
          <p>A <strong>lee shore</strong> is the shore downwind of you, the one the wind is blowing towards. It’s dangerous because if anything goes wrong (engine fails, sail tears, anchor drags) the wind and waves push you onto it, and clawing off upwind is hard. Waves also steepen and break as they reach it.</p>
          <p>The names flip with the wind, so don’t learn them as places: the same beach is a lee shore in the morning and a weather shore when the wind turns. Ask “if I stopped now, where would I drift?” That shore is your lee shore.</p>
          <LeeShore />
          <p>A lee shore need not be land. Another boat, a dock or a big steel buoy downwind is just as dangerous, and so is drifting into a shipping channel in the path of a ship. Near land, breaking waves add their push to your leeway.</p>
          <Callout tone="note" title="Lee shore or in the lee?">
            <p>They sound alike but mean opposite things. A <strong>lee shore</strong> is downwind of you: danger. Being <strong>in the lee of the shore</strong> means the land is upwind of you (a <strong>weather shore</strong>), sheltering you from big waves. The wind there may be lighter, but it can bend round or over the land and arrive from a different direction.</p>
          </Callout>
          <p>Give a lee shore plenty of room, and in a building wind head for open water or the shelter of a weather shore.</p>
        </>
      ),
    },
    {
      id: 'emergencies',
      title: 'First action in an emergency',
      body: (
        <>
          <p>Each emergency has a first move you should be able to name instantly, then the follow-up. Drill them until they’re automatic: a miss comes back round until you’ve got all {EMERGENCIES.length}. Ten come from the handout’s answer key; the broken halyard and the broken backstay are from your Section VII slides.</p>
          <EmergencyDrill />
          <details className="emerg-all">
            <summary>All {EMERGENCIES.length} at a glance</summary>
            <div className="emerg-grid">
              {EMERGENCIES.map(e => (
                <div key={e.id} className="emerg-card">
                  <p className="emerg-what">{e.what}</p>
                  <p className="emerg-first">{e.first}</p>
                  <p>{followUp(e)}</p>
                  {e.more && (
                    <>
                      <p className="emerg-more-h">More</p>
                      <ul className="emerg-more">
                        {e.more.map(m => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ))}
            </div>
          </details>
          <Legend
            items={[
              ['Broken halyard', 'First ease the sheet, so the sail spills its wind and comes down under control. Then lower it completely, take the broken halyard off its head, and hoist on a spare (like the spinnaker halyard) or carry on under the engine or the other sail. Don’t send anyone up the mast underway.'],
              ['Standing rigging fails', 'Turn to take the load off the broken wire: tack for a windward shroud, turn downwind for the forestay, harden the mainsheet and turn into the wind for the backstay. Then reduce sail, rig a halyard as a temporary support, and get to where it can be repaired.'],
            ]}
          />
          <Callout tone="exam" title="Annoyance or emergency?">
            <p>
              Your slides class most of these as annoyances rather than real emergencies. Running aground, holing the boat and a major leak are the true emergencies, unless the trouble happens close to a <Link to={{ pathname: '/s/seamanship', search: '?lesson=lee' }}>lee shore</Link>: then radio for assistance. Good maintenance, careful navigation and proper anchoring prevent most of them; look for lines in the water before you start the engine.
            </p>
          </Callout>
        </>
      ),
    },
    {
      id: 'aground',
      title: 'Running aground and losing the steering',
      body: (
        <>
          <p>Two of the emergencies take more than one move: getting off when you’ve run aground, and controlling the boat when the steering has gone. The first actions for all of them are in <Link to={{ pathname: '/s/seamanship', search: '?lesson=emergencies' }}>First action in an emergency</Link>.</p>
          <h3>Aground and can’t get off</h3>
          <p>On a soft bottom, try the ways off first: motor or sail off (watch the engine temperature: stirred-up mud can block the cooling water intake), a quick gybe or tack, kedging, heeling and lightening ship, alone or together. If none works, you wait for the water to come back. Your Section VII slides’ steps:</p>
          <Legend items={[['Kedging', 'Pulling the boat off with an anchor: row or carry the anchor out to deep water, set it, lead the rode through a fairlead to your biggest winch, and grind the boat towards it.']]} />
          <Steps items={CANT_FREE_STEPS.map(x => x.text)} />
          <p>A tow from another pleasure boat is the very last resort: few have the skills or gear, boats get damaged and a snapping line can injure the crew. If nothing works and no rising water is coming, call a commercial towing company.</p>
          <Callout tone="local" title="On the Ottawa River">
            <p>The slides’ “wait for the tide” assumes salt water. The Ottawa has no tide: the level changes slowly with river flow and the dams, so waiting rarely floats you off. Here the realistic next step is a commercial tow or other assistance. Learn the slide’s steps for the exam all the same.</p>
          </Callout>
          <h3>Steering with no steering</h3>
          <p>When the steering fails, the first action is to devise another way to control the boat. Your Section VII slides give these:</p>
          <Legend items={STEERING_METHODS.map(m => [m.name, m.text])} />
          <p>{STEERING_LAST}</p>
          <SailSteer />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('emergencies', [
        ...Array.from({ length: 4 }, () => firstActionQ),
        ...Array.from({ length: 2 }, () => firstTypedQ),
        { kind: 'match', prompt: 'Match each emergency to the first action.', pairs: [['A shroud breaks', 'Tack'], ['The forestay breaks', 'Turn downwind'], ['The anchor drags', 'Increase scope'], ['The propeller is fouled', 'Stop the engine']], explain: 'Tacking puts a broken shroud on the unloaded leeward side; turning downwind loads the backstay instead of a broken forestay; more scope helps a dragging anchor bite; and a fouled prop needs the engine stopped before anything else.' },
      ]),
      ...inLesson('reef', [
        labelReef,
        mc('Choose the right words: “Reefing means to _____ the size of the mainsail and headsails so that, as the wind increases, the wind’s force on the sails is _____, which in turn reduces heeling.”', 'reduce … reduced', ['increase … increased', 'reduce … increased', 'increase … reduced'], REEF_DEFINITION),
        fill('Reefing means to _____ the size of the mainsail and headsails as the wind increases. Type the missing word.', ['reduce', 'decrease', 'lessen', 'shrink', 'cut', 'cut down'], `Reduce. ${REEF_DEFINITION}`, 'Type one word'),
        fill('Reefing reduces sail area so that, as the wind increases, the wind’s force on the sails is _____, which in turn reduces heeling. Type the missing word.', ['reduced', 'decreased', 'lessened', 'lower', 'less', 'smaller'], `Reduced. ${REEF_DEFINITION}`, 'Type one word'),
        tf('Reef points should be tied as tight as you can get them.', false, `False. ${REEF_TIGHTNESS.points} ${REEF_TIGHTNESS.lines}`),
        multiFrom('When the wind is increasing, what tells you to reduce sail? (Select all that apply.)', [...REEF_SIGNS], ['The sails are luffing in light air', 'Lee helm when sailing close-hauled', 'The boat is going slowly on a run', 'The telltales are streaming evenly'], 'The handout’s answer: the two signs are excessive heel and strong weather helm.'),
        { kind: 'order', prompt: 'The wind keeps building. Put a typical sail-reduction sequence in order.', items: ['Depower: flatten the sails and ease the main in gusts', 'Reduce the headsail (partly furl it or change down)', 'Put the first reef in the mainsail', 'Second reef, and reduce the headsail further', 'Storm jib and deepest reef, or drop the main'], requires: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], explain: 'Standard item 27 asks for the sequence of sail reduction as the wind increases. This is the typical order; on some boats the main is reefed before the headsail, so learn the order for the boat you sail.' },
        mc('The wind is building and you’ve already flattened the sails. On a masthead rig with a big roller-furling genoa, what usually comes next?', 'Partly furl the genoa', ['Put in the second reef', 'Hoist the storm jib', 'Drop the mainsail'], 'On a masthead rig the big genoa is most of the sail area, so it usually comes in first, then you reef the main. Some boats reef the main first; check with your instructor.'),
        tf('You should wait until the boat is overpowered before you reef.', false, 'Reef when you first think about it. Reefing an overpowered boat in a big wind is much harder than doing it early.'),
        { ...fill('When the wind is increasing, name one of the two signs that tell you to reduce sail.', ['excessive heel', 'too much heel', 'heeling too much', 'heeling too far', 'heavy heel', 'excess heel', 'strong weather helm', 'weather helm', 'heavy weather helm', 'too much weather helm', 'excessive weather helm'], 'The handout’s answer: excessive heel and strong weather helm.', 'Type one sign'), keywords: [['heel', '!no$|not$|less|little|light|slight|never|dont|without|reduc|flat|nobod'], ['weather', 'helm', '!no$|not$|less|lee|light|never|without|dont']] },
        reefSignsQ,
        reefSignsQ,
        { ...fill('In the picture, the helmsman holds the tiller to windward because the boat keeps trying to turn into the wind. What is that tendency called?', ['weather helm', 'weather helm tendency', 'strong weather helm'], `Weather helm: ${lower(WEATHER_HELM)} Strong weather helm is one of the two signs that it’s time to reduce sail.`, 'Type the term'), visual: { type: 'heel', kn: 22, sail: 'full' } },
        mc('The boat in the picture is heeled hard with the tiller pulled well to windward. What should the skipper do?', 'Reduce sail: depower, then reef', ['Harden the sheets to stand the boat up', 'Bear away onto a run and keep full sail', 'Keep going and reef once it is overpowered'], 'Excessive heel and strong weather helm are the two signs to reduce sail. Depower first (flatten the sails, ease the main), then reef; a reefed boat is often faster as well as safer.', { type: 'heel', kn: 23, sail: 'full' }),
        mc('What is weather helm?', 'The boat’s tendency to turn towards the wind', ['The boat’s tendency to turn away from the wind', 'The boat’s tendency to heel over in gusts', 'Steering a little upwind to allow for leeway'], 'Weather helm is the tendency to turn to windward, so you hold the tiller to windward to keep a straight course. Strong weather helm means too much sail.'),
        multiFrom('Why is it inefficient to sail heeled too far? (Select all that apply.)', [...HEEL_COSTS], ['The sails catch more wind', 'The keel grips the water better', 'The boat gains waterline speed'], 'Heeled too far, the boat slides sideways (leeway) and the dragging rudder acts as a brake.'),
      ]),
      ...inLesson('lee', [
        multiFrom('Which of these can be a lee shore? (Select all that apply.)', ['A rocky shoreline downwind of you', 'A boat moored downwind of you', 'A dock downwind of you', 'A large steel buoy downwind of you'], ['A shore upwind of you', 'An island to windward of you', 'Sheltered water in the lee of an island'], 'A lee shore is anything downwind that you could be blown onto: land, but also another boat, a dock or a large buoy, or the path of a ship (Section I Part D). Things upwind of you are to windward; in the lee of an island you are sheltered.'),
        { ...fill('In a word or two: what is the main danger of a lee shore?', ['shipwreck', 'being shipwrecked', 'shipwrecked', 'running aground', 'going aground', 'aground', 'grounding', 'being blown ashore', 'blown ashore', 'being blown onto it', 'wreck', 'being wrecked', 'wrecked'], 'Shipwreck: leeway and the waves, which steepen and break near land, carry you onto it if anything fails (Course quiz, Section I Part D).', 'Type the danger'), keywords: [['aground|ashore|wreck|ground', '!no$|not$|never|without|dont|nobod|none$'], ['run|running|driven|blown|swept|washed|pushed|crash|hit', 'ashore|aground|shore|rocks|land|onto|beach', '!away|off$|clear|avoid|not$|no$|never|safe|dont']] },
        ...Array.from({ length: 2 }, () => leeShoreQ),
        leeTypedQ,
        mc('Your engine fails half a mile off a lee shore in a building wind. Why is that worse than losing it half a mile off a weather shore?', 'Wind and waves push you towards the lee shore', ['A lee shore always has deeper water close in', 'The wind is lighter and gustier near a lee shore', 'You are not allowed to anchor near a lee shore'], `${LEE_SHORE.why} Off a weather shore you drift away from the land, into open water.`),
        mc('What is a lee shore?', 'The shore downwind of your boat', ['The shore upwind of your boat', 'Sheltered water just downwind of an island', 'The nearest shore on your port side'], 'A lee shore is the shore to leeward of you: the wind blows from you towards it. It needn’t be land: a boat, dock or large buoy downwind counts too. Sheltered water downwind of an island is the opposite: in the lee of the shore (Section I Part D).'),
        fill('The shore downwind of you, the one the wind is blowing towards, is called a _____.', ['lee shore', 'leeward shore', 'a lee shore'], 'A lee shore: if anything fails, wind and waves push you onto it. Bare “lee” isn’t enough: “in the lee of the shore” means sheltered behind it, the opposite (Section I Part D).'),
        mc('Why is a lee shore dangerous?', 'You can be blown onto it and wrecked', ['Its water is always too shallow to anchor in', 'It gives no shelter from an offshore wind', 'The wind there is gusty and keeps shifting'], 'If the engine, sails or anchor fail, wind and waves push you onto it, and clawing off upwind is hard.'),
      ]),
      ...inLesson('aground', [
        multiFrom('Ways to free a boat that has run aground (Select all that apply.)', ['Motor or sail off', 'Kedge off', 'Heel the boat', 'Lighten the boat'], ['Motor hard ahead, further onto the shoal', 'Fill the water tanks to add weight', 'Hoist more sail and head further into the shallows'], 'The handout’s four: motor or sail off (usually back the way you came), kedge off, heel the boat to reduce its draft, and lighten it.'),
        fill('Pulling a grounded boat off using an anchor set in deep water is called _____.', ['kedging', 'kedge', 'kedging off'], 'Kedging: carry or row the anchor out to deep water, set it, and haul the boat towards it.'),
        mc('To avoid grounding at anchor, what two things should you check before anchoring?', 'The chart and the tide table', ['The barometer and the radio', 'The compass and the log', 'The engine hours and fuel'], 'The chart gives the depth at chart datum; the tide table tells you how low the water will go while you’re there.'),
        mc('The steering fails. Which of these is a way to keep control?', 'Fit the emergency tiller, or balance the sails to steer', ['Shut down the engine and wait for the wind to drop', 'Raise more sail so the boat holds a straight course', 'Steer by moving the crew’s weight fore and aft'], 'The handout’s first action is to devise other control methods: an emergency tiller, sail balance, or heaving to, and anchor if you’re drifting into danger.'),
        list('What steps should you take if you run aground and can’t free the boat?', [...CANT_FREE_STEPS.map(x => x.accept), ...CANT_FREE_EXTRA], `Course slides, Section VII Part D, slide 18: ${CANT_FREE_STEPS.map(x => lower(x.text).replace(/\.$/, '')).join('; ')}. Slide 17: a tow from another pleasure boat is the last resort; with no rising water coming, call a commercial tow. On the Ottawa River, with no tide, that tow is the realistic next step.`, { noun: 'step', key: 'deck7D:q3-cant-free', pick: 4 }),
        list('Name two ways you can steer a boat if the steering fails.', STEERING_METHODS.map(m => m.accept), `Course slides, Section VII Part D, slides 11–12: ${STEERING_METHODS.map(m => lower(m.name)).join(', ')} (downwind only). ${STEERING_LAST}`, { noun: 'way', key: 'deck7D:q4-steering', pick: 2 }),
        mc('Your steering has failed. To make the boat bear away using only the sails, what do you do?', 'Harden the jib and ease the main', ['Ease the jib and harden the main', 'Harden both sails', 'Ease both sails'], 'Course slides, Section VII Part D, slide 11: harden the foresail and ease the main to create lee helm and bear away; do the opposite (ease the jib, harden the main) for weather helm to head up; balance them to go straight.'),
        mc('Steering with the sails, you want to head up into the wind. Which helm do you create?', 'Weather helm: ease the jib and harden the main', ['Lee helm: harden the jib and ease the main', 'Weather helm: harden the jib and ease the main', 'Lee helm: ease both sails'], 'Course slides, Section VII Part D, slide 11: weather helm turns the boat towards the wind, so ease the foresail and harden the main. Lee helm (jib hard, main eased) turns it away.'),
        tf('Trailing a weighted line from both stern quarters is a way to steer that works on any point of sail.', false, 'False. Course slides, Section VII Part D, slide 12: it only works sailing downwind. Shorten the line on the side you want to turn towards.'),
        mc('You’ve run aground on mud and are motoring off. Why keep an eye on the engine temperature?', 'Stirred-up mud or sand can block the cooling water intake', ['A hot engine means the propeller is touching bottom', 'Reversing always overheats a diesel', 'It tells you how deep the water is under the keel'], 'Course slides, Section VII Part D, slide 14: overheating while motoring off can mean the stirred-up bottom is blocking the cooling water intake. Stop before you cook the engine.'),
        mc('Another pleasure boat offers to tow you off the shoal. What do your slides say about that?', 'It should be a very last resort', ['Always accept: it’s the fastest way off', 'Accept, but only on a short towline', 'Accept only if they are bigger than you'], 'Course slides, Section VII Part D, slide 17: few pleasure boaters have the skills or gear to tow safely; boats get damaged and snapping lines injure crew. If nothing else works and no rising water is coming, call a commercial towing company.'),
        mc('You’re aground and must wait for the water to come back. Which way should you heel the boat?', 'With the mast towards the shore', ['With the mast towards open water', 'Upright, held with lines both sides', 'Whichever way the wind blows it'], 'Course slides, Section VII Part D, slide 18: heel her with the mast towards shore, so that waves rolling in as the water returns can’t break into the cockpit. Set the anchor out to seaward too.'),
      ]),
      ...inLesson('emergencies', [
        tf('If a shroud breaks, you should tack so the broken side becomes the leeward side.', true, 'Tacking puts the broken shroud on the leeward (unloaded) side. Then rig a halyard as a temporary shroud and reduce sail.'),
        tf('If the forestay breaks, head up into the wind.', false, 'Turn downwind, so the load goes onto the backstay. Then use the jib halyard as a temporary forestay.'),
        mc('The handout’s sample exam asks about soft wooden plugs. What are they for, and where are they kept?', 'To plug a hole in the hull; kept tied to each through-hull', ['To plug the fuel tank vent; kept in the engine toolbox', 'To jam a riding turn on a winch; kept in the cockpit', 'To seal the anchor locker drain; kept in the bow locker'], 'Soft wooden plugs are hammered into a failed through-hull or hole to stop water coming in, so they’re kept right at the through-hulls where you’ll need them.'),
        mc('A halyard breaks while you’re sailing. What do you do first?', 'Ease the sheet', ['Send a crew member up the mast at once to re-reeve it', 'Harden the sheet to hold the sail up', 'Tie the broken ends with a sheet bend and hoist again'], 'Course slides, Section VII Part D, slide 21: first ease the sheet, so the sail spills its wind and comes down under control. Then lower it completely, take the broken halyard off its head and use a spare halyard, or carry on under the engine or the other sail. Don’t send anyone up the mast underway.'),
        { kind: 'match', prompt: 'Match each broken wire to the first action.', pairs: [['A windward shroud', 'Tack'], ['The forestay', 'Turn downwind'], ['The backstay', 'Harden the mainsheet and turn into the wind']], explain: 'Course slides, Section VII Part D, slide 20: position the boat to take the strain off the mast. Tacking puts a broken windward shroud to leeward; turning downwind loads the backstay instead of the forestay; a hard main and heading up stand in for a broken backstay. Then reduce sail and repair, or get to where it can be fixed.' },
        tf('If a leak is near the waterline, heeling the boat the other way can lift it out of the water.', true, 'Course slides, Section VII Part D, slide 10: heel to the opposite side to raise the leak above the water. For a bigger hole, brace cushions or blankets over it; forward of the beam, drape a sail round the bow.'),
        mc('A leak is forward of the beam and you can’t reach it. What can you do with a sail?', 'Drape it round the bow so water pressure holds it against the hull', ['Hoist it as a storm sail to sail faster back towards port', 'Stuff it into the bilge pump intake so the pump can seal the leak', 'Tie it round the mast so the leak is above the waterline'], 'Course slides, Section VII Part D, slide 10: as the boat moves forward, the water pressure holds the sail tightly against the hull over the hole.'),
        tf('You should abandon a leaking boat as soon as you think it might sink.', false, 'False. Course slides, Section VII Part D, slide 10: send a distress call and fire flares, but stay with the boat until the last possible moment, or beach it. Unsure how serious it is? Radio the Coast Guard for advice.'),
        mc('The fire is out. What do your slides say to do next?', 'Assess the damage, radio for help if needed, and make for the nearest port', ['Restart the stove to check it works', 'Carry on with the planned passage', 'Open all the hatches and leave the extinguisher below'], 'Course slides, Section VII Part D, slide 23: assess the damage, radio for assistance if required and make for the nearest port. (While it’s burning: shut off the fuel, fight it at its base and call Mayday if it isn’t out quickly.)'),
        mc('You’ve stopped the engine with a line wrapped round the propeller. Which is one of your slides’ options?', 'Sail to your destination and radio for a tow in', ['Restart the engine in reverse at full power to unwind it', 'Send a swimmer down in cold, rough water at once', 'Keep motoring slowly until it frees itself'], 'Course slides, Section VII Part D, slide 19: sail to your destination and radio for a tow in; or sail to a calm, warm anchorage and turn the shaft by hand to unwind it; or put a crew member over the side on a harness and line to cut it away. Never send anyone into cold or rough water (cold-water shock: see the Cold water section).'),
        tf('Your slides say most of these mishaps only become real emergencies close to a lee shore, when you should radio for help.', true, 'Course slides, Section VII Part D, slide 22: apart from running aground, holing the boat or a major leak, they are annoyances, unless you are close to a lee shore: then radio for assistance.'),
        tf('If your boat capsizes, you should stay with the boat.', true, 'After confirming everyone is present and safe, stay with the boat: it floats, and it’s much easier for rescuers to see than a head in the water.'),
        mc('The boat is taking on water. What is the first thing to do?', 'Bail or pump to find out how bad it is and where it’s from', ['Call Mayday at once, before checking where it’s coming from', 'Get everyone into the life raft and abandon the boat', 'Motor at full speed for the nearest harbour and haul out'], 'The handout’s first action: bail or pump to determine the extent and source of the leak, then plug it.'),
      ]),
    ],
  },
}

/* ============ 13. Charts ============ */

const SYMS: ChartSym[] = ['sounding', 'decimetres', 'drying', 'outofpos', 'bottom', 'dangerline', 'rock', 'awash', 'covers', 'kelp', 'cable', 'flood', 'ebb', 'wreck', 'dangerwreck', 'islet', 'light']

/** Names that are also true of each other's drawing (a 4₁ is a sounding; the dotted ring round a rock is a danger line): never each other's distractors. */
const SYM_OVERLAP: [ChartSym, ChartSym][] = [
  ['sounding', 'decimetres'],
  ['covers', 'drying'],
  ['covers', 'outofpos'],
  ['dangerline', 'awash'],
  ['dangerline', 'rock'],
  ['dangerline', 'dangerwreck'],
  // both print a figure in brackets beside the drawing
  ['islet', 'outofpos'],
  ['islet', 'covers'],
]
const overlaps = (a: ChartSym, b: ChartSym) => SYM_OVERLAP.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

const symQ = (): Question => {
  const s = pick(SYMS)
  return mc('What does this chart symbol show?', SYMBOL_INFO[s].name, sample(SYMS.filter(x => x !== s && !overlaps(s, x)), 3).map(x => SYMBOL_INFO[x].name), SYMBOL_INFO[s].meaning, { type: 'symbol', sym: s })
}

/** Light characteristics, as printed beside the magenta flare: rhythm, colour, period. */
type Rhythm = 'F' | 'Fl' | 'Q' | 'Fl(2)' | 'Fl(3)' | 'Fl(2+1)' | 'LFl' | 'Q(3)' | 'IQ' | 'Oc' | 'Oc(2)' | 'Iso'
const RHYTHMS: Rhythm[] = ['F', 'Fl', 'Q', 'Fl(2)', 'Fl(3)', 'Fl(2+1)', 'LFl', 'Q(3)', 'IQ', 'Oc', 'Oc(2)', 'Iso']
const COLOUR_WORD: Record<string, string> = { R: 'red', G: 'green', W: 'white', Y: 'yellow' }
/** Rhythms printed without a period: their pattern alone says how often they flash. */
const NO_PERIOD: Rhythm[] = ['F', 'Q', 'IQ']
/** Periods each rhythm is drawn with (a 4-second long flash would be nearly isophase). */
const PERIODS: Partial<Record<Rhythm, number[]>> = { LFl: [8, 10, 12], 'Fl(2+1)': [6, 10], 'Q(3)': [10, 15], 'Oc(2)': [6, 8, 10] }
const periodsOf = (r: Rhythm) => PERIODS[r] ?? [4, 6, 10]
const lightAbbr = (r: Rhythm, c: string, p: number) => (NO_PERIOD.includes(r) ? `${r} ${c}` : `${r} ${c} ${p}s`)
const lightDesc = (r: Rhythm, c: string, p: number) => {
  const col = COLOUR_WORD[c]
  switch (r) {
    case 'F':
      return `A steady ${col} light that doesn’t flash`
    case 'Q':
      return `A ${col} light flashing quickly, about once a second`
    case 'IQ':
      return `Quick ${col} flashes broken by a regular long dark spell`
    case 'Fl':
      return `One ${col} flash every ${p} seconds`
    case 'LFl':
      return `One long ${col} flash (2 seconds or more) every ${p} seconds`
    case 'Fl(2+1)':
      return `Two ${col} flashes, a pause, then one more, every ${p} seconds`
    case 'Q(3)':
      return `A group of 3 quick ${col} flashes every ${p} seconds`
    case 'Oc':
      return `A ${col} light that is on longer than off, with one short eclipse every ${p} seconds`
    case 'Oc(2)':
      return `A ${col} light that is on longer than off, with two short eclipses every ${p} seconds`
    case 'Iso':
      return `A ${col} light on and off for equal times, a full cycle every ${p} seconds`
    default:
      return `A group of ${r === 'Fl(2)' ? 2 : 3} ${col} flashes every ${p} seconds`
  }
}
const RHYTHM_WORD: Record<Rhythm, string> = {
  F: 'F is fixed (steady)',
  Q: 'Q is quick flashing (50 to 79 a minute, usually 50 or 60; VQ is very quick, 80 to 159, usually 100 or 120)',
  IQ: 'IQ is interrupted quick: quick flashes with a regular long dark spell',
  Fl: 'Fl is flashing (less light than dark)',
  LFl: 'LFl is long flashing, a flash of 2 seconds or more',
  'Fl(2)': 'Fl(2) is group flashing, 2 flashes then a pause (also written GpFl(2))',
  'Fl(3)': 'Fl(3) is group flashing, 3 flashes then a pause (also written GpFl(3))',
  'Fl(2+1)': 'Fl(2+1) is composite group flashing: 2 flashes, then 1',
  'Q(3)': 'Q(3) is group quick: 3 quick flashes then a pause',
  Oc: 'Oc is occulting: more light than dark, broken by an eclipse (also written Occ)',
  'Oc(2)': 'Oc(2) is group occulting: two eclipses close together (also written GpOcc(2))',
  Iso: 'Iso is isophase: light and dark equal (also written E Int)',
}

const lightCharQ = (watch = false): Question => {
  const r = pick(RHYTHMS)
  const c = pick(['R', 'G', 'W', 'Y'])
  const p = pick(periodsOf(r))
  const right = lightDesc(r, c, p)
  // distractors change one thing at a time: the rhythm, the colour or the period
  const wrong = new Set<string>()
  for (const r2 of RHYTHMS) if (r2 !== r) wrong.add(lightDesc(r2, c, p))
  for (const c2 of ['R', 'G', 'W', 'Y']) if (c2 !== c) wrong.add(lightDesc(r, c2, p))
  if (!NO_PERIOD.includes(r)) for (const p2 of [4, 6, 8, 10, 12, 15]) if (p2 !== p) wrong.add(lightDesc(r, c, p2))
  wrong.delete(right)
  const abbr = lightAbbr(r, c, p)
  const why = `Read it as rhythm, colour, period: ${RHYTHM_WORD[r]}, ${c} is ${COLOUR_WORD[c]}${NO_PERIOD.includes(r) ? '' : `, and ${p}s is how long one full cycle takes`}.`
  // the watching version doesn't name the light: the lamp blinks it and the chart label comes with the answer (#383)
  if (watch) return { ...mc(`Watch the light. What does it show? (Tap at the start of each cycle to time the period. With animation off, the period bar is shown instead.)`, right, sample([...wrong], 3), `On a chart this light is labelled “${abbr}”. ${why}`, { type: 'lightchar', char: abbr, watch: true }), key: 'light-char-watch' }
  return mc(`A light on the chart is labelled “${abbr}”. What does it show?`, right, sample([...wrong], 3), why)
}

/** Chart 1 period bars (the deck's slides 13–14): show the bar, name the character. */
const BAR_PATTERNS = ['F', 'Fl', 'Fl(2)', 'Fl(3)', 'Fl(2+1)', 'LFl', 'Q', 'Q(3)', 'IQ', 'Oc', 'Oc(2)', 'Oc(2+3)', 'Iso'] as const
type BarPattern = (typeof BAR_PATTERNS)[number]
/** Pairs too alike in a small drawing to be fair distractors for each other. */
const BAR_CLOSE: [BarPattern, BarPattern][] = [['Fl(3)', 'Q(3)'], ['Fl(2)', 'Fl(2+1)']]
const BAR_PERIODS: Record<BarPattern, number[]> = { F: [], Q: [], IQ: [], Fl: [4, 5, 6], 'Fl(2)': [6, 8, 10], 'Fl(3)': [10, 12, 15], 'Fl(2+1)': [10, 12], LFl: [8, 10, 12], 'Q(3)': [10, 15], Oc: [4, 5, 6], 'Oc(2)': [8, 10, 12], 'Oc(2+3)': [15, 20], Iso: [4, 6, 8] }
const barText = (pat: BarPattern, col: string, p?: number) => (BAR_PERIODS[pat].length && p !== undefined ? `${pat} ${col} ${p}s` : `${pat} ${col}`)

const lightBarQ = (): Question => {
  const pat = pick(BAR_PATTERNS.filter(x => x !== 'F'))
  const col = pick(['R', 'G', 'W', 'Y'])
  const p = BAR_PERIODS[pat].length ? pick(BAR_PERIODS[pat]) : undefined
  const right = barText(pat, col, p)
  const close = (a: BarPattern, b: BarPattern) => BAR_CLOSE.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
  // one thing changed: a different class or group with the same colour (and period where it takes one) …
  const others = BAR_PATTERNS.filter(x => x !== pat && !close(x, pat)).map(x => barText(x, col, BAR_PERIODS[x].includes(p ?? -1) ? p : BAR_PERIODS[x][0]))
  // … or the same pattern with another period
  const periods = BAR_PERIODS[pat].filter(x => x !== p).map(x => barText(pat, col, x))
  const wrong = [...sample(others, periods.length ? 2 : 3), ...sample(periods, periods.length ? 1 : 0)]
  const ch = parseCharacter(right)
  const fam = family(ch)
  const why = fam === 'flashing' ? 'the light spells are shorter than the dark ones, so it’s in the flashing family' : fam === 'occulting' ? 'the light spells are longer than the dark ones, so it’s occulting' : 'light and dark are equal, so it’s isophase'
  return {
    ...mc('Chart 1 draws a light’s rhythm as a bar: dark band, light spells cut out, a bracket under one period. Which light is this?', right, wrong, `${describe(ch)}. Over one period ${why}.${p !== undefined ? ` The bracket marks the ${p}-second period.` : ''}`, { type: 'lightchar', char: right }),
    key: 'light-char-bar',
  }
}

const BOTTOMS: [string, string[]][] = [
  ['S', ['sand', 'sandy']],
  ['M', ['mud', 'muddy']],
  ['R', ['rock', 'rocky', 'rocks']],
  ['G', ['gravel']],
  ['Cy', ['clay']],
  ['Wd', ['weed', 'seaweed', 'weeds']],
]

const bottomQ = (): Question => {
  const [abbr, accept] = pick(BOTTOMS)
  return fill(`On a chart, what kind of bottom does the abbreviation “${abbr}” mean?`, accept, `${abbr} is ${accept[0]}. The bottom letters: S sand, M mud, R rock, G gravel, Cy (or Cl) clay, Wd weed.`, 'Type the bottom')
}

/** Read a distance off the latitude scale (the measuring explainer’s skill). Ends land on tenths of a minute. */
const dividerQ = (): Question => {
  // ends between 45°21.2′ and 45°25.8′, inside the stretch of scale the picture shows
  const from = 21.2 + Math.floor(Math.random() * 9) / 10
  const span = 1.4 + Math.floor(Math.random() * 25) / 10
  const to = Math.round((from + span) * 10) / 10
  const nm = Math.round((to - from) * 10) / 10
  return {
    ...num('You set your dividers between two buoys, then lay them on the latitude scale beside them, as shown. How far apart are the buoys, in nautical miles?', nm, 'nm', `The points sit at 45°${from.toFixed(1)}′ and 45°${to.toFixed(1)}′ N: ${nm.toFixed(1)}′ of latitude. One minute of latitude is one nautical mile, so they are ${nm.toFixed(1)} nm apart.`, 0.1),
    key: 'divider-latscale',
    visual: { type: 'latscale', from, to },
  }
}

export const charts: Section = {
  ...meta('charts'),
  lessons: [
    {
      id: 'chart',
      title: 'What a chart tells you',
      body: (
        <>
          <p>A nautical chart is a map of the water: depths, hazards, aids to navigation and the shoreline. In Canada they’re published by the Canadian Hydrographic Service. Charts answer three questions: how deep is it, what’s on the bottom, and what on earth is that?</p>
          <p>
            Your course’s definition, worth knowing word for word: a chart shows the <strong>depth</strong> of the water, the aids to <strong>navigation</strong>, underwater <strong>hazards</strong>, the type of bottom, and any other information you need to navigate safely.
          </p>
          <Legend
            items={[
              ['Title block', 'Chart name and number, scale, projection, and the units used for depths, heights and clearances (feet, fathoms or metres). Metric charts also say “Metric” in magenta on the border.'],
              ['Scale', 'A ratio such as 1:40 000: one unit on the chart is 40 000 of the same unit on the water (1 cm is 400 m; 1 ft is 40 000 ft). The bigger the second number, the smaller the scale: more area, less detail. A large-scale chart (1:20 000) shows a small area in detail; a small-scale one (1:500 000) shows a long coast with little detail. Use the largest-scale chart you have for close work near hazards and harbours.'],
              ['Chart datum', 'The reference level for depths: a low water level that the water seldom falls below. Depths are measured down from it. In tidal waters Canadian charts use Lower Low Water, Large Tide (LLWLT); older charts may call it Lowest Normal Tide (LNT). On the Ottawa River and the Great Lakes it’s a low-water level the water stays above most of the time. The handout’s diagram labels datum “LAT” (Lowest Astronomical Tide), an international datum Canada doesn’t use for its charts. For the exam, give the answer key’s wording: a level the water seldom falls below, LLWLT on Canadian coastal charts.'],
              ['Colours', 'Buff/yellow is land. Blue is shallow water. White is deeper water. Green is the drying area between high and low water that covers and uncovers.'],
              ['Aids to navigation', 'Buoys, beacons, lights and other marks that help you find your way. Beacons (including daybeacons) are fixed to the bottom or shore; buoys float and are moored in place.'],
            ]}
          />
          <p>
            <strong>Feet, fathoms or metres?</strong> The title block tells you. On an older imperial chart, a sounding that seems to show a fraction is really <strong>fathoms and feet</strong>: 3₄ means 3 fathoms 4 feet, which is 22 ft (1 fathom = 6 ft). As the handout puts it, a chart never shows fractions of a foot. On a metric chart the small figure is decimetres: 4₁ is 4.1 m.
          </p>
          <p>
            Try it on a chart excerpt: tap each part to see what it tells you.
          </p>
          <ChartExcerpt />
          <ExamVsToday
            topic="Is 1:40 000 a small scale?"
            exam="The deck’s title-block slide calls 1:40 000 a “fairly small scale”."
            today="By the usual classification it’s a fairly large scale: harbour and approach charts run about 1:5 000 to 1:50 000, coastal charts around 1:150 000, and general charts smaller still."
          >
            <p>Large and small are comparisons, so learn the rule: the bigger the number after the colon, the smaller the scale and the less detail.</p>
          </ExamVsToday>
          <Callout tone="local" title="On the Ottawa River">
            <p>Fresh water has no tide, but levels change through the year. Inland charts refer depths to a low-water chart datum, so you’ll usually have more water than charted, especially during spring high water. Low-water years can still catch you out.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'symbols',
      title: 'Chart symbols',
      body: (
        <>
          <Legend items={CHART_MARKS} />
          <SymbolGallery syms={SYMS} />
          <h3>Lights on the chart</h3>
          <p>
            <strong>Lights.</strong> A magenta teardrop (flare) marks a lit aid. The abbreviation beside it gives the light’s character: rhythm, then colour, then period.
          </p>
          <Callout tone="exam" title="Flashing, occulting or isophase?">
            <p>
              Compare the light with the dark over one period. <strong>Flashing</strong>: less light than dark. <strong>Occulting</strong>: more light than dark (a steady light broken by short eclipses). <strong>Isophase</strong>: exactly equal. A <strong>long flash</strong> lasts 2 seconds or more; <strong>quick</strong> is 50 to 79 flashes a minute, usually 50 or 60.
            </p>
          </Callout>
          <LightCharExplorer />
          <Legend items={LIGHT_CHARACTERS} />
          <p>
            Chart 1 lists two abbreviations for each: the international one and a national one. Newer Canadian charts print the international form, but older ones (and some light lists) still use the national: GpFl(3) for Fl(3), Occ for Oc, E Int for Iso, QkFl for Q, Int Qk Fl for IQ. They mean the same light.
          </p>
          <h3>Leading lights</h3>
          <p>
            <strong>Leading lights</strong> (lights in line, or range lights) are two lights, one behind and above the other. Steer so they stay lined up, one directly above the other, and you’re on the safe course into a channel or harbour. How to steer back onto one: <Link to={{ pathname: '/s/buoys', search: '?lesson=ranges' }}>ranges and leading lights</Link>.
          </p>
        </>
      ),
    },
    {
      id: 'position',
      title: 'Distance and position',
      body: (
        <>
          <p>
            Distance on a chart is measured in <strong>nautical miles</strong>. Use the <strong>latitude scale</strong> on the left and right edges: 1 minute of latitude = 1 nautical mile, 1 degree = 60 nm. Never use the longitude scale along the top and bottom; it shrinks as you go north.
          </p>
          <p>
            <strong>Finding your position from GNSS latitude and longitude:</strong> on a paper chart, find the latitude on the side scale and the longitude on the top or bottom scale, and draw (or use dividers along) each line until they cross.
          </p>
          <p>
            Try it on a practice chart. Measure between two marks, then see what goes wrong on the longitude scale. Switch to <em>Plot a position</em> to put a GNSS fix on the chart, or to <em>Read a course</em> to walk parallel rules from a course line to the compass rose (explained below). Pinch, or press Ctrl and scroll, to zoom in.
          </p>
          <ChartMeasure />
          <p>
            <strong>The compass rose.</strong> Charts print one or more compass roses in magenta. The <strong>outer ring</strong> is in degrees <strong>true</strong>, with 000 pointing to true north. The <strong>inner ring</strong> is in degrees <strong>magnetic</strong>, turned by the local <strong>variation</strong>, which is printed in the middle with the year and its yearly change. To lay off a course, line parallel rules up on the rose through its centre and the bearing you want, then walk them across the chart to your position and draw the line. Reading a line works the same way in reverse.
          </p>
          <Figure caption="An example rose with 13° west variation: magnetic north (the inner ring’s 0) sits 13° west of true north. Variation changes from place to place and slowly year to year, so use the rose nearest your position.">
            <CompassRose variation={-13} />
          </Figure>
          <p>
            <strong>On an electronic chart</strong> (a chartplotter or an app) your GNSS position is drawn for you as a boat symbol, and you can read the latitude and longitude off the screen. Treat it as one source, not the truth: cross-check it against the buoys and landmarks you can see and the depth on the sounder, zoom in before trusting it near hazards (detail can disappear when zoomed out), and keep a paper chart in case the power or the signal fails.
          </p>
          <p>
            Try it on a real chart of the Ottawa River: the panel below shows the buoys and lights that the lessons describe, on a live map.
          </p>
          <LiveChart />
          <Callout tone="exam" title="Sample exam">
            <p>Title block: scale, projection, and units for depths, elevations and clearances. Green tint: drying areas. Distance: nautical miles, measured on the latitude scale.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('symbols', [labelSymbols]),
      ...inLesson('symbols', [
        ...Array.from({ length: 5 }, () => symQ),
        mc('What does this chart symbol show?', 'Dangerous underwater rock', ['Rock awash at chart datum', 'Rock that covers and uncovers', 'Dangerous wreck, depth unknown'], 'A plain cross inside the dotted danger line is a dangerous underwater rock of unknown depth (the handout’s symbol 10). Add a dot in each corner of the cross and it’s a rock awash (symbol 7). On some charts the dangerous rock is a plain cross without the circle.', { type: 'symbol', sym: 'rock' }),
        mc('What does this chart symbol show?', 'Rock awash at chart datum', ['Dangerous underwater rock', 'Rock that covers and uncovers', 'Dangerous wreck, depth unknown'], 'The dots in the four corners of the cross make it a rock awash (the handout’s symbol 7): its top is about level with chart datum. Without the dots it’s a dangerous underwater rock (symbol 10).', { type: 'symbol', sym: 'awash' }),
        ...Array.from({ length: 2 }, () => lightCharQ),
        ...Array.from({ length: 3 }, () => lightBarQ),
        ...Array.from({ length: 2 }, () => lampQ),
        ...Array.from({ length: 2 }, () => () => lightCharQ(true)),
        mc('Over one period, a light is on for longer than it is off: a steady light broken by short eclipses. What class of light is it?', 'Occulting (Oc)', ['Flashing (Fl)', 'Isophase (Iso)', 'Quick flashing (Q)'], 'Chart 1’s rule: occulting means the total light is longer than the total dark. Flashing is the reverse (less light than dark), and isophase is exactly equal.'),
        mc('A light whose light and dark spells are exactly equal is called…', 'Isophase (Iso)', ['Occulting (Oc)', 'Long flashing (LFl)', 'Fixed (F)'], 'Isophase: equal light and dark. Older Canadian charts may print it as E Int (equal interval).'),
        mc('What makes a light “flashing” rather than occulting, by Chart 1’s definition?', 'Its total light is shorter than its total dark', ['Its total light is longer than its total dark', 'It shows a colour other than white', 'It repeats more than 50 times a minute'], 'Flashing: light shorter than dark. Occulting: light longer than dark. Isophase: equal. Quick (50 to 79 a minute) is one kind of flashing.'),
        fill('A long flash (LFl) lasts at least how many seconds?', ['2', 'two', '2 s', '2 seconds', 'two seconds', '2 sec', '2s'], 'Chart 1: a long flash is one of 2 seconds or longer, as on a fairway buoy’s LFl W 10s.', 'Seconds'),
        mc('A quick-flashing light (Q) repeats how often?', '50 to 79 flashes a minute, usually 50 or 60', ['About 20 to 30 flashes a minute', 'Once every 4 seconds', 'Exactly 120 flashes a minute'], 'Quick: 50 to 79 a minute, usually 50 or 60, so about one a second. Very quick (VQ) is 80 to 159 a minute, usually 100 or 120.'),
        mc('A light is labelled “IQ G”. What will you see?', 'Quick green flashes, broken by a regular long dark spell', ['A green light that is on longer than off', 'Green flashes in groups of 1 and 2', 'A steady green light'], 'IQ is interrupted quick (national form Int Qk Fl): quick flashes with a regular eclipse breaking the run.'),
        { ...mc('Watch the light. Which description fits it? (Tap at the start of each cycle to time the period.)', 'Quick green flashes, broken by a regular long dark spell', ['A green light that is on longer than off', 'Green flashes in groups of 1 and 2', 'A steady green light'], 'On the chart it is “IQ G”: interrupted quick (national form Int Qk Fl), quick flashes with a regular eclipse breaking the run (Chart No. 1, section P).', { type: 'lightchar', char: 'IQ G', watch: true }), key: 'light-watch-iq' },
        { ...mc('Watch the light. Which description fits it? (Tap at the start of each cycle to time the period.)', 'Composite group occulting: 2 eclipses, then 3, every 15 seconds', ['Composite group flashing: 2 flashes, then 3, every 15 seconds', 'Group quick: 5 quick flashes every 15 seconds', 'Isophase: on and off for 2 to 3 seconds at a time'], 'On the chart it is “Oc(2+3) W 15s”. Oc means the light is mostly on and the groups count eclipses: a group of 2, then a group of 3, in each 15-second period (Chart No. 1, section P).', { type: 'lightchar', char: 'Oc(2+3) W 15s', watch: true }), key: 'light-watch-oc23' },
        mc('A light is labelled “Oc(2+3) W 15s”. What is it?', 'Composite group occulting: 2 eclipses, then 3, every 15 seconds', ['Composite group flashing: 2 flashes, then 3, every 15 seconds', 'Group quick: 5 quick flashes every 15 seconds', 'Isophase: on and off for 2 to 3 seconds at a time'], 'Oc means the light is mostly on and the groups count eclipses: here a group of 2, then a group of 3, in each 15-second period.'),
        { kind: 'match', prompt: 'Older Canadian charts may print the national abbreviation. Match each to the international one.', pairs: [['GpFl(3)', 'Fl(3)'], ['Occ', 'Oc'], ['E Int', 'Iso'], ['QkFl', 'Q'], ['Int Qk Fl', 'IQ']], explain: 'Chart 1 lists both forms: group flashing, occulting, isophase (equal interval), quick flashing and interrupted quick. They describe the same light.' },
        { kind: 'match', prompt: 'Match each light abbreviation to what you see.', pairs: [['F R', 'A steady red light'], ['Fl G 4s', 'One green flash every 4 seconds'], ['Q W', 'Quick white flashes, about one a second'], ['Fl(3) R 10s', 'Three red flashes, then a pause, every 10 seconds']], explain: 'F fixed, Fl flashing, Q quick flashing, Fl(3) (or GpFl(3)) a group of three. The letter is the colour and the figure with “s” is the period of one full cycle.' },
        fill('Two lights, one behind and above the other, that you keep lined up to stay on a safe course are called _____.', ['leading lights', 'lights in line', 'range lights', 'leading light', 'range', 'a range', 'leads', 'leading line', 'transit lights'], 'The handout calls them leading lights, or lights in line. Keep one directly above the other and you’re on the leading line.', 'Type the name'),
        num('On an older imperial chart, a sounding is printed 3₄ (a small 4). How deep is that, in feet?', 22, 'ft', 'It’s fathoms and feet, not a fraction: 3 fathoms 4 feet = 3 × 6 + 4 = 22 ft. A chart never shows fractions of a foot.', 0),
        mc('Which hazard, common on the Ottawa River, is a timber frame filled with stone, often broken down and submerged?', 'A crib', ['A shoal', 'A boom', 'A weir'], 'Cribs were built for old docks, log booms and breakwaters. Many are now submerged ruins that can hole a hull; charts mark them, so give them room.'),
        fill('An area of shallow water that is a hazard to navigation is called a _____.', ['shoal', 'shoals', 'shallows', 'shoal water', 'shallow'], 'A shoal. Look for small soundings, blue tint and a dotted danger line.', 'Type the word'),
        bottomQ,
      ]),
      ...inLesson('chart', [
        mc('What does chart datum mean?', 'The reference level for soundings, one the water seldom falls below', ['Mean sea level, the average height of the water surface over a year', 'The highest water level ever recorded at the nearest reference port', 'The water level on the day the hydrographers surveyed the area'], 'The handout’s answer: chart datum is the plane of reference for soundings, set at a level the water will seldom fall below. Depths are measured down from it and tide heights up from it.'),
        list('Your course quiz: fill in the blanks. A navigation chart shows the _____ of the water, aids to _____, and underwater _____, as well as the type of bottom and other information for safe navigation.', [
          ['depth', 'depths', 'soundings', 'water depth', 'depth of water', 'the depth'],
          ['navigation', 'navigate', 'navigating'],
          ['hazards', 'hazard', 'dangers', 'danger', 'obstructions', 'rocks', 'obstacles', 'underwater hazards'],
        ], 'The deck’s definition: a chart shows the depth of water, aids to navigation, underwater hazards, the type of bottom and other information for safe navigation.', { noun: 'blank', key: 'deck7a:q2-chart-shows' }),
        multiFrom('What does a nautical chart show? (Select all that apply.)', ['The depth of the water', 'Aids to navigation', 'Underwater hazards', 'The type of bottom'], ['Today’s tide heights and times', 'The marine weather forecast', 'Where other boats are right now', 'The water temperature'], 'A chart shows depths, aids to navigation, underwater hazards, the type of bottom and other information for safe navigation. Tide times are in the tide tables, and the forecast comes from Environment Canada.'),
        mc('A chart’s title block gives its scale as 1:40 000. What does that mean?', 'One unit on the chart is 40 000 of the same unit on the water', ['1 cm on the chart is 40 000 m on the water', '1 inch on the chart is 40 000 nautical miles', 'The chart covers 40 000 square kilometres'], 'A scale ratio has no units of its own: 1 cm is 40 000 cm (400 m), 1 ft is 40 000 ft. Your course slide gives it in feet.'),
        mc('Which of these charts is the largest scale, showing the most detail?', '1:20 000', ['1:80 000', '1:350 000', '1:1 000 000'], 'The smaller the number after the colon, the larger the scale: a small area drawn in detail. Use the largest-scale chart you have for harbours and close work.'),
        num('On a 1:40 000 chart, 1 cm on the chart is how many metres on the water?', 400, 'm', '1 cm × 40 000 = 40 000 cm = 400 m.', 0),
        tf('A small-scale chart covers a large area but shows less detail.', true, 'Small scale (a big number after the colon, like 1:500 000): lots of area, little detail. Large scale: small area, lots of detail.'),
        mc('What does the green tint on a chart show?', 'Drying areas that cover and uncover with the tide', ['Deep water, safe for any boat to cross at any tide', 'Parks, reserves and protected land along the shore', 'Designated anchorages and private mooring fields'], 'Green is the foreshore between the high and low water lines, which covers and uncovers. Buff is land, blue is shallow water, white is deeper water.'),
      ]),
      ...inLesson('position', [
        mc('What units are used to measure distance on a nautical chart?', 'Nautical miles', ['Kilometres', 'Statute miles', 'Fathoms'], 'Distance at sea is in nautical miles; fathoms (and feet or metres) are for depth.'),
        mc('Which scale do you use to measure distance on a Mercator chart?', 'The latitude scale at the side', ['The longitude scale at the top', 'The compass rose', 'The depth scale'], 'One minute of latitude is one nautical mile. The longitude scale shrinks as you go north, so never measure distance on it.'),
        num('How many nautical miles are in 1 degree of latitude?', 60, 'nm', '1 minute of latitude = 1 nm, so 1 degree = 60 nm.', 0),
        fill('Distance on a nautical chart is measured in _____.', ['nautical miles', 'nautical mile', 'nm', 'n miles', 'sea miles'], 'Nautical miles, measured on the latitude scale: 1 minute of latitude = 1 nm.', 'Type the unit'),
        mc('Your chartplotter shows your position on an electronic chart. What should you still do?', 'Cross-check it against what you can see, the depth and a paper chart', ['Zoom out as far as you can so you see every hazard at once', 'Trust it over the buoys, since buoys can drag off station', 'Turn off the depth sounder so the two don’t disagree'], 'A plotter is one source: check it against marks and landmarks, the sounder and a paper chart. Zoomed out, detail can disappear, and power or GNSS can fail.'),
      ]),
      ...inLesson('chart', [
        fill('On most Canadian coastal charts, chart datum is which level? (Name or abbreviation)', ['LLWLT', 'lower low water large tide', 'lower low water, large tide', 'lowest normal tide', 'LNT', 'lower low water'], 'The answer key: Lower Low Water, Large Tide (LLWLT). Older charts call it Lowest Normal Tide (LNT). The handout’s diagram says LAT, an international datum Canada doesn’t use for charts.', 'Type the datum'),
        { ...fill('Name one thing you’ll find in a chart’s title block.', ['scale', 'the scale', 'projection', 'the projection', 'units', 'units of measurement', 'units for depths', 'depth units', 'units of depth', 'units for depths, elevations and clearances', 'chart name', 'chart number', 'title', 'name', 'datum', 'chart datum', 'soundings in metres', 'soundings in feet'], 'The handout’s three: scale, projection, and the units for depths, elevations and clearances. The title block also gives the chart’s name, number and datum.', 'Type one item'), keywords: [['scale', '!no$|not$|never|without|dont|nobod|none$'], ['projection', '!no$|not$|never|without|dont|nobod|none$'], ['unit', '!no$|not$|never|without|dont|nobod|none$'], ['metre|meter|feet|fathom', 'depth|sounding|unit|height|elevation', '!no$|not$|never|without|dont|nobod|none$'], ['title', '!no$|not$|never|without|dont|nobod|none$'], ['name', 'chart|sheet', '!no$|not$|never|without|dont|nobod|none$'], ['number', 'chart|sheet|edition', '!no$|not$|never|without|dont|nobod|none$'], ['datum', '!no$|not$|never|without|dont|nobod|none$']] },
        multiFrom('What can you find in a chart’s title block? (Select all that apply.)', ['Scale', 'Projection', 'Units for depths, heights and clearances'], ['Today’s tide times', 'Buoy light rhythms', 'Magnetic variation for next year', 'The VHF working channel'], 'The handout’s three: scale, projection, and the units of measurement for depths, elevations and clearances.'),
      ]),
      ...inLesson('symbols', [
        mc('A sounding is shown as 4₁ on a metric chart. How deep is it?', '4.1 m below chart datum', ['41 m', '4 fathoms 1 foot', '4.1 m above chart datum'], 'On metric charts the small subscript figure is decimetres: 4₁ is 4.1 m below chart datum.', { type: 'symbol', sym: 'decimetres' }),
        {
          kind: 'match',
          prompt: 'Your course quiz: identify these chart symbols. Match each to what it shows.',
          pairs: [
            ['4₁ on a metric chart', 'A depth of 4.1 m at chart datum'],
            ['A cross with a dot in each corner, inside a dotted ring', 'Rock awash at chart datum'],
            ['A wavy magenta line', 'Submarine cable'],
          ],
          explain: 'The three symbols on the deck’s quiz slide: a metric sounding (the small figure is decimetres), a rock awash (without the corner dots it’s a dangerous underwater rock) and a submarine cable (never anchor on it).',
          key: 'deck7a:q1-symbols',
        },
        mc('What does this chart symbol show?', 'Rock which does not cover', ['Rock that covers and uncovers', 'Rock awash at chart datum', 'Drying height'], 'A small patch of land with a height in brackets is an islet: a rock that never covers. The figure is its height above high water (1.7 m). A rock that covers and uncovers is a star-shaped cross with an underlined drying height.', { type: 'symbol', sym: 'islet' }),
        mc('A number on a chart is underlined. What does that mean?', 'It’s a height above chart datum (a drying height)', ['It’s a depth shallower than most boats’ draft', 'It’s out of position, printed beside its spot', 'It’s in feet, even though the chart is metric'], 'Think of the underline as the waterline: the figure is how far something stands above chart datum, like a rock that covers and uncovers.'),
        mc('What do the letters “Cy” mean in the water area of a chart?', 'Clay bottom', ['Cyan-coloured buoy', 'Current, yearly', 'Cable'], 'Cy is clay. Canadian charts may also print it as Cl or cl.'),
        mc('How do you tell a flood current arrow from an ebb arrow?', 'The flood arrow has feathers', ['The ebb arrow is red', 'The flood arrow is dotted', 'They look the same'], 'Feathers mean flood; a plain arrow is the ebb. The figure beside it is the rate in knots.'),
      ]),
      ...inLesson('chart', [
        tf('Buoys are fixed to the shore; beacons float.', false, 'It’s the other way round: beacons (including daybeacons) are fixed to the bottom or shore; buoys float, moored in place.'),
      ]),
      ...inLesson('symbols', [
        mc('You shouldn’t anchor near this symbol. What is it?', 'Submarine cable', ['Overhead power cable', 'Ebb stream', 'Kelp bed'], 'A wavy line is a submarine cable. Your anchor could snag or damage it.', { type: 'symbol', sym: 'cable' }),
        { kind: 'match', prompt: 'Match each seabed abbreviation to its meaning.', pairs: [['S', 'Sand'], ['M', 'Mud'], ['R', 'Rock'], ['G', 'Gravel']], explain: 'Bottom letters are mostly obvious abbreviations: S sand, M mud, R rock, G gravel, Cy clay, Wd weed. Mixed bottoms combine them, like SM.' },
        mc('A figure on the chart is printed in brackets, like (2). What does that tell you?', 'It’s out of position: it refers to a spot right beside it', ['It’s a drying height: how far the rock stands above datum', 'It’s an estimated depth that hasn’t been surveyed', 'It’s the number of the nearest buoy or daybeacon'], 'When there isn’t room to print a figure over the point it describes, it goes beside it in brackets.'),
        mc('What does a magenta teardrop (flare) symbol mark on a chart?', 'A light', ['A wreck', 'A submarine cable', 'An anchorage'], 'A magenta flare marks a lit aid. The abbreviation beside it gives the colour and rhythm, such as Fl R 4s or Fl(3).'),
      ]),
      ...inLesson('position', [
        dividerQ,
        dividerQ,
        mc('At about 45° N, your dividers span 6′ on the longitude scale along the top of the chart. Roughly how far is that?', 'About 4.2 nautical miles', ['Exactly 6 nautical miles', 'About 8.5 nautical miles', 'About 6 kilometres'], 'A minute of longitude shrinks with latitude: at 45° N it is only about 0.7 nm (cos 45° ≈ 0.71), so 6′ of longitude is about 4.2 nm. That is why you always carry the dividers to the latitude scale, where 1′ = 1 nm.'),
        mc('You are measuring a long distance on a chart that covers several degrees of latitude. Where on the latitude scale do you read the dividers?', 'Level with the middle of the line you are measuring', ['At the bottom of the chart, where the scale starts', 'At the top of the chart, where the degree is printed', 'Anywhere: every minute on the scale is the same size'], 'On a Mercator chart the minutes of latitude grow towards the poles, so read the scale beside (level with) the stretch you are measuring.'),
      ]),
      ...inLesson('position', [
        mc('On a chart’s compass rose, what does the outer ring show?', 'Directions in degrees true', ['Directions in degrees magnetic', 'The deviation of your own compass', 'The usual wind directions for the area'], 'Outer ring true, inner ring magnetic. The two differ by the local variation, printed in the middle of the rose.', { type: 'compassrose', variation: -13 }),
        mc('The inner ring of a compass rose is turned a few degrees from the outer ring. What is that difference?', 'The magnetic variation for that area', ['Your compass’s deviation on that heading', 'The set of the tidal current', 'An error in the chart’s projection'], 'The inner ring is magnetic, the outer true; the difference is the variation, printed in the rose with its year and yearly change. Deviation is your own boat’s compass error and isn’t on the chart.'),
        mc('How do you carry a direction from the compass rose to your course line?', 'Walk parallel rules from the rose across the chart', ['Measure it on the latitude scale with dividers', 'Read it off the longitude scale at the top', 'Sight it with the hand-bearing compass'], 'Line the parallel rules up through the rose’s centre on the bearing, then walk them across to your position. Dividers and the latitude scale are for distance.'),
        mc('You have a GNSS latitude and longitude. How do you plot it on a paper chart?', 'Latitude on the side scale, longitude on the top or bottom; mark where they cross', ['Latitude on the top or bottom scale, longitude on the side; mark where they cross', 'Convert both to a bearing and distance from the nearest compass rose', 'Find the nearest sounding with the same figures and mark it there'], 'Latitude is read on the side (vertical) scales, longitude on the top and bottom. Where the two lines meet is your position.'),
      ]),
      ...inLesson('chart', [
        tf('Depths on a chart are measured from chart datum, so in tidal water there is usually more water than charted.', true, 'Chart datum is a low level the tide seldom falls below. Add the height of tide to the charted depth to get the actual depth.'),
      ]),
    ],
  },
}

/* ============ 14. Buoys ============ */

const buoyQ = (pool: BuoyKind[]) => (): Question => {
  const k = pick(pool)
  return mc(k.endsWith('-day') ? 'What is this aid to navigation?' : 'What is this buoy?', BUOYS[k].name, sample(pool.filter(x => x !== k), 3).map(x => BUOYS[x].name), `${BUOYS[k].desc}${BUOYS[k].pass ? ' ' + BUOYS[k].pass : ''}`, { type: 'buoy', buoy: k, num: k === 'port' ? pick([1, 3, 5, 7, 11]) : k === 'starboard' ? pick([2, 4, 6, 8, 12]) : undefined })
}

const sideQ = (): Question => {
  if (Math.random() < 0.3) return junctionQ()
  const k = pick(['port', 'starboard', 'port-day', 'starboard-day'] as const)
  const up = Math.random() < 0.6
  const keep = k.startsWith('starboard') === up ? 'starboard' : 'port'
  const what = k.endsWith('-day') ? 'daybeacon' : 'buoy'
  return mc(`You are heading ${up ? 'upstream (returning from sea)' : 'downstream (towards the sea)'}. Which side do you leave this ${what} on?`, `On your ${keep} side`, [`On your ${keep === 'port' ? 'starboard' : 'port'} side`, 'On either side'], up ? 'Upstream: red right returning. Green port-hand buoys on your left, red on your right.' : 'Downstream everything flips: red buoys on your left, green on your right.', { type: 'buoy', buoy: k, num: k === 'port' ? 5 : k === 'starboard' ? 6 : undefined })
}

/** A junction daybeacon: which side to leave it on, going upstream, to stay in the preferred channel. */
const junctionQ = (): Question => {
  const k = pick(['port-junction-day', 'starboard-junction-day'] as const)
  const keep = k === 'port-junction-day' ? 'port' : 'starboard'
  return mc(
    'Heading upstream, you reach this daybeacon where the channel divides. You want the preferred channel. Which side do you leave it on?',
    `On your ${keep} side`,
    [`On your ${keep === 'port' ? 'starboard' : 'port'} side`, 'On either side: both channels are equally good'],
    `${BUOYS[k].desc} ${BUOYS[k].pass}`,
    { type: 'buoy', buoy: k },
  )
}

/** Picture → what to do. Every aid in BUOYS has a course of action; distractors come from other aids in the same pool. */
const buoyActionQ = (pool: BuoyKind[]) => (): Question => {
  const k = pick(pool)
  const others = [...new Set(pool.filter(x => x !== k).map(x => BUOYS[x].pass))].filter(p => p !== BUOYS[k].pass)
  return mc(`What should you do when you see this ${k.endsWith('-day') ? 'daybeacon' : 'buoy'}?`, BUOYS[k].pass, sample(others, 3), `It’s a ${BUOYS[k].name.toLowerCase()}. ${BUOYS[k].desc}`, { type: 'buoy', buoy: k })
}

/** Watch a cardinal buoy's light and say which cardinal it is: the lamp blinks it, the period bar comes with the answer (#383). */
const lampCardinalQ = (): Question => {
  const k = pick(CARDINAL)
  const char = primaryCharacter(LIGHT[k]!.label)
  return {
    ...mc('Watch the light on this lit cardinal buoy. Which cardinal is it? (Tap at the start of each cycle to time the period. With animation off, the period bar is shown instead.)', BUOYS[k].name, sample(CARDINAL.filter(x => x !== k), 3).map(x => BUOYS[x].name), `Its light is ${LIGHT[k]!.label}. ${BUOYS[k].desc}`, { type: 'lightchar', char, watch: true }),
    key: 'light-cardinal-watch',
  }
}

/** One light question per lesson, so a missed question links to the lesson that teaches that buoy. */
const lightQ = (pool: BuoyKind[], picture: boolean) => (): Question => {
  const k = pick(pool)
  const label = (b: BuoyKind) => LIGHT[b]!.label
  return mc(`Which light would you expect on a lit ${BUOYS[k].name.toLowerCase()}?`, label(k), sample(pool.filter(x => x !== k), 3).map(label), BUOYS[k].desc, picture ? { type: 'buoy', buoy: k } : undefined)
}

/** Section VII Part C slide 21: identify each aid, then say what it means and the course of action. One blank each. */
export const DECK7C_Q21: { key: string; buoy: BuoyKind; prompt: string; name: string[]; action: string[]; explain: string }[] = [
  {
    key: 'deck7c:q21-diving',
    buoy: 'diving',
    prompt: 'Identify this white buoy flying a flag, then say what it means or what you should do.',
    name: ['diving buoy', 'diver buoy', 'dive buoy', 'divers buoy', 'diver down buoy', 'diver-down buoy', 'dive flag buoy', 'diver flag buoy', 'diving flag buoy', 'diver down flag', 'diver-down flag', 'diving flag', 'dive flag', 'scuba buoy'],
    action: ['divers below', 'divers down', 'diver down', 'diver below', 'divers in the water', 'diver in the water', 'divers nearby', 'divers in the area', 'diving in progress', 'keep clear', 'keep well clear', 'stay clear', 'stay well clear', 'keep away', 'stay away', 'avoid', 'avoid it', 'avoid the area', 'give it a wide berth', 'wide berth', 'slow down', 'go slow', 'slow down and keep clear', 'keep clear and slow down', 'slow down and keep well clear', 'slow down and stay clear', 'watch for divers', 'look out for divers', 'look for bubbles', 'watch for bubbles'],
    explain: 'A diving buoy: white, flying the red diver-down flag with a white diagonal stripe (the flag in common use in North America). Divers are below, so slow down, keep well clear and watch for bubbles and divers surfacing.',
  },
  {
    key: 'deck7c:q21-mooring',
    buoy: 'mooring',
    prompt: 'Identify this white buoy with an orange top, then say what it means or what you may do.',
    name: ['mooring buoy', 'mooring ball', 'mooring', 'mooring can', 'mooring float', 'mooring buoys'],
    action: ['tie up to it', 'you can tie up to it', 'tie up', 'tie to it', 'tie your boat to it', 'secure to it', 'secure your boat to it', 'secure the boat to it', 'moor to it', 'you can moor to it', 'moor', 'pick it up', 'pick up the mooring', 'for mooring', 'for mooring boats', 'for mooring vessels', 'for tying up', 'for securing vessels', 'for securing boats', 'boats can tie up to it', 'not a navigation mark', 'not a channel mark', 'for large vessels', 'large vessels moor to it'],
    explain: 'A mooring buoy: white with the top third orange. Boats may secure (tie up) to it; your slides add that they are usually large and meant for large vessels. It isn’t a navigation mark.',
  },
  {
    key: 'deck7c:q21-hazard',
    buoy: 'hazard',
    prompt: 'Identify this white buoy with an orange diamond, then say what it means or what you should do.',
    name: ['hazard buoy', 'hazard', 'hazard marker', 'hazard marker buoy', 'hazard mark', 'danger buoy', 'white hazard buoy'],
    action: ['keep clear', 'keep well clear', 'stay clear', 'stay away', 'keep away', 'avoid', 'avoid it', 'avoid the hazard', 'keep clear of the hazard', 'stay clear of the hazard', 'marks a hazard', 'marks hazards', 'marks random hazards', 'random hazard', 'random hazards', 'hazard nearby', 'danger', 'danger nearby', 'rocks', 'shoal', 'shoals', 'rocks or shoal', 'rocks or shoals', 'shoal or rocks', 'rocks and shoals', 'hazard such as rocks', 'hazard such as rocks or shoal', 'hazard such as rocks or a shoal', 'underwater hazard', 'give it a wide berth', 'wide berth', 'read the symbol', 'check the symbol', 'read the symbol in the diamond'],
    explain: 'A hazard buoy: white with an orange diamond between two orange bands. It marks a random hazard such as rocks or a shoal, shown inside the diamond: keep clear of it.',
  },
  {
    key: 'deck7c:q21-isolated',
    buoy: 'isolated',
    prompt: 'Identify this black buoy with a red band and two black balls on top, then say what it means or what you should do.',
    name: ['isolated danger buoy', 'isolated danger', 'isolated danger mark', 'isolated danger marker', 'isolated hazard buoy', 'isolated danger beacon'],
    action: ['danger beneath it', 'danger underneath', 'danger underneath it', 'danger under it', 'danger below', 'danger below it', 'isolated danger underneath', 'danger underneath the buoy', 'small danger', 'small danger underneath', 'navigable water all round', 'navigable water all around', 'safe water all round', 'safe water all around', 'pass on either side', 'pass either side', 'either side', 'can be passed on either side', 'give it a wide berth', 'give it a good berth', 'wide berth', 'keep clear', 'stay clear', 'keep well clear', 'avoid', 'avoid it', 'check the chart', 'check the chart and give it a wide berth', 'give it a wide berth and check the chart'],
    explain: 'An isolated danger buoy: black with a red band, two black balls on top and, if lit, a white Fl(2) light. It sits on or above a small danger with navigable water all round, so you may pass either side, upstream or down: check the chart and give it a good berth.',
  },
]

/** The handout's practice-exam question D4: trace the preferred channel, returning from sea, past a bifurcation buoy. */
const channelQ = (): Question => {
  const bif = pick(['RGR', 'GRG'] as const)
  const routes = shuffle<ChannelRoute>(['left', 'right', 'outside'])
  const preferred: ChannelRoute = bif === 'RGR' ? 'left' : 'right'
  const letter = (r: ChannelRoute) => `Route ${String.fromCharCode(65 + routes.indexOf(r))}`
  const other: ChannelRoute = preferred === 'left' ? 'right' : 'left'
  return mc(
    'Returning from sea, which route follows the PREFERRED channel?',
    letter(preferred),
    [letter(other), letter('outside')],
    `The bifurcation buoy is ${bif === 'RGR' ? 'red on top (RGR), so treat it as a starboard hand buoy: keep it on your starboard side and pass west of it, up the left-hand channel' : 'green on top (GRG), so treat it as a port hand buoy: keep it on your port side and pass east of it, up the right-hand channel'}. On the way in, keep the fairway buoy (RW) to port and the marks red right returning. ${letter(other)} takes the secondary channel; ${letter('outside')} passes the wrong side of the fairway buoy and the green daybeacon.`,
    { type: 'channel', channel: { bif, routes, answer: preferred } },
  )
}

const STEER_OPTS = { left: 'Steer left', right: 'Steer right', hold: 'Hold your course' } as const

/** Helm's-eye view of a range at a random offset: which way do you steer? The answer comes from the geometry (range.ts). */
const rangeQ = (): Question => {
  const offset = pick([0, -10, 10, -25, 25, -50, 50])
  const night = coin()
  const v = rangeView(offset)
  const why =
    v.steer === 'hold'
      ? 'The rear mark is directly above the front one, so you are on the leading line: hold your course.'
      : `The rear (higher) ${night ? 'light' : 'board'} appears to the ${v.gap < 0 ? 'left' : 'right'} of the front one. The rear always looks displaced towards your own side of the line, so you are ${v.gap < 0 ? 'left' : 'right'} of the range: steer ${v.steer}, towards the front mark, until the rear sits directly above it.`
  return { ...mc(`You are heading in towards this range${night ? ' at night' : ''}. Which way do you steer?`, STEER_OPTS[v.steer], Object.values(STEER_OPTS).filter(o => o !== STEER_OPTS[v.steer]), why, { type: 'range', offset, night }), key: 'range-steer' }
}

/** Plan view: the boat is off (or on) the leading line on the chart. Which way back? */
const rangeChartQ = (): Question => {
  const offset = pick([0, -20, 20, -40, 40])
  const v = rangeView(offset)
  const why =
    v.steer === 'hold'
      ? 'The boat is on the magenta leading line, so the two range marks are lined up: hold your course.'
      : `The boat is ${v.side} of the leading line, so steer ${v.steer} to get back onto it. From the helm you would see the rear mark displaced ${v.side} of the front one. Steer towards the front mark until they line up.`
  return { ...mc('On the chart, where is the boat, and what should it do?', offset === 0 ? 'On the range: hold your course' : `${v.side === 'left' ? 'Left' : 'Right'} of the range: steer ${v.steer}`, offset === 0 ? ['Left of the range: steer right', 'Right of the range: steer left'] : [`${v.side === 'left' ? 'Left' : 'Right'} of the range: steer ${v.steer === 'left' ? 'right' : 'left'}`, 'On the range: hold your course'], why, { type: 'channel', channel: { bif: 'GRG', routes: [], range: { offset }, symbols: 'chart' } }), key: 'range-chart' }
}

export const buoys: Section = {
  ...meta('buoys'),
  lessons: [
    {
      id: 'lateral',
      title: 'The lateral system',
      body: (
        <>
          <p>
            Lateral buoys mark the sides of a channel. In North America, <strong>green is port</strong> and <strong>red is starboard</strong> when you’re going <strong>upstream</strong>: “red, right, returning”.
          </p>
          <Callout tone="exam" title="What counts as upstream?">
            <p>Coming in from seaward, heading towards the headwaters of a river, going into a harbour, travelling with the flood tide, or going clockwise around a continent or atoll.</p>
          </Callout>
          <BuoyGallery kinds={LATERAL} />
          <Legend
            items={[
              ['Shapes', 'Unlit starboard hand buoys have a pointed (conical) top; unlit port hand buoys have a flat top. Lit lateral buoys are pillar or spar shapes, so go by colour, number and light.'],
              ['Numbers', 'Port buoys are odd, starboard buoys are even, increasing as you go upstream.'],
              ['Bifurcation', 'Where a channel splits, you may pass on either side going upstream. The colour of the top band tells you how to treat it to stay in the main (preferred) channel.'],
              ['Daybeacons', 'Fixed signs on posts or structures, passed like the matching buoy. A port hand daybeacon is a square: white with a green border and a black square centre. A starboard hand daybeacon is a triangle: white with a red border and a red triangle centre. A junction daybeacon (older name: bifurcation daybeacon) is a white diamond with a red border, where the channel divides: a green square centre means treat it as green and keep it to port for the preferred channel (to the right); a red triangle centre means treat it as red and keep it to starboard (preferred channel to the left).'],
            ]}
          />
          <ExamVsToday
            topic="Junction daybeacons"
            rows={[
              {
                fact: 'The name',
                exam: 'The handout calls the port one a bifurcation daybeacon. Both names are accepted here.',
                today: <>Transport Canada’s current standard (TP 14541) calls the diamond-shaped marks <strong>junction daybeacons</strong>.</>,
              },
              {
                fact: 'The centre of a port hand daybeacon',
                exam: 'Your Section VII slides say “green or black”.',
                today: 'The current standard is black, so that is what this app shows, though you may still meet older boards with a green centre.',
              },
            ]}
          />
        </>
      ),
    },
    {
      id: 'cardinal',
      title: 'Cardinal buoys',
      body: (
        <>
          <p>Cardinal buoys are yellow and black, with white lights if lit. They’re placed north, east, south or west of a danger, and the <strong>safe water is on the named side</strong>: pass north of a north cardinal.</p>
          <CardinalExplorer />
          <Callout tone="note" title="Topmark trick">
            <p>The two cones point to where the black bands are. Both up: black on top (north). Both down: black on the bottom (south). Points apart: black top and bottom (east). Points together: black in the middle (west).</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'special',
      title: 'Special buoys',
      body: (
        <>
          <p>Special buoys don’t mark a channel. They tell you about an area. Their shape has no meaning, they carry letters rather than numbers, and if lit they all show a yellow light (Fl 4s). The white buoys with an orange symbol (information, control, hazard, keep out) carry it between two orange bands.</p>
          <p>
            Two more you may meet: a <strong>diving buoy</strong>, a white buoy flying the red diver-down flag with its white diagonal stripe, means divers are below, so slow down and keep well clear; and a yellow <strong>scientific (ODAS) buoy</strong> collects weather and wave data (Lake Simcoe has one mid-lake), so keep clear and never moor to it. For every buoy, know what it means and what to do: tap one below to see both.
          </p>
          <ExamVsToday
            topic="Special buoys"
            exam="The handout puts every buoy on this page under “special buoys”."
            today="In the Canadian Aids to Navigation System the white ones with orange symbols (information, control, hazard, keep out) are grouped separately as information and regulatory buoys, often laid privately. The meanings are the same either way."
          />
          <BuoyGallery kinds={SPECIAL} />
        </>
      ),
    },
    {
      id: 'ranges',
      title: 'Ranges and leading lights',
      body: (
        <>
          <p>
            A <strong>range</strong> is two fixed marks, one behind the other, set up so that when you line them up you are on a safe track, usually into a harbour or along a dredged channel. The <strong>rear mark is higher and farther away</strong> than the front one. By day they are boards (often red or orange with a vertical stripe); at night they are lights, called <strong>leading lights</strong>, range lights or lights in line. Keep the rear one directly above the front one and you are on the line.
          </p>
          <RangeExplorer />
          <Callout tone="exam" title="Off the range: which way?">
            <p>The rear mark appears displaced towards <strong>your</strong> side of the line. If it looks left of the front mark, you are left of the line: steer right, towards the front mark, until the rear sits directly above it again. Rear to the right: you are right of the line, so steer left.</p>
          </Callout>
          <Callout tone="note" title="Only as far as the chart says">
            <p>A range is safe only for the stretch shown on the chart, drawn as a solid magenta leading line; where it turns dashed, or at a buoy or turning mark, you leave it. Follow it too far and it can lead you aground. Check the chart for where to turn off, and for the bearing of the line.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('lateral', [
        ...Array.from({ length: 4 }, () => buoyQ(LATERAL)),
      ]),
      ...inLesson('cardinal', [
        ...Array.from({ length: 2 }, () => buoyQ(CARDINAL)),
      ]),
      ...inLesson('ranges', [
        ...Array.from({ length: 3 }, () => rangeQ),
        ...Array.from({ length: 2 }, () => rangeChartQ),
        mc('What is a range (two leading marks) for?', 'Lining them up keeps you on a safe track into a harbour or channel', ['They mark the two ends of a measured mile, used for checking your boat’s speed over the ground', 'They show the edges of a channel: keep between them', 'They mark a restricted area that you must stay out of while under sail'], 'A range is two fixed marks, the rear higher and farther away. Keep the rear directly above the front and you are on the leading line, the safe track shown on the chart.'),
        mc('Of the two marks in a range, which one is higher?', 'The rear (farther) one', ['The front (nearer) one', 'They are always the same height', 'Whichever is lit'], 'The rear mark stands higher and farther back, so you can see it above the front one when they are lined up.'),
        fill('Approaching a range, you see the rear board to the LEFT of the front board. Which way do you steer: left or right?', ['right', 'steer right', 'to the right', 'starboard', 'to starboard', 'turn right', 'go right'], 'Right. The rear mark appears on your own side of the line, so with the rear to the left you are left of the line. Steer right, towards the front mark, until the rear sits directly above it.', 'Left or right'),
        tf('A range is safe to follow all the way to the shore marks.', false, 'Only for the stretch shown on the chart (the solid leading line). Check where to turn off; past that point the line can lead you into danger.'),
        fill('At night, the two lights of a range are called _____ lights.', ['leading', 'range', 'leading lights', 'range lights', 'lights in line', 'in line'], 'Leading lights, also called range lights or lights in line. Keep one directly above the other.', 'Type the word'),
      ]),
      ...inLesson('special', [
        ...Array.from({ length: 3 }, () => buoyQ(SPECIAL)),
        ...Array.from({ length: 2 }, () => buoyActionQ(SPECIAL)),
        ...DECK7C_Q21.map(q => list(q.prompt, [q.name, q.action], q.explain, { noun: 'answer', key: q.key, visual: { type: 'buoy', buoy: q.buoy } })),
      ]),
      ...inLesson('lateral', [buoyActionQ(LATERAL)]),
      ...inLesson('lateral', [
        ...Array.from({ length: 3 }, () => sideQ),
      ]),
      ...inLesson('cardinal', [
        lightQ(CARDINAL, true),
        lampCardinalQ,
      ]),
      ...inLesson('lateral', [
        lightQ(['port', 'starboard', 'port-bif', 'starboard-bif', 'fairway', 'isolated'], false),
        ...Array.from({ length: 2 }, () => channelQ),
        mc('What shape and colour is a starboard hand daybeacon?', 'A triangle: white with a red border and a red triangle centre', ['A square: white with a green border and a black square centre', 'A diamond: white with a red border and a green square centre', 'A triangle: white with a green border and a black triangle centre'], 'Starboard hand daybeacons are triangles (red border, red centre), like the pointed top of a red nun. Port hand daybeacons are squares (green border, black centre), like a flat-topped can.'),
        fill('Complete the memory aid for the lateral system: “Red, right, _____.”', ['returning', 'return'], 'Red, right, returning: going upstream (returning from sea), keep red starboard hand marks on your right.'),
        fill('Port hand buoys carry _____ numbers (odd or even).', ['odd'], 'Port (green) buoys and daybeacons carry odd numbers; starboard (red) ones even. The numbers increase going upstream.'),
      ]),
      ...inLesson('lateral', [
        mc('In the Canadian lateral system, what does “upstream” mean?', 'From seaward, towards the headwaters of a river, into a harbour, or with the flood tide', ['Towards the sea, away from the headwaters of a river, out of a harbour, or with the ebb tide', 'Against the current, into the wind, or northbound on any river or lake', 'Away from the sea, against the flood tide, or anticlockwise round a continent'], 'The handout’s answer: from seaward, towards the headwaters of a river, into a harbour, with the flood tide, or clockwise around a continent or atoll.'),
        fill('In North America the colour _____ is associated with port-hand aids.', ['green'], 'Green is port hand in North America (IALA Region B), so keep green buoys on your left going upstream.'),
        fill('In North America the colour _____ is associated with starboard-hand aids.', ['red'], 'Red is starboard hand in North America: “red, right, returning”.'),
        mc('How do the shapes of unlit starboard and port hand buoys differ?', 'Starboard hand buoys have pointed (conical) tops; port hand buoys have flat tops', ['Starboard hand buoys have flat tops; port hand buoys have pointed (conical) tops', 'Both have flat tops; only the colour and the numbers tell them apart', 'Port hand buoys are tall spars; starboard hand buoys are short, round cans'], 'The handout’s answer: starboard hand buoys (nuns) have pointed tops, port hand buoys (cans) have flat tops.'),
      ]),
      ...inLesson('special', [
        fill('What colour is a cautionary buoy?', ['yellow'], 'Cautionary buoys are yellow, with a yellow light if lit. They mark things like firing ranges, pipelines, race courses and seaplane bases.'),
      ]),
      ...inLesson('cardinal', [
        mc('What is the topmark on an east cardinal buoy?', 'Two black cones pointing away from each other', ['Two black cones, both pointing upwards, one above the other', 'Two black cones pointing towards each other, tip to tip', 'Two black spheres, one above the other, as on an isolated danger buoy'], 'East: points apart, like an egg. The cones point to the black bands, which are at the top and bottom.'),
      ]),
      ...inLesson('lateral', [
        mc('Describe an isolated danger buoy.', 'Black with one red horizontal band and two black sphere topmarks', ['Red and white vertical stripes with a single red sphere topmark and a red light', 'Yellow and black bands with two black cone topmarks, one above the other', 'Red with one green horizontal band and a red cone topmark pointing upwards'], 'Black with a red band and two black balls; if lit, white Fl(2). It sits on a small danger with navigable water all round.'),
      ]),
      ...inLesson('cardinal', [
        fill('Cardinal buoys are placed so that the safest, deepest water is where?', ['on the named side', 'the named side', 'named side', 'on the named side of the buoy', 'the named side of the buoy', 'on the side it is named for', 'the side it is named after', 'the side named', 'on the side named', 'side it is named for', 'in the direction it is named', 'in the named direction'], 'The handout’s answer: to the named side of the buoy. A north cardinal has safe water to its north, an east cardinal to its east, and so on.'),
      ]),
      ...inLesson('lateral', [
        fill('What colour and shape is in the middle of a port bifurcation (junction) daybeacon’s diamond?', ['green square', 'a green square', 'square green', 'green squares'], 'The handout’s answer is a green square, the port-hand shape and colour, because you treat it as a port mark for the main channel. Transport Canada now calls it a junction daybeacon.'),
        fill('A white diamond with a red border, on a post where the channel divides: what is this daybeacon called?', ['junction daybeacon', 'junction day beacon', 'junction', 'junction beacon', 'bifurcation daybeacon', 'bifurcation day beacon', 'bifurcation beacon', 'bifurcation', 'port junction daybeacon', 'starboard junction daybeacon', 'port bifurcation daybeacon', 'starboard bifurcation daybeacon'], 'A junction daybeacon (TP 14541’s name; the handout says bifurcation daybeacon). A green square centre: keep it to port for the preferred channel. A red triangle centre: keep it to starboard.', 'Name the daybeacon'),
        mc('What is in the centre of the junction daybeacon you keep on your STARBOARD side, going upstream, to stay in the preferred channel?', 'A red triangle', ['A green square', 'A black square', 'A red and white vertical stripe'], 'Red triangle: treat it like a red starboard hand mark, so keep it to starboard and the preferred channel lies to the left. A green square centre is the other way round.'),
      ]),
      ...inLesson('cardinal', [
        { kind: 'match', prompt: 'Match each cardinal buoy to its topmark.', pairs: [['North', 'Both cones point up'], ['South', 'Both cones point down'], ['East', 'Cones point apart'], ['West', 'Cones point together']], explain: 'The cones point to where the black is: up (north, black on top), down (south, black below), apart (east, black top and bottom), together (west, black band in the middle).' },
      ]),
      ...inLesson('special', [
        { kind: 'match', prompt: 'Match each white buoy to its orange symbol.', pairs: [['Information', 'Square'], ['Control', 'Circle'], ['Hazard', 'Diamond'], ['Keep out', 'Diamond with a cross']], explain: 'Square for information, circle for a control such as a speed limit, diamond for a hazard, and a diamond with a cross for keep out.' },
      ]),
      ...inLesson('lateral', [
        tf('Port hand buoys carry odd numbers.', true, 'Port (green) buoys are odd, starboard (red) buoys even, and the numbers increase going upstream.'),
        tf('A fairway buoy marks a danger with safe water all around it.', false, 'That’s an isolated danger buoy. A fairway buoy (red and white vertical stripes) marks safe water; keep it to port in either direction.'),
        mc('A fairway buoy may be passed on either side, but which side should you keep it on?', 'To port (on your left), whichever direction you’re going', ['To starboard (on your right) when going upstream, whichever way you turn', 'It doesn’t matter at all, since a fairway buoy has no preferred side', 'To port going upstream, to starboard going downstream, as with a lateral buoy'], 'The handout shows it can be passed on either side; the Canadian Aids to Navigation System adds that you should keep it to port, which keeps you on the starboard side of the channel.'),
        mc('Returning from sea, you reach a starboard bifurcation buoy (red with a green band). How do you treat it to stay in the main channel?', 'Keep it on your starboard side, like a red starboard hand buoy', ['Keep it on your port side, like a green port hand buoy, and follow the left-hand channel', 'Pass it on either side; both channels are equally good', 'Pass close on whichever side has the deeper charted soundings marked beside it'], 'The top colour tells you how to treat it for the preferred channel. Red on top: treat it as a starboard hand buoy. You can pass the other side to take the secondary channel.'),
      ]),
      ...inLesson('cardinal', [
        fill('What colour are the lights on cardinal buoys?', ['white'], 'Cardinal buoys show white lights. Special (yellow) buoys show yellow lights; lateral buoys show red or green.'),
      ]),
      ...inLesson('special', [
        mc('What colour light does a special buoy show, if it’s lit?', 'Yellow', ['White', 'Red', 'Blue'], 'The handout’s special buoys page: yellow lights and flash characters, if equipped (typically Fl Y 4s).'),
      ]),
    ],
  },
}

extend({ crew, seamanship, charts, buoys })
