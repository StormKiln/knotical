import type { Section } from './types'
import { Callout, Figure, Legend, Recall } from '../components/ui'
import { AnatomyExplorer, PointsOfSailDial, TackGybeDemo } from '../components/widgets/Sailing'
import { EquipmentChecklist } from '../components/widgets/Safety'
import { PARTS, MORE_TERMS } from './parts'
import { fill, glossary, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'
import { explainGlossary } from './explain'
import { pick, sample, coin } from '../lib/random'
import type { Question } from '../quiz/types'
import { POINTS, headingFor, pointOfSail, tackOf, twa } from '../visuals/sailing'
import { TopBoat } from '../visuals/TopBoat'

/* ============ 1. Parts of the boat ============ */

const hotspot = (): Question => {
  const p = pick(PARTS)
  return { kind: 'hotspot', prompt: `Tap the ${p.name.toLowerCase().replace(' (corner)', '')} on the diagram.`, target: p.id, explain: `${p.name}: ${p.def}` }
}

const PART_TERMS: [string, string][] = [...PARTS.map(p => [p.name.replace(' (corner)', ''), p.def] as [string, string]), ...MORE_TERMS]

export const parts: Section = {
  id: 'parts',
  title: 'Parts of the boat',
  short: 'Parts of the boat',
  summary: 'Hull, deck, rigging and sails: the names you’ll hear on board from the first minute.',
  standard: 'Ashore knowledge, Section I (item 1)',
  lessons: [
    {
      id: 'explore',
      title: 'Explore the boat',
      body: (
        <>
          <p>Every part of a boat has a name, and on the water you need them to be instant. “Ease the vang”, “check the turnbuckle”, “fender off the pushpit” only help if everyone knows what they point at. Tap any dot, or pick a name from the list.</p>
          <AnatomyExplorer />
        </>
      ),
    },
    {
      id: 'sails',
      title: 'Corners and edges of a sail',
      body: (
        <>
          <p>Every triangular sail has the same three corners and three edges, whether it’s a mainsail, jib or genoa.</p>
          <Legend
            items={[
              ['Head', 'Top corner. The halyard attaches here.'],
              ['Tack', 'Lower front corner.'],
              ['Clew', 'Lower back corner. The sheet (or outhaul) attaches here.'],
              ['Luff', 'Front edge. Hanks (jib) or slides (main) attach along it.'],
              ['Leech', 'Back edge. Battens sit in pockets along it.'],
              ['Foot', 'Bottom edge.'],
            ]}
          />
          <Callout tone="note" title="Memory hook">
            <p>The wind hits the <strong>luff</strong> first and leaves by the <strong>leech</strong>. “Tack” is used three ways in sailing: this corner of the sail, the manoeuvre of turning through the wind, and which side the wind is coming from (port or starboard tack).</p>
          </Callout>
          <p>The sail wardrobe for a small cruiser:</p>
          <Legend
            items={[
              ['Mainsail', 'Set behind the mast on the boom.'],
              ['Jib', 'Headsail on the forestay that doesn’t reach past the mast.'],
              ['Genoa', 'A big headsail whose clew overlaps the mast.'],
              ['Storm jib', 'A tiny, heavy headsail for strong winds.'],
              ['Spinnaker', 'A large, light, balloon-shaped downwind sail.'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'rigging',
      title: 'Standing vs running rigging',
      body: (
        <>
          <p>
            <strong>Standing rigging</strong> holds the mast up and stays put: shrouds (side to side), and stays (forestay and backstay, fore and aft). Each wire is attached to the mast at a <strong>tang</strong> (the shrouds pass over the tips of the <strong>spreaders</strong>), and at its lower end to a <strong>turnbuckle</strong> for adjusting tension and a <strong>chainplate</strong> bolted to the hull.
          </p>
          <p>
            <strong>Running rigging</strong> is everything you pull on: <strong>halyards</strong> raise sails, <strong>sheets</strong> trim them, and control lines like the <strong>outhaul</strong>, <strong>cunningham</strong>, <strong>boom vang</strong> and <strong>topping lift</strong> shape the sail and hold the boom.
          </p>
          <p>Reducing sail is called reefing. With <strong>roller reefing or furling</strong>, the sail rolls up around a stay or spar. With <strong>jiffy (slab) reefing</strong>, you lower the main partway, hook the luff <strong>cringle</strong> down at the gooseneck, haul the leech cringle down to the boom, and tidy the loose cloth with the <strong>reef points</strong>.</p>
          <Callout tone="note" title="Dock lines">
            <p>A <strong>spring line</strong> runs diagonally fore and aft to stop the boat surging along the dock. A <strong>breast line</strong> runs straight across to hold the boat in. More in Knots, lines and docking.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('explore', [
        ...Array.from({ length: 24 }, () => hotspot),
        ...explainGlossary(
          glossary(PART_TERMS, {
            noun: 'part',
            groups: [
              ['Roller reefing', 'Roller furling', 'Jiffy (slab) reefing'],
              ['Jib', 'Genoa', 'Storm jib'],
              ['Shrouds', 'Forestay', 'Backstay', 'Standing rigging'],
              ['Halyards', 'Sheets', 'Running rigging', 'Outhaul', 'Cunningham', 'Topping lift', 'Boom vang'],
              ['Hanks', 'Slides'],
              ['Cockpit', 'Self-bailing cockpit'],
              ['Tiller', 'Wheel'],
              ['Cringles', 'Reef points'],
              ['Hull', 'Keel'],
            ],
          }),
          PART_TERMS,
        ),
        tf('Gudgeons are the pins and pintles are the sockets they drop into.', false, 'It’s the other way round: pintles are the pins and gudgeons are the sockets. Usually the pintles are on the rudder and the gudgeons on the transom.'),
        tf('A self-bailing cockpit drains water overboard on its own.', true, 'Its floor is above the waterline and it has drains, so water runs straight back overboard.'),
      ]),
      ...inLesson('sails', [
        mc('Which corner of a sail does the halyard attach to?', 'Head', ['Tack', 'Clew', 'Luff'], 'The halyard hoists the sail by its head, the top corner. The tack is the lower front corner and the clew the lower back corner; the luff is an edge, not a corner.'),
        mc('Battens are found along which edge of the sail?', 'Leech', ['Luff', 'Foot', 'Head'], 'Battens sit in pockets along the leech (back edge) to help it hold its shape.'),
      ]),
      ...inLesson('rigging', [
        mc('Which of these is standing rigging?', 'Shrouds', ['Halyards', 'Sheets', 'Outhaul'], 'Standing rigging is the fixed wire that holds the mast up: shrouds and stays. Halyards, sheets and the outhaul are running rigging, adjusted while sailing.'),
        mc('Which of these is running rigging?', 'Halyards', ['Forestay', 'Shrouds', 'Backstay'], 'Halyards raise the sails and are adjusted while sailing, so they are running rigging. Forestay, backstay and shrouds are standing rigging.'),
      ]),
    ],
  },
}

/* ============ 2. Points of sail ============ */

const DIRS: [string, string][] = [
  ['Ahead', 'In front of the boat, beyond the bow.'],
  ['Astern', 'Behind the boat, beyond the stern.'],
  ['Abeam', 'Directly out to the side, at right angles to the boat.'],
  ['Forward', 'Towards the bow, on board.'],
  ['Aft', 'Towards the stern, on board.'],
]

const SAIL_TERMS: [string, string][] = [
  ['Port', 'The left side of the boat when facing forward.'],
  ['Starboard', 'The right side of the boat when facing forward.'],
  ['Windward', 'Towards the direction the wind is blowing from.'],
  ['Leeward', 'Away from the direction the wind is blowing from.'],
  ['Tacking', 'Turning the bow through the wind to change from one tack to the other.'],
  ['Gybing', 'Turning the stern through the wind to change tacks.'],
  ['Close-hauled', 'Sailing as close to the wind as the boat will go, sails pulled in tight.'],
  ['Port tack', 'Sailing with the wind coming over the port side (boom out to starboard).'],
  ['Starboard tack', 'Sailing with the wind coming over the starboard side (boom out to port).'],
  ['Leeway', 'The sideways drift of a boat to leeward caused by the wind.'],
  ['Wash', 'The waves a moving boat sends out to the sides.'],
  ['Wake', 'The track of disturbed water left behind a moving boat.'],
  ['Underway', 'Not at anchor, not made fast to the shore, and not aground.'],
  ['No way', 'Not moving through the water.'],
  ['In irons', 'Stopped head to wind with no steerage.'],
  ['Beating', 'Sailing towards the wind in a zigzag of tacks.'],
  ['Sailing by the lee', 'Running with the wind coming over the same side the boom is on, risking an accidental gybe.'],
  ['Running', 'Sailing with the wind from behind.'],
  ['Luffing', 'A sail flapping along its front edge because it isn’t trimmed in enough, or the boat is too close to the wind.'],
  ['Heading up', 'Turning towards the wind.'],
  ['Bearing away', 'Turning away from the wind.'],
  ['Reaching', 'Sailing with the wind roughly across the boat, between close-hauled and a run: a close, beam or broad reach.'],
  ['On a tack', 'Sailing with the wind on one side or the other; every sailing boat is on either port or starboard tack.'],
]

const ORDER = ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Running'] as const

export const sailing: Section = {
  id: 'sailing',
  title: 'Points of sail and manoeuvres',
  short: 'Points of sail',
  summary: 'Port and starboard tack, the sailing circle, tacking and gybing, and the words that go with them.',
  standard: 'Ashore knowledge, Section I (items 2–3)',
  lessons: [
    {
      id: 'directions',
      title: 'Directions on board',
      body: (
        <>
          <p>Directions on a boat are relative to the boat, not the compass. <strong>Forward</strong> and <strong>aft</strong> are directions on board. <strong>Ahead</strong>, <strong>astern</strong> and <strong>abeam</strong> describe things off the boat.</p>
          <Figure caption="Looking down on the boat: anything out to the side at right angles is abeam.">
            <svg viewBox="0 0 460 270" className="dir-svg" role="img" aria-label="Ahead, abeam, astern, forward and aft">
              <rect width="460" height="270" rx="12" fill="#cfe6f3" />
              <TopBoat x={230} y={140} heading={0} scale={2.4} showSails={false} />
              <g className="dir-labels">
                <text x="230" y="30" textAnchor="middle">Ahead</text>
                <text x="230" y="258" textAnchor="middle">Astern</text>
                <text x="44" y="145" textAnchor="middle">Abeam</text>
                <text x="416" y="145" textAnchor="middle">Abeam</text>
                <text x="276" y="92">Forward ↑</text>
                <text x="276" y="198">Aft ↓</text>
                <text x="186" y="145" textAnchor="end" className="port">Port</text>
                <text x="274" y="145" className="starboard">Starboard</text>
              </g>
              <path d="M230 38 V50 M230 230 V218 M80 140 H118 M380 140 H352" stroke="#0f3a5c" strokeWidth="2" />
            </svg>
          </Figure>
          <Callout tone="note" title="Port or starboard?">
            <p>“Port” and “left” both have four letters, and port wine is red: the port sidelight is red, starboard is green. Don’t mix this up with buoys, which follow their own system (port-hand buoys are green).</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'circle',
      title: 'The sailing circle',
      body: (
        <>
          <p>A boat can’t sail straight into the wind. The area roughly 40–45° either side of the wind is the <strong>no-go zone</strong>; stop there and you’re <strong>in irons</strong>. From close-hauled all the way round to a run, each slice of the circle has a name, and you trim the sails further out the further you turn away from the wind.</p>
          <PointsOfSailDial />
          <p>
            Which <strong>tack</strong> you’re on depends on which side the wind comes over. Wind over the starboard side: <strong>starboard tack</strong>, with the boom out to port. Wind over the port side: <strong>port tack</strong>, boom out to starboard. On a run, the tack is named for the side opposite the boom.
          </p>
          <Legend
            items={[
              ['Heading up', 'Turning towards the wind. Harden (pull in) the sheets as you go.'],
              ['Bearing away', 'Turning away from the wind. Ease (let out) the sheets.'],
              ['Beating', 'Getting upwind by zigzagging close-hauled from tack to tack.'],
              ['Sailing by the lee', 'Running with the wind on the same side as the boom. One wave or wobble and the boom can gybe across unplanned.'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'manoeuvres',
      title: 'Tacking and gybing',
      body: (
        <>
          <p>Both manoeuvres change you from one tack to the other. The difference is which end of the boat passes through the wind.</p>
          <TackGybeDemo />
          <Callout tone="warn" title="Gybes bite">
            <p>In a gybe the wind gets behind the main and throws the boom across the cockpit. Control it: centre the mainsheet before the stern crosses the wind, then ease it out on the new side. An accidental gybe while sailing by the lee is how people get hit.</p>
          </Callout>
          <p>More vocabulary for the exam:</p>
          <Legend items={SAIL_TERMS.filter(t => ['Leeway', 'Wash', 'Wake', 'Underway', 'No way', 'Luffing'].includes(t[0])).map(([a, b]) => [a, b])} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('directions', [
        ...explainGlossary(glossary(DIRS, { noun: 'direction' }), DIRS),
      ]),
      ...inLesson('circle', [
        ...Array.from({ length: 4 }, () => (): Question => {
          const p = pick(POINTS)
          const h = headingFor(p, coin() ? 'port' : 'starboard')
          const name = pointOfSail(h)
          const why: Record<string, string> = {
            'Close-hauled': 'as close to the wind as it will sail, sails pulled in tight',
            'Close reach': 'between close-hauled and a beam reach',
            'Beam reach': 'the wind is coming from directly abeam',
            'Broad reach': 'the wind is coming from behind the beam, over the quarter',
            Running: 'the wind is coming from (nearly) dead astern',
          }
          return mc('What point of sail is this boat on?', name, sample(ORDER.filter(o => o !== name), 3), `The wind is about ${Math.round(twa(h))}° off the bow on the ${tackOf(h) === 'none' ? 'stern' : `${tackOf(h)} side`}, so it is ${name.toLowerCase()}: ${why[name]}.`, { type: 'pos', heading: h })
        }),
        ...Array.from({ length: 4 }, () => (): Question => {
          const p = pick(POINTS.filter(x => x !== 'Running'))
          const t = coin() ? 'port' : 'starboard'
          const h = headingFor(p, t)
          return mc('Which tack is this boat on?', `${t[0].toUpperCase()}${t.slice(1)} tack`, [`${t === 'port' ? 'Starboard' : 'Port'} tack`], `The wind is coming over the ${tackOf(h)} side (about ${Math.round(twa(h))}° off the bow), so it’s on ${tackOf(h)} tack. The boom is out on the opposite (leeward) side, to ${tackOf(h) === 'port' ? 'starboard' : 'port'}.`, { type: 'pos', heading: h })
        }),
        ...Array.from({ length: 3 }, () => (): Question => {
          const [a, b] = sample(ORDER.slice(), 2)
          const up = ORDER.indexOf(b) < ORDER.indexOf(a)
          return mc(`A boat changes course from ${a.toLowerCase()} to ${b.toLowerCase()}. What is that manoeuvre?`, up ? 'Heading up' : 'Bearing away', [up ? 'Bearing away' : 'Heading up', 'Tacking', 'Gybing'], up ? `${b} is closer to the wind than ${a.toLowerCase()}, so the boat turns towards the wind: heading up (and hardens the sheets).` : `${b} is further from the wind than ${a.toLowerCase()}, so the boat turns away from the wind: bearing away (and eases the sheets).`)
        }),
        {
          kind: 'order',
          prompt: 'Put the points of sail in order, starting closest to the wind.',
          items: ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Run'],
          explain: 'Going round from the no-go zone: close-hauled (about 45° off the wind), close reach, beam reach (wind abeam), broad reach (wind over the quarter), then a run (wind from astern).',
        },
        ...explainGlossary(glossary(SAIL_TERMS, {
          noun: 'term',
          groups: [
            ['Running', 'Sailing by the lee'],
            ['Beating', 'Close-hauled', 'Tacking', 'On a tack'],
            ['Port tack', 'Starboard tack', 'On a tack'],
            ['Heading up', 'Luffing'],
            ['Wash', 'Wake'],
            ['In irons', 'No way'],
            ['Reaching', 'Running', 'Close-hauled'],
          ],
        }), SAIL_TERMS),
        fill('Name the term: away from the direction the wind is blowing from.', ['leeward', 'lee'], 'Leeward (pronounced “loo-ard”).'),
        fill('Name the term: under sail, head to wind, with no steerage.', ['in irons', 'irons'], 'In irons: stopped head to wind in the no-go zone, with no way on and so no steerage.'),
        fill('Name the term: altering course towards the wind.', ['heading up', 'head up', 'luffing up', 'luff up'], 'Heading up: turning towards the wind. Turning away from it is bearing away.'),
        tf('A boat with its boom out to starboard is on port tack.', true, 'The boom goes to leeward, so the wind is coming over the port side: port tack.'),
      ]),
      ...inLesson('manoeuvres', [
        fill('Name the term: the bow passes through head to wind while underway.', ['tacking', 'tack', 'coming about', 'come about'], 'Tacking (coming about): the bow passes through the wind. When the stern passes through the wind it’s a gybe.'),
        fill('Name the term: the leeward motion of a boat caused by the wind.', ['leeway'], 'Leeway: the sideways drift to leeward caused by the wind. (Handout sample exam, Section A, question 2b.)'),
        mc('In a gybe, which part of the boat passes through the wind?', 'The stern', ['The bow', 'The keel', 'Nothing; the boat stops'], 'Gybing turns the stern through the wind, so the boom swings across. Tacking turns the bow through the wind.'),
      ]),
    ],
  },
}

/* ============ 3. Gear & equipment ============ */

export const gear: Section = {
  id: 'gear',
  title: 'Required gear and equipment',
  short: 'Gear & equipment',
  summary: 'What Transport Canada requires aboard, caring for and testing PFDs, stowage, maintenance and your grab bag.',
  standard: 'Ashore knowledge, Section II (items 4–5)',
  lessons: [
    {
      id: 'tc',
      title: 'Transport Canada requirements',
      body: (
        <>
          <p>The Small Vessel Regulations set minimum safety equipment by boat type and length. You’re expected to list it from memory for the boat you sail. Basic Cruising boats are 6–10 m, so most students need the 6–9 m list; a boat over 9 m needs the 9–12 m list.</p>
          <EquipmentChecklist />
          <Callout tone="exam" title="Numbers that come up">
            <p>Flares are valid for <strong>4 years</strong> from the date of manufacture. Heaving lines are <strong>15 m</strong>. Anchor rode is <strong>15 m</strong> (6–9 m) or <strong>30 m</strong> (9–12 m). A reboarding device is needed when freeboard is over <strong>0.5 m</strong>.</p>
          </Callout>
          <p>Fire extinguisher ratings: <strong>B</strong> is for flammable liquids and gases, <strong>C</strong> is for electrical fires. The number is its rating: a 10BC can put out a larger fire than a 5BC. Boats 6–9 m need 5BC; 9–12 m need 10BC. You need one if the boat has a motor (it is then a power-driven vessel), and a second one if it has a fuel-burning stove, heater or fridge, so an auxiliary sailboat with a propane stove carries two.</p>
          <Callout tone="note" title="Where the handout and the regulations differ">
            <p>The handout’s 6–9 m checklist says the compass can be skipped on a boat of 8 m or less operating “in sight of navigation lights”. The Small Vessel Regulations (s. 215) say “within sight of seamarks”, meaning navigation marks such as buoys and beacons, by day as well as night. The handout also leaves out one flare rule: on a boat over 6 m, the number of flares can be cut by up to half if the boat carries a two-way radio, a 406 MHz EPIRB, or a 406 MHz PLB worn by the operator (s. 213(3)).</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'pfd',
      title: 'Caring for and testing PFDs',
      body: (
        <>
          <p>A PFD only works if it fits and floats. Look it over every time you put it on, and test it in the water regularly, as the manufacturer recommends. Transport Canada doesn’t consider a ripped or badly worn device approved.</p>
          <Legend
            items={[
              ['Fit', 'Snug when fastened. Lift it by the shoulders: it shouldn’t ride up past your ears or chin.'],
              ['Inspect', 'Look for rips, tears, broken zips or buckles, and waterlogged or hardened foam. Inflatables: check the cylinder and indicator.'],
              ['Clean and dry', 'Rinse in fresh water, air-dry away from direct heat, and store somewhere dry and ventilated.'],
              ['Don’t', 'Use it as a fender, cushion or kneeling pad; dry-clean it; or leave it baking in the sun.'],
              ['Replace', 'Anything damaged, altered or that no longer floats you properly.'],
            ]}
          />
          <Callout tone="note" title="Testing buoyancy">
            <p>With all straps fastened, wade into chest-deep water, bend your knees and float on your back. The PFD should keep your chin above the water so you can breathe easily. For an inflatable, also follow the manufacturer’s checks.</p>
          </Callout>
          <p>The same habit applies to all required gear: check expiry dates on flares, the gauge on extinguishers, the batteries in the flashlight, and that the heaving line isn’t tangled.</p>
        </>
      ),
    },
    {
      id: 'stowage',
      title: 'Stowage, maintenance and the grab bag',
      body: (
        <>
          <p>
            <strong>Why everything has a place:</strong> on a heeling, pitching boat, loose gear becomes a projectile and a trip hazard. In an emergency there’s no time to search; anyone aboard should be able to find the flares, extinguisher or first-aid kit in the dark. Some gear, like the compass, needs things kept away from it.
          </p>
          <p>
            <strong>Soft wooden plugs</strong> are tapered bungs that can be hammered into a failed through-hull. They’re kept tied to each through-hull fitting so they’re right there when needed.
          </p>
          <p>
            <strong>Maintenance:</strong> the boat must be ready to work for the whole planned trip. Before every sail, check bilge, engine (fuel, kill cord), rigging pins and turnbuckles, and safety gear. Periodically, check through-hulls and hoses, sails and lines for chafe, and electrical connections. Each season: haul-out jobs (hull, zincs, engine service) and a full inventory of required equipment and expiry dates.
          </p>
          <Recall
            title="Waterproof emergency (grab) bag: test yourself"
            items={['Handheld VHF radio', 'Flares and a whistle', 'Waterproof flashlight', 'First-aid kit', 'Drinking water and some food', 'Knife', 'Thermal or space blanket', 'Charged phone in a waterproof case', 'Copies of key documents and contacts', 'Sunscreen and any personal medication']}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('tc', [
        num('Distress flares are valid for how many years from the date of manufacture?', 4, 'years', 'Four years from the date of manufacture (handout sample exam, Section A, question 8). Check the date stamped on each flare.', 0),
        num('How long must the buoyant heaving line be?', 15, 'm', 'At least 15 m. On a 6–9 m boat a lifebuoy attached to a 15 m buoyant line can replace it; a 9–12 m boat needs both.', 0),
        num('How many flares must a 6–9 m sailboat carry (where flares are required)?', 6, 'flares', 'Six flares of Type A, B, C or D, no more than two of them Type D (smoke).', 0),
        num('How many flares must a 9–12 m sailboat carry (where flares are required)?', 12, 'flares', 'Twelve flares of Type A, B, C or D, no more than six of them Type D (smoke).', 0),
        num('A 9–12 m boat needs an anchor with at least how many metres of rode?', 30, 'm', 'At least 30 m of cable, rope or chain in any combination. A 6–9 m boat needs 15 m (or a manual propelling device instead).', 0),
        num('A 6–9 m sailboat without a manual propelling device needs an anchor with at least how many metres of rode?', 15, 'm', 'At least 15 m of cable, rope or chain in any combination. (A 9–12 m boat needs 30 m and can’t substitute a paddle.)', 0),
        mc('What size of fire extinguisher is required on a 6–9 m sailboat with an inboard engine?', '5BC', ['10BC', '2A', '20ABC'], 'A 6–9 m boat with a motor needs a 5BC extinguisher (plus a second 5BC if it has a fuel-burning stove, heater or fridge). 10BC is the size for 9–12 m boats.'),
        mc('A 9–12 m sailboat has an inboard engine and a propane stove. What fire extinguishers does it need?', 'Two 10BC extinguishers', ['One 5BC extinguisher', 'One 10BC extinguisher', 'None; sailboats are exempt'], 'One 10BC because it has a motor, and another 10BC because it has a fuel-burning cooking appliance (handout p. 13; Small Vessel Regulations s. 208).'),
        mc('What do the letters B and C on a fire extinguisher mean?', 'B: flammable liquids and gas; C: electrical', ['B: burning wood; C: chemicals', 'B: boats; C: cabins', 'B: batteries; C: cooking fat'], 'Class B fires are flammable liquids and gases (fuel, propane); Class C fires are electrical. The number in front (5 or 10) is the size of fire it can handle.'),
        mc('When is a reboarding device required?', 'When the freeboard is over 0.5 m', ['Always', 'Only on boats over 9 m', 'Only at night'], 'A reboarding device (such as a ladder) is required only when the freeboard, the height from the water to the deck you climb onto, is more than 0.5 m.'),
        mc('When can a boat of 8 m or less skip carrying a magnetic compass?', 'When operating in sight of navigation marks', ['Never', 'When it has GPS', 'On rivers only'], 'The Small Vessel Regulations exempt boats of 8 m or less navigating within sight of seamarks (navigation marks). The handout checklist says “in sight of navigation lights”, but the regulation means marks, by day or night. GPS is no substitute.'),
        mc('When are flares NOT required?', 'On a river, canal or lake where you can never be more than 1 nautical mile from shore', ['In daylight', 'On boats under 9 m', 'When you carry a VHF radio'], 'Flares aren’t required where you can never be more than 1 nm from shore on a river, canal or lake, or on a boat with no sleeping quarters in an official competition. A two-way radio only lets a boat over 6 m reduce the number by up to half.'),
        tf('A 6–9 m sailboat may carry a manual propelling device (such as a paddle) instead of an anchor and 15 m of rode.', true, 'On the 6–9 m list it’s either a manual propelling device or an anchor with 15 m of rode. A 9–12 m boat must carry the anchor with 30 m of rode.'),
        tf('A 9–12 m sailboat may carry either a heaving line or a lifebuoy, like a 6–9 m boat.', false, 'Over 9 m you need both: a 15 m buoyant heaving line and a lifebuoy attached to a 15 m buoyant line. Under 9 m, either one is enough.'),
        multiFrom('Which are on the Transport Canada list for a 6–9 m sailboat? (Select all that apply.)', ['A properly sized PFD or lifejacket for each person', 'A watertight flashlight', 'A bailer or manual bilge pump', 'A sound-signalling device'], ['A life raft', 'A VHF radio', 'An EPIRB', 'A 30 m anchor rode'], 'The 6–9 m list: PFDs, heaving line or lifebuoy, reboarding device (freeboard over 0.5 m), paddle or anchor with 15 m rode, bailer or manual pump, watertight flashlight, 6 flares, sound-signalling device, navigation lights, compass, radar reflector, and 5BC extinguisher(s). A VHF, EPIRB and life raft aren’t required.'),
        { kind: 'match', prompt: 'Match each item to its 6–9 m requirement.', pairs: [['Heaving line', 'Buoyant, 15 m (or a lifebuoy on a 15 m line)'], ['Flares', '6 (no more than 2 smoke)'], ['Fire extinguisher', '5BC'], ['Anchor', '15 m of rode (or a paddle instead)']], explain: '6–9 m sailboat: a 15 m buoyant heaving line or a lifebuoy on a 15 m line; 6 flares, no more than 2 of them smoke; a 5BC extinguisher if it has a motor; an anchor with 15 m of rode or a manual propelling device.' },
      ]),
      ...inLesson('pfd', [
        mc('What is the recommended way to test a PFD’s buoyancy?', 'Wear it into chest-deep water, bend your knees and float on your back; it should keep your chin above water', ['Hang a 10 kg weight from it in a pool', 'Squeeze it to check for air', 'Throw it in the water and see if it floats'], 'Test it on you: fastened, in chest-deep water, knees bent, floating on your back. It should hold your chin clear so you can breathe easily. Inflatables also need the manufacturer’s checks.'),
        multiFrom('Which of these are good PFD care practices? (Select all that apply.)', ['Rinse it in fresh water after use', 'Air-dry it away from direct heat', 'Store it in a dry, ventilated place', 'Inspect it for rips and broken buckles'], ['Use it as a cockpit cushion', 'Dry-clean it once a season', 'Dry it on the engine or a heater', 'Use it as a fender in a pinch'], 'Rinse, air-dry away from heat, store dry and ventilated, and inspect before use. Sitting on it, dry-cleaning or heat damage the foam, and a ripped or altered PFD is no longer approved.'),
        tf('A PFD that fits you snugly should ride up over your chin when lifted by the shoulders.', false, 'If it rides up past your chin or ears it’s too big or too loose.'),
      ]),
      ...inLesson('stowage', [
        mc('What is the purpose of soft wooden plugs, and where are they kept?', 'To plug a failed through-hull; tied to each through-hull fitting', ['To stop the anchor locker draining; in the anchor locker', 'To seal the fuel tank vent; in the engine box', 'Spare tiller pins; in the cockpit locker'], 'Handout answer: to plug holes in the hull and stop water coming in; secured to the through-hulls so one is right there if a fitting or hose fails.'),
        multiFrom('Why is gear kept stowed in assigned places? (Select all that apply.)', ['So anyone can find it fast in an emergency, even in the dark', 'So it doesn’t fly around when the boat heels or pitches', 'To keep walkways clear of trip hazards'], ['So the boat looks tidy for photos', 'Because Transport Canada inspects locker labels', 'To make the boat go faster'], 'In an emergency there’s no time to search, and loose gear on a heeling boat becomes a projectile or trip hazard. It’s about safety, not looks.'),
        multiFrom('Which belong in a waterproof emergency kit? (Select all that apply.)', ['Handheld VHF', 'Flashlight', 'First-aid kit', 'Whistle', 'Thermal blanket', 'Drinking water'], ['Spare winch handle', 'Bottom paint', 'Deck brush', 'Spinnaker'], 'The grab bag holds what you need to call for help and survive a few hours off the boat: VHF, flares and whistle, flashlight, first aid, water, a thermal blanket. Boat maintenance gear stays aboard.'),
      ]),
    ],
  },
}
