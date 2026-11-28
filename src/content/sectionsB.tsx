import type { Section } from './types'
import { Callout, Legend, Recall, Steps, Figure } from '../components/ui'
import { ColdWaterTimeline } from '../components/widgets/Safety'
import { Flag } from '../visuals/ChartSymbol'
import { fill, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'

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
              ['Why it’s deadly', 'An involuntary gasp underwater means inhaling water, and the strain on the heart can trigger cardiac arrest. Many cold-water deaths happen in the first two stages (cold shock and cold incapacitation), long before hypothermia has time to set in.'],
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
              ['Main areas of heat loss', 'The groin, and the armpits and sides of the chest (the handout’s exam answer). The head and neck also lose a lot of heat, so wear a hat.'],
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
      ...inLesson('shock', [
        mc('What does the 1-10-1 principle describe?', '1 minute to control breathing, 10 minutes of useful movement, about 1 hour before hypothermia makes you unconscious', ['1 PFD, 10 flares, 1 radio', '1 hour of shock, 10 minutes of hypothermia, 1 minute to rescue', '1 knot, 10 knots, 100 knots'], '1 minute of cold shock while you get your breathing under control, about 10 minutes of meaningful movement before your limbs stop working, and up to about 1 hour before hypothermia makes you unconscious.'),
        {
          kind: 'order',
          prompt: 'Put the stages of cold-water immersion in the order they happen.',
          items: ['Cold-water shock (gasping, rapid breathing)', 'Cold incapacitation (arms and legs stop working)', 'Hypothermia (core temperature drops)', 'Unconsciousness'],
          explain: 'Cold shock comes in the first minute, cold incapacitation within about 10 minutes, and hypothermia over the next hour or so, ending in unconsciousness: the 1-10-1 principle.',
        },
        multiFrom('Which are signs and symptoms of cold-water shock? (Select all that apply.)', ['Gasping', 'Rapid breathing', 'Elevated heart rate', 'Muscle spasms', 'Confusion', 'Elevated blood pressure'], ['Slurred speech after an hour', 'Sweating', 'Fever', 'Slow, relaxed breathing'], 'Handout answer: gasping, muscle spasms, elevated heart rate and blood pressure, rapid breathing, confusion, disorientation, and possibly loss of consciousness.'),
        mc('Why is cold-water shock so dangerous?', 'An involuntary gasp can make you inhale water, and the strain on the heart can cause cardiac arrest', ['It makes you fall asleep slowly', 'It only causes mild discomfort', 'It raises your core temperature'], 'The gasp reflex underwater means inhaling water, and the sudden jump in heart rate and blood pressure can stop the heart. A PFD keeps your head up through the gasp.'),
        tf('Wearing a PFD helps against cold-water shock because it keeps your head up while you gasp.', true, 'The gasp and hyperventilation last about a minute. A PFD keeps your airway clear while you get your breathing under control.'),
        mc('What is cold incapacitation?', 'The arms and legs cool until you can no longer grip, swim or climb', ['Shivering that starts after several hours', 'Losing consciousness in the first minute', 'Overheating from a heavy PFD'], 'Within about 10 minutes the nerves and muscles in your limbs stop working properly (swim failure). Use those minutes to get out or onto something that floats.'),
        mc('When do many cold-water deaths actually happen?', 'In the first minutes, from cold shock and swim failure, before hypothermia sets in', ['After several hours, from hypothermia', 'During rewarming', 'Only in water below 0 °C'], 'Hypothermia takes time. Many victims drown well before it sets in, from the gasp reflex in cold shock or from swim failure during cold incapacitation.'),
      ]),
      ...inLesson('hypothermia', [
        multiFrom('Which are signs of mild hypothermia? (Select all that apply.)', ['Shivering', 'Numb hands and feet', 'Clumsiness'], ['Shivering has stopped', 'Unconsciousness', 'Flushed hot skin'], 'Handout answer: shivering and numbness of the hands and feet (with clumsiness). Shivering that stops, confusion or unconsciousness mean it has become severe.'),
        multiFrom('Which are signs of moderate to severe hypothermia? (Select all that apply.)', ['Shivering slows or stops', 'Confusion and slurred speech', 'Drowsiness', 'Weak, slow pulse and breathing'], ['Vigorous shivering only', 'Flushed, sweaty skin', 'Fast, deep breathing and high energy'], 'As the core cools further, shivering fades, the brain slows (confusion, slurred speech, drowsiness), and pulse and breathing become weak and slow before unconsciousness.'),
        multiFrom('When treating mild hypothermia, which should you NOT do? (Select all that apply.)', ['Apply warmth to the arms and legs', 'Give alcohol', 'Massage or handle roughly'], ['Replace wet clothes with dry', 'Shelter them from the wind', 'Warm the core'], 'Handout answer: don’t warm the arms and legs, don’t give alcohol, don’t massage or handle roughly. Warming the limbs sends cold blood back to the core; alcohol increases heat loss through the skin.'),
        multiFrom('Which are good treatment for mild hypothermia? (Select all that apply.)', ['Get them out of the wind', 'Replace wet clothes with dry ones', 'Warm the core: chest, armpits and groin', 'Warm, sweet, non-alcoholic drinks if fully alert'], ['Rub their arms and legs briskly', 'A shot of rum to warm them up', 'Put them in a hot shower right away'], 'Shelter, dry clothes, insulation and gentle warming of the core. Never warm or rub the limbs and never give alcohol.'),
        mc('Why should a severely hypothermic person be handled gently and kept flat?', 'Rough handling can trigger a dangerous heart rhythm', ['So they fall asleep and save energy', 'To stop them shivering', 'It makes them easier to carry'], 'A very cold heart is irritable: jostling or sitting them up can trigger ventricular fibrillation (cardiac arrest). Keep them flat, insulate, warm only the core, get medical help and be ready to start CPR.'),
        mc('A crew member is confused, has stopped shivering and is barely responsive after a long cold sail. What should you do?', 'Handle gently, keep them flat, insulate and warm the core, call for medical help and be ready for CPR', ['Walk them around the deck to warm up', 'Give them a hot drink and some brandy', 'Put them in a hot shower'], 'These are signs of severe hypothermia. Gentle handling, lying flat and core-only warming; call for help (Mayday or Pan-Pan) and be ready to start CPR.'),
        tf('Alcohol helps a hypothermic person warm up.', false, 'Alcohol opens up the blood vessels in the skin so the body loses heat faster, and it dulls judgement. Never give it.'),
        fill('The main heat-loss areas of the body are the groin and the _____ (and sides of the chest).', ['armpits', 'armpit', 'underarms'], 'Handout answer: the groin, and the armpits and sides of the chest. The head and neck also lose a lot of heat, which is why a hat helps.'),
        multiFrom('Which help prevent hypothermia on a cold, wet sail? (Select all that apply.)', ['Dress in layers with a windproof, waterproof shell', 'Wear a hat', 'Stay dry, eat and drink', 'Wear a PFD', 'Watch your crew for signs'], ['Wear cotton next to your skin', 'Drink alcohol to stay warm', 'Skip meals to stay alert'], 'Layers under a waterproof shell, a hat, staying dry, food and drink, and a PFD (which insulates the core). People rarely notice their own hypothermia, so watch each other.'),
        multiFrom('You’re in cold water wearing a PFD. Which actions increase survival time? (Select all that apply.)', ['Stay as still as possible', 'Keep your clothing on', 'Adopt the HELP position', 'Huddle with others'], ['Swim hard to keep warm', 'Take off heavy clothing', 'Drink alcohol to stay warm'], 'Handout answer: stay as still as possible, keep clothing on, adopt the HELP position. With others, huddle. Swimming pumps cold water past your skin and speeds cooling.'),
        mc('What does HELP stand for?', 'Heat Escape Lessening Posture', ['Help Everyone Leave the Pool', 'Hypothermia Emergency Life Procedure', 'Heat Energy Loss Prevention'], 'Heat Escape Lessening Posture: knees drawn up to the chest, legs together, arms crossed tightly over the chest, protecting the main heat-loss areas.'),
        mc('Which describes the HELP position?', 'Knees drawn up to your chest, legs together, arms crossed tightly over your chest', ['Floating flat on your back with arms and legs spread wide', 'Treading water with your head back', 'Swimming slowly on your side'], 'HELP protects the groin, armpits and sides of the chest, the areas that lose the most heat. Spreading out or treading water loses heat faster.'),
        mc('Several of you are in the water wearing PFDs. What is the best way to increase survival time?', 'Huddle together, chests touching', ['Spread out to search for help', 'Swim for shore separately', 'Take turns treading water'], 'Huddling shares body heat, protects the chest, helps morale, and a group is easier for rescuers to spot than single heads.'),
      ]),
      ...inLesson('co', [
        tf('Carbon monoxide has a strong smell, so you’ll notice it before it harms you.', false, 'CO is colourless, odourless and tasteless. Only an alarm detects it.'),
        mc('Why is carbon monoxide poisonous?', 'It binds to your blood far more readily than oxygen, starving the body of oxygen', ['It burns the lungs like smoke', 'It freezes the blood vessels', 'It makes you sweat out water'], 'CO takes oxygen’s place in the blood, so the body is starved of oxygen even though you are breathing normally.'),
        mc('CO poisoning is most easily mistaken for which condition?', 'Seasickness', ['Sunburn', 'A sprained ankle', 'Hiccups'], 'Headache, dizziness, nausea and fatigue look just like seasickness. If several people feel “seasick” while an engine, generator or heater runs, suspect CO.'),
        multiFrom('Which are signs and symptoms of carbon monoxide poisoning? (Select all that apply.)', ['Headache', 'Dizziness', 'Nausea', 'Fatigue', 'Irritated eyes', 'Confusion'], ['Itchy skin rash', 'Sneezing', 'Hiccups'], 'Headache, dizziness, nausea, fatigue, irritated eyes and confusion, leading to collapse.'),
        multiFrom('Which help prevent CO poisoning? (Select all that apply.)', ['A working marine CO alarm', 'Ventilating the cabin', 'Maintaining the exhaust system', 'Staying away from the transom while the engine runs'], ['Closing all hatches while motoring', 'Running a generator below decks', 'Using a camp stove in a closed cabin'], 'Fit and test a CO alarm, ventilate, keep exhausts in good repair, and avoid exhaust blowing back into the cockpit or cabin. Closed cabins with fuel burning inside are how people die.'),
        mc('First treatment for carbon monoxide poisoning?', 'Move the person to fresh air and shut off the source', ['Give them warm coffee', 'Have them lie down in the cabin', 'Give them seasickness pills'], 'Fresh air and stopping the source first, then oxygen if available, medical help, and CPR if they aren’t breathing.'),
      ]),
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
      ...inLesson('fire', [
        { kind: 'match', prompt: 'Match each explosive gas to its source on board.', pairs: [['Hydrogen', 'Charging batteries'], ['Methane', 'Head or holding tank'], ['Propane', 'Galley stove supply'], ['Gasoline vapour', 'Engine fuel']], explain: 'Hydrogen comes from charging batteries and methane from the head or holding tank: the two often-overlooked gases in the handout answer. Propane feeds the stove and gasoline vapour comes from the fuel system.' },
        multiFrom('Which two explosive gases does the handout call often overlooked? (Select all that apply.)', ['Hydrogen from charging batteries', 'Methane from the head or holding tank'], ['Oxygen from the air vents', 'Nitrogen from the tyres of the trailer', 'Carbon dioxide from the crew'], 'Handout answer: methane (head or holding tank) and hydrogen (batteries). Everyone remembers gasoline and propane; these two are easy to forget.'),
        mc('Why is gasoline vapour so dangerous on a boat?', 'It’s heavier than air and collects in the bilge', ['It’s lighter than air and collects in the mast', 'It’s visible only at night', 'It freezes in cold water'], 'Gasoline vapour (like propane) sinks into the bilge and waits there for a spark, which is why you sniff and ventilate before starting a gas engine.'),
        multiFrom('Which help prevent fires and explosions on board? (Select all that apply.)', ['Sniff and ventilate the bilge before starting a gas engine', 'Turn propane off at the tank after use', 'Maintain wiring and fuel lines', 'Never leave a lit stove unattended'], ['Store spare gasoline in the cabin', 'Run the blower only after starting the engine', 'Leave the propane on so the stove lights faster'], 'Ventilate before starting, shut off propane at the tank (with a solenoid and sniffer), keep wiring and fuel lines in good shape, and watch the stove.'),
        mc('Where should you aim a fire extinguisher?', 'At the base of the flames, sweeping side to side', ['At the top of the flames', 'At the smoke', 'Straight up to cool the air'], 'The fuel is burning at the base. Spraying the flames or smoke wastes the extinguisher.'),
        mc('What is the first action if your boat catches fire?', 'Sound an alarm and ensure crew safety', ['Jump overboard', 'Open all the hatches', 'Pour water on everything'], 'Handout answer: sound an alarm and ensure crew safety. Then shut off fuel and power, turn the fire downwind and fight it. Opening hatches feeds the fire with oxygen; water spreads fuel and electrical fires.'),
        mc('A fire breaks out in the forepeak. How should you point the boat?', 'Stern to the wind, so the flames and smoke blow away from the crew in the cockpit', ['Bow to the wind, so the smoke blows aft', 'Beam to the wind', 'It doesn’t matter'], 'Put the fire downwind of the crew. With the fire forward and the crew aft, turn the stern to the wind so smoke and flames blow forward, away from you.'),
        fill('Fire needs heat, oxygen and _____.', ['fuel'], 'The fire triangle: heat, oxygen and fuel. Remove any one and the fire goes out.'),
      ]),
      ...inLesson('refuel', [
        mc('Charging batteries gives off which explosive gas?', 'Hydrogen', ['Methane', 'Propane', 'Carbon monoxide'], 'Charging, especially overcharging, releases hydrogen. It’s explosive, so keep battery compartments ventilated and sparks away.'),
        multiFrom('What are the dangers of recharging batteries? (Select all that apply.)', ['Explosive hydrogen gas is released', 'A spark nearby can ignite it', 'Battery acid can burn skin and eyes'], ['Batteries attract lightning', 'Charging makes the compass more accurate', 'It produces carbon monoxide'], 'Charging releases hydrogen, which a spark can ignite, and batteries contain acid. Ventilate, keep flames and sparks away, don’t overcharge, and protect your eyes and skin.'),
        tf('Hydrogen from charging batteries is lighter than air, while propane and gasoline vapour are heavier than air.', true, 'Hydrogen rises and needs ventilation up high; propane and gasoline vapour sink and collect in the bilge.'),
        {
          kind: 'order',
          prompt: 'Put these refuelling steps in order.',
          items: ['Tie up and get passengers off', 'Stop the engine and turn off electrics and flames', 'Close hatches and ports', 'Fill, keeping the nozzle against the fill pipe', 'Wipe spills, then ventilate and sniff the bilge', 'Start the engine'],
          explain: 'Secure the boat and get people off, shut everything that could spark, close up so vapour can’t get below, fill carefully, then clean up, ventilate (at least 4 minutes) and sniff before you start.',
        },
        multiFrom('Which are part of safe refuelling? (Select all that apply.)', ['Fill portable tanks on the dock', 'No smoking', 'Close hatches while fuelling', 'Ventilate before starting'], ['Leave the engine idling to save time', 'Fill the tank to the brim', 'Keep the stove on for coffee'], 'Portable tanks are filled ashore, no smoking or flames, hatches closed while fuelling, and ventilate before starting. Leave room in the tank for fuel to expand.'),
        num('How long should you ventilate (run the blower) after refuelling before starting a gas engine?', 4, 'minutes', 'At least 4 minutes, then sniff the bilge. If you smell gasoline, don’t start.', 0),
        mc('Why keep the fuel nozzle touching the fill pipe while filling?', 'To prevent a static spark', ['To fill faster', 'To stop water getting in', 'To measure how much fuel went in'], 'Metal-to-metal contact grounds the nozzle so static electricity can’t build up and spark in the fuel vapour.'),
      ]),
      ...inLesson('compass', [
        multiFrom('Which should be kept away from the compass? (Select all that apply.)', ['Mobile phones', 'Steel tools and knives', 'Speakers', 'Drink cans'], ['A paper chart', 'A wooden pencil', 'A plastic water bottle'], 'Anything magnetic, metallic (steel) or electrical deflects the compass. Paper, wood and plastic are fine.'),
        mc('What is the chief danger to the crew when a mast contacts a power line?', 'Electrocution', ['The mast snaps', 'A fire on deck', 'Losing radio signal'], 'Handout answer: electrocution. The current can travel down the mast and rigging to anyone touching the boat or standing in the water.'),
        tf('Electricity from a power line can arc to a mast that isn’t touching it.', true, 'High-voltage lines can arc across a gap, so keep well clear. Know your mast height (including antennas) and the charted clearance.'),
        mc('What should you do when you see a flag denoting divers?', 'Slow down and keep well clear', ['Speed up to get past quickly', 'Sound five short blasts', 'Approach to offer help'], 'Handout answer: slow down and keep well clear. Divers may surface anywhere near the flag.'),
        mc('Which flag means “divers below” in North America?', 'Red with a white diagonal stripe', ['Blue with a white cross', 'Yellow with a black ball', 'Orange with a black square'], 'The red flag with a white diagonal stripe is the recreational diver-down flag. The other diving flag is international code flag A (white and blue swallowtail).', { type: 'flag', flag: 'diver' }),
        mc('What does this flag mean?', 'I have a diver down; keep well clear at slow speed', ['I am taking on water', 'I require a pilot', 'Man overboard'], 'This is international code flag A (Alpha), the second of the two diving flags.', { type: 'flag', flag: 'alpha' }),
        multiFrom('What are limitations of a yacht radar reflector? (Select all that apply.)', ['It doesn’t guarantee a ship sees you', 'Heeling reduces its effectiveness', 'Small reflectors give a weak echo'], ['It only works in daylight', 'It interferes with your VHF', 'It attracts lightning'], 'It helps a ship’s radar see a fibreglass boat, but a small one gives a weak return, heeling and sea clutter reduce it, and nothing guarantees the ship is watching its radar. Keep a lookout.'),
        mc('Where should a radar reflector be mounted?', 'As high as possible', ['On the transom near the water', 'Inside the cabin', 'Under the boom'], 'Higher means it shows up at a greater range and above the wave clutter. Mount it the right way up, as the maker shows.'),
        mc('When is a radar reflector most useful?', 'In fog, rain or at night, when ships may be relying on radar', ['Only on sunny days', 'Only when anchored in a marina', 'When you’re out of radio range'], 'Fibreglass boats barely show on radar. A reflector makes you a bigger target when ships can’t see you by eye.'),
      ]),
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
            items={['Mayday by radio (VHF channel 16) or a DSC distress alert', 'Red flares (rocket, star or hand-held)', 'Orange smoke', 'Slowly raising and lowering outstretched arms', 'Continuous sounding of a horn or fog signal', 'SOS by light or sound (··· --- ···)', 'Flames on the vessel', 'Orange flag or sheet with a black square and circle', 'Square flag with a ball above or below it', 'Code flags N over C', 'A gun or explosive signal fired about once a minute', 'Red stars fired one at a time at short intervals', 'Dye marker in the water', 'EPIRB or PLB activation']}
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
      ...inLesson('harness', [
        multiFrom('When should a safety harness be worn? (Select all that apply.)', ['In rough weather', 'When single-handed', 'On deck at night'], ['At the dock', 'Only when below deck', 'Only in races'], 'Handout answer: if the weather is rough, if you are single-handed, and on deck at night.'),
        mc('What is the purpose of a safety harness?', 'To keep you aboard, or attached to the boat if you do go over', ['To hold you upright while steering', 'To keep you afloat in the water', 'To lift sails up the mast'], 'Clipped to a strong point, it stops you going overboard, or at least keeps you with the boat. It’s not a PFD: it won’t float you.'),
        mc('Where should you clip a safety harness tether?', 'To a strong point or jackline', ['To the lifelines', 'To the boom', 'To a fender'], 'Lifelines and stanchions aren’t built for the shock load of a falling body, and the boom moves. Use a jackline or a through-bolted strong point.'),
        mc('Why is a long harness tether dangerous?', 'You can go over the side and be dragged alongside the boat', ['It tangles in the propeller only', 'It’s heavier', 'It makes the boat heel'], 'A long tether lets you fall over the side and be towed through the water against the hull, which can be worse than being free. Keep it short.'),
        multiFrom('Which are improper ways to attach a harness? (Select all that apply.)', ['Clipping to the lifelines', 'Using a tether long enough to reach the water', 'Clipping to the boom'], ['Clipping to a jackline', 'Clipping to a through-bolted padeye', 'Clipping on before leaving the cockpit'], 'Lifelines and the boom aren’t strong points, and a long tether lets you be dragged alongside. Clip to jacklines or strong points, and clip on before you leave the cockpit.'),
        mc('What is the purpose of pulpits and lifelines?', 'To help prevent crew falling overboard', ['To attach the harness tether', 'To hold the sails up', 'To tow the dinghy'], 'They’re a fence and a handhold around the deck. They aren’t strong enough to be a harness anchor.'),
        tf('Lifelines are strong enough to serve as the anchor point for a safety harness.', false, 'Lifelines and stanchions are a fence, not an anchor. Clip to a jackline or strong point.'),
      ]),
      ...inLesson('flares', [
        { kind: 'match', prompt: 'Match each flare type to its description.', pairs: [['Type A', 'Rocket parachute'], ['Type B', 'Multi-star'], ['Type C', 'Hand-held'], ['Type D', 'Smoke (daytime)']], explain: 'A: rocket parachute (highest, seen farthest). B: multi-star (two or more red stars). C: hand-held (pinpoints your position). D: orange smoke, daytime only.' },
        mc('Which flare type is meant for daytime use only?', 'Type D (smoke)', ['Type A (parachute)', 'Type B (multi-star)', 'Type C (hand-held)'], 'Type D is orange smoke, which can’t be seen at night. Types A, B and C are red flares visible day or night.'),
        mc('Which flare is best for showing a nearby rescuer exactly where you are?', 'Type C (hand-held)', ['Type A (rocket parachute)', 'Type D (smoke) at night', 'None; flares only work far away'], 'A hand-held flare burns at your position, so a nearby boat or aircraft can home in on you. Aerial flares (A, B) attract attention from farther away.'),
        mc('How should a hand-held flare be held?', 'At arm’s length over the leeward side, pointing away from you', ['Over the windward side, close to your face', 'Inside the cockpit', 'Straight down at the water'], 'Downwind and over the leeward side, so hot slag and smoke blow away from you, the boat and the sails.'),
        multiFrom('Which are safe practices when launching flares? (Select all that apply.)', ['Read the instructions before you need them', 'Fire only when a boat or aircraft is likely to see them', 'Hold at arm’s length, downwind, over the leeward side', 'Never point one at people or aircraft'], ['Fire them all at once for a bigger signal', 'Hold it over the windward side', 'Test-fire one at the dock'], 'Know how they work in advance, fire when someone is likely to see them, hold them downwind and away from yourself, the boat and the sails, and never aim at anyone.'),
        tf('Expired flares can be thrown in the garbage or the water.', false, 'Never. Ask a retailer, your local fire department or police how to dispose of them safely.'),
        multiFrom('Which of these are recognized distress signals? (Select all that apply.)', ['Slowly raising and lowering outstretched arms', 'Continuous sounding of a fog horn', 'Orange smoke', 'SOS by flashlight', 'Mayday on VHF channel 16', 'A square flag with a ball above or below it'], ['Waving a white towel overhead quickly', 'Flying the burgee upside down', 'Three short horn blasts', 'One prolonged blast every two minutes'], 'Recognized signals include Mayday, red flares, orange smoke, slowly raising and lowering the arms, continuous sounding of a fog signal, SOS by light or sound, flames on the vessel, the square flag and ball, the orange sheet with black square and circle, and EPIRB/PLB/DSC alerts. Three short blasts means operating astern propulsion; one prolonged every two minutes is a fog signal.'),
        mc('A boat is flying an orange sheet showing a black square and a black circle. What does it mean?', 'It is in distress and needs help', ['It is racing', 'It has a diver down', 'It is at anchor'], 'The orange flag or sheet with a black square and circle is a recognized distress signal, visible from the air.'),
        mc('What is the international voice distress call on VHF channel 16?', 'Mayday', ['Pan-Pan', 'Sécurité', 'Over and out'], 'Mayday (repeated three times) is for grave and imminent danger. Pan-Pan is urgency and Sécurité is a safety message.'),
      ]),
      ...inLesson('capsize', [
        mc('Your boat capsizes. What’s the best general advice?', 'Account for everyone and stay with the boat', ['Swim for shore immediately', 'Take off your PFD to climb aboard', 'Split up to look for help'], 'Handout answer: confirm the presence and safety of the crew. Then stay with the boat: it floats, it’s easier to spot than heads in the water, and climbing onto it gets you out of the cold water.'),
        multiFrom('Why stay with a capsized boat? (Select all that apply.)', ['It’s much easier for rescuers to see than a head in the water', 'It floats and gives you something to hold', 'You can climb onto it and get more of your body out of the cold water'], ['Swimming to shore is always faster', 'The boat will right itself in a few minutes', 'Rescuers search the shoreline first'], 'Distances on the water are deceptive and swimming in cold water fails fast. The hull is a big target for rescuers and a platform to get out of the water.'),
        mc('Who should you file a float plan with?', 'A responsible person, such as a friend, family member or marina', ['The Canadian Coast Guard', 'Transport Canada', 'Nobody; just post it online'], 'Leave it with someone responsible who will notice if you’re overdue and call the JRCC or police. The Coast Guard doesn’t hold float plans.'),
        mc('Why file a float plan?', 'So someone knows where you are going and when to raise the alarm if you are overdue', ['It’s required before every trip by law', 'To reserve a slip at the marina', 'To get a weather forecast'], 'If you don’t come back, searchers start from your route and description instead of from nothing, which saves time when it matters most.'),
        multiFrom('What belongs in a float plan? (Select all that apply.)', ['Boat description', 'Number of people aboard', 'Route and destination', 'Expected return time', 'Who to call if overdue', 'Safety and communication gear aboard'], ['Your credit card number', 'Your engine’s serial number only', 'The crew’s shoe sizes'], 'Who you are, what the boat looks like, how many aboard, what safety and radio gear you carry, where you’re going and when, your car and trailer, and who to call (JRCC or police) if you’re overdue.'),
        tf('You should close your float plan when you return.', true, 'Otherwise someone may start a search for you.'),
        mc('Why complete a pre-departure checklist?', 'So nothing important gets forgotten before leaving', ['It’s required by law for every trip', 'To get a discount on insurance', 'To calculate tide heights'], 'A checklist done the same way every time (weather, safety gear, fuel and engine, crew briefing, float plan) makes a missed step stand out on a busy dock.'),
      ]),
    ],
  },
}
