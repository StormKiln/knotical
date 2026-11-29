import type { Section } from './types'
import { meta } from './meta'
import { BY_THE_LEE, DIRS, PFD_CARE, PFD_IN_WATER, RECOMMENDED_GEAR, SAIL_ALIASES, SAIL_LESSON, SAIL_TERMS } from './terms'
import { Callout, Figure, Legend, Recall, Steps, ExamVsToday } from '../components/ui'
import { AnatomyExplorer, PointsOfSailDial } from '../components/widgets/Sailing'
import { RigExplorer } from '../components/widgets/RigExplorer'
import { ManoeuvreSteps, TackGybe } from '../components/widgets/TackGybe'
import { Link } from 'react-router-dom'
import { SafetyKit } from '../visuals/SafetyKit'
import { PfdFigure } from '../visuals/PfdTypes'
import { labelKit } from '../quiz/labels'
import { KitBuilder } from '../components/widgets/KitBuilder'
import { PfdCheck } from '../components/widgets/PfdCheck'
import { PortStarboardDrill, PositionsDrill, TillerDemo } from '../components/widgets/Positions'
import { FurlerExplorer, FurlExplainer, HeadsailWind, ReefExplorer, SailPartsExplorer, SailPlanExplorer, SheetLeadExplorer } from '../components/widgets/Explainers'
import { WindExplorer } from '../components/widgets/WindExplorer'
import { ByTheLee } from '../components/widgets/ByTheLee'
import { PARTS, MORE_TERMS, PART_TERM_ALIASES } from './parts'
import { HANKED_VS_FURLING, HEADSAILS, MAINSAIL_FITTINGS, REEF_DEFINITION, REEF_TIGHTNESS, RIGS, SAIL_CATEGORIES, SAIL_CATEGORY_ANSWERS, SAIL_PART_ALIASES, SAIL_PART_GROUPS, SAIL_PART_TERMS, SHEET_LEAD, partLesson } from './sails'
import { fill, glossary, list, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'
import { SAIL_TOPICS } from './termTopics'
import { labelBoat, labelDeck, labelDirections, labelFurler, labelPoints, labelRig, labelRigFront, labelSail, labelSailParts, labelSailPlan, labelSheetLead, labelWind } from '../quiz/labels'
import { pick, sample, coin } from '../lib/random'
import type { BankItem, Question } from '../quiz/types'
import { BANDS, POINTS, headingFor, norm, pointOfSail, tackOf, twa } from '../visuals/sailing'
import { windName } from '../visuals/windGeometry'
import { TopBoat } from '../visuals/TopBoat'
import { HeadUpBearAwayFigure, LeewayFigure, PointsStrip, SailingCircleFigure, WindSidesFigure } from '../visuals/WindFigures'
import type { RowBoat } from '../visuals/spec'
import { sailSetItems } from './setQuestions'
import { ORDER_ROW_FRAMES } from '../visuals/tackGybe'

/** one heading on starboard tack for each point of sail, close-hauled to a run (wind from 0°), for the order questions' pictures (#387) */
const POINT_HEADINGS = [313, 295, 270, 228, 188]

/**
 * Tag glossary items with the lesson that teaches each term. `glossary()` returns one item per entry, in order,
 * followed by its matching rounds, which go to `rest`. Generating from the whole list keeps the distractor pool wide.
 */
function tagGlossary(entries: [string, string][], items: BankItem[], lessonOf: (term: string) => string | undefined, rest: string): BankItem[] {
  return items.flatMap((item, i) => inLesson((i < entries.length && lessonOf(entries[i][0])) || rest, [item]))
}

/* ============ 1. Parts of the boat ============ */

const hotspot = (): Question => {
  const p = pick(PARTS)
  const what = p.ask ?? `the ${p.name.toLowerCase().replace(' (corner)', '')}`
  return { kind: 'hotspot', prompt: `Tap ${what} on the diagram.`, target: p.id, explain: `${p.name}: ${p.def}` }
}

const PART_TERMS: [string, string][] = [...PARTS.map(p => [p.name.replace(' (corner)', ''), p.def] as [string, string]), ...MORE_TERMS, ...SAIL_PART_TERMS]

/** Legend rows for these terms, worded as in parts.ts (one wording in one place). */
const termsOf = (names: string[]): [string, string][] => names.map(n => PART_TERMS.find(t => t[0] === n) ?? (() => { throw new Error(`no part term ${n}`) })())

export const parts: Section = {
  ...meta('parts'),
  lessons: [
    {
      id: 'explore',
      title: 'Explore the boat',
      body: (
        <>
          <p>Every part of a boat has a name, and on the water you need them to be instant. “Ease the vang”, “check the turnbuckle”, “fender off the pushpit” only help if everyone knows what they point at. Sailing has a language of its own, and it matters most when conditions are poor: a crew that means exactly the same thing by each word works together faster and avoids accidents. Tap any dot, or pick a name from the list.</p>
          <AnatomyExplorer />
          <h3>The deck from above</h3>
          <p>Seen from above (switch the explorer to <strong>Top</strong>), the deck divides into areas you’ll hear named in every lesson, from bow to stern:</p>
          <Legend items={termsOf(['Foredeck', 'Cabin', 'Hatch', 'Cockpit', 'Lazarette', 'Transom'])} />
          <p>A few more words for the hull and deck:</p>
          <Legend items={termsOf(['Beam', 'Ballast', 'Toe rail', 'Anchor locker', 'Bow roller', 'Sole', 'Cockpit drains'])} />
          <h3>The tiller and rudder</h3>
          <p>Steering with a tiller: push or pull it and the rudder swings the other way, because tiller and blade are one lever pivoting at the transom. Try it, then switch to a wheel.</p>
          <TillerDemo />
          <ExamVsToday
            topic="Spade rudder"
            exam={<>The rudder on the diagram hangs on the transom on pintles and gudgeons: a <strong>transom-hung</strong> rudder, steered with a tiller. Your course materials call this a <em>spade rudder</em>; ask your instructor which name the exam wants.</>}
            today="In most sailing texts a spade rudder is a different design: a blade on a stock under the hull, with no skeg or gudgeons."
          />
        </>
      ),
    },
    {
      id: 'sailtypes',
      title: 'Sail types and headsails',
      body: (
        <>
          <p>A cruising boat carries a whole wardrobe of sails, but every one of them belongs to one of three families. Anything more unusual you meet is a variation on one of these.</p>
          <Recall
            title="The three categories of sail"
            items={SAIL_CATEGORIES.map(c => (
              <>
                <strong>{c.name}</strong>
                {c.name === 'Mainsail' ? '' : ` (or ${c.also.join(', or ')})`}: {c.def.charAt(0).toLowerCase() + c.def.slice(1)}
              </>
            ))}
          />
          <h3>Genoa or working jib?</h3>
          <p>
            The space a headsail fills is the <strong>foretriangle</strong>: the triangle between the forestay, the front of the mast and the deck. A <strong>genoa</strong> is a big jib that is too large for that triangle, so it <strong>overlaps the mainsail</strong> (its clew reaches back past the mast). That extra area makes the boat <strong>faster in light to moderate winds</strong>. A <strong>working jib</strong> is smaller, fits inside the foretriangle, and is the sail for <strong>heavier winds</strong>.
          </p>
          <p>Headsails are rated as a <strong>percentage of the foretriangle</strong>, and numbered from the biggest down:</p>
          <Legend items={HEADSAILS.map(h => [h.name, `${h.pct ? `${h.pct.charAt(0).toUpperCase()}${h.pct.slice(1)} of the foretriangle. ` : 'Much smaller again. '}${h.wind}`])} />
          <p>The course’s picture shows the three sizes nested on one boat, with the foretriangle outlined in yellow. Pick a single sail to see its size on its own, and switch the rig to see how the foretriangle changes.</p>
          <SailPlanExplorer />
          <p>Which one to set depends on the wind. Slide the wind up and watch the headsail change down:</p>
          <HeadsailWind />
          <Callout tone="exam" title="Two ways to say “genoa”">
            <p>Your course materials say a genoa <strong>overlaps the mainsail</strong>; the handout says its clew <strong>reaches back past the mast</strong>. They describe the same sail, so recognise either wording.</p>
          </Callout>
          <ExamVsToday
            topic="Working jib"
            exam={<>Your course materials put a working jib at <strong>about 85% of the foretriangle or less</strong>, and that is the answer to give on the exam.</>}
            today="Many sailmakers call anything up to about 100–105% a working jib, so you may hear bigger figures on the dock."
          />
          <h3>Masthead and fractional rigs</h3>
          <Legend
            items={[
              ['Masthead rig', RIGS.masthead],
              ['Fractional rig', RIGS.fractional],
            ]}
          />
          <p>The boat in the parts diagram is a masthead rig. The boat in your course materials’ headsail picture is a fractional rig.</p>
        </>
      ),
    },
    {
      id: 'headsailgear',
      title: 'Hanked-on, roller furling and the jib sheet',
      body: (
        <>
          <p>There are two ways to fix a headsail to the forestay, and each has its fans.</p>
          <Legend
            items={[
              ['Hanked-on', HANKED_VS_FURLING.hanked],
              ['Roller furling', HANKED_VS_FURLING.furling],
            ]}
          />
          <h3>Roller furling</h3>
          <p>Pull the furling line and the sail rolls up round the forestay; partly furled, it is a reefed headsail:</p>
          <FurlExplainer />
          <p>The roller-furling gear, from the top of the forestay down. The circle is a slice through the foil, showing how the sail is held in it.</p>
          <FurlerExplorer />
          <h3>The jib sheet</h3>
          <p>Whichever kind of headsail you have, its sheet follows the same path from the sail to the crew’s hands:</p>
          <Steps items={SHEET_LEAD.map(([t, d]) => (
            <>
              <strong>{t}</strong>: {d.charAt(0).toLowerCase() + d.slice(1)}
            </>
          ))} />
          <SheetLeadExplorer />
          <p>Bending on (attaching) a hanked-on sail step by step is in Handling under sail.</p>
        </>
      ),
    },
    {
      id: 'sails',
      title: 'Corners, edges and fittings of a sail',
      body: (
        <>
          <p>Every triangular sail has the same three corners and three edges, whether it’s a mainsail, jib or genoa.</p>
          <Legend
            items={[
              ['Head', 'Top corner. The halyard attaches here.'],
              ['Tack', 'Lower front corner. On the mainsail it is fixed to the boom at the gooseneck.'],
              ['Clew', 'Lower back corner. The sheet (jib) or outhaul (main) attaches here.'],
              ['Luff', 'Front edge. Hanks (jib) or slides (main) attach along it.'],
              ['Leech', 'Back edge. Battens sit in pockets along it.'],
              ['Foot', 'Bottom edge.'],
            ]}
          />
          <Callout tone="note" title="Memory hook">
            <p>The wind hits the <strong>luff</strong> first and leaves by the <strong>leech</strong>. “Tack” is used three ways in sailing: this corner of the sail, the manoeuvre of turning through the wind, and which side the wind is coming from (port or starboard tack).</p>
          </Callout>
          <h3>Mainsail fittings</h3>
          <p>A <strong>cringle</strong> is a reinforced ring sewn into a sail. The mainsail has several, each named for its job:</p>
          <Legend items={MAINSAIL_FITTINGS} />
          <p>All the parts of the sails together, as in your course materials’ diagram, with a spinnaker set ahead:</p>
          <SailPartsExplorer />
          <p>
            <strong>Reefing</strong>: {REEF_DEFINITION.charAt(0).toLowerCase() + REEF_DEFINITION.slice(1)} With jiffy (slab) reefing, the first-reef cringles at the luff and leech become the new tack and clew, and the row of <strong>reef points</strong> between them gathers the loose sail. A second row of cringles and reef points higher up waits for a second reef. When to reef and how to tie one in: <Link to={{ pathname: '/s/seamanship', search: '?lesson=reef' }}>Reducing sail</Link>.
          </p>
          <ReefExplorer />
          <p>{REEF_TIGHTNESS.points} {REEF_TIGHTNESS.lines}</p>
        </>
      ),
    },
    {
      id: 'rigging',
      title: 'Standing vs running rigging',
      body: (
        <>
          <p>
            <strong>Standing rigging</strong> is the fixed wire that holds up the mast and the foresail. It doesn’t move while you sail, and it comes in three kinds: the <strong>forestay</strong> (from the bow), the <strong>backstay</strong> (from the stern) and the <strong>shrouds</strong> (from each side, for sideways support). <strong>Upper shrouds</strong> run to the top of the mast over the tips of the <strong>spreaders</strong>; <strong>lower shrouds</strong> join the mast part way down.
          </p>
          <Recall title="Standing rigging: name all three" items={['Forestay', 'Backstay', 'Shrouds']} />
          <p>Seen from ahead, the shrouds make a tall triangle each side of the mast. Switch to the side view for the stays, boom and fittings.</p>
          <AnatomyExplorer views={['front', 'side']} group="rig" />
          <h3>Shroud fittings</h3>
          <p>Follow a shroud from the top of the mast down to the hull and you meet each fitting in turn:</p>
          <Steps
            items={[
              <><strong>Tang</strong>: the fitting on the upper mast that holds the shroud’s top end.</>,
              <><strong>Spreader</strong>: the strut that holds the shroud out from the mast.</>,
              <><strong>Shroud</strong>: the wire itself.</>,
              <><strong>Turnbuckle</strong>: turn its body to set the tension.</>,
              <><strong>Chainplate</strong>: the stainless strap set into the hull. At the bow, the forestay’s chainplate is the <strong>stemhead fitting</strong>.</>,
            ]}
          />
          <ExamVsToday
            topic="Standing rigging"
            exam={<>Your course materials describe the mast as a spar that is part of the standing rig. If you’re asked for the three kinds of standing rigging, the answer is forestay, backstay and shrouds.</>}
            today="Most texts call the mast a spar and keep “standing rigging” for the wires."
          >
            <p>The course also defines <strong>telltales</strong> first as a pair of yarns tied to the shrouds (port and starboard) that show the wind; telltales on a sail are a trimming guide.</p>
          </ExamVsToday>
          <h3>Spars and their fittings</h3>
          <p>The spars and their fittings: the <strong>boom</strong> hangs off the mast on the <strong>gooseneck</strong>, which lets it swing side to side and tilt up and down; the <strong>boom vang</strong> pulls it down; the <strong>topping lift</strong> holds its end up when the main is lowered; the <strong>outhaul</strong> pulls the clew out along it to flatten the foot.</p>
          <p>Try the three moving parts of the rig: turn a turnbuckle and watch the mast straighten, swing the boom on its gooseneck, and compare what the vang and the topping lift each do.</p>
          <RigExplorer />
          <h3>Running rigging</h3>
          <p>
            <strong>Running rigging</strong> is everything you pull on: <strong>halyards</strong> raise sails, <strong>sheets</strong> trim them, and control lines like the <strong>outhaul</strong>, <strong>cunningham</strong>, <strong>boom vang</strong> and <strong>topping lift</strong> shape the sail and hold the boom.
          </p>
          <p>Reducing sail is called reefing. <strong>Roller reefing or furling</strong> rolls the sail up around a stay or spar; <strong>jiffy (slab) reefing</strong> pulls the main’s reef <strong>cringles</strong> down to the boom and gathers the loose cloth with the <strong>reef points</strong> (the inset at the top right of the diagram). The procedure is in <Link to={{ pathname: '/s/seamanship', search: '?lesson=reef' }}>Reducing sail</Link>.</p>
          <Callout tone="note" title="Dock lines">
            <p>A <strong>spring line</strong> runs diagonally fore and aft to stop the boat surging along the dock. A <strong>breast line</strong> runs straight across to hold the boat in. More in Knots, lines and docking.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('explore', Array.from({ length: 24 }, () => hotspot)),
      ...inLesson('explore', [labelBoat]),
      ...inLesson('sails', [labelSail, labelSailParts]),
      ...inLesson('explore', [labelDeck]),
      ...inLesson('rigging', [labelRig, labelRigFront]),
      ...(() => {
        const items = glossary(PART_TERMS, {
          noun: 'part',
          aliases: { ...PART_TERM_ALIASES, ...SAIL_PART_ALIASES },
          groups: [
            ['Roller reefing', 'Roller furling', 'Jiffy (slab) reefing'],
            ['Jib', 'Genoa', 'Storm jib'],
            ['Shrouds', 'Forestay', 'Backstay', 'Standing rigging', 'Upper shrouds', 'Lower shrouds'],
            ['Chainplate', 'Stemhead fitting'],
            ['Hatch', 'Companionway'],
            ['Cockpit', 'Cockpit drains', 'Self-bailing cockpit', 'Sole'],
            ['Bow', 'Bow roller', 'Anchor locker'],
            ['Halyards', 'Sheets', 'Running rigging', 'Outhaul', 'Cunningham', 'Topping lift', 'Boom vang'],
            ['Hanks', 'Slides'],
            ['Tiller', 'Wheel'],
            ['Cringles', 'Reef points'],
            ['Hull', 'Keel', 'Ballast'],
            ['Pintle', 'Gudgeon'],
            ...SAIL_PART_GROUPS,
            ['Telltales', 'Shroud telltales'],
            ['Stern', 'Transom'],
            ['Deck', 'Foredeck', 'Toe rail'],
          ],
        })
        return tagGlossary(PART_TERMS, items, partLesson, 'explore')
      })(),
      ...inLesson('explore', [
        fill('Name the part: the pin, usually on the rudder, that drops into a socket to hang the rudder.', ['pintle', 'pintles'], 'Pintle: the pin. It drops into a gudgeon, the socket (eye), usually on the transom. Handout exam figure: pintle 1, gudgeon 16.', 'Type the part'),
        fill('Name the part: the socket (eye), usually on the transom, that the rudder’s pin drops into.', ['gudgeon', 'gudgeons'], 'Gudgeon: the socket. The pin that drops into it is the pintle.', 'Type the part'),
        fill('Name the part: the swivelling joint that connects the boom to the mast.', ['gooseneck'], 'Gooseneck: the universal joint at the front of the boom.', 'Type the part'),
        fill('Name the part: the strong metal strap bolted to the hull where a shroud is anchored.', ['chainplate', 'chain plate', 'chainplates'], 'Chainplate: bolted to the hull (or a bulkhead); the turnbuckle at the foot of the shroud connects to it.', 'Type the part'),
        fill('Name the part: the threaded adjuster used to set the tension of a shroud or stay.', ['turnbuckle', 'turnbuckles', 'rigging screw', 'bottlescrew'], 'Turnbuckle (also called a rigging screw): it sits between the shroud and the chainplate.', 'Type the part'),
        fill('Name the part: the fitting on the mast where standing rigging is attached.', ['tang', 'tangs'], 'Tang: a metal fitting on the mast for the shrouds and stays.', 'Type the part'),
        fill('Name the part: the hatch and steps leading from the cockpit down into the cabin.', ['companionway', 'companion way'], 'Companionway: the entrance to the cabin from the cockpit.', 'Type the part'),
        tf('Gudgeons are the pins and pintles are the sockets they drop into.', false, 'It’s the other way round: pintles are the pins and gudgeons are the sockets. Usually the pintles are on the rudder and the gudgeons on the transom.'),
        tf('A self-bailing cockpit drains water overboard on its own.', true, 'Its floor is above the waterline and it has drains, so water runs straight back overboard.'),
      ]),
      ...inLesson('sails', [
        fill('Name the sail: a large headsail whose clew reaches back past the mast.', ['genoa', 'jenny', 'genoa jib'], 'A genoa overlaps the mast; a jib doesn’t. The handout’s exam figure labels the headsail a genoa.', 'Type the sail'),
        mc('Which corner of a sail does the halyard attach to?', 'Head', ['Tack', 'Clew', 'Luff'], 'The halyard hoists the sail by its head, the top corner. The tack is the lower front corner and the clew the lower back corner; the luff is an edge, not a corner.'),
        mc('Battens are found along which edge of the sail?', 'Leech', ['Luff', 'Foot', 'Head'], 'Battens sit in pockets along the leech (back edge) to help it hold its shape.'),
        fill('Name the fitting: the reinforced ring at the head of the mainsail that the main halyard attaches to.', ['head cringle', 'head ring'], 'The head cringle. Every corner of a sail has a cringle; the halyard shackles to the one at the head.', 'Type the fitting'),
        fill('Name the fittings along the mainsail’s luff that run up a track on the mast.', ['slides', 'slide', 'sail slides', 'luff slides'], 'Slides. A jib’s luff clips to the forestay with hanks instead.', 'Type the fitting'),
        mc('Short battens that sit only in pockets along the leech are called…', 'Partial battens', ['Full-length battens', 'Reef points', 'Telltales'], 'Partial battens stop short of the luff; full-length battens run right across the sail.'),
        mc('On the mainsail, the outhaul attaches to which cringle?', 'The clew', ['The tack', 'The head', 'The Cunningham cringle'], 'The outhaul pulls the clew out along the boom. The tack is fixed at the gooseneck and the halyard is on the head.'),
        mc('Where is the tack of the mainsail attached?', 'At the gooseneck, at the front of the boom', ['At the end of the boom, by the outhaul', 'To the main halyard', 'To the topping lift'], 'The tack cringle fixes the mainsail to the boom at the gooseneck. The clew is at the outboard end, on the outhaul.'),
        fill('When you reef, which reinforced rings at the luff and leech are pulled down to the boom?', ['reef cringles', 'reef cringle', 'reefing cringles', 'cringles', 'cringle', 'grommets', 'grommet', 'reef grommets', 'reefing grommets'], 'The reef cringles, also called grommets: they become the new tack and clew of the reefed sail.', 'Type the fitting'),
        mc('How tight should you tie the reef points?', 'Loosely, just cradling the loose sail', ['As tight as you can get them', 'Tighter than the luff and leech reef lines', 'Leave them untied'], `${REEF_TIGHTNESS.points} ${REEF_TIGHTNESS.lines}`),
        tf('When you tie in a reef, the reef lines at the luff and leech should be as tight as you can get them.', true, `True. ${REEF_TIGHTNESS.why}`),
      ]),
      ...inLesson('sailtypes', [
        labelSailPlan,
        list('What are the three main categories of sails?', SAIL_CATEGORY_ANSWERS, 'Mainsail; headsail (also called a foresail: jibs and genoas); and spinnaker (a downwind sail, nicknamed the kite). Other sails are variations of these three.', { noun: 'category', key: 'sail-categories-three' }),
        mc('What are the three main categories of sails?', 'Mainsail, headsail and spinnaker', ['Mainsail, genoa and jib', 'Jib, genoa and storm jib', 'Mainsail, jib and storm jib'], 'Mainsail, headsail (foresail) and spinnaker (downwind sail, or kite). Jibs, genoas and storm jibs are all headsails.'),
        fill('Sailors often call the spinnaker the _____.', ['kite'], 'Kite: the spinnaker, or downwind sail, is nicknamed the kite.', 'Type the nickname'),
        fill('The headsail is also called the _____.', ['foresail', 'fore sail'], 'Headsail and foresail mean the same thing: any sail set in front of the mast.', 'Type the other name'),
        mc('Choose the right word: a genoa’s larger surface area _____ the speed of the boat in light to moderate winds.', 'Increases', ['Decreases'], 'Increases: more sail area means more drive when there isn’t much wind. In heavier winds you change down to a smaller working jib.'),
        fill('In light to moderate winds, which headsail gives more speed: the genoa or the working jib?', ['genoa', 'the genoa', 'jenny'], 'The genoa: its bigger area gives more drive in light to moderate winds. The working jib is for heavier winds.', 'Type the sail'),
        fill('Name the headsail: smaller than a genoa and normally used in heavier winds.', ['working jib', 'jib', '#3', '#3 jib', 'number 3', 'number 3 jib', '3 jib'], 'A working jib (the #3): about 85% of the foretriangle or less, for heavier winds.', 'Type the sail'),
        fill('Name the area bounded by the forestay, the mast and the deck.', ['foretriangle', 'fore triangle', 'the foretriangle'], 'The foretriangle. Headsails are measured as a percentage of it.', 'Type the term'),
        mc('Headsails are rated as a percentage of what?', 'The foretriangle', ['The mainsail’s area', 'The boat’s length', 'The height of the mast'], 'The foretriangle, the area between the forestay, mast and deck. A 100% headsail would just fill it; a #1 genoa is about 155%.'),
        num('A #1 genoa is approximately what percentage of the foretriangle?', 155, '%', 'About 155%. A #2 genoa is about 125–140% and a working jib 85% or less.', 10),
        mc('Approximately how big is a #2 genoa, as a percentage of the foretriangle?', '125–140%', ['About 155%', '85% or less', 'About 100%'], 'A #2 genoa is generally 125–140% of the foretriangle. The #1 is about 155%; a working jib is 85% or less.'),
        mc('According to your course materials, a working jib is typically what size?', '85% of the foretriangle or less', ['About 155% of the foretriangle', '125–140% of the foretriangle', 'Exactly the size of the mainsail'], 'About 85% of the foretriangle or less. (Many sailmakers quote up to about 100–105%, but write 85% or less on the exam.)'),
        { kind: 'order', prompt: 'Put the headsails in order from largest to smallest.', items: HEADSAILS.map(h => h.name), explain: 'Headsails are numbered from the biggest down: #1 genoa (about 155%), #2 genoa (125–140%), #3 working jib (85% or less), #4 storm jib.' },
        { kind: 'match', prompt: 'Match each headsail number to its sail.', pairs: [['#1', 'Largest genoa'], ['#2', 'Smaller genoa'], ['#3', 'Working jib'], ['#4', 'Storm jib']], explain: 'Numbered from biggest to smallest: #1 and #2 genoas, #3 working jib, #4 storm jib.' },
        mc('Which headsail overlaps the mainsail?', 'Genoa', ['Working jib', 'Storm jib', 'Spinnaker'], 'A genoa is a large jib that overlaps the mainsail (its clew reaches back past the mast). A working jib and storm jib fit inside the foretriangle.'),
        tf('On a fractional rig, the forestay runs all the way to the top of the mast.', false, 'False. On a masthead rig the forestay runs all the way to the top of the mast; on a fractional rig it meets the mast some way below the top.'),
        fill('Name the kind of rig whose forestay meets the mast below the top of the mast.', ['fractional rig', 'fractional', 'fractional rigged'], 'A fractional rig. If the forestay runs to the very top, it’s a masthead rig.', 'Type the rig'),
      ]),
      ...inLesson('headsailgear', [
        labelFurler,
        labelSheetLead,
        mc('Which kind of headsail usually performs better, because it sets a better airfoil shape?', 'Hanked-on', ['Roller furling'], 'Hanked-on sails usually set a better shape and perform better. Roller-furling sails are easier to handle.'),
        mc('Which kind of headsail can be rolled up or let out from the cockpit?', 'Roller furling', ['Hanked-on'], 'Roller furling: pull the furling line to roll the sail up round the forestay, all from the cockpit. A hanked-on sail has to be raised and lowered by hand.'),
        tf('A hanked-on headsail has to be raised and lowered by hand.', true, 'True: hanked-on sails are pulled up and down manually, usually from the foredeck.'),
        { kind: 'order', prompt: 'Put the jib sheet’s path in order, from the sail to where it is made fast.', items: ['Shackle at the clew', 'Jib sheet', 'Fairlead', 'Winch', 'Cleat'], explain: 'The sheet is shackled (or tied) to the clew, runs aft through the fairlead, round the winch, and is made fast on the cleat.' },
        fill('Name the part of a roller furler: the reel at the foot of the forestay that the furling line turns.', ['drum', 'furling drum'], 'The drum. Pulling the furling line turns it and rolls the sail round the foil.', 'Type the part'),
        fill('Name the part of a roller furler: the fitting at the top of the sail that lets it turn without twisting the halyard.', ['swivel', 'halyard swivel'], 'The swivel: the sail and foil turn below it while the halyard stays still.', 'Type the part'),
      ]),
      ...inLesson('rigging', [
        list('Name the three kinds of standing rigging that support the mast.', [['forestay', 'fore stay'], ['backstay', 'back stay'], ['shrouds', 'shroud']], 'The forestay runs from the masthead to the bow, the backstay to the stern, and the shrouds down each side to the deck. Together they hold the mast up; they stay fixed while you sail.', { noun: 'kind', key: 'standing-rigging-three' }),
        fill('Name the type of reefing: lower the mainsail partway, haul the luff and leech cringles down to the boom, and tie up the loose cloth.', ['jiffy reefing', 'jiffy', 'slab', 'jiffy or slab reefing'], 'Jiffy (slab) reefing. Roller reefing rolls the sail around a spar or stay instead; roller furling rolls a headsail around the forestay.', 'Type the kind of reefing'),
        mc('Which of these is standing rigging?', 'Shrouds', ['Halyards', 'Sheets', 'Outhaul'], 'Standing rigging is the fixed wire that holds the mast up: shrouds and stays. Halyards, sheets and the outhaul are running rigging, adjusted while sailing.'),
        mc('Which of these is running rigging?', 'Halyards', ['Forestay', 'Shrouds', 'Backstay'], 'Halyards raise the sails and are adjusted while sailing, so they are running rigging. Forestay, backstay and shrouds are standing rigging.'),
      ]),
      // Rig interactions (#148): Part B slides 8, 9, 16
      ...inLesson('rigging', [
        mc('Which line pulls the boom down, flattening the mainsail?', 'Boom vang', ['Topping lift', 'Outhaul', 'Halyard'], 'The boom vang is a block and tackle from the base of the mast to part way along the boom. Pulling it on holds the boom down. The topping lift does the opposite job: it holds the boom up.'),
        mc('The mainsail is lowered. What stops the aft end of the boom dropping into the cockpit?', 'Topping lift', ['Boom vang', 'Outhaul', 'Cunningham'], 'The topping lift supports the aft end of the boom when the mainsail is down or off the boat. The vang only pulls the boom down.'),
        mc('How do you tighten a shroud at its turnbuckle?', 'Rotate the turnbuckle’s body', ['Pull on the shroud', 'Turn the chainplate', 'Loosen the tang'], 'You rotate the frame (body) of the turnbuckle. That draws the two ends together, shortening the shroud and tightening it. The mast straightens as the shrouds come up tight.'),
        tf('The gooseneck lets the boom swing from side to side and also tilt up and down.', true, 'True. The gooseneck is a hinge-like fitting joining the boom to the mast, working like an elbow: the forearm swings sideways and lifts on the same joint.'),
        fill('Name the hinge-like fitting that joins the front end of the boom to the mast.', ['gooseneck', 'goose neck', 'goosenecks'], 'The gooseneck: it lets the boom pivot side to side and up and down.', 'Type the part'),
        tf('The topping lift is tightened to flatten the mainsail while sailing.', false, 'False. The topping lift holds the boom up when the main is down, and is eased while you sail. The boom vang and outhaul are the controls that shape the mainsail.'),
      ]),
      // Section I Part A deck: recall items (#103)
      ...inLesson('explore', [
        { ...tf('The bow is the rear part of the hull.', false, 'False: the bow is the forward (front) part of the hull, shaped to cut through the water. The rear part is the stern. (Course quiz, Part A.)'), key: 'deckA:bow-rear' },
        fill('Name the part: the forward part of the hull, shaped to cut through the water, where the forestay is attached.', ['bow'], 'Bow: the forward part of the hull. The forestay is attached there, and it often has an anchor locker and a bow roller.', 'Type the part'),
        fill('Name the part: the back part of the hull, where the backstay is attached and a stern-hung rudder’s gudgeons are mounted.', ['stern'], 'Stern: the back (aft) part of the hull. Its back face is the transom.', 'Type the part'),
        fill('Name the part: the low raised edge along both sides of the deck where the hull meets it.', ['toe rail', 'toerail', 'toe-rail', 'toe rails'], 'Toe rail: usually aluminum, sometimes wood or moulded fibreglass. It runs the full length of the boat on both sides.', 'Type the part'),
        fill('Name the part: the surface that closes off the stern, the back face of the hull.', ['transom'], 'Transom: it can be flat or curved, upright or raked. A transom-hung rudder hangs on it by pintles and gudgeons.', 'Type the part'),
        fill('Name the part: the deck at the front of the boat, forward of the cabin.', ['foredeck', 'fore deck', 'fore-deck'], 'Foredeck: where the crew work the anchor and the headsail.', 'Type the part'),
        fill('Name the part: a storage locker under the cockpit seats, whose lid you sit on.', ['lazarette', 'lazaret', 'lazarette locker', 'lazarettes', 'cockpit locker'], 'Lazarette: a storage locker for gear; its lid doubles as a seat.', 'Type the part'),
        fill('Name the part: the sealable door and sliding cover that close off the cabin from the cockpit.', ['hatch', 'companionway hatch', 'companionway', 'hatches'], 'Hatch: on the course’s deck plan it is the hatch to the companionway, the way below.', 'Type the part'),
        fill('Name the part: the stainless-steel guard rail around the stern.', ['pushpit'], 'Pushpit: the stern’s guard rail. The one around the bow is the pulpit.', 'Type the part'),
        fill('Name the part: the stainless-steel guard rail around the bow.', ['pulpit', 'bow pulpit'], 'Pulpit: the bow’s guard rail, where the lifelines start. The one around the stern is the pushpit.', 'Type the part'),
        fill('Name the parts: the stainless upright posts along the deck edge that hold up the lifelines.', ['stanchions', 'stanchion'], 'Stanchions: they support the lifelines every few feet between the pushpit and the pulpit.', 'Type the parts'),
        fill('The lifelines run from the pushpit at the stern to the _____ at the bow.', ['pulpit', 'bow pulpit'], 'The pulpit. Lifelines run from the pushpit (stern) to the pulpit (bow), held up by the stanchions in between.', 'Type the part'),
        fill('Name the term: the weight carried low in the boat, mostly in the keel, that stops it capsizing.', ['ballast'], 'Ballast: it resists the heeling force of wind and waves on the beam.', 'Type the term'),
        fill('Name the term: the width of the boat at its widest point.', ['beam'], 'Beam: usually near the shrouds, about halfway along. The word is also used for the side of the boat (wind “on the beam”).', 'Type the term'),
        multiFrom('What does the keel do? (Select all that apply.)', ['Carries ballast, so the boat doesn’t capsize', 'Steadies the boat from side to side', 'Resists leeway (sliding sideways)'], ['Steers the boat', 'Holds up the mast', 'Keeps the cockpit dry'], 'The keel’s ballast keeps the boat upright against wind and waves on the beam, and its fin steadies the boat and resists leeway. The rudder steers; the standing rigging holds up the mast.'),
        multiFrom('What is found at the bow? (Select all that apply.)', ['The forestay’s attachment', 'The anchor locker', 'The bow roller', 'The pulpit'], ['The backstay’s attachment', 'The rudder’s gudgeons', 'The pushpit', 'The lazarettes'], 'At the bow: the forestay (on the stemhead fitting), the anchor locker for the rode, the bow roller that carries the anchor, and the pulpit. The backstay, gudgeons, pushpit and lazarettes are aft.'),
        multiFrom('What is found at the stern? (Select all that apply.)', ['The backstay’s attachment', 'The gudgeons for a transom-hung rudder', 'The pushpit', 'The transom'], ['The forestay’s attachment', 'The bow roller', 'The anchor locker', 'The pulpit'], 'At the stern: the backstay, the gudgeons that hang a transom-hung rudder, the pushpit and the transom itself. The forestay, bow roller, anchor locker and pulpit are at the bow.'),
        mc('Going ahead, you push the tiller to port. Which way does the bow turn?', 'To starboard', ['To port', 'It doesn’t turn; only the stern moves', 'It depends on the wind'], 'The tiller swings the rudder the opposite way, so the bow turns away from the tiller: tiller to port, bow to starboard. A wheel works the other way round: turn it the way you want the bow to go.'),
      ]),
      // Section I Part B deck: recall items (#121, #118)
      ...inLesson('rigging', [
        fill('Name the stay: the wire that supports the mast from the bow.', ['forestay', 'fore stay', 'head stay'], 'Forestay: masthead to the bow (on the stemhead fitting). The headsail is set on it.', 'Type the stay'),
        fill('Name the stay: the wire that supports the mast from the stern.', ['backstay', 'back stay'], 'Backstay: masthead to the stern.', 'Type the stay'),
        fill('Name the wires that support the mast from side to side.', ['shrouds', 'shroud'], 'Shrouds: one or more each side. With the forestay and backstay they make up the standing rigging.', 'Type the wires'),
        fill('Name the line: it holds up the aft end of the boom when the mainsail is down or off the boat.', ['topping lift', 'toppinglift', 'topping-lift'], 'Topping lift: from the masthead to the end of the boom.', 'Type the line'),
        fill('Name the line: it pulls the clew out to the end of the boom and flattens the foot of the mainsail.', ['outhaul', 'out haul'], 'Outhaul: tighten it to flatten the foot, ease it for a fuller sail.', 'Type the line'),
        fill('Name the fitting: a block and tackle from the base of the mast to part way along the boom that pulls the boom down.', ['boom vang', 'vang', 'kicker', 'boomvang', 'kicking strap'], 'Boom vang (kicker): it stops the boom rising, which keeps the mainsail’s leech from twisting open.', 'Type the fitting'),
        fill('Name the fitting: where the forestay is attached at the bow.', ['stemhead fitting', 'stemhead', 'stem fitting', 'stem head fitting', 'stemhead chainplate'], 'Stemhead fitting: the forestay’s chainplate, at the top of the stem.', 'Type the fitting'),
        fill('Name the parts: horizontal struts that hold the shrouds out from the mast.', ['spreaders'], 'Spreaders: holding the shrouds out widens their angle to the mast, which makes the rig stronger.', 'Type the parts'),
        fill('Name the yarns or fabric strips tied in pairs to the port and starboard shrouds to show the wind.', ['telltales', 'telltale', 'tell tales', 'tell-tales', 'shroud telltales'], 'Telltales: the course defines them on the shrouds first. They are also sewn near a sail’s luff as a trimming guide.', 'Type the name'),
        mc('Where does the course say telltales are tied, and how are they used?', 'On the shrouds, in pairs: one on the port shroud, one on the starboard', ['On the backstay, one at the top and one at the bottom', 'On the boom end, to show the sail’s twist', 'On the stanchions, one at each post along the lifelines'], 'Shroud telltales are tied in pairs, port and starboard, and stream out to show the wind. Telltales can also be attached to a sail as a guide to trim.'),
        tf('Telltales tied to the shrouds show which way the wind is blowing over the boat.', true, 'They stream away from the wind, so a glance at the shrouds tells you where it is coming from.'),
        mc('How do you adjust a turnbuckle?', 'Rotate its body (frame) to shorten or lengthen it', ['Slide it up or down the shroud', 'Tighten the clevis pin at the chainplate', 'Haul on a tackle at the masthead'], 'Turning the body screws both threaded ends in or out together, tightening or easing the shroud or stay. It sits between the wire and the chainplate.'),
        {
          kind: 'order',
          prompt: 'Follow a shroud from the top of the mast down to the hull. Put the parts in order.',
          items: ['Tang', 'Shroud', 'Turnbuckle', 'Chainplate', 'Hull'],
          explain: 'The tang on the mast holds the shroud’s top end; the shroud (held out by a spreader) runs down to a turnbuckle for tension, which is pinned to a chainplate set into the hull.',
        },
        multiFrom('Which of these are standing rigging? (Select all that apply.)', ['Forestay', 'Backstay', 'Shrouds'], ['Halyards', 'Sheets', 'Outhaul', 'Topping lift'], 'Standing rigging is the fixed wire holding up the mast and foresail: forestay, backstay and shrouds. Halyards, sheets, outhaul and topping lift are running rigging, worked while sailing.'),
        fill('Name the parts: the openings in the cockpit floor that let water run straight back out, which make it self-bailing.', ['cockpit drains', 'drains', 'cockpit drain', 'scuppers'], 'Cockpit drains in the sole let water run straight back out on its own.', 'Type the parts'),
      ]),
    ],
  },
}

/* ============ 2. Points of sail ============ */



const ORDER = ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Running'] as const

/** Two boats on the same tack, one clearly further downwind (handout sample exam, Section A, question 6). */
const leewardQ = (): Question => {
  const starboard = coin()
  const a = 45 + Math.round(Math.random() * 40) // both on the same point of sail or close to it
  const heading = starboard ? norm(-a) : norm(a)
  const up = { x: 110 + Math.round(Math.random() * 180), y: 60 + Math.round(Math.random() * 30) }
  const down = { x: Math.min(330, Math.max(70, up.x + (Math.random() < 0.5 ? -1 : 1) * (60 + Math.round(Math.random() * 50)))), y: up.y + 120 + Math.round(Math.random() * 40) }
  const [windLabel, leeLabel] = coin() ? ['A', 'B'] : ['B', 'A']
  const boats: RowBoat[] = [
    { ...up, heading, type: 'sail' as const, label: windLabel },
    { ...down, heading, type: 'sail' as const, label: leeLabel },
  ].sort((p, q) => p.label.localeCompare(q.label))
  const askLee = coin()
  const ans = askLee ? leeLabel : windLabel
  return mc(
    `Both boats are on ${tackOf(heading)} tack, with the wind from the top of the picture. Which boat is ${askLee ? 'leeward' : 'windward'}?`,
    `Boat ${ans}`,
    [`Boat ${ans === 'A' ? 'B' : 'A'}`],
    `Boat ${leeLabel} is further downwind (lower in the picture, away from where the wind comes from), so it is the leeward boat; Boat ${windLabel} is the windward boat. On the same tack the windward boat keeps clear (Collision Regulations, Rule 12). Handout, Section A Q6.`,
    { type: 'row', scenario: { boats } },
  )
}


/* ---- Section I Part D and E deck quizzes (#107, #116) ---- */

const WIND_ADJ_ALT: Record<string, string[]> = {
  N: ['north', 'northerly', 'N'],
  NE: ['northeast', 'north east', 'north-east', 'northeasterly', 'north easterly', 'north-easterly', 'NE'],
  E: ['east', 'easterly', 'E'],
  SE: ['southeast', 'south east', 'south-east', 'southeasterly', 'south easterly', 'south-easterly', 'SE'],
  S: ['south', 'southerly', 'S'],
  SW: ['southwest', 'south west', 'south-west', 'southwesterly', 'south westerly', 'south-westerly', 'SW'],
  W: ['west', 'westerly', 'W'],
  NW: ['northwest', 'north west', 'north-west', 'northwesterly', 'north westerly', 'north-westerly', 'NW'],
}

/** Compass picture: name the wind (Part D quiz: wind is named for where it blows from). */
const nameTheWindQ = (): Question => {
  const from = pick([0, 45, 90, 135, 180, 225, 270, 315])
  const n = windName(from)
  const to = windName(from + 180)
  return {
    ...fill('The arrow shows the wind. What do sailors call this wind? (e.g. “a south wind”)', WIND_ADJ_ALT[n.short].flatMap(w => [w, `${w} wind`]), `It blows from the ${n.word} towards the ${to.word}, and wind is always named for where it comes from: a ${n.word} (${n.adj}) wind. Section I Part D.`, 'Type the wind’s name'),
    key: 'name-the-wind',
    visual: { type: 'windfrom', from },
  }
}

/** Picture: is this boat heading up or bearing away? (Part D, slides 15–16). */
const turnQ = (): Question => {
  const up = coin()
  const p = pick(['Close reach', 'Beam reach', 'Broad reach'] as const)
  const heading = headingFor(p, coin() ? 'port' : 'starboard')
  return {
    ...fill('The wind blows from the top. The arrow shows the boat turning. Is it heading up or bearing away?', up ? ['heading up', 'luffing up', 'luff up'] : ['bearing away', 'bear away', 'bearing off', 'bear off'], up ? 'Heading up: the bow turns towards the direction the wind is coming from (Section I Part D). Sheets are hardened as you go.' : 'Bearing away (bearing off): the bow turns away from the direction the wind is coming from (Section I Part D). Sheets are eased as you go.', 'Heading up or bearing away?'),
    key: 'turn-up-or-away',
    visual: { type: 'turn', heading, up },
  }
}

/** Read the point of sail from an angle given in words, not a picture (Part E, slides 16–21). */
const angleQ = (): Question => {
  const p = pick(POINTS)
  const a = { 'Close-hauled': 45, 'Close reach': pick([55, 60, 65, 70, 75]), 'Beam reach': 90, 'Broad reach': pick([110, 120, 130, 140, 150]), Running: pick([170, 175, 180]) }[p]
  const name = pointOfSail(a)
  return {
    ...mc(`The wind is about ${a}° off the bow. Which point of sail is the boat on?`, name, ORDER.filter(o => o !== name), `${name}: ${BANDS.find(b => b.name === name)!.range} (Section I Part E). The bands run on from one to the next: close-hauled up to about 50°, close reach 50–80°, beam reach 80–100°, broad reach 100–160°, and a run 160–180°. Their edges are approximate.`),
    key: 'angle-to-point',
  }
}

/** On a run the tack is named opposite the boom (Part E, slides 8, 21). */
const runTackQ = (): Question => {
  const boom = coin() ? 'starboard' : 'port'
  const tack = boom === 'starboard' ? 'Port tack' : 'Starboard tack'
  return {
    ...mc(`A boat is on a run, wind dead astern, with the boom out to ${boom}. Which tack is it on?`, tack, [tack === 'Port tack' ? 'Starboard tack' : 'Port tack', 'Neither: a run has no tack']),
    explain: `On a run the tack is named for the side opposite the boom: boom to ${boom}, so ${tack.toLowerCase()} (Section I Part E, the deck's secondary definition of tack).`,
    key: 'run-tack-boom',
  }
}

export const sailing: Section = {
  ...meta('sailing'),
  lessons: [
    {
      id: 'directions',
      title: 'Directions on board',
      body: (
        <>
          <p>Directions on a boat are relative to the boat, not the compass. <strong>Forward</strong> and <strong>aft</strong> are directions on board. <strong>Ahead</strong>, <strong>astern</strong> and <strong>abeam</strong> describe things off the boat.</p>
          <Figure caption="Looking down on the boat: anything out to the side at right angles is abeam.">
            <svg viewBox="0 0 460 270" className="dir-svg" role="img" aria-label="Ahead, abeam, astern, forward, amidships and aft">
              <rect width="460" height="270" rx="12" fill="#cfe6f3" />
              <TopBoat x={230} y={140} heading={0} scale={2.4} showSails={false} />
              <g className="dir-labels">
                <text x="230" y="30" textAnchor="middle">Ahead</text>
                <text x="230" y="258" textAnchor="middle">Astern</text>
                <text x="44" y="145" textAnchor="middle">Abeam</text>
                <text x="416" y="145" textAnchor="middle">Abeam</text>
                <text x="276" y="92">Forward ↑</text>
                <text x="276" y="122">Amidships</text>
                <text x="276" y="198">Aft ↓</text>
                <text x="186" y="145" textAnchor="end" className="port">Port</text>
                <text x="274" y="145" className="starboard">Starboard</text>
              </g>
              <path d="M230 38 V50 M230 230 V218 M80 140 H118 M380 140 H352" stroke="#0f3a5c" strokeWidth="2" />
            </svg>
          </Figure>
          <p>The words split two ways. <strong>Forward</strong>, <strong>amidships</strong> and <strong>aft</strong> are places on board; <strong>ahead</strong>, <strong>astern</strong> and <strong>abeam</strong> are out in the water. Mixing the two is the classic exam trap. Drill it:</p>
          <PositionsDrill />
          <Callout tone="note" title="Port or starboard?">
            <p>“Port” and “left” both have four letters, and port wine is red: the port sidelight is red, starboard is green. Don’t mix this up with buoys, which follow their own system (port-hand buoys are green).</p>
          </Callout>
          <p>At night you can’t see a boat’s shape, only its lights: red on the port side, green on starboard. Practise telling which side of another boat you’re looking at, by day and by night:</p>
          <PortStarboardDrill />
        </>
      ),
    },
    {
      id: 'wind',
      title: 'Wind and the boat',
      body: (
        <>
          <p>Every sailing word starts from the wind, so first get its name right. Wind is always named for the direction it blows <strong>from</strong>: a wind blowing from the north, towards the south, is a <strong>north wind</strong> (a northerly).</p>
          <p>
            <strong>Windward</strong> (also <strong>upwind</strong> or <strong>to weather</strong>) is towards the wind; <strong>leeward</strong> (said “lew-ard”; also <strong>downwind</strong> or the <strong>lee</strong>) is away from it. On board, the windward side is the one nearest the wind and the leeward side the one away from it. Sailors use them as reference points: “an island to windward”, “take the leeward winch”.
          </p>
          <Figure caption="The wind is named for where it comes from. The side of the boat nearest it is the windward side; the far side is the leeward side.">
            <WindSidesFigure />
          </Figure>
          <h3>Leeway</h3>
          <p>
            The wind pushes sideways on the sails and the hull, so over time a boat slides to leeward as well as forward. That sideways slip is <strong>leeway</strong>. Your <strong>heading</strong> is where the bow points (the course you mean to steer); your <strong>course over ground</strong> is the track you actually make, a little downwind of it. The slower you move through the water, the more leeway you make.
          </p>
          <Figure caption="Leeway: the boat points along its heading but slides along its course over ground, a little downwind.">
            <LeewayFigure />
          </Figure>
          <Callout tone="warn" title="Lee shore: know where you’d drift">
            <p>A <strong>lee shore</strong> is whatever is downwind of you: the shore, but also another boat, a dock, a large buoy or a shipping lane. Leeway (and, near land, breaking waves) carries you onto it. Being <strong>in the lee of the shore</strong> is the opposite: the land is upwind of you (a <strong>weather shore</strong>) and shelters you from big waves. More in Seamanship, “The lee shore”.</p>
          </Callout>
          <h3>Heading up and bearing away</h3>
          <p>
            Turning the bow towards the wind is <strong>heading up</strong>; turning it away is <strong>bearing away</strong> (also <strong>bearing off</strong>). Head up as far as you can while the sails still drive the boat and you are <strong>close-hauled</strong>. Any further and you stop: in irons.
          </p>
          <Figure caption="Heading up turns the bow towards the wind; bearing away (bearing off) turns it away.">
            <HeadUpBearAwayFigure />
          </Figure>
          <p>Now try it. Turn the wind and watch its name, the windward and leeward sides and the tack change; then head up and bear away, and switch on leeway to see the boat slide off its heading.</p>
          <WindExplorer />
          <Legend items={SAIL_TERMS.filter(t => SAIL_LESSON[t[0]] === 'wind').map(([a, b]) => [a, b])} />
        </>
      ),
    },
    {
      id: 'circle',
      title: 'The sailing circle',
      body: (
        <>
          <p>The <strong>sailing circle</strong> is an imaginary circle drawn round the boat, with the wind blowing from the top. It shows where a boat can and can’t sail, and gives each direction a name.</p>
          <p>A boat can’t sail straight into the wind. The area about 45° either side of the wind, roughly a quarter of the circle (about 90° in all), is the <strong>no-go zone</strong>. Keep heading up into it and the sails stop driving the boat: you’re <strong>in irons</strong>, head to wind. Sailing as close to the edge of it as you can, about 40–45° off the wind on a typical cruising boat, with the sails pulled in near the centreline, is <strong>close-hauled</strong>.</p>
          <h3>The points of sail</h3>
          <p>
            There are <strong>five points of sail on each tack</strong>: close-hauled, close reach, beam reach, broad reach and run, the same on both sides of the circle. Boats on the right of it have the wind over their port side and are on <strong>port tack</strong>; boats on the left are on <strong>starboard tack</strong>.
          </p>
          <Figure caption="The sailing circle: five points of sail on each tack, mirrored either side of the wind, and one boat in irons in the no-go zone. Notice how far out the sails are on each point.">
            <SailingCircleFigure />
          </Figure>
          <ul>
            <li><strong>Close-hauled</strong>: as close to the wind as you can sail, from the edge of the no-go zone to about 50° off the wind (the slides’ quiz says a typical cruiser points about 40–45° at best).</li>
            <li><strong>Close reach</strong>: borne away a little, wind still ahead of the beam, roughly 50–80°.</li>
            <li><strong>Beam reach</strong>: wind on the beam, roughly 80–100°.</li>
            <li><strong>Broad reach</strong>: wind aft of the beam, roughly 100–160°. From here on you are sailing downwind.</li>
            <li><strong>Run</strong>: wind over the stern, roughly 160–180°, on either tack.</li>
          </ul>
          <p>The bands meet edge to edge, and the edges are approximate: a boat at 48° is still close-hauled, and one at exactly 80°, 100° or 160° is on the line between two points.</p>
          <p>Bear away from close-hauled and you ease the sails out point by point until, past the run, the boom gybes across and you are on the other tack. Head back up and you trim them in again until they are close to the centreline and you are close-hauled.</p>
          <PointsStrip />
          <PointsOfSailDial />
          <h3>Port and starboard tack</h3>
          <p>
            Which <strong>tack</strong> you’re on depends on which side the wind comes over. Wind over the starboard side: <strong>starboard tack</strong>, with the boom out to port. Wind over the port side: <strong>port tack</strong>, boom out to starboard. On a run, when the wind is dead astern, the tack is named for the side <em>opposite</em> the boom: boom out to starboard, port tack. Often the jib is set out on the other side from the main to catch more wind; that’s sailing <strong>wing on wing</strong>.
          </p>
          <p>The helm names the point of sail and the tack out loud so the crew know how to trim; more in Crew, the commands lesson.</p>
          <Legend
            items={[
              ['Windward and leeward boats', 'Of two boats, the one further upwind is the windward boat and the one further downwind the leeward boat. The boom and sails swing out to leeward.'],
              ['Running', 'Sailing with the wind from behind.'],
              ['Reaching', 'Sailing with the wind roughly across the boat: a close, beam or broad reach, between close-hauled and a run.'],
              ['On a tack', 'Sailing with the wind on one side or the other. Every boat under sail is on port or starboard tack.'],
              ['Heading up', 'Turning towards the wind. Harden (pull in) the sheets as you go.'],
              ['Bearing away (bearing off)', 'Turning away from the wind. Ease (let out) the sheets.'],
              ['Beating', 'Getting upwind by zigzagging close-hauled from tack to tack.'],
              ['Sailing by the lee', <>Running with the wind on the same side as the boom: see <Link to={{ pathname: '/s/sailing', search: '?lesson=bythelee' }}>Sailing by the lee</Link>.</>],
              ['Wing on wing', 'On a run, the jib set out on the opposite side from the main.'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'tacking',
      aliases: ['manoeuvres'],
      title: 'Tacking',
      body: (
        <>
          <p>Both manoeuvres change you from one tack to the other. The difference is which end of the boat passes through the wind.</p>
          <p>
            <strong>Tacking</strong> turns the <strong>bow</strong> through the wind so the wind ends up on the other side. You normally tack from close-hauled to close-hauled: from port tack close-hauled to starboard tack close-hauled, say. <strong>Gybing</strong> starts on a broad reach or a run: you bear away gently until the <strong>stern</strong> passes through the wind. The boom and the jib both cross to the other side, and the bow turns through roughly 60–90°.
          </p>
          <p>Step through the tack below (or switch to the gybe). Watch the tiller, the jib sheets on the winches, and who says what.</p>
          <TackGybe />
          <h3 className="lesson-sub">The tack, step by step</h3>
          <ManoeuvreSteps mode="tack" />
          <Callout tone="note" title="Winching">
            <ul>
              <li>Wraps go on <strong>clockwise</strong>. Put at least one on the new winch before the tack or gybe starts.</li>
              <li>To release a loaded sheet, pull it <strong>straight up</strong> off the top of the drum so the wraps come off together. Keep fingers clear of the drum.</li>
              <li>To harden the new sheet, pull the slack in hand over hand while the sail is light, add one or two more wraps as the load comes on, then use the winch handle for the last bit.</li>
              <li>Have someone show you on the boat before you try it: a loaded sheet can snatch.</li>
            </ul>
          </Callout>
          <p>More vocabulary for the exam:</p>
          <Legend items={SAIL_TERMS.filter(t => ['Wash', 'Wake', 'Underway', 'No way', 'Luffing'].includes(t[0])).map(([a, b]) => [a, b])} />
        </>
      ),
    },
    {
      id: 'gybing',
      title: 'Gybing',
      body: (
        <>
          <p>The gybe takes you from a broad reach or a run onto the other tack, stern through the wind (how it compares with a tack is in <Link to={{ pathname: '/s/sailing', search: '?lesson=tacking' }}>Tacking</Link>). The boom swings right across, so it is the one to control carefully.</p>
          <TackGybe initial="gybe" />
          <h3 className="lesson-sub">The gybe, step by step</h3>
          <ManoeuvreSteps mode="gybe" />
          <Callout tone="warn" title="Centre the boom before you turn">
            <p>On a broad reach the boom is far out. Before the gybe, the main trimmer hauls it to the centreline at the “Prepare to gybe” call, before the boat changes course at all. When the stern crosses the wind the boom then only flicks a short way across, and the trimmer lets it out on the new side. An unplanned gybe with the boom all the way out is how people get hit.</p>
          </Callout>
          <ExamVsToday
            topic="When to centre the boom"
            exam={<>Your Section I slides have the boom centred at the <strong>prepare</strong> call, before any course change. For the exam, give the slides’ answer: centre the boom first.</>}
            today="Some books and instructors centre it during the turn, just before the stern crosses the wind."
          >
            <p>
              The Section I slides give these commands to the <strong>helm</strong>; on a boat where the skipper isn’t steering, the skipper may give them instead (see{' '}
              <Link to={{ pathname: '/s/crew', search: '?lesson=commands' }}>Commands and responses</Link>).
            </p>
          </ExamVsToday>
        </>
      ),
    },
    {
      id: 'bythelee',
      title: 'Sailing by the lee and the accidental gybe',
      body: (
        <>
          <p>
            Sailing downwind, the wind comes from behind you, but on the side <strong>opposite</strong> the boom. Let it creep across the stern onto the <strong>same side</strong> as the boom and you are <strong>sailing by the lee</strong>. It usually happens through inattention, or because waves keep pushing the stern round. In a seaway with bigger waves it happens easily if the helm isn’t watching the course.
          </p>
          <p>
            The danger: at any moment the wind can get behind the mainsail and whip the boom across to the other side. That is an <strong>accidental</strong> or <strong>uncontrolled gybe</strong>, and it can damage the boat or injure someone in the boom’s path. New sailors and racers are most often caught out, but experienced sailors can be too if they stop paying attention.
          </p>
          <ByTheLee />
          <Callout tone="warn" title="The fix: tiller towards the boom">
            <p>If you find yourself by the lee, quickly move the tiller in the direction of the boom. The bow turns away from the boom side, the stern swings back under the wind, and the wind returns to the side opposite the boom before the main can gybe.</p>
          </Callout>
          <Legend items={BY_THE_LEE} />
          <Callout tone="exam" title="On the exam">
            <p>“What are the dangers of sailing by the lee?” An accidental (uncontrolled) gybe: the boom comes across without warning and can injure crew or damage the boat. “True or false: to get control before an uncontrolled gybe, move the tiller in the direction of the boom.” True.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('directions', [labelDirections]),
      ...inLesson('directions', [
        ...glossary(DIRS, { noun: 'direction' }),
        // Section I Part A quiz (#103): ahead/forward is the trap
        { ...tf('At night, the port side of a boat shows a green sidelight and the starboard side a red one.', false, 'False: port is red and starboard is green (port wine is red). Course quiz, Part A.'), key: 'deckA:sidelights' },
        { ...tf('Port is the left side of the boat as you face the bow.', true, 'True. Starboard is the right side as you face the bow. Course quiz, Part A.'), key: 'deckA:port-left' },
        { ...tf('“Forward” means the area in front of the boat, in the water.', false, 'False: that is ahead. Ahead is off the boat in the water; forward is on board, towards the bow. Course quiz, Part A.'), key: 'deckA:forward-water' },
        { ...tf('“Ahead” means the area towards the bow, on board.', false, 'False: that is forward. Forward is on board towards the bow; ahead is in front of the boat, in the water. Course quiz, Part A.'), key: 'deckA:ahead-onboard' },
        mc('The area in front of the boat, in the water, is…', 'Ahead', ['Forward', 'Abeam', 'The bow'], 'Ahead: in the water, beyond the bow. Forward is on board, towards the bow; the bow is the front of the hull itself.'),
        mc('A crew member walks from the cockpit towards the bow. Which way are they going?', 'Forward', ['Ahead', 'Abeam', 'Astern'], 'Forward: on board, towards the bow. Ahead describes something off the boat, in the water in front of it.'),
        fill('What colour is the starboard sidelight?', ['green'], 'Green. Port is red.', 'Type the colour'),
        fill('Name the side: the left side of the boat as you face the bow.', ['port'], 'Port: the left side facing the bow. It shows a red sidelight at night.', 'Type the side'),
        fill('Name the position: on board, towards the bow.', ['forward', 'forwards', 'for’ard', 'forrard'], 'Forward. Ahead is in front of the boat in the water.', 'Type the position'),
        fill('Name the position: on board, roughly in the middle of the boat, about where the mast and shrouds are.', ['amidships', 'midships', 'amidship'], 'Amidships: the centre of the boat, between the mast and the shrouds.', 'Type the position'),
        fill('Name the position: out to the side in the water, at right angles to the boat.', ['abeam', 'on the beam'], 'Abeam: at right angles to the side of the boat, in the water.', 'Type the position'),
        fill('Name the position: behind the boat, in the water.', ['astern'], 'Astern: behind the boat, in the water. Aft is on board, towards the stern.', 'Type the position'),
        fill('Name the position: on board, towards the stern.', ['aft'], 'Aft: on board, towards the stern. Astern is behind the boat, in the water.', 'Type the position'),
      ]),
      ...inLesson('wind', [
        labelWind,
        fill('Name the term: the leeward motion of a boat caused by the wind.', ['leeway'], 'Leeway: the sideways drift to leeward caused by the wind. (Handout, Section A Q2b.)'),
        nameTheWindQ,
        nameTheWindQ,
        turnQ,
        turnQ,
        fill('Fill in the blank: wind direction is always stated as the direction the wind blows _____.', ['from', 'from where it comes', 'from where it comes from'], 'From: a wind is named for where it comes from, never where it is going (Course quiz, Section I Part D).', 'Type the missing word'),
        fill('Fill in the blank: a wind blowing from the north is called a _____ wind.', ['north', 'northerly'], 'A north (northerly) wind: it blows from the north, towards the south (Course quiz, Section I Part D).', 'Type the missing word'),
        fill('Name the condition: the wind pushes sideways on the sails and hull, and over time the boat moves sideways.', ['leeway', 'making leeway'], 'Leeway: the boat slides to leeward, so its course over ground is downwind of its heading (Course quiz, Section I Part D).', 'Type the term'),
        tf('Going more slowly through the water reduces leeway.', false, 'False: the slower a boat moves through the water, the more leeway it makes (Section I Part D).'),
        fill('Define “heading up” by naming it: turning the boat towards the direction the wind is blowing from.', ['heading up', 'luffing up', 'luff up'], 'Heading up: turning towards where the wind comes from (Course quiz, Section I Part D). The opposite is bearing away (bearing off).', 'Type the term'),
        fill('The side of the boat nearest the wind is the _____ side.', ['windward', 'weather', 'upwind'], 'Windward (also called upwind or to weather). The side away from the wind is the leeward side (Section I Part D).', 'Type the side'),
        fill('The side of the boat away from the wind is the _____ side.', ['leeward', 'lee', 'downwind'], 'Leeward, said “lew-ard” (also the lee or downwind side). The side nearest the wind is windward (Section I Part D).', 'Type the side'),
        fill('Headed up as far as you can while the boat still makes way, you are _____.', ['close-hauled', 'close hauled', 'closehauled'], 'Close-hauled: as close to the wind as the boat will sail and still make way. Any closer and you are in irons (Section I Part D).', 'Type the point of sail'),
        fill('Sheltered from big waves just downwind of an island, you are in the _____ of the shore.', ['lee'], 'In the lee of the shore: the land upwind shelters you. Don’t confuse it with a lee shore, which is downwind of you and dangerous (Section I Part D).', 'Type the missing word'),
        fill('The shore upwind of you, which shelters you from big waves, is also called the _____ shore.', ['weather', 'windward'], 'The weather shore: the wind blows off it towards you, so you are in its lee (Section I Part D).', 'Type the missing word'),
        mc('Which statement about wind direction is correct?', 'A westerly wind blows from the west towards the east', ['A westerly wind blows from the east towards the west', 'A westerly wind blows along the west shore', 'Wind is named for the direction it is heading'], 'Wind is always named for where it comes from: a westerly blows from the west (Section I Part D).'),
      ]),
      ...inLesson('circle', [labelPoints]),
      ...inLesson('circle', [
        num('About how many degrees off the wind does a typical cruising boat sail when close-hauled?', 45, '°', 'About 40–45°: as close to the wind as it can sail, sails sheeted in near the centreline (Course quiz, Section I Part E).', 5),
        fill('Name the point of sail: as close to the wind as the boat can sail, with the sails sheeted in near the centreline.', ['close-hauled', 'close hauled', 'closehauled'], 'Close-hauled: about 40–45° off the wind on a typical cruiser (Course quiz, Section I Part E); the band runs from the no-go zone edge to about 50°.', 'Type the point of sail'),
        num('How wide is the no-sail zone (in irons), in degrees?', 90, '°', 'Roughly 90°, about a quarter of the circle: about 45° either side of the wind (Section I Part E).', 10),
        mc('A boat keeps heading up until the sails can no longer drive it. Where is it?', 'In irons, in the no-sail zone', ['Close-hauled, sailing as high as it can', 'On a close reach, with the sails eased', 'Sailing by the lee, with the boom out'], 'In irons: head to wind in the no-sail zone, where the sails just flap (Course quiz, Section I Part E). Close-hauled is the last point where the sails still drive the boat.'),
        fill('Describe it in two words: the boat is head to wind in the no-sail zone and the sails can’t drive it. It is _____.', ['in irons'], 'In irons (Course quiz, Section I Part E): about a quarter of the circle, roughly 45° either side of the wind.', 'Type the term'),
        list('Name the five points of sail.', [['Close-hauled', 'close hauled', 'closehauled'], ['Close reach'], ['Beam reach'], ['Broad reach'], ['Run', 'running']], 'From closest to the wind: close-hauled, close reach, beam reach, broad reach and run, the same five on each tack (Course quiz, Section I Part E).', { noun: 'point of sail', key: 'five-points-of-sail' }),
        tf('There are five points of sail on each tack.', true, 'True: close-hauled, close reach, beam reach, broad reach and run, mirrored on port and starboard tack (Section I Part E).'),
        runTackQ,
        runTackQ,
        fill('Name the term: on a run, the foresail is set out on the opposite side from the mainsail.', ['wing on wing', 'wing and wing', 'goosewinged', 'goose winged', 'goosewinging', 'wing-on-wing'], 'Wing on wing (also wing and wing, or goosewinged). With the boom out to starboard that boat is on port tack (Section I Part E).', 'Type the term'),
        multiFrom('Which points of sail count as sailing downwind? (Select all that apply.)', ['Broad reach', 'Run'], ['Close-hauled', 'Close reach', 'Beam reach'], 'Once the wind is aft of the beam you are sailing downwind: a broad reach and a run (Section I Part E).'),
        angleQ,
        angleQ,
        angleQ,
        {
          kind: 'order',
          prompt: 'A boat bears away from close-hauled to a run. Put the mainsail’s positions in order.',
          items: ['Pulled in near the centreline', 'Eased a little', 'Eased about halfway out', 'Well out', 'Let right out, nearly square to the boat'],
          explain: 'Bearing away you ease the sails point by point: in near the centreline close-hauled, eased a little on a close reach, about halfway on a beam reach, well out on a broad reach, and right out on a run. Heading up, you trim them back in (Section I Part E).',
          frames: POINT_HEADINGS.map(heading => ({ type: 'pos', heading })),
        },
      ]),
      ...inLesson('circle', sailSetItems),
      ...inLesson('circle', [
        ...Array.from({ length: 3 }, () => leewardQ),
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
          frames: POINT_HEADINGS.map(heading => ({ type: 'pos', heading })),
        },
        fill('Name the term: away from the direction the wind is blowing from.', ['leeward', 'lee'], 'Leeward (pronounced “loo-ard”).'),
        fill('Name the term: under sail, head to wind, with no steerage.', ['in irons'], 'In irons: stopped head to wind in the no-go zone, with no way on and so no steerage.'),
        fill('Name the term: altering course towards the wind.', ['heading up', 'luffing up', 'luff up'], 'Heading up: turning towards the wind. Turning away from it is bearing away.'),
        tf('A boat with its boom out to starboard is on port tack.', true, 'The boom goes to leeward, so the wind is coming over the port side: port tack.'),
      ]),
      ...inLesson('bythelee', [
        multiFrom(
          'Which are dangers of sailing by the lee? (Select all that apply.)',
          ['An accidental (uncontrolled) gybe', 'The boom swinging across without warning', 'Injury to a crew member hit by the boom', 'Damage to the boat or rig'],
          ['Being caught in irons', 'Too much weather helm', 'Losing steerage from leeway'],
          'Section I Part F: by the lee, the wind can get behind the mainsail at any moment and throw it across, an accidental or uncontrolled gybe that can damage the boat or injure crew. Irons happens head to wind, not downwind.',
        ),
        fill('Sailing by the lee risks an _____ gybe.', ['accidental', 'uncontrolled', 'unplanned', 'accidental gybe', 'uncontrolled gybe'], 'An accidental (uncontrolled) gybe: the wind gets behind the main and whips the boom across, which can damage the boat or injure crew.', 'Type the word'),
        tf('To get control before an uncontrolled gybe happens, the helm must quickly move the tiller in the direction of the boom.', true, 'True (Course quiz, Section I Part F). Tiller towards the boom turns the bow away from the boom side, bringing the wind back to the side opposite the boom.'),
        mc('You’re running and notice you’re sailing by the lee. Which way do you move the tiller?', 'Quickly towards the boom', ['Quickly away from the boom', 'Centre it and hold the course', 'Let go of it and duck'], 'Move the tiller towards the boom, quickly. That swings the stern back under the wind so the wind is on the side opposite the boom again.'),
        fill('Name the term: running with the wind on the same side as the boom.', ['sailing by the lee', 'by the lee', 'running by the lee'], 'Sailing by the lee: the wind has crossed the stern onto the boom side, and an accidental gybe can follow at any moment.'),
        mc('Sailing downwind, which side should the wind stay on?', 'The side opposite the boom', ['The same side as the boom', 'Dead astern, exactly on the centreline', 'It doesn’t matter on a run'], 'Keep the wind on the side opposite the boom. As it creeps round towards the stern, watch your course: once it crosses to the boom side you’re by the lee.'),
        tf('In bigger waves an accidental gybe can happen easily if the helm isn’t watching the course.', true, 'Waves push the stern around. If the helm isn’t paying attention, the wind crosses to the boom side and the boom comes over.'),
      ]),
      ...tagGlossary(
        SAIL_TERMS,
        glossary(SAIL_TERMS, {
          noun: 'term',
          aliases: SAIL_ALIASES,
          groups: [
            ['Running', 'Sailing by the lee', 'Wing on wing'],
            ['Beating', 'Close-hauled', 'Tacking', 'On a tack'],
            ['Port tack', 'Starboard tack', 'On a tack'],
            ['Port', 'Port tack'],
            ['Starboard', 'Starboard tack'],
            ['Port tack', 'Windward'],
            ['Port tack', 'Leeward'],
            ['Starboard tack', 'Windward'],
            ['Starboard tack', 'Leeward'],
            ['Heading up', 'Luffing'],
            ['Wash', 'Wake'],
            ['In irons', 'No way'],
            ['Reaching', 'Running', 'Close-hauled'],
          ],
          topics: SAIL_TOPICS,
        }),
        t => SAIL_LESSON[t],
        'circle',
      ),
      ...inLesson('tacking', [
        fill('Name the term: the bow passes through head to wind while underway.', ['tacking', 'come about'], 'Tacking (coming about): the bow passes through the wind. When the stern passes through the wind it’s a gybe.'),
        fill('Fill in the blank: tacking is a manoeuvre that turns the _____ of the boat through the wind, so the wind ends up on the other side.', ['bow'], 'The bow (Course quiz, Section I Part F). Tacking turns the bow through the wind; gybing turns the stern through it.', 'Type the part'),
        mc('A tack is normally sailed from…', 'Close-hauled on one tack to close-hauled on the other', ['A run on one tack to a run on the other', 'A beam reach to a broad reach on the same tack', 'Close-hauled to a run on the same tack'], 'Tacking is generally done close-hauled to close-hauled, e.g. port tack close-hauled to starboard tack close-hauled (Section I Part F).'),
        num('For a tack, about how many degrees off does the helm pick a target (on the windward beam)?', 95, '°', 'About 90–100°, on the windward beam: picked at the “Prepare to tack” call so the helm knows where to stop the turn.', 5),
        mc('At “Helm’s a-lee”, which way does the helm push the tiller?', 'To leeward', ['To windward', 'Towards the target', 'It stays centred'], 'Tiller to leeward turns the bow up into and through the wind. As the bow nears the target the tiller is centred, pushed briefly the other way to stop the turn, then centred.'),
        mc('Getting ready to tack, which way do the wraps go on the winch?', 'Clockwise', ['Anticlockwise', 'Either way, as long as there are three', 'No wraps until the jib has crossed'], 'At least one clockwise wrap goes on the new (windward) winch before the helm puts the tiller over.'),
        mc('In a tack, how does the crew release the old jib sheet from its winch?', 'Pulls it straight up off the winch', ['Unwinds it one turn at a time', 'Lets go and lets the winch spin', 'Pulls it sideways towards the cockpit'], 'Once the jib starts to come across, pull the sheet straight up off the top of the drum so all the wraps come off together. The crew on the other side hardens the new sheet and adds one or two more wraps.'),
        {
          kind: 'order',
          prompt: 'Put the steps of a tack in order.',
          items: ['Helm picks a target about 90–100° off on the windward beam', 'Crew wraps the new sheet on the windward winch and says “Ready”', 'Helm calls “Helm’s a-lee” and pushes the tiller to leeward', 'Jib crosses; the old sheet comes straight up off its winch', 'New sheet hardened, with one or two more wraps', 'Tiller centred, briefly pushed the other way, centred again', '“Trim for close-hauled”: trim until the telltales fly'],
          requires: [[0, 2], [1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [5, 6]],
          explain: 'Prepare (target, wrap, “Ready”), “Helm’s a-lee” with the tiller to leeward, release the old sheet once the jib comes across, harden the new one, stop the turn on the target, then “Trim for close-hauled” (Course slides, Section I Part F, slides 7–9).',
          frames: ORDER_ROW_FRAMES.map(frame => ({ type: 'tackgybe', mode: 'tack', frame })),
        },
      ]),
      ...inLesson('gybing', [
        mc('In a gybe, which part of the boat passes through the wind?', 'The stern', ['The bow', 'The keel', 'The mast'], 'Gybing turns the stern through the wind, so the boom swings across. Tacking turns the bow through the wind.'),
        fill('Fill in the blank: gybing turns the _____ of the boat through the wind.', ['stern'], 'The stern. You bear away from a broad reach or run until the stern passes through the wind and the boom and jib cross to the other side.', 'Type the part'),
        mc('A gybe starts from…', 'A broad reach or a run', ['Close-hauled', 'A close reach', 'Head to wind, in irons'], 'A gybe is bearing away from a broad reach or a run until the stern passes through the wind onto the other tack.'),
        num('In a gybe, about how many degrees does the bow turn?', 75, '°', 'About 60–90°: the helm picks a target that far off on the leeward beam at the “Prepare to gybe” call.', 15),
        mc('At “Gybe-ho”, which way does the helm push the tiller?', 'To windward, away from the boom', ['To leeward, towards the boom', 'Hard over to leeward', 'It stays centred'], 'In a gybe the helm gently pushes the tiller to windward (away from the boom) to bear away, pauses as the stern crosses the wind, then centres and counter-steers onto the target.'),
        mc('When the helm calls “Prepare to gybe”, what does the main trimmer do?', 'Centres the boom, then answers “Ready”', ['Lets the boom out as far as it goes', 'Casts off the mainsheet', 'Answers “Ready” and waits for the boom to come across on its own'], 'Your course slides: on a broad reach the boom is far out, so the main trimmer centres it before the boat changes course at all, then says “Ready”.'),
        tf('Your course slides say the boom must be centred before the boat makes any course change in a gybe.', true, 'True (Course slides, Section I Part F, slide 12). Some books centre it during the turn, just before the stern crosses; for the exam, centre it first, at the “prepare” call.'),
        tf('In a gybe both the boom and the foresail change sides.', true, 'True: the stern crosses the wind, so the main and the jib both come across to the new leeward side.'),
        mc('After a gybe onto a broad reach, about how far out is the mainsail trimmed?', 'About 90° to the wind', ['Pulled in tight on the centreline', 'About 45° to the wind', 'All the way out, against the shrouds'], 'At “Trim for broad reach” the main trimmer sets the main at roughly 90° to the wind; the jib is eased to about 90° too, or until it luffs in the main’s wind shadow.'),
        {
          kind: 'order',
          prompt: 'Put the steps of a gybe in order.',
          items: ['Helm picks a target about 60–90° off on the leeward beam', 'Main trimmer centres the boom; crew say “Ready”', 'Helm calls “Gybe-ho” and pushes the tiller to windward', 'Brief pause as the stern crosses the wind', 'Jib crosses and the new sheet is hardened', 'Main trimmer lets the boom out', '“Trim for broad reach”: main about 90° to the wind'],
          requires: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]],
          explain: 'Prepare (target, boom centred, “Ready”), “Gybe-ho” with the tiller to windward, pause as the stern crosses, jib and main across and eased on the new side, then “Trim for broad reach” (Course slides, Section I Part F, slides 12–16).',
          frames: ORDER_ROW_FRAMES.map(frame => ({ type: 'tackgybe', mode: 'gybe', frame })),
        },
      ]),
    ],
  },
}

/* Section II quiz (slides 22–23): list the required equipment from memory. One blank per item; either/or
 * items accept either half. Kept as constants so the 13-item list is built from the five groups. */
const KIT_PFD = ['PFD or lifejacket for each person', 'pfd', 'lifejacket', 'life jacket', 'personal flotation device', 'pfd or lifejacket', 'lifejacket or pfd', 'pfd for each person', 'lifejacket for each person']
const KIT_LINE = ['Buoyant heaving line or lifebuoy', 'heaving line', 'buoyant heaving line', 'throw line', 'throwing line', 'lifebuoy', 'life buoy', 'life ring', 'ring buoy', 'heaving line or lifebuoy']
const KIT_REBOARD = ['Reboarding device', 'reboarding ladder', 'boarding ladder', 'ladder', 'swim ladder']
const KIT_PADDLE = ['Manual propelling device or anchor with 15 m of rode', 'manual propelling device', 'paddle', 'oar', 'oars', 'anchor', 'anchor and rode', 'anchor with rode', 'anchor with 15 m of rode', 'anchor and 15 m of rode', 'paddle or anchor']
const KIT_BAILER = ['Bailer or manual bilge pump', 'bailer', 'bucket', 'bailing bucket', 'bailing device', 'bilge pump', 'manual bilge pump', 'manual pump', 'hand pump', 'bailer or bilge pump']
const KIT_LIGHT = ['Watertight flashlight', 'flashlight', 'waterproof flashlight', 'torch', 'watertight torch']
const KIT_FLARES = ['6 flares', 'six flares', 'flares', 'distress flares', 'pyrotechnic distress signals', 'pyrotechnics']
const KIT_SOUND = ['Sound-signalling device', 'sound signalling device', 'sound signaling device', 'sound signal', 'horn', 'air horn', 'whistle', 'sound signalling appliance']
const KIT_NAVLIGHTS = ['Navigation lights', 'nav lights', 'running lights', 'lights']
const KIT_COMPASS = ['Magnetic compass', 'compass']
const KIT_RADAR = ['Radar reflector']
const KIT_EXT = ['5BC fire extinguisher (if there is a motor)', '5bc fire extinguisher', '5bc extinguisher', '5bc', 'fire extinguisher', 'extinguisher']
const KIT_EXT2 = ['Second 5BC for a fuel-burning stove, heater or fridge', 'second 5bc', 'second 5bc extinguisher', 'second fire extinguisher', 'second extinguisher', 'another extinguisher', 'another 5bc', 'another fire extinguisher', 'stove extinguisher', 'extinguisher for the stove']
const KIT_ALL_WHY = 'The 6–9 m list in its five groups: personal (PFDs, heaving line or lifebuoy, reboarding device), boat (paddle or anchor with 15 m of rode, bailer or manual pump), visual signals (watertight flashlight, 6 flares), navigation (sound signal, navigation lights, compass, radar reflector) and fire (a 5BC with a motor, a second for a fuel-burning appliance). Course quiz, Section II, slides 22–23.'

/* ============ 3. Gear & equipment ============ */

export const gear: Section = {
  ...meta('gear'),
  lessons: [
    {
      id: 'tc',
      title: 'The required list (Transport Canada)',
      body: (
        <>
          <p>The Small Vessel Regulations set minimum safety equipment by boat type and length. You’re expected to list it from memory for the boat you sail. Basic Cruising boats are 6–10 m, so most students need the 6–9 m list; a boat over 9 m needs the 9–12 m list.</p>
          <h3>The 6–9 m list</h3>
          <SafetyKit />
          <h3>Check a boat</h3>
          <p>Then check it against a boat: the checker below lists what your boat must carry, item by item, and what it can leave off.</p>
          <KitBuilder />
          <h3>Numbers and extinguishers</h3>
          <Callout tone="exam" title="Numbers that come up">
            <p>Flares are valid for <strong>4 years</strong> from the date of manufacture. Heaving lines are <strong>15 m</strong>. Anchor rode is <strong>15 m</strong> (6–9 m) or <strong>30 m</strong> (9–12 m). A reboarding device is needed when freeboard is over <strong>0.5 m</strong>.</p>
          </Callout>
          <p>Fire extinguisher ratings: <strong>B</strong> is for flammable liquids and gases, <strong>C</strong> is for electrical fires. The number is its rating: a 10BC can put out a larger fire than a 5BC. Boats 6–9 m need 5BC; 9–12 m need 10BC. You need one if the boat has a motor (it is then a power-driven vessel), and a second one if it has a fuel-burning stove, heater or fridge, so an auxiliary sailboat with a propane stove carries two.</p>
          <p>
            Several items come with conditions, and the handout and the regulations differ in places: see <Link to={{ pathname: '/s/gear', search: '?lesson=tc-conditions' }}>Conditions, exemptions and where the handout differs</Link>.
          </p>
        </>
      ),
    },
    {
      id: 'tc-conditions',
      title: 'Conditions, exemptions and where the handout differs',
      body: (
        <>
          <p>Several items on the 6–9 m list come with conditions. <strong>Navigation lights</strong> are only required if you operate between sunset and sunrise or in reduced visibility. A <strong>radar reflector</strong> is for boats under 20 m or built mostly of non-metallic materials, which covers almost every Basic Cruising boat; it can be left off if the boat is too small to fit or use one, or operates away from radar navigation, or sails only in limited traffic, by day and in good conditions, where a reflector isn’t essential to its safety. A <strong>bailer or manual bilge pump</strong> isn’t needed on a boat that can’t hold enough water to capsize, or whose watertight compartments are sealed and not readily accessible.</p>
          <p>
            <strong>Why the watertight flashlight matters:</strong> almost every boat must carry one or flares, and if the electrics fail it may be your only way to signal for help at night. The flare types, and when to fire each, are in the{' '}
            <Link to={{ pathname: '/s/distress', search: '?lesson=flares' }}>flares lesson</Link>.
          </p>
          <p>
            <strong>Where flares are required:</strong> the exemption only covers a river, canal or lake where you can never be more than 1 nautical mile from shore. As a rule of thumb, you need them on any ocean, and on a navigable river that flows into open water where you could be more than 1 nautical mile from shore.
          </p>
          <ExamVsToday
            topic="Where the course and the regulations differ"
            rows={[
              {
                fact: 'Compass exemption',
                exam: <>The handout’s 6–9 m checklist says the compass can be skipped on a boat of 8 m or less operating “in sight of navigation lights”, so that is the answer for the course exam.</>,
                today: <>The Small Vessel Regulations (s. 215) actually say “within sight of seamarks”, meaning navigation marks such as buoys and beacons, by day as well as night.</>,
              },
              {
                fact: 'Fewer flares',
                exam: 'The handout leaves this rule out.',
                today: <>On a boat over 6 m, the number of flares can be cut by up to half if the boat carries a two-way radio, a 406 MHz EPIRB, or a 406 MHz PLB worn by the operator (s. 213(3)).</>,
              },
              {
                fact: 'Lifebuoy size',
                exam: 'Your Section II slides describe the lifebuoy as a ring of 610 or 762 mm outside diameter. Treat that size as the slides’ figure, pending your instructor.',
                today: 'The current regulations’ schedule is worded differently.',
              },
              {
                fact: 'Who approves PFDs and flares',
                exam: 'The slides (from 2014) call them “Coast Guard approved”.',
                today: 'Approval is now by Transport Canada, so older gear and books may still say Coast Guard.',
              },
            ]}
          />
        </>
      ),
    },
    {
      id: 'recommended',
      title: 'Sail Canada recommended equipment',
      body: (
        <>
          <p>The Transport Canada list is the legal minimum. Sail Canada recommends more for a cruising boat. Keep the two lists apart in your head: the items below are <strong>recommended</strong>, not required. Two of them overlap: a radar reflector and a compass are required (with exceptions); the recommendation adds mounting the reflector well and keeping a deviation card, both explained in <Link to={{ pathname: '/s/hazards', search: '?lesson=compass' }}>compass and radar reflector</Link>.</p>
          <Legend items={RECOMMENDED_GEAR} />
          <Callout tone="note" title="Where to read more">
            <p>
              Harness fit and stowage: <Link to={{ pathname: '/s/distress', search: '?lesson=harness' }}>harnesses and lifelines</Link>. The publications: <Link to={{ pathname: '/s/regs', search: '?lesson=acts' }}>acts, regulations and publications</Link>. The ROC(M) and weather channels: <Link to={{ pathname: '/s/radio', search: '?lesson=basics' }}>VHF basics</Link>. Softwood plugs: <Link to={{ pathname: '/s/gear', search: '?lesson=stowage' }}>stowage</Link>.
            </p>
          </Callout>
          <p>
            <strong>Emergency steering</strong> is worth a practice run at the dock. On many boats the emergency tiller is awkward to fit, and you don’t want to discover that when the steering has failed in a blow.
          </p>
          <Recall title="Sail Canada recommended equipment: test yourself" items={RECOMMENDED_GEAR.map(([term]) => term)} />
        </>
      ),
    },
    {
      id: 'pfd',
      title: 'PFDs and heaving lines: care, testing and use',
      body: (
        <>
          <p>A PFD only works if it fits and floats. Look it over every time you put it on, and test it in the water regularly, as the manufacturer recommends. Transport Canada doesn’t consider a ripped or badly worn device approved.</p>
          <PfdFigure />
          <h3>Care and checks</h3>
          <Legend items={PFD_CARE} />
          <PfdCheck />
          <Callout tone="note" title="Testing buoyancy">
            <p>Check it regularly in a pool, or by wading out from shore. With all straps fastened, wade into chest-deep water, bend your knees and float on your back. The PFD should keep your chin above the water so you can breathe easily. For an inflatable, also follow the manufacturer’s checks.</p>
          </Callout>
          <ExamVsToday topic="How deep to test it" exam="Your Section II slides say waist-deep water." today="Chest-deep water is the usual advice; the idea is the same: bend your knees and see how well it floats you." />
          <p>The same habit applies to all required gear: check expiry dates on flares, the gauge on extinguishers, the batteries in the flashlight, and that the heaving line isn’t tangled.</p>
          <h3>In the water</h3>
          <p>
            <strong>Putting on a PFD in the water</strong> is much harder than on the dock, especially in cold water, in waves or in heavy clothes, which is the best argument for wearing it before you need it. If you do have to:
          </p>
          <Steps items={PFD_IN_WATER.map(s => s.long)} />
          <p>
            The <Link to={{ pathname: '/s/cold', search: '?lesson=hypothermia' }}>HELP position</Link> and huddling are explained with cold-water survival.
          </p>
          <p>
            <strong>Throwing a heaving line:</strong> throw it past the person and upwind, keeping hold of the bitter end; the full steps are in <Link to={{ pathname: '/s/undersail', search: '?lesson=prelims' }}>Preliminaries</Link> (afloat item 1b). The standard also points to the <strong>Sail Canada Cruising Boat Checklist</strong> for checking all of this gear before you sail.
          </p>
        </>
      ),
    },
    {
      id: 'stowage',
      title: 'Stowage, maintenance and the grab bag',
      body: (
        <>
          <p>
            <strong>Why everything has a place:</strong> on a heeling, pitching boat, loose gear becomes a projectile and a trip hazard. In an emergency there’s no time to search; anyone aboard should be able to find the flares, extinguisher or first-aid kit in the dark. Labelling each storage spot is recommended too, so a guest can find things without asking. Some gear, like the compass, needs things kept away from it.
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
      // picture items (#341): name the required item from its icon
      ...inLesson('tc', [
        mc('Which required item is this?', 'Reboarding device', ['Manual propelling device', 'Heaving line', 'Bailer or manual bilge pump'], 'A reboarding device, such as a ladder, is required when the freeboard is over 0.5 m, so a person in the water can climb back aboard.', { type: 'kit', id: 'reboard' }),
        mc('Which required item is this?', 'Bailer or manual bilge pump', ['Fire extinguisher', 'Reboarding device', 'Sound-signalling device'], 'A bailer or manual bilge pump gets water out without power. It is not needed on a boat that can’t hold enough water to capsize, or whose watertight compartments are sealed.', { type: 'kit', id: 'bailer' }),
        mc('Which required item is this?', 'Fire extinguisher', ['Watertight flashlight', 'Flares', 'Radar reflector'], 'A 5BC extinguisher on a 6–9 m boat with a motor, and a second one if it has a fuel-burning stove, heater or fridge (10BC on a 9–12 m boat).', { type: 'kit', id: 'extinguisher' }),
        mc('Which required item is this?', 'Radar reflector', ['Magnetic compass', 'Navigation lights', 'Sound-signalling device'], 'A radar reflector makes the boat show up on a ship’s radar. It is required, with exceptions, on boats under 20 m or built mostly of non-metallic materials.', { type: 'kit', id: 'radar' }),
      ]),
      ...inLesson('tc', [
        labelKit,
        list('Name the 3 personal life-saving items a 6–9 m sailboat must carry.', [KIT_PFD, KIT_LINE, KIT_REBOARD], 'A properly sized PFD or lifejacket for each person; a 15 m buoyant heaving line or a lifebuoy on a 15 m line; and a reboarding device if the freeboard is over 0.5 m.', { noun: 'item', key: 'deck2:kit-personal' }),
        list('Name the 2 boat-safety items a 6–9 m sailboat must carry.', [KIT_PADDLE, KIT_BAILER], 'A manual propelling device or an anchor with at least 15 m of rode, and a bailer or manual bilge pump.', { noun: 'item', key: 'deck2:kit-vessel' }),
        list('Name the 2 visual-signal items a 6–9 m sailboat must carry.', [KIT_LIGHT, KIT_FLARES], 'A watertight flashlight and 6 flares (Type A, B, C or D, no more than 2 smoke), unless the boat is exempt from flares.', { noun: 'item', key: 'deck2:kit-visual' }),
        list('Name the 4 navigation-safety items a 6–9 m sailboat must carry (some with exceptions).', [KIT_SOUND, KIT_NAVLIGHTS, KIT_COMPASS, KIT_RADAR], 'A sound-signalling device, navigation lights (if out between sunset and sunrise or in poor visibility), a magnetic compass and a radar reflector, each of the last three with its exceptions.', { noun: 'item', key: 'deck2:kit-nav' }),
        list('Name the 2 fire extinguishers a 6–9 m auxiliary sailboat with a propane stove must carry.', [KIT_EXT, KIT_EXT2], 'One 5BC because it has a motor, and a second 5BC because it has a fuel-burning cooking, heating or refrigerating appliance.', { noun: 'extinguisher', key: 'deck2:kit-fire' }),
        list('From memory, name all 13 items on the Transport Canada list for a 6–9 m auxiliary sailboat with a stove.', [KIT_PFD, KIT_LINE, KIT_REBOARD, KIT_PADDLE, KIT_BAILER, KIT_LIGHT, KIT_FLARES, KIT_SOUND, KIT_NAVLIGHTS, KIT_COMPASS, KIT_RADAR, KIT_EXT, KIT_EXT2], KIT_ALL_WHY, { noun: 'item', key: 'deck2:kit-all' }),
        list('Name the 4 ways the 9–12 m list differs from the 6–9 m list.', [
          ['Both a heaving line and a lifebuoy', 'heaving line and lifebuoy', 'lifebuoy and heaving line', 'both heaving line and lifebuoy', 'heaving line and life ring', 'life ring and heaving line', 'both'],
          ['Anchor with 30 m of rode (no paddle option)', 'anchor with 30 m of rode', 'anchor with 30 m rode', 'anchor and 30 m of rode', '30 m of rode', '30 m rode', '30 m anchor rode', '30 m'],
          ['12 flares', 'twelve flares', '12'],
          ['10BC extinguishers', '10bc', '10bc extinguisher', '10bc fire extinguisher', '10 bc'],
        ], 'Over 9 m: both a heaving line and a lifebuoy (not either), an anchor with 30 m of rode (no paddle option), 12 flares instead of 6, and 10BC extinguishers instead of 5BC. Navigation lights and the compass also lose their small-boat exceptions.', { noun: 'difference', key: 'deck2:kit-large' }),
        num('Distress flares are valid for how many years from the date of manufacture?', 4, 'years', 'Four years from the date of manufacture (Handout, Section A Q8). Check the date stamped on each flare.', 0),
        num('How long must the buoyant heaving line be?', 15, 'm', 'At least 15 m. On a 6–9 m boat a lifebuoy attached to a 15 m buoyant line can replace it; a 9–12 m boat needs both.', 0),
        num('How many flares must a 6–9 m sailboat carry (where flares are required)?', 6, 'flares', 'Six flares of Type A, B, C or D, no more than two of them Type D (smoke).', 0),
        num('How many flares must a 9–12 m sailboat carry (where flares are required)?', 12, 'flares', 'Twelve flares of Type A, B, C or D, no more than six of them Type D (smoke).', 0),
        num('A 9–12 m boat needs an anchor with at least how many metres of rode?', 30, 'm', 'At least 30 m of cable, rope or chain in any combination. A 6–9 m boat needs 15 m (or a manual propelling device instead).', 0),
        num('A 6–9 m sailboat without a manual propelling device needs an anchor with at least how many metres of rode?', 15, 'm', 'At least 15 m of cable, rope or chain in any combination. (A 9–12 m boat needs 30 m and can’t substitute a paddle.)', 0),
        mc('What size of fire extinguisher is required on a 6–9 m sailboat with an inboard engine?', '5BC', ['10BC', '2A', '20ABC'], 'A 6–9 m boat with a motor needs a 5BC extinguisher (plus a second 5BC if it has a fuel-burning stove, heater or fridge). 10BC is the size for 9–12 m boats.'),
        mc('A 9–12 m sailboat has an inboard engine and a propane stove. What fire extinguishers does it need?', 'Two 10BC extinguishers', ['One 5BC extinguisher', 'One 10BC extinguisher', 'None; sailboats are exempt'], 'One 10BC because it has a motor, and another 10BC because it has a fuel-burning cooking appliance (Handout, p. 13; Small Vessel Regulations, s. 208).'),
        mc('What do the letters B and C on a fire extinguisher mean?', 'B: flammable liquids and gas; C: electrical', ['B: ordinary combustibles such as wood and paper; C: cooking oils and fats', 'B: burning metals and alloys; C: chemical and acid spills', 'B: wood and paper; C: combustible metals'], 'Class B fires are flammable liquids and gases (fuel, propane); Class C fires are electrical. The number in front (5 or 10) is the size of fire it can handle.'),
        mc('When is a reboarding device required?', 'When the freeboard is over 0.5 m', ['When the freeboard is over 1 m', 'On every boat over 6 m long', 'Only when sailing beyond 1 nautical mile'], 'A reboarding device (such as a ladder) is required only when the freeboard, the height from the water to the deck you climb onto, is more than 0.5 m.'),
        tf('A 9–12 m sailboat may carry a manual propelling device (such as a paddle) instead of an anchor and 30 m of rode.', false, 'False. The either-or is on the 6–9 m list (a manual propelling device or an anchor with 15 m of rode). A 9–12 m boat must carry the anchor with 30 m of rode.'),
        tf('A 9–12 m sailboat may carry either a heaving line or a lifebuoy, like a 6–9 m boat.', false, 'Over 9 m you need both: a 15 m buoyant heaving line and a lifebuoy attached to a 15 m buoyant line. Under 9 m, either one is enough.'),
        multiFrom('Which are on the Transport Canada list for a 6–9 m sailboat? (Select all that apply.)', ['A properly sized PFD or lifejacket for each person', 'A watertight flashlight', 'A bailer or manual bilge pump', 'A sound-signalling device'], ['A life raft', 'A VHF radio', 'An EPIRB', 'A 30 m anchor rode'], 'The 6–9 m list: PFDs, heaving line or lifebuoy, reboarding device (freeboard over 0.5 m), paddle or anchor with 15 m rode, bailer or manual pump, watertight flashlight, 6 flares, sound-signalling device, navigation lights, compass, radar reflector, and 5BC extinguisher(s). A VHF, EPIRB and life raft aren’t required.'),
        { kind: 'match', prompt: 'Match each item to its 6–9 m requirement.', pairs: [['Heaving line', 'Buoyant, 15 m (or a lifebuoy on a 15 m line)'], ['Flares', '6 (no more than 2 smoke)'], ['Fire extinguisher', '5BC'], ['Anchor', '15 m of rode (or a paddle instead)']], explain: '6–9 m sailboat: a 15 m buoyant heaving line or a lifebuoy on a 15 m line; 6 flares, no more than 2 of them smoke; a 5BC extinguisher if it has a motor; an anchor with 15 m of rode or a manual propelling device.' },
      ]),
      ...inLesson('tc-conditions', [
        fill('Flares aren’t required on a river, canal or lake where you can never be more than what distance from shore?', ['1 nm', '1 nautical mile', 'one nautical mile', 'one nm', '1.852 km', '1852 m'], 'One nautical mile (1.852 km). The other exemption is a boat with no sleeping quarters in, or preparing for, an official competition.', 'Distance'),
        mc('When can a boat of 8 m or less skip carrying a magnetic compass?', 'When operating within sight of navigation lights', ['When it carries a working GPS chartplotter', 'When it stays within 1 nautical mile of the shore', 'When it only operates in daylight hours'], 'Handout (exam) answer: in sight of navigation lights. The Small Vessel Regulations (s. 215) actually say within sight of seamarks, meaning navigation marks such as buoys and beacons, by day or night. GPS is no substitute.'),
        mc('When are flares NOT required?', 'On a lake, river or canal, never more than 1 nautical mile from shore', ['In daylight only, on a boat that never goes out after dark or in poor visibility', 'On a boat under 9 m that carries a VHF radio and a waterproof torch', 'Anywhere within sight of a Coast Guard station, lifeboat station or marina'], 'Flares aren’t required where you can never be more than 1 nautical mile from shore on a river, canal or lake, or on a boat with no sleeping quarters in an official competition. A two-way radio only lets a boat over 6 m reduce the number by up to half.'),
        mc('When does a 6–9 m sailboat have to carry navigation lights?', 'Only if it operates between sunset and sunrise or in reduced visibility', ['At all times, by day and night, whenever it is underway on any water, in any weather', 'Only if it has an engine fitted and is operated between sunset and sunrise', 'Only if it ever operates more than 1 nautical mile from shore'], 'Handout checklist (6–9 m): navigation lights are only required if the boat operates before sunrise, after sunset or in periods of reduced visibility. A 9–12 m boat must carry them.'),
        tf('A radar reflector may be left off a small boat that only sails in limited traffic, by day and in good conditions, where it isn’t essential to safety.', true, 'Handout checklist (both lengths): not required if the boat is too small to fit or use one, operates away from radar navigation, or is used in limited traffic, daylight and favourable conditions where a reflector isn’t essential to its safety.'),
        mc('When is a bailer or manual bilge pump NOT required?', 'When the boat can’t hold enough water to capsize, or its watertight compartments are sealed', ['When the boat has an electric bilge pump fitted that runs off the main battery', 'When the boat stays within 1 nautical mile of shore and only goes out in daylight and calm weather', 'When the boat only sails by day in good weather'], 'Two exceptions (Course slides, Section II, slide 7): a boat that can’t hold enough water to make it capsize, or one whose watertight compartments are sealed and not readily accessible. An electric pump doesn’t replace the manual one.'),
        tf('The radar reflector requirement applies to boats under 20 m, or built mostly of non-metallic materials.', true, 'Course slides, Section II, slide 7: under 20 m or mostly non-metallic, which covers almost every Basic Cruising boat. Then the exceptions apply: too small or far from radar navigation for one to be practical, or light traffic, daylight and good conditions.'),
        mc('Why carry a watertight flashlight even on a boat with electric lights?', 'If the electrics fail, it may be your only way to signal for help', ['Transport Canada accepts it in place of navigation lights on any keelboat', 'It is needed to read the compass card in daylight, when the compass light is off', 'It replaces the flares on boats under 9 m'], 'After an electrical failure the watertight flashlight may be your only signal (Course slides, Section II, slide 15). It doesn’t replace flares or navigation lights.'),
        tf('A boat sailing on the ocean is exempt from carrying flares.', false, 'False. The exemption only covers a river, canal or lake where you can never be more than 1 nautical mile from shore; any ocean, and navigable rivers that open onto bigger water, need flares.'),
      ]),
      ...inLesson('recommended', [
        list(
          'Name any five pieces of equipment Sail Canada recommends beyond the Transport Canada list.',
          [
            ['Headlamp or personal light', 'headlamp', 'head lamp', 'personal light', 'flashlight', 'torch', 'spare bulb and batteries'],
            ['First-aid kit', 'first aid kit', 'first aid', 'medical kit'],
            ['Tools and spare parts', 'tools', 'tool kit', 'toolkit', 'spare parts', 'spares', 'multi tool', 'multitool'],
            ['Softwood plugs', 'soft wood plugs', 'wooden plugs', 'soft wooden plugs', 'plugs', 'bungs', 'through hull plugs'],
            ['Safety harness and tether', 'safety harness', 'harness', 'harness and tether', 'harness and lanyard', 'jackline', 'tether', 'lanyard'],
            ['Radar reflector, well mounted', 'radar reflector'],
            ['Emergency steering', 'emergency tiller'],
            ['Charts and publications', 'charts', 'chart', 'publications', 'navigation charts', 'chart 1', 'sailing directions', 'collision regulations', 'list of lights'],
            ['VHF radio', 'vhf', 'radio', 'marine radio', 'vhf with weather channels'],
            ['Compass and deviation card', 'compass', 'deviation card'],
            ['Depth sounder or lead line', 'depth sounder', 'sounder', 'lead line', 'leadline', 'depth finder', 'echo sounder', 'fish finder'],
            ['A qualified crew member', 'qualified crew member', 'qualified crew', 'crew member', 'crew', 'second qualified person'],
          ],
          'Sail Canada’s list (Course slides, Section II, slides 8–13): headlamp or personal light with spares, first-aid kit, tools and spare parts, softwood plugs, safety harness, a well-mounted radar reflector, emergency steering, charts and publications, VHF radio, compass with deviation card, depth sounder or lead line, and a qualified crew member.',
          { noun: 'item', key: 'deck2:recommended-five', pick: 5 },
        ),
        mc('Which of these is on Sail Canada’s recommended list, but not on the Transport Canada required list?', 'A first-aid kit', ['A watertight flashlight', 'A sound-signalling device', 'A bailer or manual bilge pump'], 'A first-aid kit is recommended (check it regularly and stock it for your conditions). The flashlight, sound signal and bailer are all Transport Canada requirements.'),
        tf('Sail Canada recommends carrying a spare bulb and batteries for your headlamp or personal light.', true, 'A personal light is handy and can flash SOS, but only if it works: carry spares.'),
        fill('Name the non-electronic way to measure the depth of water.', ['lead line', 'leadline', 'a lead line', 'sounding line', 'lead and line', 'lead'], 'A lead line: a weighted, marked line dropped to the bottom. Sail Canada recommends a depth sounder or a lead line.', 'Name it'),
        mc('What does Sail Canada recommend about the emergency steering?', 'Know where it is and try fitting it before you need it', ['Leave it sealed in its bag and stowed deep in the lazarette until a real emergency', 'Only fit it when the engine is running and the boat is moving ahead', 'Replace it with a spare tiller rope'], 'Many setups are awkward. Find it, try it at the dock, and improve it if it’s hard to use.'),
        tf('Sail Canada’s recommended equipment includes at least one qualified crew member.', true, 'A second person who can sail the boat and help in an emergency is on the recommended list.'),
        mc('Why carry spare parts and a good multi-tool?', 'To fix a critical failure underway, with tools that save space', ['Because Transport Canada requires a full tool kit and spares aboard every boat', 'So you can skip the pre-sail checks, since repairs can be made at sea', 'To stand in for the required safety equipment if it is damaged or lost'], 'Keep spares of critical parts; a good multi-tool does many jobs in little space. They’re recommended, not required.'),
      ]),
      ...inLesson('pfd', [
        mc('What is the recommended way to test a PFD’s buoyancy?', 'Wear it in chest-deep water, knees bent, and check it floats your chin clear', ['Hang a 10 kg weight from it in a pool and check that it stays afloat for a full minute', 'Squeeze the foam to check no air escapes, then hang it to dry', 'Throw it into the water from the dock and check that it floats high and level'], 'Test it on you: fastened, in chest-deep water, knees bent, floating on your back. It should hold your chin clear so you can breathe easily. Inflatables also need the manufacturer’s checks.'),
        multiFrom('Which of these are good PFD care practices? (Select all that apply.)', ['Rinse it in fresh water after use', 'Air-dry it away from direct heat', 'Store it in a dry, ventilated place', 'Inspect it for rips and broken buckles'], ['Use it as a cockpit cushion', 'Dry-clean it once a season', 'Dry it on the engine or a heater', 'Use it as a fender in a pinch'], 'Rinse, air-dry away from heat, store dry and ventilated, and inspect before use. Sitting on it, dry-cleaning or heat damage the foam, and a ripped or altered PFD is no longer approved.'),
        multiFrom('Which checks keep the other required safety gear ready to use? (Select all that apply.)', ['Check the expiry dates on the flares', 'Check the extinguisher gauge is in the green', 'Test the flashlight and its batteries', 'Keep the heaving line flaked and untangled'], ['Discharge the extinguisher each spring to test it', 'Store the flares in the bilge where they stay cool', 'Keep the flashlight batteries out until you need it', 'Tie the heaving line in a tight bundle so it stays tidy'], 'Same habit as for PFDs: flares within 4 years of manufacture, extinguisher gauge in the green (discharging it empties it), flashlight working, heaving line ready to run. Flares belong somewhere dry and easy to reach, not the bilge.'),
        {
          kind: 'order',
          prompt: 'You’re in the water without your PFD on, but you’ve grabbed it. Put the steps for putting it on in order.',
          items: PFD_IN_WATER.map(s => s.short),
          explain: 'Float on it first and beat the cold-shock gasp, then open it in front of you, arms through, fasten and tighten everything, and only then settle into HELP (or a huddle). In cold water your fingers fail fast, which is why you wear it before you fall in.',
        },
        tf('Putting a PFD on in cold water is quick and easy, so it’s fine to keep it handy rather than wear it.', false, 'In cold water you gasp, your fingers go numb within minutes, and waves and heavy clothes get in the way. Wear it.'),
        mc('Where should you aim when throwing a heaving line to someone in the water?', 'Past them, and upwind or up-current of them', ['Short of them, so the line doesn’t hit them', 'Directly at their head, so they can’t miss it', 'Downwind of them, so they swim to the line'], 'Throw beyond the person and upwind or up-current, so the line drifts down onto them. Then pull them in steadily.'),
        tf('Before throwing a heaving line, keep hold of the bitter end (or stand on it).', true, 'Otherwise the whole line goes overboard with the throw.'),
        mc('How should you clean a PFD?', 'Mild soap and running water, then air-dry', ['Have it dry-cleaned professionally once a season, then hang it up', 'Scrub it with bleach and a stiff brush to kill any mould, then rinse', 'Wash it in a hot machine cycle, then dry it on a heater'], 'Mild soap and running water, then air-dry away from direct heat (Course slides, Section II, slide 19). Dry-cleaning, harsh chemicals and heat damage the foam and fabric.'),
        fill('Besides running water, what should you use to clean a PFD?', ['mild soap', 'soap', 'mild detergent', 'gentle soap', 'soap and water', 'mild soap and water', 'mild soap and running water'], 'Mild soap and running water. Never dry-clean it.', 'What to use'),
        tf('To check a PFD’s straps, tug on each one to make sure it’s firmly attached and shows no wear.', true, 'Tug the straps, and keep straps, buckles and zips clean and working (Course slides, Section II, slide 19).'),
        {
          kind: 'order',
          prompt: 'Put the steps of a PFD buoyancy check in order.',
          items: ['Put it on and fasten every strap', 'Get into a pool or wade out from shore', 'Bend your knees and lean back', 'Check how well it floats you, with your chin clear'],
          explain: 'Fasten it, get into a pool or wade out (the slides say waist-deep; this app’s lesson says chest-deep), bend your knees, and see how well it floats you. Do it regularly.',
        },
        tf('A PFD that fits you snugly should ride up over your chin when lifted by the shoulders.', false, 'If it rides up past your chin or ears it’s too big or too loose.'),
      ]),
      ...inLesson('stowage', [
        { kind: 'match', prompt: 'Match each maintenance check to how often you do it.', pairs: [['Bilge, fuel and engine kill cord', 'Before every sail'], ['Through-hulls, hoses and chafe on lines', 'Periodically'], ['Zincs, engine service and a full inventory with expiry dates', 'Each season']], explain: 'Before every sail: bilge, engine (fuel, kill cord), rigging pins and turnbuckles, safety gear. Periodically: through-hulls and hoses, chafe on sails and lines, electrical connections. Each season: haul-out jobs (hull, zincs, engine service) and a full inventory of required equipment and expiry dates.' },
        fill('Name the soft tapered bungs kept tied to each through-hull fitting.', ['soft wooden plugs', 'wooden plugs', 'soft wood plugs', 'plugs', 'bungs', 'wooden bungs', 'through hull plugs', 'damage control plugs'], 'Soft wooden plugs: hammered into a failed through-hull to stop the water. Handout, Section A Q3.', 'Name them'),
        mc('What is the purpose of soft wooden plugs, and where are they kept?', 'To plug a failed through-hull; tied to each through-hull fitting', ['To stop the anchor locker draining after rain; kept loose in the anchor locker', 'To seal the fuel tank vent in rough weather; kept in the engine box', 'To plug the cockpit drains when pumping out; kept in a cockpit locker'], 'Handout, answer key: to plug holes in the hull and stop water coming in; secured to the through-hulls so one is right there if a fitting or hose fails.'),
        multiFrom('Why is gear kept stowed in assigned places? (Select all that apply.)', ['So anyone can find it fast in an emergency, even in the dark', 'So it doesn’t fly around when the boat heels or pitches', 'To keep walkways clear of trip hazards'], ['Because Transport Canada inspects locker labels', 'So the boat floats level on its waterline', 'So the crew never has to go below underway'], 'In an emergency there’s no time to search, and loose gear on a heeling boat becomes a projectile or trip hazard. It’s about safety, not looks.'),
        tf('Transport Canada requires you to label where each piece of gear is stored.', false, 'False. Course slides, Section II, slide 18: give all gear a set place, and label the storage spots so anyone aboard can find things. It’s recommended, not something Transport Canada requires or inspects.'),
        multiFrom('Which belong in a waterproof emergency kit? (Select all that apply.)', ['Handheld VHF', 'Flashlight', 'First-aid kit', 'Whistle', 'Thermal blanket', 'Drinking water'], ['Spare winch handle', 'Spare impeller for the engine', 'Ship’s logbook', 'Bosun’s chair'], 'The grab bag holds what you need to call for help and survive a few hours off the boat: VHF, flares and whistle, flashlight, first aid, water, a thermal blanket. Boat maintenance gear stays aboard.'),
      ]),
    ],
  },
}
