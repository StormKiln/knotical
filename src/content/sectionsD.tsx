import type { Section } from './types'
import { Callout, Legend, Recall, Steps } from '../components/ui'
import { BuoyGallery, CardinalExplorer, SymbolGallery } from '../components/widgets/Navigation'
import { fill, inLesson, mc, multiFrom, num, tf } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from './buoys'
import type { BuoyKind, ChartSym } from '../visuals/spec'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'
import { LIGHT } from '../visuals/Buoy'

/* ============ 11. Skipper & crew ============ */

export const crew: Section = {
  id: 'crew',
  title: 'Skipper, crew and commands',
  short: 'Skipper & crew',
  summary: 'Who is responsible for what, the crew briefing, and the standard commands and responses.',
  standard: 'Ashore knowledge, Section VI (item 26) and afloat items 3, 16',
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
            The crew’s job is simpler: <strong>obey the skipper</strong> and <strong>assist the skipper</strong>. If you see something the skipper hasn’t, say so clearly, but there’s one decision-maker on a boat.
          </p>
          <Callout tone="note" title="Duty to help">
            <p>Under the Canada Shipping Act, 2001, you must help anyone in danger at sea as far as you can without seriously endangering your own boat and crew. If you’re involved in or see a collision, stop, help, and exchange details.</p>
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
          <Steps
            items={['Get the weather and decide if the trip suits this boat and crew.', 'Check the boat: safety gear, bilge, engine, rigging, fuel.', 'Brief the crew: PFDs, where the safety gear is, how to use the radio, crew-overboard drill, heads, hand holds, “one hand for you, one for the boat”.', 'Assign jobs: helm, sheets, lines and fenders, lookout.', 'Confirm the boat and everyone aboard are fit for what you’ve planned.']}
          />
        </>
      ),
    },
    {
      id: 'commands',
      title: 'Commands and responses',
      body: (
        <>
          <p>Clear, standard words mean nobody has to guess. The skipper calls, the crew answers when ready, and the alert tells everyone it’s happening now.</p>
          <div className="cmd-table" role="table" aria-label="Commands, responses and alerts">
            <div className="cmd-row head" role="row">
              <span role="columnheader">Command</span>
              <span role="columnheader">Response</span>
              <span role="columnheader">Alert</span>
            </div>
            {[
              ['“Ready about”', '“Ready”', '“Helm’s a-lee”'],
              ['“Ready to gybe”', '“Ready”', '“Gybe-ho”'],
              ['“Head up”', '', ''],
              ['“Bear away”', '', ''],
              ['“Ease sheets”', '', ''],
              ['“Harden sheets”', '', ''],
            ].map(r => (
              <div className="cmd-row" role="row" key={r[0]}>
                {r.map((c, i) => (
                  <span role="cell" key={i}>
                    {c}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <Legend
            items={[
              ['Ease', 'Let a sheet out.'],
              ['Harden', 'Pull a sheet in.'],
              ['Helm’s a-lee', 'The tiller is being pushed to leeward and the boat is turning into the wind now.'],
              ['Gybe-ho', 'The stern is crossing the wind and the boom is coming across. Heads down.'],
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('duties', [
        mc('What is the main responsibility of the skipper?', 'Safety of the crew and the boat', ['Getting to the destination on time', 'Steering at all times', 'Keeping the boat clean'], 'The handout’s sample exam answer: the skipper’s main responsibility is the safety of the crew and the boat. Everything else flows from it.'),
        multiFrom('Which are the skipper’s responsibilities? (Select all that apply.)', ['Briefing the crew on safety gear before getting underway', 'Assigning duties', 'Instructing crew in safe use of equipment', 'Helping a vessel in distress', 'Showing respect for other boaters and their property'], ['Doing every job personally', 'Keeping the safety gear location secret', 'Racing every boat nearby'], 'The standard lists safety of crew and boat, the safety briefing before getting underway, assigning duties, instruction in safe use of equipment, obligations to an accident or vessel in distress, and respect for other boaters and their property.'),
        multiFrom('What are the crew’s responsibilities? (Select all that apply.)', ['Obey the skipper', 'Assist the skipper'], ['Overrule the skipper', 'Choose the destination', 'Ignore orders they disagree with'], 'The standard gives the crew exactly two responsibilities: obey the skipper and assist the skipper.'),
      ]),
      ...inLesson('commands', [
        { kind: 'order', prompt: 'Put the tacking calls in order.', items: ['“Ready about”', '“Ready”', '“Helm’s a-lee”'], explain: 'The skipper commands “Ready about”, the crew answers “Ready” when prepared, and the helm calls “Helm’s a-lee” as the tiller goes over.' },
        { kind: 'order', prompt: 'Put the gybing calls in order.', items: ['“Ready to gybe”', '“Ready”', '“Gybe-ho”'], explain: 'Command “Ready to gybe”, response “Ready”, then the alert “Gybe-ho” as the stern crosses the wind and the boom comes across.' },
        mc('What is the alert called when the helm is put over for a tack?', '“Helm’s a-lee”', ['“Gybe-ho”', '“Ready about”', '“Lee-ho-ho”'], '“Helm’s a-lee” is the alert that the tiller has been pushed to leeward and the boat is turning into the wind now.'),
        mc('What does “harden sheets” mean?', 'Pull the sheets in', ['Let the sheets out', 'Tie off the sheets', 'Coil the sheets'], 'Harden means pull in; ease means let out.'),
        mc('What does “ease sheets” mean?', 'Let the sheets out', ['Pull the sheets in', 'Cleat the sheets', 'Change sheets'], 'Ease means let the sheet out; harden means pull it in.'),
        fill('What does the crew reply to “Ready about” when prepared?', ['ready'], 'The response to both “Ready about” and “Ready to gybe” is simply “Ready”, given only when the crew is actually set.'),
        fill('What does the crew reply to “Ready to gybe” when prepared?', ['ready'], 'Same as for a tack: the crew answers “Ready” once they are in position, then the helm alerts “Gybe-ho”.'),
      ]),
      ...inLesson('duties', [
        tf('You must help someone in danger at sea as far as you can without seriously endangering your own boat.', true, 'Under the Canada Shipping Act, 2001 you must render assistance to anyone in danger, as long as doing so doesn’t put your own boat and crew in serious danger.'),
      ]),
      ...inLesson('briefing', [
        mc('When should the skipper brief the crew on the location and use of safety gear?', 'Before getting underway', ['Once you’re out of the harbour', 'Only if there’s an emergency', 'At the end of the day'], 'The standard says the briefing on lifesaving and safety equipment happens prior to getting underway, while there is time to show everyone.'),
      ]),
      ...inLesson('commands', [
        { kind: 'match', prompt: 'Match each command to what the helm or crew does.', pairs: [['“Head up”', 'Turn towards the wind'], ['“Bear away”', 'Turn away from the wind'], ['“Ease sheets”', 'Let the sheets out'], ['“Harden sheets”', 'Pull the sheets in']], explain: 'These four commands have no spoken response in the standard’s table; the crew simply does them.' },
        mc('What is the “Gybe-ho” alert warning everyone about?', 'The stern is crossing the wind and the boom is about to swing across', ['The bow is passing through the wind', 'A crew member has fallen overboard', 'The anchor is about to be dropped'], 'In a gybe the stern passes through the wind and the boom can come across hard, so “Gybe-ho” means heads down, now.'),
      ]),
      ...inLesson('briefing', [
        { kind: 'order', prompt: 'Put the skipper’s preparation of the vessel and crew in order (afloat item 3).', items: ['Obtain and interpret the weather forecast', 'Complete a crew briefing', 'Confirm the vessel and crew are fit for the planned activities'], explain: 'Afloat item 3: get and apply a weather forecast, brief the crew, then confirm the boat and everyone aboard are fit for the plan.' },
        multiFrom('What belongs in a crew briefing before leaving the dock? (Select all that apply.)', ['Where the PFDs and safety gear are and how to use them', 'The crew-overboard drill', 'How to use the VHF radio', 'Who does which job'], ['The skipper’s home address', 'Which crew member pays for fuel', 'How to override the skipper’s decisions'], 'A briefing covers safety gear and how to use it, emergency drills including crew overboard, the radio, and assigned jobs.'),
      ]),
      ...inLesson('duties', [
        mc('Which of these shows respect for other boaters?', 'Slowing down to cut your wake near docks and small boats', ['Anchoring as close as possible to another boat', 'Playing loud music in a quiet anchorage', 'Tying up to someone else’s mooring without asking'], 'Respecting others means watching your wake, keeping noise down, giving anchored boats room, and leaving moorings and docks as you found them.'),
        tf('If you are involved in a collision, you should stop, offer help and exchange details.', true, 'Part of the skipper’s obligations on an accident: stop, help as far as you safely can, and give your name and your boat’s details.'),
        mc('The handout’s Sailing for Life chart says Basic Cruising prepares you to act as skipper or crew of what?', 'A 6–10 m boat, in familiar waters, by day, in winds under 15 knots', ['Any boat, anywhere, in any weather', 'A 10–15 m boat within 100 miles of shore, day and night', 'A dinghy in sheltered water only'], 'Basic Cruising: skipper or crew of a 6–10 m keelboat in familiar waters by day in under 15 knots. Intermediate and Advanced Cruising go further.'),
        mc('Who makes the final decisions aboard?', 'The skipper', ['Whoever is steering', 'The most experienced crew member', 'A vote of everyone aboard'], 'There’s one decision-maker on a boat. Crew should speak up clearly about anything the skipper may have missed, then obey and assist.'),
      ]),
    ],
  },
}

/* ============ 12. Seamanship ============ */

const EMERGENCIES: [string, string, string][] = [
  ['The boat runs aground', 'Determine whether the crew and boat are in danger', 'Check for leaks, then try to get off: reverse off the way you came, heel the boat, lighten it, or kedge off.'],
  ['The propeller is fouled', 'Stop the engine', 'Sail if you can. Only try to clear it when it’s safe to do so, with the engine off; don’t send anyone into cold or rough water.'],
  ['A shroud breaks', 'Tack', 'Tacking puts the broken side to leeward and takes the load off it. Then rig a halyard as a temporary shroud and reduce sail.'],
  ['The forestay breaks', 'Turn downwind', 'Bearing away puts the load on the backstay. Use the jib halyard as a temporary forestay.'],
  ['The anchor drags', 'Increase scope', 'If it still drags, re-set or re-anchor, start the engine, and consider a second anchor.'],
  ['The boat catches fire', 'Sound an alarm and ensure crew safety', 'Shut off fuel, fight the fire at its base, call Mayday if it isn’t out quickly.'],
  ['The boat capsizes', 'Confirm the presence and safety of the crew', 'Stay with the boat and signal for help.'],
  ['The boat springs a leak', 'Bail or pump to find the extent and source', 'Then plug it (soft wooden plugs, rags, closing seacocks) and call for help if you can’t keep up.'],
  ['The steering fails', 'Devise other ways to control the boat', 'Fit the emergency tiller, balance the sails, or heave to. Anchor if you’re drifting into danger.'],
  ['The boat grounds at anchor', 'Consult the chart and tide table', 'Work out whether the tide is rising or falling and how much water you’ll get. Prevention is the same: check both before anchoring.'],
]

export const seamanship: Section = {
  id: 'seamanship',
  title: 'Reefing, lee shores and emergencies',
  short: 'Seamanship',
  summary: 'When and how to reduce sail, why a lee shore is dangerous, and the first move in common emergencies.',
  standard: 'Ashore knowledge, Section VII (items 27, 28, 32)',
  lessons: [
    {
      id: 'reef',
      title: 'Reducing sail',
      body: (
        <>
          <p>Reef when you first think about it. Two signs say it’s time: <strong>excessive heel</strong> and <strong>strong weather helm</strong>.</p>
          <Legend
            items={[
              ['Weather helm', 'The boat’s tendency to turn towards the wind, so you have to hold the tiller to windward to sail straight.'],
              ['Why too much heel is slow', 'The boat makes a lot of leeway, and you have to drag the rudder sideways to hold a straight course.'],
            ]}
          />
          <p>A typical sequence as the wind builds (the exact order depends on the boat and rig):</p>
          <Steps
            items={['Depower: flatten the sails (outhaul, cunningham, halyard tension), drop the traveller, ease the main in gusts.', 'Reduce the headsail: partly furl the genoa, or change down to a smaller jib.', 'Put the first reef in the mainsail.', 'Second reef, and reduce the headsail further.', 'Storm jib and deepest reef, or drop the main altogether.']}
          />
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
          <p>Give a lee shore plenty of room, and in a building wind head for open water or the shelter of a windward shore.</p>
        </>
      ),
    },
    {
      id: 'emergencies',
      title: 'First action in an emergency',
      body: (
        <>
          <p>Each emergency has a first move you should be able to name instantly, then the follow-up.</p>
          <div className="emerg-grid">
            {EMERGENCIES.map(([what, first, then]) => (
              <div key={what} className="emerg-card">
                <p className="emerg-what">{what}</p>
                <p className="emerg-first">{first}</p>
                <p>{then}</p>
              </div>
            ))}
          </div>
          <Legend
            items={[
              ['Kedging', 'Pulling the boat off with an anchor: row or carry the anchor out to deep water, set it, and winch the boat towards it.'],
              ['Broken halyard', 'Get the sail down and secured, then use a spare halyard (like the spinnaker halyard). Don’t send anyone up the mast underway.'],
              ['Standing rigging fails', 'Turn so the broken wire is on the leeward (unloaded) side, then reduce sail and rig a halyard as a temporary support.'],
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('emergencies', [
        ...Array.from({ length: 5 }, () => (): Question => {
          const [what, first, then] = pick(EMERGENCIES)
          return mc(`What is the FIRST action if ${what.charAt(0).toLowerCase() + what.slice(1)}?`, first, sample(EMERGENCIES.filter(e => e[1] !== first), 3).map(e => e[1]), `${what}: first, ${first.charAt(0).toLowerCase() + first.slice(1)}. ${then}`)
        }),
        { kind: 'match', prompt: 'Match each emergency to the first action.', pairs: [['A shroud breaks', 'Tack'], ['The forestay breaks', 'Turn downwind'], ['The anchor drags', 'Increase scope'], ['The propeller is fouled', 'Stop the engine']], explain: 'Tacking puts a broken shroud on the unloaded leeward side; turning downwind loads the backstay instead of a broken forestay; more scope helps a dragging anchor bite; and a fouled prop needs the engine stopped before anything else.' },
      ]),
      ...inLesson('reef', [
        multiFrom('When the wind is increasing, what tells you to reduce sail? (Select all that apply.)', ['Excessive heel', 'Strong weather helm'], ['The sails are luffing in light air', 'The boat is going too slowly downwind', 'The sun is setting'], 'The handout’s answer: the two signs are excessive heel and strong weather helm.'),
        mc('What is weather helm?', 'The boat’s tendency to turn towards the wind', ['The boat’s tendency to turn away from the wind', 'A helm built for bad weather', 'Steering by watching the clouds'], 'Weather helm is the tendency to turn to windward, so you hold the tiller to windward to keep a straight course. Strong weather helm means too much sail.'),
        multiFrom('Why is it inefficient to sail heeled too far? (Select all that apply.)', ['The boat makes a lot of leeway', 'You need lots of rudder to hold a straight course'], ['The sails catch more wind', 'The keel works better'], 'Heeled too far, the boat slides sideways (leeway) and the dragging rudder acts as a brake.'),
      ]),
      ...inLesson('lee', [
        mc('What is a lee shore?', 'The shore downwind of your boat', ['The shore upwind of your boat', 'Any sheltered beach', 'The shore to port'], 'A lee shore is the shore to leeward of you: the wind blows from you towards it.'),
        mc('Why is a lee shore dangerous?', 'You can be blown onto it and wrecked', ['There is never any wind there', 'It blocks your VHF signal', 'Buoys there are reversed'], 'If the engine, sails or anchor fail, wind and waves push you onto it, and clawing off upwind is hard.'),
      ]),
      ...inLesson('emergencies', [
        multiFrom('Ways to free a boat that has run aground (Select all that apply.)', ['Motor or sail off', 'Kedge off', 'Heel the boat', 'Lighten the boat'], ['Motor hard forward, further onto the shoal', 'Drop the sails and wait for a storm', 'Drill a hole to let water out'], 'The handout’s four: motor or sail off (usually back the way you came), kedge off, heel the boat to reduce its draft, and lighten it.'),
        fill('Pulling a grounded boat off using an anchor set in deep water is called _____.', ['kedging', 'kedge', 'kedging off'], 'Kedging: carry or row the anchor out to deep water, set it, and haul the boat towards it.'),
        mc('To avoid grounding at anchor, what two things should you check before anchoring?', 'The chart and the tide table', ['The barometer and the radio', 'The compass and the log', 'The engine hours and fuel'], 'The chart gives the depth at chart datum; the tide table tells you how low the water will go while you’re there.'),
        tf('If a shroud breaks, you should tack so the broken side becomes the leeward side.', true, 'Tacking puts the broken shroud on the leeward (unloaded) side. Then rig a halyard as a temporary shroud and reduce sail.'),
        tf('If the forestay breaks, head up into the wind.', false, 'Turn downwind, so the load goes onto the backstay. Then use the jib halyard as a temporary forestay.'),
        mc('The handout’s sample exam asks about soft wooden plugs. What are they for, and where are they kept?', 'To plug a hole in the hull; stowed secured to (or beside) the through-hulls', ['To stop up the fuel tank vent; kept in the engine box', 'To jam a winch; kept in the cockpit locker', 'To plug the anchor locker; kept on the bow'], 'Soft wooden plugs are hammered into a failed through-hull or hole to stop water coming in, so they’re kept right at the through-hulls where you’ll need them.'),
        mc('A halyard breaks while you’re sailing. What do you do?', 'Get the sail down and secured, then use a spare halyard if needed', ['Send someone up the mast right away', 'Keep sailing with the sail flogging', 'Cut the sail free'], 'Control the sail first. Rig a spare halyard (such as the spinnaker halyard) rather than sending anyone up the mast underway.'),
        mc('The steering fails. Which of these is a way to keep control?', 'Fit the emergency tiller, or balance the sails to steer', ['Turn off the engine and wait', 'Pull up the centreboard', 'Raise more sail'], 'The handout’s first action is to devise other control methods: an emergency tiller, sail balance, or heaving to, and anchor if you’re drifting into danger.'),
        tf('If your boat capsizes, you should stay with the boat.', true, 'After confirming everyone is present and safe, stay with the boat: it floats, and it’s much easier for rescuers to see than a head in the water.'),
        mc('The boat is taking on water. What is the first thing to do?', 'Bail or pump to find out how bad it is and where it’s coming from', ['Call Mayday immediately without checking', 'Abandon ship', 'Speed up to get home faster'], 'The handout’s first action: bail or pump to determine the extent and source of the leak, then plug it.'),
      ]),
    ],
  },
}

/* ============ 13. Charts ============ */

const SYMS: ChartSym[] = ['sounding', 'decimetres', 'drying', 'outofpos', 'bottom', 'dangerline', 'rock', 'awash', 'covers', 'kelp', 'cable', 'flood', 'ebb', 'wreck', 'dangerwreck', 'light']

const symQ = (): Question => {
  const s = pick(SYMS)
  return mc('What does this chart symbol show?', SYMBOL_INFO[s].name, sample(SYMS.filter(x => x !== s), 3).map(x => SYMBOL_INFO[x].name), SYMBOL_INFO[s].meaning, { type: 'symbol', sym: s })
}

export const charts: Section = {
  id: 'charts',
  title: 'Charts and chart symbols',
  short: 'Charts',
  summary: 'Reading a Canadian Hydrographic Service chart: depths, the bottom, hazards, lights, distance and position.',
  standard: 'Ashore knowledge, Section VII (item 29)',
  lessons: [
    {
      id: 'chart',
      title: 'What a chart tells you',
      body: (
        <>
          <p>A nautical chart is a map of the water: depths, hazards, aids to navigation and the shoreline. In Canada they’re published by the Canadian Hydrographic Service. Charts answer three questions: how deep is it, what’s on the bottom, and what on earth is that?</p>
          <Legend
            items={[
              ['Title block', 'Chart name and number, scale, projection, and the units used for depths, heights and clearances (feet, fathoms or metres). Metric charts also say “Metric” in magenta on the border.'],
              ['Chart datum', 'The reference level for depths: a low water level that the water seldom falls below. Depths are measured down from it. The handout’s answer key says most Canadian coastal charts use Lower Low Water, Large Tide (LLWLT); its diagram labels datum as Lowest Astronomical Tide (LAT). Newer charts may use either, so check the title block.'],
              ['Colours', 'Buff/yellow is land. Blue is shallow water. White is deeper water. Green is the drying area between high and low water that covers and uncovers.'],
              ['Aids to navigation', 'Buoys, beacons, lights and other marks that help you find your way. Beacons (including daybeacons) are fixed to the bottom or shore; buoys float and are moored in place.'],
            ]}
          />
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
          <Legend
            items={[
              ['A plain number', 'A sounding: depth below chart datum.'],
              ['Underlined number', 'A drying height: how far something sticks up above chart datum.'],
              ['Number in brackets', 'Out of position: it refers to a spot nearby.'],
              ['Letters', 'The bottom: S sand, M mud, R rock, G gravel, Cy or Cl clay, Wd weed. Mixed bottoms combine them, like SM.'],
              ['Feathered arrow', 'Flood current (feathers = flood). Plain arrow: ebb. The number is its rate in knots.'],
            ]}
          />
          <SymbolGallery syms={SYMS} />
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
            <strong>Finding your position from GNSS latitude and longitude:</strong> on a paper chart, find the latitude on the side scale and the longitude on the top or bottom scale, and draw (or use dividers along) each line until they cross. On an electronic chart or chartplotter your position is shown for you, but cross-check it against what you can see.
          </p>
          <Callout tone="exam" title="Sample exam">
            <p>Title block: scale, projection, and units for depths, elevations and clearances. Green tint: drying areas. Distance: nautical miles, measured on the latitude scale.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('symbols', [
        ...Array.from({ length: 6 }, () => symQ),
      ]),
      ...inLesson('chart', [
        mc('What does chart datum mean?', 'The reference level for soundings, one the water seldom falls below', ['Mean sea level', 'The highest tide ever recorded', 'The date the chart was printed'], 'The handout’s answer: chart datum is the plane of reference for soundings, set at a level the water will seldom fall below. Depths are measured down from it and tide heights up from it.'),
        mc('What does the green tint on a chart show?', 'Drying areas that cover and uncover with the tide', ['Deep water', 'Parks and forest', 'Anchorages'], 'Green is the foreshore between the high and low water lines, which covers and uncovers. Buff is land, blue is shallow water, white is deeper water.'),
      ]),
      ...inLesson('position', [
        mc('What units are used to measure distance on a nautical chart?', 'Nautical miles', ['Kilometres', 'Statute miles', 'Fathoms'], 'Distance at sea is in nautical miles; fathoms (and feet or metres) are for depth.'),
        mc('Which scale do you use to measure distance on a Mercator chart?', 'The latitude scale at the side', ['The longitude scale at the top', 'The compass rose', 'The depth scale'], 'One minute of latitude is one nautical mile. The longitude scale shrinks as you go north, so never measure distance on it.'),
        num('How many nautical miles are in 1 degree of latitude?', 60, 'nm', '1 minute of latitude = 1 nm, so 1 degree = 60 nm.', 0),
      ]),
      ...inLesson('chart', [
        multiFrom('What can you find in a chart’s title block? (Select all that apply.)', ['Scale', 'Projection', 'Units for depths, heights and clearances'], ['Tide times for today', 'The skipper’s name', 'Fuel prices'], 'The handout’s three: scale, projection, and the units of measurement for depths, elevations and clearances.'),
      ]),
      ...inLesson('symbols', [
        mc('A sounding is shown as 4₁ on a metric chart. How deep is it?', '4.1 m below chart datum', ['41 m', '4 fathoms 1 foot', '4.1 m above chart datum'], 'On metric charts the small subscript figure is decimetres: 4₁ is 4.1 m below chart datum.'),
        mc('A number on a chart is underlined. What does that mean?', 'It’s a height above chart datum (a drying height)', ['It’s a dangerous depth', 'It’s out of position', 'It’s in feet, not metres'], 'Think of the underline as the waterline: the figure is how far something stands above chart datum, like a rock that covers and uncovers.'),
        mc('What do the letters “Cy” mean in the water area of a chart?', 'Clay bottom', ['Cyan-coloured buoy', 'Current, yearly', 'Cable'], 'Cy is clay. Canadian charts may also print it as Cl or cl.'),
        mc('How do you tell a flood current arrow from an ebb arrow?', 'The flood arrow has feathers', ['The ebb arrow is red', 'The flood arrow is dotted', 'They look the same'], 'Feathers mean flood; a plain arrow is the ebb. The figure beside it is the rate in knots.'),
      ]),
      ...inLesson('chart', [
        tf('Buoys are fixed to the shore; beacons float.', false, 'It’s the other way round: beacons (including daybeacons) are fixed to the bottom or shore; buoys float, moored in place.'),
      ]),
      ...inLesson('symbols', [
        mc('You shouldn’t anchor near this symbol. What is it?', 'Submarine cable', ['Kelp', 'Ebb current', 'Rock awash'], 'A wavy line is a submarine cable. Your anchor could snag or damage it.', { type: 'symbol', sym: 'cable' }),
        { kind: 'match', prompt: 'Match each seabed abbreviation to its meaning.', pairs: [['S', 'Sand'], ['M', 'Mud'], ['R', 'Rock'], ['G', 'Gravel']], explain: 'Bottom letters are mostly obvious abbreviations: S sand, M mud, R rock, G gravel, Cy clay, Wd weed. Mixed bottoms combine them, like SM.' },
        mc('A figure on the chart is printed in brackets, like (2). What does that tell you?', 'It’s out of position: it refers to a spot right beside it', ['It’s a drying height', 'It’s an estimated depth in fathoms', 'It’s a buoy number'], 'When there isn’t room to print a figure over the point it describes, it goes beside it in brackets.'),
        mc('What does a magenta teardrop (flare) symbol mark on a chart?', 'A light', ['A wreck', 'A submarine cable', 'An anchorage'], 'A magenta flare marks a lit aid. The abbreviation beside it gives the colour and rhythm, such as Fl R 4s or Fl(3).'),
      ]),
      ...inLesson('position', [
        mc('You have a GNSS latitude and longitude. How do you plot it on a paper chart?', 'Find the latitude on the side scale and the longitude on the top or bottom scale, and mark where the two lines cross', ['Measure the latitude along the top scale', 'Use the compass rose to convert it to a bearing', 'Count soundings from the nearest buoy'], 'Latitude is read on the side (vertical) scales, longitude on the top and bottom. Where the two lines meet is your position.'),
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
  return mc('What is this buoy?', BUOYS[k].name, sample(pool.filter(x => x !== k), 3).map(x => BUOYS[x].name), `${BUOYS[k].desc}${BUOYS[k].pass ? ' ' + BUOYS[k].pass : ''}`, { type: 'buoy', buoy: k, num: k === 'port' ? pick([1, 3, 5, 7, 11]) : k === 'starboard' ? pick([2, 4, 6, 8, 12]) : undefined })
}

const sideQ = (): Question => {
  const k = pick(['port', 'starboard'] as const)
  const up = Math.random() < 0.6
  const keep = (k === 'starboard') === up ? 'starboard' : 'port'
  return mc(`You are heading ${up ? 'upstream (returning from sea)' : 'downstream (towards the sea)'}. Which side do you leave this buoy on?`, `On your ${keep} side`, [`On your ${keep === 'port' ? 'starboard' : 'port'} side`, 'Either side', 'Pass very close on any side'], up ? 'Upstream: red right returning. Green port-hand buoys on your left, red on your right.' : 'Downstream everything flips: red buoys on your left, green on your right.', { type: 'buoy', buoy: k, num: k === 'port' ? 5 : 6 })
}

const LIGHT_POOL: BuoyKind[] = ['N', 'E', 'S', 'W', 'isolated', 'fairway', 'port-bif', 'cautionary']

const lightQ = (): Question => {
  const k = pick(LIGHT_POOL)
  const label = (b: BuoyKind) => LIGHT[b]!.label
  return mc(`Which light would you expect on a lit ${BUOYS[k].name.toLowerCase()}?`, label(k), sample(LIGHT_POOL.filter(x => x !== k), 3).map(label), BUOYS[k].desc, { type: 'buoy', buoy: k })
}

export const buoys: Section = {
  id: 'buoys',
  title: 'Buoys and aids to navigation',
  short: 'Buoys',
  summary: 'The Canadian lateral system, bifurcation, fairway, isolated danger, cardinal and special buoys.',
  standard: 'Ashore knowledge, Section VII (item 29)',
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
              ['Shapes', 'Unlit starboard hand buoys have a pointed (conical) top; unlit port hand buoys have a flat top. Lit buoys of both kinds look alike, so go by colour and light.'],
              ['Numbers', 'Port buoys are odd, starboard buoys are even, increasing as you go upstream.'],
              ['Bifurcation', 'Where a channel splits, you may pass on either side going upstream. The colour of the top band tells you how to treat it to stay in the main (preferred) channel.'],
              ['Daybeacons', 'Fixed signs on posts or structures. A port hand daybeacon is square, with a green (or black) square centre on white; a starboard hand daybeacon is triangular, with a red triangle on white; a bifurcation daybeacon is diamond-shaped.'],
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
          <p>Special buoys don’t mark a channel. They tell you about an area. Their shape has no meaning, they carry letters rather than numbers, and if lit they all show a yellow light (Fl 4s). The white ones carry an orange symbol between two orange bands.</p>
          <Callout tone="note" title="Names differ">
            <p>The handout puts every buoy on this page under “special buoys”. In the Canadian Aids to Navigation System the white ones with orange symbols (information, control, hazard, keep out) are grouped separately as information and regulatory buoys, often laid privately. The meanings are the same either way.</p>
          </Callout>
          <BuoyGallery kinds={SPECIAL} />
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
      ...inLesson('special', [
        ...Array.from({ length: 3 }, () => buoyQ(SPECIAL)),
      ]),
      ...inLesson('lateral', [
        ...Array.from({ length: 3 }, () => sideQ),
      ]),
      ...inLesson('cardinal', [
        lightQ,
      ]),
      ...inLesson('lateral', [
        mc('In the Canadian lateral system, what does “upstream” mean?', 'From seaward, towards the headwaters of a river, into a harbour, or with the flood tide', ['Against the current at all times', 'Always northbound', 'Away from the nearest marina'], 'The handout’s answer: from seaward, towards the headwaters of a river, into a harbour, with the flood tide, or clockwise around a continent or atoll.'),
        fill('In North America the colour _____ is associated with port-hand aids.', ['green'], 'Green is port hand in North America (IALA Region B), so keep green buoys on your left going upstream.'),
        fill('In North America the colour _____ is associated with starboard-hand aids.', ['red'], 'Red is starboard hand in North America: “red, right, returning”.'),
        mc('How do the shapes of unlit starboard and port hand buoys differ?', 'Starboard hand buoys have pointed (conical) tops; port hand buoys have flat tops', ['Starboard are flat; port are pointed', 'Both are round', 'Port buoys are taller'], 'The handout’s answer: starboard hand buoys (nuns) have pointed tops, port hand buoys (cans) have flat tops.'),
      ]),
      ...inLesson('special', [
        mc('What colour is a cautionary buoy?', 'Yellow', ['Red and white', 'Black and red', 'Green'], 'Cautionary buoys are yellow, with a yellow light if lit. They mark things like firing ranges, pipelines, race courses and seaplane bases.'),
      ]),
      ...inLesson('cardinal', [
        mc('What is the topmark on an east cardinal buoy?', 'Two black cones pointing away from each other', ['Two cones pointing up', 'Two cones pointing towards each other', 'Two black balls'], 'East: points apart, like an egg. The cones point to the black bands, which are at the top and bottom.'),
      ]),
      ...inLesson('lateral', [
        mc('Describe an isolated danger buoy.', 'Black with one red horizontal band and two black sphere topmarks', ['Red and white vertical stripes with a red ball', 'Yellow with an X topmark', 'Green with a red band'], 'Black with a red band and two black balls; if lit, white Fl(2). It sits on a small danger with navigable water all round.'),
      ]),
      ...inLesson('cardinal', [
        mc('Where is the safest, deepest water around a cardinal buoy?', 'On the named side of the buoy', ['On the opposite side', 'Right beside it', 'Anywhere within 10 m'], 'A north cardinal has safe water to its north, an east cardinal to its east, and so on.'),
      ]),
      ...inLesson('lateral', [
        mc('What does a port bifurcation daybeacon have in the middle of its diamond?', 'A green square', ['A red triangle', 'An orange circle', 'A black cross'], 'The handout’s answer is a green square, the port-hand shape and colour, because you treat it as a port mark for the main channel.'),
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
        mc('A fairway buoy may be passed on either side, but which side should you keep it on?', 'To port (on your left), whichever direction you’re going', ['To starboard going upstream', 'It doesn’t matter at all', 'To port going upstream, to starboard going downstream'], 'The handout shows it can be passed on either side; the Canadian Aids to Navigation System adds that you should keep it to port, which keeps you on the starboard side of the channel.'),
        mc('Returning from sea, you reach a starboard bifurcation buoy (red with a green band). How do you treat it to stay in the main channel?', 'Keep it on your starboard side, like a red starboard hand buoy', ['Keep it on your port side', 'Pass it close on either side', 'Turn back; the channel ends here'], 'The top colour tells you how to treat it for the preferred channel. Red on top: treat it as a starboard hand buoy. You can pass the other side to take the secondary channel.'),
      ]),
      ...inLesson('cardinal', [
        mc('What colour are the lights on cardinal buoys?', 'White', ['Yellow', 'Red', 'Green'], 'Cardinal buoys show white lights. Special (yellow) buoys show yellow lights; lateral buoys show red or green.'),
      ]),
      ...inLesson('special', [
        mc('What colour light does a special buoy show, if it’s lit?', 'Yellow', ['White', 'Red', 'Blue'], 'The handout’s special buoys page: yellow lights and flash characters, if equipped (typically Fl Y 4s).'),
      ]),
    ],
  },
}
