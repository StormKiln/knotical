import type { Section } from './types'
import { Callout, Legend, Recall, Steps } from '../components/ui'
import { BuoyGallery, CardinalExplorer, SymbolGallery } from '../components/widgets/Navigation'
import { fill, mc, multiFrom, num, tf } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from './buoys'
import type { BuoyKind, ChartSym } from '../visuals/spec'
import { SYMBOL_INFO } from '../visuals/ChartSymbol'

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
      mc('What is the main responsibility of the skipper?', 'Safety of the crew and the boat', ['Getting to the destination on time', 'Steering at all times', 'Keeping the boat clean']),
      multiFrom('Which are the skipper’s responsibilities? (Select all that apply.)', ['Briefing the crew on safety gear before getting underway', 'Assigning duties', 'Instructing crew in safe use of equipment', 'Helping a vessel in distress'], ['Doing every job personally', 'Keeping the safety gear location secret', 'Racing every boat nearby']),
      multiFrom('What are the crew’s responsibilities? (Select all that apply.)', ['Obey the skipper', 'Assist the skipper'], ['Overrule the skipper', 'Choose the destination', 'Ignore orders they disagree with']),
      { kind: 'order', prompt: 'Put the tacking calls in order.', items: ['“Ready about”', '“Ready”', '“Helm’s a-lee”'] },
      { kind: 'order', prompt: 'Put the gybing calls in order.', items: ['“Ready to gybe”', '“Ready”', '“Gybe-ho”'] },
      mc('What is the alert called when the helm is put over for a tack?', '“Helm’s a-lee”', ['“Gybe-ho”', '“Ready about”', '“Lee-ho-ho”']),
      mc('What does “harden sheets” mean?', 'Pull the sheets in', ['Let the sheets out', 'Tie off the sheets', 'Coil the sheets']),
      mc('What does “ease sheets” mean?', 'Let the sheets out', ['Pull the sheets in', 'Cleat the sheets', 'Change sheets']),
      fill('What does the crew reply to “Ready about” when prepared?', ['ready']),
      tf('You must help someone in danger at sea as far as you can without seriously endangering your own boat.', true),
      mc('When should the skipper brief the crew on the location and use of safety gear?', 'Before getting underway', ['Once you’re out of the harbour', 'Only if there’s an emergency', 'At the end of the day']),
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
      ...Array.from({ length: 6 }, () => (): Question => {
        const [what, first] = pick(EMERGENCIES)
        return mc(`What is the FIRST action if ${what.charAt(0).toLowerCase() + what.slice(1)}?`, first, sample(EMERGENCIES.filter(e => e[1] !== first), 3).map(e => e[1]))
      }),
      { kind: 'match', prompt: 'Match each emergency to the first action.', pairs: [['A shroud breaks', 'Tack'], ['The forestay breaks', 'Turn downwind'], ['The anchor drags', 'Increase scope'], ['The propeller is fouled', 'Stop the engine']] },
      multiFrom('When the wind is increasing, what tells you to reduce sail? (Select all that apply.)', ['Excessive heel', 'Strong weather helm'], ['The sails are luffing in light air', 'The boat is going too slowly downwind', 'The sun is setting']),
      mc('What is weather helm?', 'The boat’s tendency to turn towards the wind', ['The boat’s tendency to turn away from the wind', 'A helm built for bad weather', 'Steering by watching the clouds']),
      multiFrom('Why is it inefficient to sail heeled too far? (Select all that apply.)', ['The boat makes a lot of leeway', 'You need lots of rudder to hold a straight course'], ['The sails catch more wind', 'The keel works better']),
      mc('What is a lee shore?', 'The shore downwind of your boat', ['The shore upwind of your boat', 'Any sheltered beach', 'The shore to port']),
      mc('Why is a lee shore dangerous?', 'You can be blown onto it and wrecked', ['There is never any wind there', 'It blocks your VHF signal', 'Buoys there are reversed']),
      multiFrom('Ways to free a boat that has run aground (Select all that apply.)', ['Motor or sail off', 'Kedge off', 'Heel the boat', 'Lighten the boat'], ['Add more crew to the bow', 'Drop the sails and wait for a storm', 'Drill a hole to let water out']),
      fill('Pulling a grounded boat off using an anchor set in deep water is called _____.', ['kedging', 'kedge', 'kedging off']),
      mc('To avoid grounding at anchor, what two things should you check before anchoring?', 'The chart and the tide table', ['The barometer and the radio', 'The compass and the log', 'The engine hours and fuel']),
      tf('If a shroud breaks, you should tack so the broken side becomes the leeward side.', true),
      tf('If the forestay breaks, head up into the wind.', false, 'Turn downwind, so the load goes onto the backstay.'),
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
              ['Chart datum', 'The reference level for depths: a low water level that the water seldom falls below. Depths are measured down from it.'],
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
      ...Array.from({ length: 6 }, () => symQ),
      mc('What does chart datum mean?', 'The reference level for soundings, one the water seldom falls below', ['Mean sea level', 'The highest tide ever recorded', 'The date the chart was printed']),
      mc('What does the green tint on a chart show?', 'Drying areas that cover and uncover with the tide', ['Deep water', 'Parks and forest', 'Anchorages']),
      mc('What units are used to measure distance on a nautical chart?', 'Nautical miles', ['Kilometres', 'Statute miles', 'Fathoms']),
      mc('Which scale do you use to measure distance on a Mercator chart?', 'The latitude scale at the side', ['The longitude scale at the top', 'The compass rose', 'The depth scale']),
      num('How many nautical miles are in 1 degree of latitude?', 60, 'nm', '1 minute of latitude = 1 nm, so 1 degree = 60 nm.', 0),
      multiFrom('What can you find in a chart’s title block? (Select all that apply.)', ['Scale', 'Projection', 'Units for depths, heights and clearances'], ['Tide times for today', 'The skipper’s name', 'Fuel prices']),
      mc('A sounding is shown as 4₁ on a metric chart. How deep is it?', '4.1 m below chart datum', ['41 m', '4 fathoms 1 foot', '4.1 m above chart datum']),
      mc('A number on a chart is underlined. What does that mean?', 'It’s a height above chart datum (a drying height)', ['It’s a dangerous depth', 'It’s out of position', 'It’s in feet, not metres']),
      mc('What do the letters “Cy” mean in the water area of a chart?', 'Clay bottom', ['Cyan-coloured buoy', 'Current, yearly', 'Cable']),
      mc('How do you tell a flood current arrow from an ebb arrow?', 'The flood arrow has feathers', ['The ebb arrow is red', 'The flood arrow is dotted', 'They look the same']),
      tf('Buoys are fixed to the shore; beacons float.', false, 'It’s the other way round: beacons are fixed, buoys float.'),
      mc('You shouldn’t anchor near this symbol. What is it?', 'Submarine cable', ['Kelp', 'Ebb current', 'Rock awash'], undefined, { type: 'symbol', sym: 'cable' }),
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
          <BuoyGallery kinds={SPECIAL} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...Array.from({ length: 4 }, () => buoyQ(LATERAL)),
      ...Array.from({ length: 2 }, () => buoyQ(CARDINAL)),
      ...Array.from({ length: 3 }, () => buoyQ(SPECIAL)),
      ...Array.from({ length: 3 }, () => sideQ),
      mc('In the Canadian lateral system, what does “upstream” mean?', 'From seaward, towards the headwaters of a river, into a harbour, or with the flood tide', ['Against the current at all times', 'Always northbound', 'Away from the nearest marina']),
      fill('In North America the colour _____ is associated with port-hand aids.', ['green']),
      fill('In North America the colour _____ is associated with starboard-hand aids.', ['red']),
      mc('How do the shapes of unlit starboard and port hand buoys differ?', 'Starboard hand buoys have pointed (conical) tops; port hand buoys have flat tops', ['Starboard are flat; port are pointed', 'Both are round', 'Port buoys are taller']),
      mc('What colour is a cautionary buoy?', 'Yellow', ['Red and white', 'Black and red', 'Green']),
      mc('What is the topmark on an east cardinal buoy?', 'Two black cones pointing away from each other', ['Two cones pointing up', 'Two cones pointing towards each other', 'Two black balls']),
      mc('Describe an isolated danger buoy.', 'Black with one red horizontal band and two black sphere topmarks', ['Red and white vertical stripes with a red ball', 'Yellow with an X topmark', 'Green with a red band']),
      mc('Where is the safest, deepest water around a cardinal buoy?', 'On the named side of the buoy', ['On the opposite side', 'Right beside it', 'Anywhere within 10 m']),
      mc('What does a port bifurcation daybeacon have in the middle of its diamond?', 'A green square', ['A red triangle', 'An orange circle', 'A black cross']),
      { kind: 'match', prompt: 'Match each cardinal buoy to its topmark.', pairs: [['North', 'Both cones point up'], ['South', 'Both cones point down'], ['East', 'Cones point apart'], ['West', 'Cones point together']] },
      { kind: 'match', prompt: 'Match each special buoy to its orange symbol.', pairs: [['Information', 'Square'], ['Control', 'Circle'], ['Hazard', 'Diamond'], ['Keep out', 'Diamond with a cross']] },
      tf('Port hand buoys carry odd numbers.', true),
      tf('A fairway buoy marks a danger with safe water all around it.', false, 'That’s an isolated danger buoy. A fairway buoy (red and white vertical stripes) marks safe water; keep it to port in either direction.'),
      mc('A fairway buoy may be passed on either side, but which side should you keep it on?', 'To port (on your left), whichever direction you’re going', ['To starboard going upstream', 'It doesn’t matter at all', 'To port going upstream, to starboard going downstream']),
    ],
  },
}
