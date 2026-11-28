import type { Section } from './types'
import { Callout, Legend, Recall, Steps, Figure } from '../components/ui'
import { ColdWaterTimeline } from '../components/widgets/Safety'
import { Flag } from '../visuals/ChartSymbol'
import { fill, mc, multiFrom, num, tf } from '../quiz/helpers'

/* ============ 4. Cold water, hypothermia & CO ============ */

export const cold: Section = {
  id: 'cold',
  title: 'Cold water, hypothermia and carbon monoxide',
  short: 'Cold water & CO',
  summary: 'What cold water does to you minute by minute, treating hypothermia, and the invisible gas that mimics seasickness.',
  standard: 'Ashore knowledge, Section III (items 8–10)',
  lessons: [
    {
      id: 'shock',
      title: 'Cold-water shock and incapacitation',
      body: (
        <>
          <p>Ottawa-area water is cold for much of the season, and falling in sets off a predictable sequence. The 1-10-1 principle is the easy way to remember it.</p>
          <ColdWaterTimeline />
          <Legend
            items={[
              ['Signs of cold-water shock', 'Gasping, rapid breathing (hyperventilation), muscle spasms, raised heart rate and blood pressure, confusion, disorientation, and possibly loss of consciousness.'],
              ['Why it’s deadly', 'An involuntary gasp underwater means inhaling water, and the strain on the heart can trigger cardiac arrest. More than half of cold-water deaths happen in the first two stages (cold shock and cold incapacitation), before hypothermia sets in.'],
              ['Cold incapacitation', 'The muscles and nerves in the arms and legs cool until they stop working properly. Within about 10 minutes you may be unable to grip, swim or climb (swim failure).'],
            ]}
          />
          <Callout tone="warn" title="What actually improves survival">
            <p>Wear your PFD: it holds you up through the gasp reflex. Then get your breathing under control, get out or onto something as fast as possible (even a capsized hull), and don’t swim unless rescue is very close. Swimming pumps cold water past your skin.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'hypothermia',
      title: 'Hypothermia',
      body: (
        <>
          <p>Hypothermia is the body’s core temperature dropping below normal. It can creep up on a long cold, wet sail as well as after a swim.</p>
          <Legend
            items={[
              ['Mild', 'Shivering, numb hands and feet, clumsiness, pale cold skin.'],
              ['Moderate to severe', 'Shivering slows or stops, confusion and slurred speech, drowsiness, weak slow pulse and breathing, unconsciousness.'],
              ['Main areas of heat loss', 'Head and neck, armpits and sides of the chest, and the groin.'],
            ]}
          />
          <p>
            <strong>Prevention:</strong> dress in layers with a windproof, waterproof shell; wear a hat; stay dry; eat and drink; and wear a PFD (it insulates your core). Watch your crew: people rarely notice their own hypothermia.
          </p>
          <p>
            <strong>Treating mild hypothermia:</strong> get them out of the wind, swap wet clothes for dry, wrap them up, and warm the core (heat packs or body contact at chest, armpits and groin). Warm, sweet, non-alcoholic drinks are fine if they’re fully alert.
          </p>
          <p>
            <strong>Treating severe hypothermia:</strong> handle very gently and keep them lying flat. Insulate and warm only the core. Call for medical help immediately (Mayday or Pan-Pan). Be ready to start CPR.
          </p>
          <Callout tone="exam" title="Three things NOT to do">
            <p>Don’t warm the arms and legs. Don’t give alcohol. Don’t massage or handle them roughly. Warming or rubbing the limbs sends cold blood from them back to the core, and alcohol opens up blood vessels in the skin so the body loses heat faster.</p>
          </Callout>
          <p>
            <strong>In cold water with a PFD:</strong> stay as still as you can, keep your clothes on (they trap water that warms up), and adopt the <strong>HELP</strong> position (Heat Escape Lessening Posture: knees drawn up to your chest, legs together, arms crossed tightly over your chest). With others, <strong>huddle</strong> together, chests touching, to share heat and be easier to spot.
          </p>
        </>
      ),
    },
    {
      id: 'co',
      title: 'Carbon monoxide',
      body: (
        <>
          <p>Carbon monoxide (CO) is a colourless, odourless, tasteless gas made by anything burning fuel: engines, generators, stoves and heaters. It binds to your blood far more readily than oxygen, so your body is starved of oxygen.</p>
          <Legend
            items={[
              ['Signs and symptoms', 'Headache, dizziness, nausea, fatigue, irritated eyes, confusion, then collapse. It is easily mistaken for seasickness.'],
              ['Prevention', 'Fit and test a marine CO alarm. Ventilate the cabin. Maintain exhaust systems. Don’t let exhaust blow back into the cockpit (the “station wagon effect” when motoring), and keep away from the transom and other boats’ exhausts while engines or generators run.'],
              ['Treatment', 'Get the person into fresh air, shut off the source, give oxygen if available, call for medical help, and start CPR if they aren’t breathing.'],
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      mc('What does the 1-10-1 principle describe?', '1 minute to control breathing, 10 minutes of useful movement, about 1 hour before hypothermia makes you unconscious', ['1 PFD, 10 flares, 1 radio', '1 hour of shock, 10 minutes of hypothermia, 1 minute to rescue', '1 knot, 10 knots, 100 knots']),
      multiFrom('Which are signs and symptoms of cold-water shock? (Select all that apply.)', ['Gasping', 'Rapid breathing', 'Elevated heart rate', 'Muscle spasms', 'Confusion', 'Elevated blood pressure'], ['Slurred speech after an hour', 'Sweating', 'Fever', 'Slow, relaxed breathing']),
      multiFrom('Which are signs of mild hypothermia? (Select all that apply.)', ['Shivering', 'Numb hands and feet', 'Clumsiness'], ['Shivering has stopped', 'Unconsciousness', 'Flushed hot skin']),
      multiFrom('When treating mild hypothermia, which should you NOT do? (Select all that apply.)', ['Apply warmth to the arms and legs', 'Give alcohol', 'Massage or handle roughly'], ['Replace wet clothes with dry', 'Shelter them from the wind', 'Warm the core']),
      multiFrom('You’re in cold water wearing a PFD. Which actions increase survival time? (Select all that apply.)', ['Stay as still as possible', 'Keep your clothing on', 'Adopt the HELP position', 'Huddle with others'], ['Swim hard to keep warm', 'Take off heavy clothing', 'Drink alcohol to stay warm']),
      fill('The main heat-loss areas of the body are the groin and the _____ (and sides of the chest).', ['armpits', 'armpit', 'underarms']),
      mc('What does HELP stand for?', 'Heat Escape Lessening Posture', ['Help Everyone Leave the Pool', 'Hypothermia Emergency Life Procedure', 'Heat Energy Loss Prevention']),
      mc('Why should a severely hypothermic person be handled gently and kept flat?', 'Rough handling can trigger a dangerous heart rhythm', ['So they fall asleep and save energy', 'To stop them shivering', 'It makes them easier to carry']),
      mc('More than half of cold-water deaths happen when?', 'In the first stages, from cold shock and swim failure, before hypothermia sets in', ['After several hours, from hypothermia', 'During rewarming', 'Only in water below 0 °C']),
      tf('Carbon monoxide has a strong smell, so you’ll notice it before it harms you.', false, 'CO is colourless, odourless and tasteless. Only an alarm detects it.'),
      mc('CO poisoning is most easily mistaken for which condition?', 'Seasickness', ['Sunburn', 'A sprained ankle', 'Hiccups']),
      multiFrom('Which help prevent CO poisoning? (Select all that apply.)', ['A working marine CO alarm', 'Ventilating the cabin', 'Maintaining the exhaust system', 'Staying away from the transom while the engine runs'], ['Closing all hatches while motoring', 'Running a generator below decks', 'Using a camp stove in a closed cabin']),
      mc('First treatment for carbon monoxide poisoning?', 'Move the person to fresh air and shut off the source', ['Give them warm coffee', 'Have them lie down in the cabin', 'Give them seasickness pills']),
      tf('Wearing a PFD helps against cold-water shock because it keeps your head up while you gasp.', true),
    ],
  },
}

/* ============ 5. Fire, fuel & onboard hazards ============ */

export const hazards: Section = {
  id: 'hazards',
  title: 'Fire, fuel and onboard hazards',
  short: 'Fire & hazards',
  summary: 'Fire and explosion sources, safe refuelling, batteries, the compass, radar reflectors, power lines and divers.',
  standard: 'Ashore knowledge, Section III (items 11–17)',
  lessons: [
    {
      id: 'fire',
      title: 'Fire and explosion',
      body: (
        <>
          <p>Fire needs fuel, heat and oxygen. On a boat there’s plenty of all three, and nowhere to walk away to.</p>
          <Legend
            items={[
              ['Gasoline vapour', 'Heavier than air: it sinks into the bilge and waits for a spark.'],
              ['Propane', 'Also heavier than air. Leaks collect low in the boat.'],
              ['Galley stoves', 'Open flames, hot fat, and flare-ups when lighting alcohol stoves.'],
              ['Electrical faults', 'Chafed wiring, loose connections and overloaded circuits.'],
              ['Hydrogen', 'Given off by charging batteries. Often overlooked.'],
              ['Methane', 'Given off by the head (toilet) and holding tank. Often overlooked.'],
            ]}
          />
          <p>
            <strong>Prevention:</strong> sniff and ventilate the bilge before starting a gas engine; fit a propane solenoid and sniffer and turn the gas off at the tank after use; maintain wiring and fuel lines; never leave the stove unattended; keep extinguishers charged and reachable.
          </p>
          <p>
            <strong>If fire breaks out:</strong>
          </p>
          <Steps
            items={[
              'Sound the alarm and make sure the crew is safe: everyone in PFDs.',
              'Shut off fuel and propane, stop the engine, cut electrical power if it’s electrical.',
              'Turn the boat so the fire is downwind of the crew (e.g. fire forward: point the stern to the wind).',
              'Fight it at the base of the flames, sweeping side to side with the extinguisher.',
              'If it isn’t out fast, call Mayday and prepare to abandon ship.',
            ]}
          />
        </>
      ),
    },
    {
      id: 'refuel',
      title: 'Safe refuelling and batteries',
      body: (
        <>
          <Steps
            items={[
              'Tie up securely. Get passengers off the boat.',
              'Stop the engine and turn off all electrical equipment, stoves and pilot lights. No smoking.',
              'Close hatches, ports and doors so vapour can’t get below.',
              'Take portable tanks off the boat and fill them on the dock.',
              'Keep the nozzle touching the fill pipe (to prevent static sparks). Don’t overfill; leave room for expansion.',
              'Wipe up any spills. Then open everything up and ventilate (run the blower at least 4 minutes) and sniff the bilge before starting.',
            ]}
          />
          <Callout tone="warn" title="Charging batteries">
            <p>Charging releases hydrogen, which is explosive and lighter than air. Keep battery compartments ventilated, keep sparks and flames away, don’t overcharge, and watch out for acid burns.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'compass',
      title: 'Compass, radar reflector, power lines and divers',
      body: (
        <>
          <p>
            <strong>Protecting the compass:</strong> anything magnetic or electrical near it makes it lie. Keep phones, speakers, radios, tools, knives, cans and electrical wiring well away from it, and check it against known bearings.
          </p>
          <p>
            <strong>Radar reflector:</strong> fibreglass sailboats barely show up on a ship’s radar. A reflector makes you a bigger target, especially in fog, rain or at night. Mount it as high as possible and the right way up. Limitations: small reflectors give a weak return, heeling and sea clutter reduce it, and it never guarantees you’ve been seen, so keep a lookout anyway.
          </p>
          <p>
            <strong>Overhead power lines:</strong> the chief danger is electrocution. Current can arc across a gap without the mast touching. Know your mast height (including antennas), check the charted clearance, and take extra care with the mast up at ramps and in yards.
          </p>
          <div className="flag-row">
            <Figure caption="Red with a white diagonal stripe: divers below (North American flag).">
              <Flag flag="diver" />
            </Figure>
            <Figure caption="International code flag A (Alpha): I have a diver down; keep clear at slow speed.">
              <Flag flag="alpha" />
            </Figure>
          </div>
          <Callout tone="exam" title="Seeing a diver flag">
            <p>Slow down and keep well clear.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      { kind: 'match', prompt: 'Match each often-overlooked explosive gas to its source.', pairs: [['Hydrogen', 'Charging batteries'], ['Methane', 'Head or holding tank'], ['Propane', 'Galley stove supply'], ['Gasoline vapour', 'Engine fuel']] },
      mc('Why is gasoline vapour so dangerous on a boat?', 'It’s heavier than air and collects in the bilge', ['It’s lighter than air and collects in the mast', 'It’s visible only at night', 'It freezes in cold water']),
      mc('Charging batteries gives off which explosive gas?', 'Hydrogen', ['Methane', 'Propane', 'Carbon monoxide']),
      mc('Where should you aim a fire extinguisher?', 'At the base of the flames, sweeping side to side', ['At the top of the flames', 'At the smoke', 'Straight up to cool the air']),
      mc('What is the first action if your boat catches fire?', 'Sound an alarm and ensure crew safety', ['Jump overboard', 'Open all the hatches', 'Pour water on everything']),
      {
        kind: 'order',
        prompt: 'Put these refuelling steps in order.',
        items: ['Tie up and get passengers off', 'Stop the engine and turn off electrics and flames', 'Close hatches and ports', 'Fill, keeping the nozzle against the fill pipe', 'Wipe spills, then ventilate and sniff the bilge', 'Start the engine'],
      },
      multiFrom('Which are part of safe refuelling? (Select all that apply.)', ['Fill portable tanks on the dock', 'No smoking', 'Close hatches while fuelling', 'Ventilate before starting'], ['Leave the engine idling to save time', 'Fill the tank to the brim', 'Keep the stove on for coffee']),
      num('How long should you ventilate (run the blower) after refuelling before starting a gas engine?', 4, 'minutes', 'At least 4 minutes, then sniff the bilge.', 0),
      multiFrom('Which should be kept away from the compass? (Select all that apply.)', ['Mobile phones', 'Steel tools and knives', 'Speakers', 'Drink cans'], ['A paper chart', 'A wooden pencil', 'A plastic water bottle']),
      mc('What is the chief danger to the crew when a mast contacts a power line?', 'Electrocution', ['The mast snaps', 'A fire on deck', 'Losing radio signal']),
      tf('Electricity from a power line can arc to a mast that isn’t touching it.', true),
      mc('What should you do when you see a flag denoting divers?', 'Slow down and keep well clear', ['Speed up to get past quickly', 'Sound five short blasts', 'Approach to offer help']),
      mc('Which flag means “divers below” in North America?', 'Red with a white diagonal stripe', ['Blue with a white cross', 'Yellow with a black ball', 'Orange with a black square'], undefined, { type: 'flag', flag: 'diver' }),
      mc('What does this flag mean?', 'I have a diver down; keep well clear at slow speed', ['I am taking on water', 'I require a pilot', 'Man overboard'], 'This is international code flag A (Alpha).', { type: 'flag', flag: 'alpha' }),
      multiFrom('What are limitations of a yacht radar reflector? (Select all that apply.)', ['It doesn’t guarantee a ship sees you', 'Heeling reduces its effectiveness', 'Small reflectors give a weak echo'], ['It only works in daylight', 'It interferes with your VHF', 'It attracts lightning']),
      mc('Where should a radar reflector be mounted?', 'As high as possible', ['On the transom near the water', 'Inside the cabin', 'Under the boom']),
      fill('Fire needs heat, oxygen and _____.', ['fuel']),
    ],
  },
}

/* ============ 6. Emergencies, signals & float plans ============ */

export const distress: Section = {
  id: 'distress',
  title: 'Harnesses, flares, distress signals and float plans',
  short: 'Distress & float plans',
  summary: 'Staying aboard, calling for help visually, what to do in a capsize, and telling someone where you’re going.',
  standard: 'Ashore knowledge, Section III (items 6, 15, 18)',
  lessons: [
    {
      id: 'harness',
      title: 'Harnesses, pulpits and lifelines',
      body: (
        <>
          <p>A <strong>safety harness</strong> clipped to the boat keeps you aboard, or attached to the boat if you do go over. Wear one in rough weather, when sailing single-handed, and on deck at night.</p>
          <Callout tone="warn" title="Improper attachment">
            <p>Clip to a strong point or a jackline, never to lifelines (they aren’t built for the load). Prefer the windward side, and keep the tether short: a long one lets you go over the side and be dragged alongside the hull, which can be worse than being free. Carry a knife in case you need to cut free.</p>
          </Callout>
          <p>
            <strong>Pulpits and lifelines</strong> are a fence and a handhold to help stop crew falling overboard, and somewhere to hang fenders. They aren’t strong enough to be a harness anchor.
          </p>
        </>
      ),
    },
    {
      id: 'flares',
      title: 'Flares and distress signals',
      body: (
        <>
          <Legend
            items={[
              ['Type A', 'Rocket parachute flare: climbs highest and can be seen from farthest away.'],
              ['Type B', 'Multi-star flare: fires two or more red stars.'],
              ['Type C', 'Hand-held flare: shows your exact position to a nearby rescuer.'],
              ['Type D', 'Smoke flare: orange smoke, daytime only.'],
            ]}
          />
          <p>
            <strong>Launching safely:</strong> read the instructions before you need them. Use flares only when a boat or aircraft is likely to see them. Hold them at arm’s length, downwind and over the leeward side, pointing away from yourself, the boat and the sails. Never point one at people or aircraft. Don’t put expired flares in the garbage or the water; ask a retailer, your local fire department or police how to dispose of them.
          </p>
          <Recall
            title="Recognized distress signals: how many can you name?"
            items={['Mayday by radio (VHF channel 16) or a DSC distress alert', 'Red flares (rocket, star or hand-held)', 'Orange smoke', 'Slowly raising and lowering outstretched arms', 'Continuous sounding of a horn or fog signal', 'SOS by light or sound (··· --- ···)', 'Flames on the vessel', 'Orange flag or sheet with a black square and circle', 'Square flag with a ball above or below it', 'EPIRB or PLB activation']}
          />
        </>
      ),
    },
    {
      id: 'capsize',
      title: 'Capsize, float plans and checklists',
      body: (
        <>
          <p>
            <strong>If you capsize:</strong> count heads first. Stay with the boat: it floats, it’s much easier for rescuers to see than heads in the water, and you can climb up on it to get more of your body out of the cold water. Put on PFDs if you aren’t wearing them, and signal for help.
          </p>
          <p>
            A <strong>float plan</strong> tells someone responsible where you’re going and when to raise the alarm. File it with a friend, family member or marina office, not the Coast Guard, and close it when you get back.
          </p>
          <Recall
            title="What goes in a float plan"
            items={['Skipper’s name and contact details', 'Boat name, licence number, type, size and colours', 'Number of people aboard', 'Safety and communication gear (VHF, MMSI, phone, flares, life raft)', 'Departure point, route, stops and destination', 'Departure time and expected return', 'Car and trailer description and where it’s parked', 'Who to call if you’re overdue (JRCC or police) and when']}
          />
          <p>
            A <strong>pre-departure checklist</strong> means nothing gets forgotten on a busy dock: weather checked, safety gear aboard and working, fuel, engine and steering checked, crew briefed, float plan filed. It’s the same every time, so a missed step stands out.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      multiFrom('When should a safety harness be worn? (Select all that apply.)', ['In rough weather', 'When single-handed', 'On deck at night'], ['At the dock', 'Only when below deck', 'Only in races']),
      mc('Where should you clip a safety harness tether?', 'To a strong point or jackline', ['To the lifelines', 'To the boom', 'To a fender']),
      mc('Why is a long harness tether dangerous?', 'You can go over the side and be dragged alongside the boat', ['It tangles in the propeller only', 'It’s heavier', 'It makes the boat heel']),
      mc('What is the purpose of pulpits and lifelines?', 'To help prevent crew falling overboard', ['To attach the harness tether', 'To hold the sails up', 'To tow the dinghy']),
      { kind: 'match', prompt: 'Match each flare type to its description.', pairs: [['Type A', 'Rocket parachute'], ['Type B', 'Multi-star'], ['Type C', 'Hand-held'], ['Type D', 'Smoke (daytime)']] },
      mc('Which flare type is meant for daytime use only?', 'Type D (smoke)', ['Type A (parachute)', 'Type B (multi-star)', 'Type C (hand-held)']),
      mc('How should a hand-held flare be held?', 'At arm’s length over the leeward side, pointing away from you', ['Over the windward side, close to your face', 'Inside the cockpit', 'Straight down at the water']),
      multiFrom('Which of these are recognized distress signals? (Select all that apply.)', ['Slowly raising and lowering outstretched arms', 'Continuous sounding of a fog horn', 'Orange smoke', 'SOS by flashlight', 'Mayday on VHF channel 16'], ['Waving a white towel overhead quickly', 'Flying the burgee upside down', 'Three short horn blasts', 'Flashing your navigation lights']),
      mc('Your boat capsizes. What’s the best general advice?', 'Account for everyone and stay with the boat', ['Swim for shore immediately', 'Take off your PFD to climb aboard', 'Split up to look for help']),
      mc('Who should you file a float plan with?', 'A responsible person, such as a friend, family member or marina', ['The Canadian Coast Guard', 'Transport Canada', 'Nobody; just post it online']),
      multiFrom('What belongs in a float plan? (Select all that apply.)', ['Boat description', 'Number of people aboard', 'Route and destination', 'Expected return time', 'Who to call if overdue'], ['Your credit card number', 'Your engine’s serial number only', 'The crew’s shoe sizes']),
      mc('Why complete a pre-departure checklist?', 'So nothing important gets forgotten before leaving', ['It’s required by law for every trip', 'To get a discount on insurance', 'To calculate tide heights']),
      tf('You should close your float plan when you return.', true, 'Otherwise someone may start a search for you.'),
    ],
  },
}
