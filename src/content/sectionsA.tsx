import type { Section } from './types'
import { Callout, Figure, Legend, Recall } from '../components/ui'
import { AnatomyExplorer, PointsOfSailDial, TackGybeDemo } from '../components/widgets/Sailing'
import { EquipmentChecklist } from '../components/widgets/Safety'
import { PARTS, MORE_TERMS } from './parts'
import { fill, glossary, mc, multiFrom, num, tf } from '../quiz/helpers'
import { pick, sample, coin } from '../lib/random'
import type { Question } from '../quiz/types'
import { POINTS, headingFor, pointOfSail, tackOf } from '../visuals/sailing'
import { TopBoat } from '../visuals/TopBoat'

/* ============ 1. Parts of the boat ============ */

const hotspot = (): Question => {
  const p = pick(PARTS)
  return { kind: 'hotspot', prompt: `Tap the ${p.name.toLowerCase().replace(' (corner)', '')} on the diagram.`, target: p.id, explain: `${p.name}: ${p.def}` }
}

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
      ...Array.from({ length: 24 }, () => hotspot),
      ...glossary([...PARTS.map(p => [p.name.replace(' (corner)', ''), p.def] as [string, string]), ...MORE_TERMS], {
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
      mc('Which of these is standing rigging?', 'Shrouds', ['Halyards', 'Sheets', 'Outhaul']),
      mc('Which of these is running rigging?', 'Halyards', ['Forestay', 'Shrouds', 'Backstay']),
      mc('Which corner of a sail does the halyard attach to?', 'Head', ['Tack', 'Clew', 'Luff']),
      mc('Battens are found along which edge of the sail?', 'Leech', ['Luff', 'Foot', 'Head']),
      tf('Gudgeons are the pins and pintles are the sockets they drop into.', false, 'It’s the other way round: pintles are the pins and gudgeons are the sockets. Usually the pintles are on the rudder and the gudgeons on the transom.'),
      tf('A self-bailing cockpit drains water overboard on its own.', true),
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
      ...Array.from({ length: 4 }, () => (): Question => {
        const p = pick(POINTS)
        const h = headingFor(p, coin() ? 'port' : 'starboard')
        return mc('What point of sail is this boat on?', pointOfSail(h), ORDER.filter(o => o !== pointOfSail(h)).slice(0, 3), undefined, { type: 'pos', heading: h })
      }),
      ...Array.from({ length: 4 }, () => (): Question => {
        const p = pick(POINTS.filter(x => x !== 'Running'))
        const t = coin() ? 'port' : 'starboard'
        const h = headingFor(p, t)
        return mc('Which tack is this boat on?', `${t[0].toUpperCase()}${t.slice(1)} tack`, [`${t === 'port' ? 'Starboard' : 'Port'} tack`], `The wind is coming over the ${tackOf(h)} side, so it’s on ${tackOf(h)} tack. The boom is always on the opposite side.`, { type: 'pos', heading: h })
      }),
      ...Array.from({ length: 3 }, () => (): Question => {
        const [a, b] = sample(ORDER.slice(), 2)
        const up = ORDER.indexOf(b) < ORDER.indexOf(a)
        return mc(`A boat changes course from ${a.toLowerCase()} to ${b.toLowerCase()}. What is that manoeuvre?`, up ? 'Heading up' : 'Bearing away', [up ? 'Bearing away' : 'Heading up', 'Tacking', 'Gybing'], up ? 'Moving towards close-hauled means turning towards the wind: heading up.' : 'Moving towards a run means turning away from the wind: bearing away.')
      }),
      {
        kind: 'order',
        prompt: 'Put the points of sail in order, starting closest to the wind.',
        items: ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Run'],
      },
      ...glossary(SAIL_TERMS, {
        noun: 'term',
        groups: [
          ['Running', 'Sailing by the lee'],
          ['Beating', 'Close-hauled', 'Tacking', 'On a tack'],
          ['Port tack', 'Starboard tack', 'On a tack'],
          ['Heading up', 'Luffing'],
          ['Wash', 'Wake'],
          ['In irons', 'No way'],
        ],
      }),
      ...glossary(DIRS, { noun: 'direction' }),
      fill('Name the term: away from the direction the wind is blowing from.', ['leeward', 'lee'], 'Leeward (pronounced “loo-ard”).'),
      fill('Name the term: under sail, head to wind, with no steerage.', ['in irons', 'irons']),
      fill('Name the term: the bow passes through head to wind while underway.', ['tacking', 'tack', 'coming about', 'come about']),
      mc('In a gybe, which part of the boat passes through the wind?', 'The stern', ['The bow', 'The keel', 'Nothing; the boat stops']),
      tf('A boat with its boom out to starboard is on port tack.', true, 'The boom goes to leeward, so the wind is coming over the port side: port tack.'),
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
          <p>Fire extinguisher ratings: <strong>B</strong> is for flammable liquids and gases, <strong>C</strong> is for electrical fires. The number is its rating: a 10BC can put out a larger fire than a 5BC. Boats 6–9 m need 5BC; 9–12 m need 10BC.</p>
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
      num('Distress flares are valid for how many years from the date of manufacture?', 4, 'years', 'Four years from the date of manufacture.', 0),
      num('How long must the buoyant heaving line be?', 15, 'm', 'At least 15 m.', 0),
      num('How many flares must a 6–9 m sailboat carry (where flares are required)?', 6, 'flares', 'Six flares of Type A, B, C or D, no more than two of them Type D (smoke).', 0),
      num('How many flares must a 9–12 m sailboat carry (where flares are required)?', 12, 'flares', 'Twelve flares of Type A, B, C or D, no more than six of them Type D (smoke).', 0),
      num('A 9–12 m boat needs an anchor with at least how many metres of rode?', 30, 'm', 'At least 30 m of cable, rope or chain.', 0),
      mc('What size of fire extinguisher is required on a 6–9 m sailboat with an inboard engine?', '5BC', ['10BC', '2A', '20ABC']),
      mc('What do the letters B and C on a fire extinguisher mean?', 'B: flammable liquids and gas; C: electrical', ['B: burning wood; C: chemicals', 'B: boats; C: cabins', 'B: batteries; C: cooking fat']),
      mc('When is a reboarding device required?', 'When the freeboard is over 0.5 m', ['Always', 'Only on boats over 9 m', 'Only at night']),
      mc('When can a boat of 8 m or less skip carrying a magnetic compass?', 'When operating in sight of navigation marks', ['Never', 'When it has GPS', 'On rivers only']),
      mc('When are flares NOT required?', 'On a river, canal or lake where you can never be more than 1 nautical mile from shore', ['In daylight', 'On boats under 9 m', 'When you carry a VHF radio']),
      mc('What is the recommended way to test a PFD’s buoyancy?', 'Wear it into chest-deep water, bend your knees and float on your back; it should keep your chin above water', ['Hang a 10 kg weight from it in a pool', 'Squeeze it to check for air', 'Throw it in the water and see if it floats']),
      mc('What is the purpose of soft wooden plugs, and where are they kept?', 'To plug a failed through-hull; tied to each through-hull fitting', ['To stop the anchor locker draining; in the anchor locker', 'To seal the fuel tank vent; in the engine box', 'Spare tiller pins; in the cockpit locker']),
      multiFrom('Which of these are good PFD care practices? (Select all that apply.)', ['Rinse it in fresh water after use', 'Air-dry it away from direct heat', 'Store it in a dry, ventilated place', 'Inspect it for rips and broken buckles'], ['Use it as a cockpit cushion', 'Dry-clean it once a season', 'Dry it on the engine or a heater', 'Use it as a fender in a pinch']),
      multiFrom('Why is gear kept stowed in assigned places? (Select all that apply.)', ['So anyone can find it fast in an emergency, even in the dark', 'So it doesn’t fly around when the boat heels or pitches', 'To keep walkways clear of trip hazards'], ['So the boat looks tidy for photos', 'Because Transport Canada inspects locker labels', 'To make the boat go faster']),
      multiFrom('Which belong in a waterproof emergency kit? (Select all that apply.)', ['Handheld VHF', 'Flashlight', 'First-aid kit', 'Whistle', 'Thermal blanket', 'Drinking water'], ['Spare winch handle', 'Bottom paint', 'Deck brush', 'Spinnaker']),
      tf('A PFD that fits you snugly should ride up over your chin when lifted by the shoulders.', false, 'If it rides up past your chin or ears it’s too big or too loose.'),
      { kind: 'match', prompt: 'Match each item to its 6–9 m requirement.', pairs: [['Heaving line', '15 m, buoyant'], ['Flares', '6 (max. 2 smoke)'], ['Fire extinguisher', '5BC'], ['Anchor rode', '15 m']] },
    ],
  },
}
