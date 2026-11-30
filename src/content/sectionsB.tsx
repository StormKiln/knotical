import { Link } from '../components/transitionLinks'
import { extend } from './extras'
import type { Section } from './types'
import { meta } from './meta'
import { COLD_SHOCK, COLD_SURVIVAL, CO_POISONING, DIVE_FLAGS, EXPLOSION_HAZARDS, FIRE_SOURCES, FLARE_TYPES, HYPOTHERMIA, LOCAL_HAZARDS, REFUEL_STEPS, SAFE_RULES } from './terms'
import { Callout, Legend, Recall, Steps, Figure, ExamVsToday } from '../components/ui'
import { ColdWaterTimeline } from '../components/widgets/Safety'
import { FLARE_SPECS, FlareTypesFigure } from '../visuals/SafetyKit'
import { ColdWaterPositions, HypothermiaBody } from '../components/widgets/Hypothermia'
import HypothermiaTriage from '../components/widgets/HypothermiaTriage'
import { FireClassSorter, FireTriangleExplorer, GasExplorer, RefuelSequence } from '../components/widgets/Fire'
import { Flag } from '../visuals/ChartSymbol'
import { COCabin } from '../components/widgets/COCabin'
import { RadarReflector } from '../visuals/RadarReflector'
import { DiverFlags } from '../components/widgets/DiverFlags'
import { TetherPicker } from '../components/widgets/TetherPicker'
import { CapsizeSteps, FloatPlanBuilder } from '../components/widgets/Capsize'
import { fill, list, mc, multiFrom, num, tf, inLesson } from '../quiz/helpers'
import { labelBody } from '../quiz/labels'
import { COMPASS_AFFECTS, COMPASS_NO_EFFECT } from './seamanship'

/**
 * Typed answers for each LOCAL_HAZARDS entry (Section III Part B slides 6–13), keyed by its name so the deck quiz's
 * “name five hazards” and the lesson can't drift apart. Tides and currents are two answers on the exam.
 */
export const LOCAL_HAZARD_ANSWERS: Record<string, string[][]> = {
  'Overhead obstacles and bridges': [['overhead obstacles', 'overhead obstacle', 'overhead hazards', 'overhead clearance', 'bridges', 'bridge', 'low bridges', 'overhead obstructions']],
  'Overhead power lines': [['power lines', 'overhead power lines', 'power line', 'powerlines', 'hydro lines', 'overhead wires', 'electrical lines']],
  'Underwater cables': [['underwater cables', 'underwater cable', 'submarine cables', 'cables', 'submerged cables']],
  'Shoals and shoaling waves': [['shoals', 'shoal', 'shoaling', 'shoaling waves', 'shallow water', 'shallows', 'large waves', 'rapid wave build up', 'waves that build quickly', 'breaking waves', 'sandbars']],
  'Tides and currents': [
    ['tides', 'tide', 'tidal changes', 'tidal streams'],
    ['currents', 'current', 'strong currents'],
  ],
  'Sudden winds, such as outflow winds': [['sudden winds', 'sudden wind', 'outflow winds', 'outflow wind', 'local winds', 'gusts', 'squalls', 'katabatic winds', 'downslope winds']],
  'Swimming areas': [['swimming areas', 'swimming area', 'swimmers', 'swimming beaches', 'beaches']],
  'Being too close to shore': [['too close to shore', 'being too close to shore', 'close to shore', 'shoreline', 'boating close to shore', 'rocks near shore']],
  'Low-head dams': [['low head dams', 'low-head dam', 'low head dam', 'dams', 'dam', 'weirs', 'weir']],
  'Rapids and white water': [['rapids', 'white water', 'whitewater', 'rapid', 'fast water']],
}

/* ============ 4. Cold water, hypothermia & CO ============ */

export const cold: Section = {
  ...meta('cold'),
  lessons: [
    {
      id: 'shock',
      title: 'Cold-water shock and incapacitation',
      body: (
        <>
          <p>Ottawa-area water is cold for much of the season, and falling in sets off a predictable sequence. The 1-10-1 principle is the easy way to remember it.</p>
          <ColdWaterTimeline />
          <Legend items={COLD_SHOCK} />
          <Callout tone="warn" title="What actually improves survival">
            <p>Wear your PFD: it holds you up through the gasp reflex. Then get your breathing under control, get out or onto something as fast as possible (even a capsized hull), and don’t swim unless rescue is very close. Swimming pumps cold water past your skin.</p>
          </Callout>
          <h3>Why water is so dangerous</h3>
          <p>
            <strong>Why water is so dangerous:</strong> water draws heat out of your body far faster than air at the same temperature, so a lake at 15 °C cools you much faster than a 15 °C day. How long you last depends on your clothing, how much you move, your body size and body fat, your age and health, any injury, and your will to live.
          </p>
          <p>
            <strong>Control your breathing:</strong> the first shock usually makes you over-breathe (hyperventilate). You can breathe in water, and over-breathing blows off so much carbon dioxide that you can faint, and then drown. It passes within about a minute, so keep calm, keep your face out of the water and slow your breathing down deliberately.
          </p>
          <h3>Surviving in cold water</h3>
          <Recall
            title="Seven steps to survive in cold water (Course slides, Section III)"
            items={['Keep calm and control your breathing. Don’t panic.', 'Keep your clothes, hat and shoes on.', 'Stay as still as you can. Don’t swim.', 'Float in the HELP position.', 'Get out of the water if you can, even partly.', 'No PFD? Tread water.', 'Small boat capsized? Stay with the boat.']}
          />
          <Legend items={COLD_SURVIVAL} />
          <ExamVsToday
            topic="Treading water"
            exam="Your Section III slides say that without a PFD the best you can do is tread water; that’s the course answer."
            today="The same slides point out it cools you about 35% faster than holding still in a PFD, so current Lifesaving Society advice is to grab anything that floats, or float still on your back, and move as little as you can."
          >
            <p>Either way, the real lesson is to wear the PFD.</p>
          </ExamVsToday>
        </>
      ),
    },
    {
      id: 'hypothermia',
      title: 'Recognising and preventing hypothermia',
      body: (
        <>
          <p>Hypothermia is the body’s core temperature dropping below normal. It’s a very real hazard on Canadian waters, and you don’t have to fall in to get it: being damp from rain or spray, or sweating from hard work and then sitting still in the wind, can do it on a long cold sail. A good skipper watches for it and prevents it rather than reacting once it’s happened.</p>
          <HypothermiaBody />
          <Legend items={HYPOTHERMIA} />
          <p>
            <strong>Prevention:</strong> dress in layers with a windproof, waterproof shell; wear a hat; stay dry; eat and drink; and wear a PFD (it insulates your core). Watch your crew: people rarely notice their own hypothermia.
          </p>
          <Recall
            title="Six ways to prevent hypothermia (Course slides, Section III)"
            items={['Carry enough spare clothing for the worst conditions you expect.', 'Keep dry: wet clothing loses heat much faster.', 'Eat well and have hot drinks, never alcohol.', 'Watch yourself and your crew for the early signs.', 'Wear your safety harness when working on deck is hazardous.', 'Wear your PFD: it keeps you warmer, and higher in the water if you go in.']}
          />
          <h3>In the water</h3>
          <p>
            <strong>In cold water with a PFD:</strong> stay as still as you can, keep your clothes on (they insulate, the water trapped next to your skin warms up, and air trapped in them helps you float; do your PFD up snugly), and adopt the <strong>HELP</strong> position (Heat Escape Lessening Posture: knees drawn up to your chest, legs together, arms crossed tightly over your chest). Your slides add the detail: elbows tight to your sides, thighs together, lower legs crossed, and your head out of the water. With others, <strong>huddle</strong> together, chests touching, to share heat and be easier to spot.
          </p>
          <ColdWaterPositions />
        </>
      ),
    },
    {
      id: 'treating',
      title: 'Treating hypothermia',
      body: (
        <>
          <p>
            Treat by the stage you see: the signs of each are in <Link to={{ pathname: '/s/cold', search: '?lesson=hypothermia' }}>Recognising and preventing hypothermia</Link>. Judgement goes early, so a mildly hypothermic person may insist they’re fine.
          </p>
          <h3>Mild hypothermia</h3>
          <p>
            <strong>Treatment</strong> (they’re conscious and talking clearly): get them out of the wind, gently, into the cabin if you have one. Take off the wet clothes, handling them gently, and put on dry layers, with a hat and scarf to cover the head and neck. Wrap them up and warm the core: heat packs or lukewarm objects (your slides give <strong>40–45 °C</strong>, which is 104–113 °F) at the chest, armpits and groin, or body contact. Give a warm, sweet, non-alcoholic drink, such as milk or soup, and a sweet, high-energy snack once they’re fully alert.
          </p>
          <Callout tone="exam" title="Three things NOT to do">
            <p>Don’t warm the arms and legs. Don’t give alcohol. Don’t massage or handle them roughly. Warming or rubbing the limbs sends cold blood from them back to the core, and alcohol opens up blood vessels in the skin so the body loses heat faster.</p>
            <p>Your Section III slides put the don’ts as: <strong>don’t jolt</strong> them (it can upset the heart), <strong>don’t rub the skin</strong> (it causes <strong>afterdrop</strong> and can damage the skin and nerves), <strong>no hot caffeinated drinks</strong> (coffee, tea or cocoa), and <strong>no alcohol</strong>. Either set is a good answer; the handout’s three are the exam key.</p>
          </Callout>
          <p>
            <strong>Afterdrop</strong> is the core temperature carrying on falling after the person is out of the water, as cold blood from the skin and limbs flows back to the core. Rubbing the skin or warming the limbs makes it worse, which is why you warm only the core.
          </p>
          <h3>Severe hypothermia</h3>
          <p>
            Severe hypothermia is life-threatening and has to be dealt with quickly. If they <strong>appear dead</strong> (little or no breathing, dilated pupils, cold, waxy skin), don’t give up on them; start care anyway.
          </p>
          <p>
            <strong>Treatment:</strong> handle very gently and keep them lying flat. Remove wet clothing gently and wrap the torso in a sleeping bag or blankets (a hypothermia wrap), then warm only the core with warm objects (40–45 °C) at the chest, armpits and groin. Call the Coast Guard on the VHF (Mayday or Pan-Pan) and head for the nearest medical aid. Give rescue breathing if they aren’t breathing, and CPR if the heart has stopped.
          </p>
          <p>
            <strong>Try it:</strong> three casualties, and you choose the next action for each.
          </p>
          <HypothermiaTriage />
          <ExamVsToday
            topic="Rewarming: two older methods"
            exam="Your Section III slides (from 2014) also suggest wrapping the casualty, unclothed, together with another unclothed person, and directing steam from a kettle under a makeshift hood over the head. Know the slides’ points for the course."
            today="Current Lifesaving Society and Red Cross advice no longer recommends steam (it can scald) and treats body-to-body warming as a fallback when there’s nothing better. Current advice is also simply warm, sweet, non-alcoholic drinks for a fully alert person, without a caffeine rule. Use the current methods on the water."
          />
        </>
      ),
    },
    {
      id: 'co',
      title: 'Carbon monoxide',
      body: (
        <>
          <p>Carbon monoxide (CO) is a colourless, odourless, tasteless gas made by the <strong>incomplete combustion</strong> of fuel in anything that burns it: engines, generators, stoves and heaters. It binds to your blood far more readily than oxygen, so your organs are starved of oxygen, leading to unconsciousness or death. It is also flammable.</p>
          <p>Cooking, running a heater, or just leaving an engine running can build up deadly levels, especially in an enclosed space. Ventilate any space that has a fuel-burning engine or appliance in it, and use only engines and appliances certified or designed for marine use.</p>
          <p>Try it: switch on the sources below, then open the hatch or turn on ventilation, and see when an alarm would sound.</p>
          <COCabin />
          <Legend items={CO_POISONING} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('shock', [
        mc('What does the 1-10-1 principle describe?', '1 minute of cold shock, 10 minutes of useful movement, 1 hour before hypothermia knocks you out', ['1 minute to get out, 10 minutes until you pass out, 1 hour until rescue is likely to arrive', '1 hour of cold shock, 10 minutes of useful movement, 1 minute left once hypothermia sets in', '1 minute of hypothermia, 10 minutes of cold shock, then 1 hour of useful movement left'], '1 minute of cold shock while you get your breathing under control, about 10 minutes of meaningful movement before your limbs stop working, and up to about 1 hour before hypothermia makes you unconscious.'),
        {
          kind: 'order',
          prompt: 'Put the stages of cold-water immersion in the order they happen.',
          items: ['Cold-water shock (gasping, rapid breathing)', 'Cold incapacitation (arms and legs stop working)', 'Hypothermia (core temperature drops)', 'Unconsciousness'],
          explain: 'Cold shock comes in the first minute, cold incapacitation within about 10 minutes, and hypothermia over the next hour or so, ending in unconsciousness: the 1-10-1 principle.',
        },
        multiFrom('Which are signs and symptoms of cold-water shock? (Select all that apply.)', ['Gasping', 'Rapid breathing', 'Elevated heart rate', 'Muscle spasms', 'Confusion', 'Elevated blood pressure'], ['Slurred speech after an hour', 'Sweating', 'Fever', 'Slow, relaxed breathing'], 'Handout, answer key: gasping, muscle spasms, elevated heart rate and blood pressure, rapid breathing, confusion, disorientation, and possibly loss of consciousness.'),
        mc('Why is cold-water shock so dangerous?', 'The gasp reflex can make you inhale water, and the heart strain can cause cardiac arrest', ['It drops your core temperature to a dangerous level within the first few minutes', 'It stops your muscles working, so you can no longer grip, swim or climb', 'It shuts down shivering, so the body can no longer produce any heat'], 'The gasp reflex underwater means inhaling water, and the sudden jump in heart rate and blood pressure can stop the heart. A PFD keeps your head up through the gasp.'),
        tf('Wearing a PFD helps against cold-water shock because it keeps your head up while you gasp.', true, 'The gasp and hyperventilation last about a minute. A PFD keeps your airway clear while you get your breathing under control.'),
        mc('What is cold incapacitation?', 'The arms and legs cool until you can no longer grip, swim or climb', ['The gasp and rapid breathing in the first minute after you fall in', 'Core temperature dropping below 35 °C after about an hour', 'Shivering so hard that you can no longer think clearly'], 'Within about 10 minutes the nerves and muscles in your limbs stop working properly (swim failure). Use those minutes to get out or onto something that floats.'),
        mc('When do many cold-water deaths actually happen?', 'In the first minutes, from cold shock and swim failure', ['After about an hour, once hypothermia makes you unconscious', 'During rewarming, when cold blood returns to the core', 'After several hours, once the body can no longer shiver'], 'Hypothermia takes time. Many victims drown well before it sets in, from the gasp reflex in cold shock or from swim failure during cold incapacitation.'),
        num('The 1-10-1 principle: about how many minutes of meaningful movement do you have before your arms and legs stop working?', 10, 'minutes', 'About 10 minutes of cold incapacitation, after about 1 minute of cold shock; hypothermia takes about an hour to make you unconscious.', 1),
        fill('Name the condition: in the first minute in cold water you gasp, breathe rapidly and your heart rate and blood pressure jump.', ['cold water shock', 'cold shock', 'cold-water shock', 'cold shock response'], 'Cold-water shock: the first stage of the 1-10-1 sequence. A PFD keeps your head up while you get your breathing under control.', 'Name it'),
        fill('Name the condition: within about 10 minutes your arms and legs cool until you can no longer grip, swim or climb.', ['cold incapacitation', 'incapacitation', 'swim failure', 'cold water incapacitation'], 'Cold incapacitation (swim failure): the second stage. Use the minutes before it to get out or onto something that floats.', 'Name it'),
        { ...fill('Name one sign or symptom of cold-water shock.', ['gasping', 'gasp', 'gasp reflex', 'muscle spasms', 'spasms', 'elevated heart rate', 'raised heart rate', 'rapid heart rate', 'racing heart', 'elevated blood pressure', 'high blood pressure', 'raised blood pressure', 'rapid breathing', 'hyperventilation', 'hyperventilating', 'confusion', 'disorientation', 'loss of consciousness', 'unconsciousness'], 'Handout, answer key: gasping, muscle spasms, elevated heart rate, elevated blood pressure, rapid breathing, confusion, disorientation, loss of consciousness.', 'One sign'), keywords: [['rapid|fast|quick|short|gasp|hard|heavy', 'breath', '!no$|not$|never|without|dont|nobod|none$'], ['heart', '!slow|low|steady|calm|normal|no$|not$|never|without'], ['panic', '!no$|not$|never|without|dont|nobod|none$'], ['gasp', '!no$|not$|never|without|dont|nobod|none$'], ['hyperventil', '!no$|not$|never|without|dont|nobod|none$'], ['spasm', '!no$|not$|never|without|dont|nobod|none$'], ['cramp', '!no$|not$|never|without|dont|nobod|none$'], ['blood pressure', '!low|drop|fall|normal|no$|not$|never|without'], ['confus', '!no$|not$|never|without|dont|nobod|none$'], ['disorient', '!no$|not$|never|without|dont|nobod|none$'], ['unconsci', '!no$|not$|never|without|dont|nobod|none$']] },
        list('Name five of the seven key steps for surviving in cold water (Course slides, Section III).', [
          ['control your breathing', 'keep calm', 'stay calm', 'dont panic', 'control breathing', 'keep calm and control your breathing', 'breathe slowly', 'slow your breathing'],
          ['keep your clothes on', 'keep clothes on', 'keep your clothes hat and shoes on', 'keep clothing on', 'keep your hat on', 'keep your shoes on', 'clothes hat and shoes on', 'keep clothes hat and shoes on'],
          ['stay still', 'stay as still as possible', 'keep still', 'dont swim', 'do not swim', 'stay still and dont swim'],
          ['help position', 'help', 'float in the help position', 'heat escape lessening posture', 'heat escape lessening position', 'adopt the help position'],
          ['get out of the water', 'get out of the water if you can', 'get out', 'climb onto something', 'get onto something floating', 'climb out', 'get out even partly'],
          ['tread water', 'tread water if no pfd', 'no pfd tread water', 'treading water'],
          ['stay with the boat', 'stay with the vessel', 'stay with a capsized boat', 'stay with the hull'],
        ], 'The slides’ seven: keep calm and control your breathing; keep clothes, hat and shoes on; stay still and don’t swim; float in the HELP position; get out of the water if you can; tread water if you have no PFD; and stay with a capsized small boat.', { noun: 'step', key: 'deck3A:survival-steps', pick: 5 }),
        list('Name four factors that affect how long you can survive in cold water.', [
          ['clothing', 'clothes', 'what you wear', 'insulation'],
          ['activity', 'movement', 'swimming', 'how much you move'],
          ['body mass', 'size', 'body size', 'weight', 'body weight', 'mass'],
          ['body fat', 'fat', 'body fat percentage'],
          ['age', 'state of health', 'health', 'age and health', 'fitness'],
          ['injury', 'injuries', 'being injured'],
          ['will to live', 'will to survive', 'attitude', 'determination', 'morale'],
        ], 'Your Section III slides: clothing, activity, body mass, body fat, age and state of health, injury, and the will to live. Water draws heat away far faster than air at the same temperature.', { noun: 'factor', key: 'deck3A:survival-factors', pick: 4 }),
        { ...fill('Cold-water shock makes you hyperventilate, which lowers the carbon dioxide in your blood. What can that cause, just before you drown?', ['fainting', 'faint', 'passing out', 'pass out', 'blackout', 'black out', 'blacking out', 'unconsciousness', 'loss of consciousness', 'losing consciousness'], 'Fainting. Over-breathing can also make you inhale water. It passes within about a minute, so keep calm and slow your breathing.', 'What happens'), key: 'deck3A:faint' },
        { ...fill('Why keep your clothes on in cold water? Give one reason.', ['insulation', 'they insulate', 'insulate', 'warmth', 'keeps you warm', 'keep you warm', 'trapped air', 'flotation', 'buoyancy', 'they help you float', 'help you float', 'air trapped inside helps you float', 'trapped water warms up', 'water trapped inside warms up', 'reduce heat loss', 'less heat loss'], 'They insulate you, the water trapped next to your skin warms up, and air trapped inside them adds some flotation (Course slides, Section III).', 'One reason'), keywords: [['warm', '!no$|not$|never|without|dont|nobod|none$'], ['insulat', '!no$|not$|never|without|dont|nobod|none$'], ['heat', 'keep|retain|trap|less|reduc|stop|prevent|hold|conserv', '!lose|loss|more|increas|no$|not$|never|without'], ['trap', '!no$|not$|never|without|dont|nobod|none$'], ['float|buoy', '!no$|not$|never|without|dont|nobod|none$']], key: 'deck3A:clothes' },
        { ...num('Without a PFD you tread water. About how much faster do you cool than when holding still in a PFD (course figure, %)?', 35, '%', 'About 35% faster, says your Section III slides: an excellent reason to wear your PFD. Current advice without a PFD is to hold onto anything that floats or float still on your back.', 2), key: 'deck3A:tread-35' },
        { ...tf('Drownproofing (floating face down and lifting your head to breathe every 10–15 seconds) is a good way to survive in cold water.', false, 'Don’t use it in cold water: with your head in the water you lose heat fast. Your slides call it the express route to fatal hypothermia.'), key: 'deck3A:drownproofing' },
      ]),
      ...inLesson('treating', [
        multiFrom('Which are signs of mild hypothermia? (Select all that apply.)', ['Shivering', 'Numb hands and feet', 'Clumsiness'], ['Shivering has stopped', 'Unconsciousness', 'Flushed hot skin'], 'Handout, answer key: shivering and numbness of the hands and feet (with clumsiness). Shivering that stops, confusion or unconsciousness mean it has become severe.'),
        multiFrom('Which are signs of moderate to severe hypothermia? (Select all that apply.)', ['Shivering slows or stops', 'Confusion and slurred speech', 'Drowsiness', 'Weak, slow pulse and breathing'], ['Vigorous shivering only', 'Flushed, sweaty skin', 'Fast, deep breathing and high energy'], 'As the core cools further, shivering fades, the brain slows (confusion, slurred speech, drowsiness), and pulse and breathing become weak and slow before unconsciousness.'),
        multiFrom('When treating mild hypothermia, which should you NOT do? (Select all that apply.)', ['Apply warmth to the arms and legs', 'Give alcohol', 'Massage or handle roughly'], ['Replace wet clothes with dry', 'Shelter them from the wind', 'Warm the core'], 'Handout, answer key: don’t warm the arms and legs, don’t give alcohol, don’t massage or handle roughly. Warming the limbs sends cold blood back to the core; alcohol increases heat loss through the skin.'),
        multiFrom('Which are good treatment for mild hypothermia? (Select all that apply.)', ['Get them out of the wind', 'Replace wet clothes with dry ones', 'Warm the core: chest, armpits and groin', 'Warm, sweet, non-alcoholic drinks if fully alert'], ['Rub their arms and legs briskly', 'A shot of rum to warm them up', 'Put them in a hot shower right away'], 'Shelter, dry clothes, insulation and gentle warming of the core. Never warm or rub the limbs and never give alcohol.'),
        mc('Why should a severely hypothermic person be handled gently and kept flat?', 'Rough handling can trigger a dangerous heart rhythm', ['Moving them makes them shiver, which wastes energy', 'Lying flat keeps the cold blood in the arms and legs', 'Sitting them up makes them drowsy and harder to wake'], 'A very cold heart is irritable: jostling or sitting them up can trigger ventricular fibrillation (cardiac arrest). Keep them flat, insulate, warm only the core, get medical help and be ready to start CPR.'),
        mc('A crew member is confused, has stopped shivering and is barely responsive after a long cold sail. What should you do?', 'Handle gently, keep flat, warm only the core, call for help', ['Walk them around the deck to get their blood moving', 'Give a hot drink with a little brandy and rub their limbs', 'Put them in a hot shower to rewarm them as fast as possible'], 'These are signs of severe hypothermia. Gentle handling, lying flat and core-only warming; call for help (Mayday or Pan-Pan) and be ready to start CPR.'),
        tf('Alcohol makes a hypothermic person lose heat faster.', true, 'True. Alcohol opens up the blood vessels in the skin so the body loses heat faster, and it dulls judgement. Never give it.'),
        { ...fill('Name one thing NOT to do when treating mild hypothermia.', ['warm the arms and legs', 'apply warmth to the arms and legs', 'warm the limbs', 'apply heat to the arms and legs', 'heat the arms and legs', 'give alcohol', 'alcohol', 'massage', 'massage them', 'massage or handle roughly', 'handle roughly', 'treat roughly', 'rub them', 'rub the arms and legs', 'rub their limbs'], 'Handout, answer key (all three for the exam): don’t apply warmth to the arms and legs, don’t give alcohol, don’t massage or treat roughly.', 'One thing not to do'), keywords: [['rub'], ['massag'], ['alcohol'], ['rough'], ['warm|heat|hot', 'arm$|arms$|leg$|legs$|limb$|limbs$|extremit|hand$|hands$|feet$|foot$', '!blanket|wrap|cover|dry|drink|insulat|sweet']] },
        { ...fill('Name one sign of mild hypothermia (the handout gives two).', ['shivering', 'shiver', 'numbness', 'numb hands', 'numb feet', 'numb hands and feet', 'numbness of hands and feet', 'numbness of the hands and feet', 'clumsiness', 'clumsy'], 'Handout, answer key: shivering, and numbness of the hands and feet.', 'One sign'), keywords: [['shiver', '!no$|not$|stop|never|without|dont|cease'], ['shak', '!no$|not$|never|without|dont|nobod|none$'], ['numb', '!no$|not$|never|without|dont|nobod|none$'], ['clums', '!no$|not$|never|without|dont|nobod|none$']] },
        tf('A crew member has mild hypothermia. Putting a heat pack where the figure shows, on the forearm, is the right way to rewarm them.', false, 'Never warm the arms and legs: it opens their blood vessels and sends cold blood back to the core. Put heat packs on the core: chest, armpits and groin.', { type: 'body', pack: 'arms' }),
        list('Name two signs of mild hypothermia.', [
          ['shivering', 'shiver', 'uncontrollable shivering'],
          ['numb hands and feet', 'numbness', 'numb hands', 'numb feet', 'numbness of the hands and feet'],
          ['clumsiness', 'clumsy', 'loss of coordination', 'poor coordination'],
          ['intense cold', 'feeling of intense cold', 'feeling very cold', 'feeling cold'],
          ['impaired judgement', 'impaired judgment', 'poor judgement', 'poor judgment', 'confusion'],
          ['fatigue', 'tiredness', 'tired'],
          ['weakness', 'weak'],
          ['pale skin', 'pale cold skin', 'cold skin'],
        ], 'Handout, answer key: shivering and numbness of the hands and feet. Your Section III slides add an intense feeling of cold, impaired judgement, fatigue, weakness and loss of coordination.', { noun: 'sign', key: 'deck3A:mild-signs', pick: 2 }),
        { ...num('Your Section III slides give a temperature for the lukewarm objects used to rewarm a hypothermic person. About what, in °C?', 42.5, '°C', '40–45 °C (104–113 °F), on the core: chest, armpits and groin. Never on the arms and legs.', 2.5), key: 'deck3A:rewarm-temp' },
        list('Name three things NOT to do when treating mild hypothermia.', [
          ['warm the arms and legs', 'warm the limbs', 'apply warmth to the arms and legs', 'heat the arms and legs', 'warm arms and legs'],
          ['alcohol', 'give alcohol', 'no alcohol', 'dont give alcohol'],
          ['massage', 'massage them', 'handle roughly', 'massage or handle roughly', 'rough handling', 'treat roughly'],
          ['jolt', 'jolt them', 'dont jolt', 'jolting'],
          ['rub the skin', 'rub', 'rub them', 'rubbing', 'rub the body', 'rub the surface of the body', 'rub the arms and legs'],
          ['caffeine', 'hot caffeinated drinks', 'caffeinated drinks', 'coffee', 'tea', 'cocoa', 'coffee or tea', 'no caffeine'],
        ], 'Handout, answer key (the exam key): don’t warm the arms and legs, don’t give alcohol, don’t massage or handle roughly. Your Section III slides: don’t jolt them, don’t rub the skin (afterdrop), no hot caffeinated drinks, no alcohol. Any three are accepted here.', { noun: 'thing', key: 'deck3A:mild-donts', pick: 3 }),
        { ...fill('Rubbing the skin of a hypothermic person can make the core temperature keep falling as cold blood returns to it. What is this called?', ['afterdrop', 'after drop', 'after-drop', 'core afterdrop', 'temperature afterdrop'], 'Afterdrop: the core keeps cooling after rescue as cold blood from the skin and limbs flows back to it. Don’t rub, and warm only the core.', 'Name it'), key: 'deck3A:afterdrop' },
        { ...fill('Someone with severe hypothermia may have little or no breathing, dilated pupils and cold, waxy skin. They may appear _____.', ['dead', 'to be dead', 'lifeless'], 'They may appear dead. Don’t give up on them: handle gently, keep them flat, warm the core, get help, and give rescue breathing or CPR as needed.', 'They may appear…'), key: 'deck3A:appear-dead' },
        { ...tf('A severely hypothermic person with no breathing you can see may still be saved, so keep treating them.', true, 'True. Severe hypothermia can make someone appear dead. Keep going: gentle handling, core warming, Coast Guard on the VHF, rescue breathing and CPR as needed.'), key: 'deck3A:dont-give-up' },
        list('Name four steps in treating severe hypothermia.', [
          ['remove wet clothing gently', 'remove wet clothes', 'take off wet clothes', 'wet clothes off', 'remove wet clothing'],
          ['wrap them', 'wrap in a sleeping bag', 'sleeping bag', 'blanket', 'wrap in a blanket', 'hypothermia wrap', 'insulate', 'wrap with another person', 'body to body', 'body heat'],
          ['warm objects', 'heat packs', 'warm the core', 'warm objects to the core', 'apply warm objects', 'hot water bottles'],
          ['call the coast guard', 'call the coast guard on vhf', 'vhf', 'mayday', 'pan pan', 'call for help', 'radio for help', 'call for medical help'],
          ['head for medical aid', 'get medical help', 'go to the nearest medical aid', 'head for shore', 'get to a hospital', 'medical aid'],
          ['rescue breathing', 'artificial respiration', 'mouth to mouth'],
          ['cpr', 'perform cpr', 'start cpr'],
          ['handle gently', 'handle them gently', 'keep them flat', 'lie them flat', 'gentle handling'],
        ], 'Your slides: remove wet clothing gently, wrap the torso (a sleeping bag or blanket), warm objects at 40–45 °C, call the Coast Guard on the VHF, head for the nearest medical aid, rescue breathing if needed and CPR if the heart has stopped. Always handle gently and keep them lying flat.', { noun: 'step', key: 'deck3A:severe-care', pick: 4 }),
      ]),
      ...inLesson('hypothermia', [
        fill('The main heat-loss areas of the body are the groin and the _____ (and sides of the chest).', ['armpits', 'armpit', 'underarms'], 'Handout, answer key: the groin, and the armpits and sides of the chest. The head and neck also lose a lot of heat, which is why a hat helps.'),
        multiFrom('Which help prevent hypothermia on a cold, wet sail? (Select all that apply.)', ['Dress in layers with a windproof, waterproof shell', 'Wear a hat', 'Stay dry, eat and drink', 'Wear a PFD', 'Watch your crew for signs'], ['Wear cotton next to your skin', 'Drink alcohol to stay warm', 'Skip meals to stay alert'], 'Layers under a waterproof shell, a hat, staying dry, food and drink, and a PFD (which insulates the core). People rarely notice their own hypothermia, so watch each other.'),
        multiFrom('You’re in cold water wearing a PFD. Which actions increase survival time? (Select all that apply.)', ['Stay as still as possible', 'Keep your clothing on', 'Adopt the HELP position', 'Huddle with others'], ['Swim hard to keep warm', 'Take off heavy clothing', 'Drink alcohol to stay warm'], 'Handout, answer key: stay as still as possible, keep clothing on, adopt the HELP position. With others, huddle. Swimming pumps cold water past your skin and speeds cooling.'),
        fill('What does the acronym HELP stand for?', ['heat escape lessening posture', 'heat escape lessening position', 'heat escape lessening postures'], 'Heat Escape Lessening Posture: knees drawn up to the chest, legs together, arms crossed tightly over the chest, protecting the main heat-loss areas.', 'Spell it out'),
        mc('Which describes the HELP position?', 'Knees drawn up to your chest, legs together, arms crossed tightly over your chest', ['Floating on your back, arms and legs spread wide to stay on the surface', 'Lying face down, arms stretched forward, kicking gently to stay warm', 'Upright, treading water slowly, arms moving to keep the blood flowing'], 'HELP protects the groin, armpits and sides of the chest, the areas that lose the most heat. Spreading out or treading water loses heat faster.'),
        fill('Name one action that increases your survival time in cold water when you’re wearing a PFD.', ['stay still', 'stay as still as possible', 'keep still', 'dont move', 'keep your clothes on', 'keep clothing on', 'keep your clothing on', 'help', 'help position', 'adopt the help position', 'assume the help position', 'heat escape lessening posture', 'huddle', 'huddle together'], 'Handout, answer key: stay as still as possible, keep clothing on, assume the HELP position. With others, huddle.', 'One action'),
        mc('Several of you are in the water wearing PFDs. What is the best way to increase survival time?', 'Huddle together, chests touching', ['Spread out to search for help', 'Swim for shore separately', 'Take turns treading water'], 'Huddling shares body heat, protects the chest, helps morale, and a group is easier for rescuers to spot than single heads.'),
        { ...fill('The area marked X on the figure is one of the main heat-loss areas in the Handout, answer key. Name it.', ['groin', 'the groin', 'groin area', 'crotch'], 'The groin. The Handout, answer key: the main heat-loss areas are the groin, and the armpits and sides of the chest. In HELP you press your legs together to protect it.', 'Name the area'), visual: { type: 'body', marks: [{ label: 'X', region: 'groin' }] } },
        mc('Which lettered area on the figure is one of the main heat-loss areas in the Handout, answer key?', 'Area B', ['Area A', 'Area C'], 'B: the armpits and sides of the chest. With the groin, they are the main heat-loss areas in the Handout, answer key. The arms (A) and legs (C) cool early, but they are not the answer, and you never warm them.', { type: 'body', marks: [{ label: 'A', region: 'arms' }, { label: 'B', region: 'armpits' }, { label: 'C', region: 'legs' }] }),
        { ...fill('You’re alone in cold water wearing a PFD. Name the position shown.', ['help', 'help position', 'the help position', 'heat escape lessening posture', 'heat escape lessening position'], 'HELP, the Heat Escape Lessening Posture: knees drawn up to the chest, legs together, arms crossed tightly over the chest. It protects the groin, armpits and sides of the chest.', 'Name it'), visual: { type: 'posture', posture: 'help' } },
        mc('Three of you are in cold water in PFDs, as shown. Why does this increase survival time?', 'You share body heat and protect each other’s chests', ['It keeps your arms working so you can swim to shore', 'It lets each of you take turns treading water to keep warm', 'It spreads you out so rescuers search a wider area'], 'The huddle: chests touching and arms around each other. You share heat, protect the heat-loss areas, keep spirits up, and a group is easier to spot than single heads.', { type: 'posture', posture: 'huddle' }),
        list('Name two of the main areas of heat loss from the body.', [
          ['groin', 'groin area', 'crotch'],
          ['armpits', 'armpit', 'underarms', 'underarm', 'sides of chest', 'sides of the chest', 'armpits and sides of chest', 'armpits and sides of the chest', 'sides of chest and underarms'],
          ['head', 'head and neck', 'neck', 'the head'],
        ], 'The handout’s exam answer is the groin and the armpits and sides of the chest. Your Section III slides add the head. Any two of the three are accepted here.', { noun: 'area', key: 'deck3A:heat-loss', pick: 2 }),
        labelBody,
        list('Name four ways to prevent hypothermia on a cold sail (Course slides, Section III).', [
          ['spare clothing', 'carry spare clothing', 'extra clothes', 'spare clothes', 'clothing changes', 'carry enough clothing', 'dress warmly', 'layers', 'dress in layers'],
          ['keep dry', 'stay dry', 'waterproofs', 'wear waterproofs'],
          ['eat well', 'eat', 'eat and drink', 'hot drinks', 'hot non alcoholic drinks', 'drink hot drinks', 'eat well and drink hot drinks', 'food'],
          ['watch yourself and your crew', 'watch the crew', 'watch your crew', 'watch for signs', 'watch each other', 'look out for each other'],
          ['harness', 'wear a harness', 'wear your harness', 'safety harness', 'wear a safety harness'],
          ['pfd', 'wear a pfd', 'wear your pfd', 'lifejacket', 'wear a lifejacket'],
        ], 'The slides’ six: carry enough spare clothing for the worst conditions; keep dry; eat well and have hot non-alcoholic drinks; watch yourself and your crew; wear a harness when deck work is hazardous; and wear your PFD.', { noun: 'way', key: 'deck3A:prevent', pick: 4 }),
        { ...fill('Hypothermia can happen without falling in. Name one way.', ['getting wet', 'getting damp', 'damp', 'wet', 'wet clothes', 'wet clothing', 'rain', 'spray', 'rain or spray', 'getting wet from rain', 'getting wet from spray', 'sweating', 'sweat', 'sweating then inactivity', 'sweating then sitting still', 'sweating and then sitting still', 'perspiration', 'cold wind', 'wind chill', 'windchill', 'long cold sail'], 'Getting damp from rain or spray, or sweating from hard work and then sitting still, can cool you down on a long cold sail. Skippers should prevent it rather than react.', 'One way'), key: 'deck3A:dry-cause' },
      ]),
      ...inLesson('co', [
        fill('Name the colourless, odourless gas from engines, generators and heaters whose symptoms look like seasickness.', ['carbon monoxide', 'co'], 'Carbon monoxide (CO). Only a CO alarm detects it.', 'Name the gas'),
        tf('Carbon monoxide has a strong smell, so you’ll notice it before it harms you.', false, 'CO is colourless, odourless and tasteless. Only an alarm detects it.'),
        mc('Why is carbon monoxide poisonous?', 'It binds to your blood far more readily than oxygen, starving the body of oxygen', ['It burns the lining of the lungs, the way smoke does in a fire', 'It thickens the blood so the heart can no longer pump it properly', 'It pushes the air out of the cabin, so there is nothing left to breathe'], 'CO takes oxygen’s place in the blood, so the body is starved of oxygen even though you are breathing normally.'),
        mc('CO poisoning is most easily mistaken for which condition?', 'Seasickness', ['Hypothermia', 'An allergic reaction', 'Cold-water shock'], 'Headache, dizziness, nausea and fatigue look just like seasickness. If several people feel “seasick” while an engine, generator or heater runs, suspect CO.'),
        multiFrom('Which are signs and symptoms of carbon monoxide poisoning? (Select all that apply.)', ['Headache', 'Dizziness', 'Nausea', 'Fatigue', 'Irritated eyes', 'Confusion'], ['Sneezing and a runny nose', 'An itchy skin rash', 'A high fever'], 'Headache, dizziness, nausea, fatigue, irritated eyes and confusion, leading to collapse.'),
        multiFrom('Which help prevent CO poisoning? (Select all that apply.)', ['A working marine CO alarm', 'Ventilating the cabin', 'Maintaining the exhaust system', 'Staying away from the transom while the engine runs'], ['Closing all hatches while motoring', 'Running a generator below decks', 'Using a camp stove in a closed cabin'], 'Fit and test a CO alarm, ventilate, keep exhausts in good repair, and avoid exhaust blowing back into the cockpit or cabin. Closed cabins with fuel burning inside are how people die.'),
        mc('First treatment for carbon monoxide poisoning?', 'Move the person to fresh air and shut off the source', ['Have them lie down below in the cabin and rest', 'Give them seasickness tablets and plenty of water', 'Keep them warm in the cabin until the headache passes'], 'Fresh air and stopping the source first, then oxygen if available, medical help, and CPR if they aren’t breathing.'),
        { ...fill('Fuel-burning engines and appliances aboard should be certified or designed for _____ use.', ['marine', 'marine use', 'boat', 'boating', 'marine applications'], 'Marine use. And ventilate any enclosed space that has a fuel-burning engine or appliance in it.', 'What kind'), key: 'deck3A:marine' },
        { ...fill('Carbon monoxide is produced by _____ combustion of fuel.', ['incomplete', 'incomplete combustion', 'partial', 'poor'], 'Incomplete combustion: from cooking, heating, or an engine or generator left running, especially in an enclosed space.', 'What kind'), key: 'deck3A:co-incomplete' },
      ]),
    ],
  },
}

/* ============ 5. Fire, fuel & onboard hazards ============ */

export const hazards: Section = {
  ...meta('hazards'),
  lessons: [
    {
      id: 'fire',
      title: 'Fire and explosion',
      body: (
        <>
          <p>Fire needs fuel, heat and oxygen. On a boat there’s plenty of all three, and nowhere to walk away to.</p>
          <FireTriangleExplorer />
          <Legend items={FIRE_SOURCES} />
          <h3>Explosion hazards</h3>
          <p>Everyone thinks of fuel and propane; hardly anyone thinks about how explosive hydrogen and methane are.</p>
          <Recall title="Four explosion hazards (Course slides, Section III)" items={EXPLOSION_HAZARDS.map(([gas, source]) => `${gas}: ${source}`)} />
          <GasExplorer />
          <p>
            <strong>Prevention:</strong> sniff and ventilate the bilge before starting a gas engine; fit a propane solenoid and sniffer and turn the gas off at the tank after use; maintain wiring and fuel lines; never leave the stove unattended; keep extinguishers charged and reachable.
          </p>
          <h3>Fire classes and extinguishers</h3>
          <p>
            <strong>Fire classes:</strong> extinguishers are rated for the kind of fire. Class A is ordinary combustibles (wood, paper, cloth), class B is flammable liquids and gases, class C is electrical. The 5BC that Transport Canada requires covers B and C.
          </p>
          <FireClassSorter />
          <h3>If fire breaks out</h3>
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
          <p>Raw fuel badly harms the water, and its vapour is a fire hazard. Your Section III slides give a 13-step refuelling procedure and say following it isn’t just good sense, it’s the law.</p>
          <RefuelSequence />
          <details className="lesson-more">
            <summary>All 13 steps as a list</summary>
            <p>
              <strong>Before you fuel</strong>
            </p>
            <Steps items={REFUEL_STEPS.slice(0, 8).map(([, step]) => step)} />
            <p>
              <strong>While you fill</strong>
            </p>
            <Steps start={9} items={REFUEL_STEPS.slice(8, 10).map(([, step]) => step)} />
            <p>
              <strong>After filling, before you start</strong>
            </p>
            <Steps start={11} items={REFUEL_STEPS.slice(10).map(([, step]) => step)} />
          </details>
          <Callout tone="note" title="Open up and sniff">
            <p>Transport Canada’s Safe Boating Guide also has you open all the hatches and ports after fuelling and sniff the bilge and engine compartment. The slides’ list doesn’t include it, but do it anyway: if you smell gasoline, don’t start the engine. Notice too that the slides stop the engines before the passengers go ashore.</p>
          </Callout>
          <Callout tone="warn" title="Charging batteries">
            <p>Charging releases hydrogen, which is explosive and lighter than air. Keep battery compartments ventilated, keep sparks and flames away, don’t overcharge, and watch out for acid burns.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'local',
      title: 'Avoiding local hazards',
      body: (
        <>
          <p>Being prepared is more than having a boat that works. Before you go, find out what the water you’re heading into can do to you: what’s overhead, what’s underneath, and what the water and wind do there.</p>
          <Recall title="Hazards to look out for: how many can you name?" items={LOCAL_HAZARDS.map(([hazard]) => hazard)} />
          <Legend items={LOCAL_HAZARDS} />
          <p>
            <strong>Where to find out:</strong> the <strong>chart</strong> shows bridges and overhead clearances, power lines, underwater cables and shoals (see “Chart symbols” in the Charts section). Read it with the <strong>Sailing Directions</strong> for the area. <strong>Tide tables</strong> and <strong>current atlases</strong> give water levels, the times of low, slack and high water, and which way the current flows. For local winds, check the forecast (see the Weather section) and keep watching the sky. Where there’s no chart, talk to <strong>local residents</strong> who know the water: they can point out low-head dams, rapids and white water, local winds and currents, and places where waves build quickly.
          </p>
          <Callout tone="local" title="Around Ottawa">
            <p>Low-head dams and weirs on the Rideau and Ottawa rivers are the real local case. From upstream they can look like a harmless step in the water, but the current recirculating below one can hold a boat or a swimmer. Keep well clear and follow the posted signs and booms.</p>
          </Callout>
          <h3>Overhead power lines</h3>
          <p>
            <strong>Overhead power lines:</strong> the chief danger is electrocution. Current can arc across a gap without the mast touching. Know your mast height (including antennas), check the charted clearance, and take extra care with the mast up at ramps and in yards.
          </p>
          <h3>Divers</h3>
          <div className="flag-row">
            <Figure caption="Red with a white diagonal stripe: divers below (North American flag).">
              <Flag flag="diver" />
            </Figure>
            <Figure caption="International code flag A (Alpha): I have a diver down; keep clear at slow speed.">
              <Flag flag="alpha" />
            </Figure>
          </div>
          <p>
            <strong>Divers:</strong> boating near divers needs extra care: slow down and give the area a wide berth. Two flags mark diving. (Your Section III slides say the red-and-white flag is required on a buoy marking a dive area.)
          </p>
          <Legend items={DIVE_FLAGS} />
          <Callout tone="warn" title="The flag may be far from the divers">
            <p>Often only one flag is flown, on the dive boat, and the divers may be hundreds of feet away from it. Slow down and give a wide berth whichever flag you see, and keep a sharp lookout for bubbles and heads.</p>
          </Callout>
          <Callout tone="exam" title="Seeing a diver flag">
            <p>Slow down and keep well clear.</p>
          </Callout>
          <DiverFlags />
        </>
      ),
    },
    {
      id: 'compass',
      title: 'Compass and radar reflector',
      body: (
        <>
          <p>
            <strong>Protecting the compass:</strong> anything magnetic or electrical near it makes it lie. Keep phones, speakers, radios, steel tools and knives, steel cans and electrical wiring well away from it, and check it against known bearings.
          </p>
          <Legend
            items={[
              ['Affects the compass', COMPASS_AFFECTS.join(', ') + '.'],
              ['Doesn’t affect it', COMPASS_NO_EFFECT.join(', ') + '.'],
            ]}
          />
          <Callout tone="note" title="Aluminum cans are fine">
            <p>Your Section VII Part D slides (slide 8) list aluminum, brass and bronze as metals that don’t deflect a compass, and Canadian drink cans are aluminum. It’s iron and steel that matter, including some stainless steels: hold a magnet to a fitting, or watch the compass as you bring it close, to find out.</p>
          </Callout>
          <p>
            <strong>Deviation card:</strong> the boat’s own engine, wiring and metal pull the compass off by an amount that changes with heading. That error is called deviation, and a deviation card lists it heading by heading. Keep a current one aboard, and check it again whenever you install new equipment near the compass.
          </p>
          <p>
            <strong>Radar reflector:</strong> make your boat visible to avoid collisions. Fibreglass sailboats barely show up on a ship’s radar; a reflector makes you a bigger target, especially in fog, rain or at night. Mount it as high as possible (at least <strong>4 m</strong> up: the figure below gives both course figures; higher is better) and the right way up. Mount it in the <strong>catch-rain</strong> position (an open corner facing up, as if to catch rain, not balanced on a point). An <strong>octahedral</strong> reflector works much better than the tubular type, and on a small boat your Section II slides recommend a sectional panel type that folds flat when not in use.
          </p>
          <RadarReflector />
          <p>
            <strong>Its limits:</strong> use one, but don’t depend on it blindly. A wet sail in front of it can block it. Rough seas, heavy weather or a badly tuned radar set give a poor echo or none, small reflectors give a weak return, and heeling reduces it.
          </p>
          <Callout tone="warn" title="Radar doesn’t mean they see you">
            <p>A ship’s radar beam is very narrow vertically, so close to a large ship you can be under the beam: it “looks over” you. And a ship having radar doesn’t mean it sees you: no one may be watching it, or the set may be off or badly tuned. Like GPS and other electronics, a reflector is a good aid, but it never replaces a proper lookout and early, substantial action to keep clear.</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('fire', [
        { kind: 'match', prompt: 'Match each explosive gas to its source on board.', pairs: [['Hydrogen', 'Charging batteries'], ['Methane', 'Head or holding tank'], ['Propane', 'Galley stove supply'], ['Gasoline vapour', 'Engine fuel']], explain: 'Hydrogen comes from charging batteries and methane from the head or holding tank: the two often-overlooked gases in the Handout, answer key. Propane feeds the stove and gasoline vapour comes from the fuel system.' },
        multiFrom('Which two explosive gases does the handout call often overlooked? (Select all that apply.)', ['Hydrogen from charging batteries', 'Methane from the head or holding tank'], ['Propane from the galley stove', 'Gasoline vapour from the fuel tank', 'Carbon monoxide from the engine exhaust'], 'Handout, answer key: methane (head or holding tank) and hydrogen (batteries). Everyone remembers gasoline and propane; these two are easy to forget.'),
        mc('Why is gasoline vapour so dangerous on a boat?', 'It’s heavier than air and collects in the bilge', ['It’s lighter than air and gathers under the cabin roof', 'It can ignite on its own once it touches bilge water', 'It mixes with air and quickly blows away on deck'], 'Gasoline vapour (like propane) sinks into the bilge and waits there for a spark, which is why you sniff and ventilate before starting a gas engine.'),
        multiFrom('Which help prevent fires and explosions on board? (Select all that apply.)', ['Sniff and ventilate the bilge before starting a gas engine', 'Turn propane off at the tank after use', 'Maintain wiring and fuel lines', 'Never leave a lit stove unattended'], ['Store spare gasoline in the cabin', 'Run the blower only after starting the engine', 'Leave the propane on so the stove lights faster'], 'Ventilate before starting, shut off propane at the tank (with a solenoid and sniffer), keep wiring and fuel lines in good shape, and watch the stove.'),
        mc('Where should you aim a fire extinguisher?', 'At the base of the flames, sweeping side to side', ['At the top of the flames, where they are tallest', 'Into the thickest smoke, to cut off the oxygen', 'Straight down at the centre, holding it still'], 'The fuel is burning at the base. Spraying the flames or smoke wastes the extinguisher.'),
        { ...fill('Name the FIRST action you should take if the boat catches fire.', ['sound an alarm and ensure crew safety', 'sound the alarm and ensure crew safety', 'sound an alarm', 'sound the alarm', 'raise the alarm', 'ensure crew safety', 'make sure the crew is safe', 'alert the crew', 'warn the crew'], 'Handout, answer key: sound an alarm and ensure crew safety. Then shut off fuel and power, turn the fire downwind and fight it at the base.', 'First action'), keywords: [['alarm', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['alert', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['shout', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['warn', 'crew|everyone|all|people', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['crew', 'safe|check|ensure|account|confirm|warn', '!ignore|leave|abandon|forget|swim|not$|dont|never|no$|without']] },
        mc('A fire breaks out in the forepeak. How should you point the boat?', 'Stern to the wind, so the smoke blows forward, away from the cockpit', ['Bow to the wind, so the smoke blows aft over the stern', 'Beam to the wind, so the smoke blows off to one side', 'Bow to the wind, so the boat stops and the fire gets less air'], 'Put the fire downwind of the crew. With the fire forward and the crew aft, turn the stern to the wind so smoke and flames blow forward, away from you.'),
        { ...fill('Fire needs heat, oxygen and _____.', ['fuel'], 'The fire triangle: heat, oxygen and fuel. Remove any one and the fire goes out.'), visual: { type: 'firetriangle', blank: 'fuel' } },
        { ...fill('You shut the propane off at the tank and the stove fire dies. Which side of the fire triangle did you take away?', ['fuel', 'the fuel', 'fuel supply', 'gas', 'propane'], 'The fuel. Water takes away heat and an extinguisher or a lid smothers it (takes away oxygen); shutting off the supply starves it of fuel.', 'One side'), visual: { type: 'firetriangle' } },
        mc('What class of fire is shown: smoking wiring behind the switch panel?', 'Class C: electrical', ['Class A: ordinary combustibles', 'Class B: flammable liquids and gases', 'Class D: burning metals'], 'Live electrical equipment is class C. Cut the power if you can, never use water, and use your BC extinguisher.', { type: 'burning', item: 'wiring' }),
        { ...fill('Cockpit cushions and a sail bag are burning, as shown. Which class of fire is this? (Answer with the letter.)', ['a', 'class a'], 'Class A: ordinary combustibles such as cloth, wood and paper. Class B is flammable liquids and gases, class C is electrical.', 'Letter'), visual: { type: 'burning', item: 'cushions' } },
        mc('A gas is collecting where the cutaway shows. Which is it most likely to be?', 'Hydrogen from the batteries', ['Propane from the stove supply', 'Gasoline vapour from the fuel tank', 'Carbon monoxide from the exhaust'], 'Hydrogen from charging batteries is lighter than air, so it rises and gathers high. Propane and gasoline vapour are heavier than air and sink into the bilge.', { type: 'gases', gas: 'hydrogen' }),
        mc('Gas from a leak has pooled in the bilge, as the cutaway shows. Which is it most likely to be?', 'Propane from the stove supply', ['Hydrogen from the batteries', 'Methane from the holding tank', 'Carbon monoxide from the exhaust'], 'Propane is heavier than air: a leak flows down and pools in the bilge. Fit a solenoid and a sniffer, and turn it off at the tank after use.', { type: 'gases', gas: 'propane' }),
        list('Name the four explosion hazards on a boat (Course slides, Section III).', [
          ['hydrogen', 'battery charging', 'batteries', 'h2', 'hydrogen from battery charging', 'hydrogen from batteries'],
          ['methane', 'holding tank', 'head', 'sewage gas', 'methane from the holding tank'],
          ['propane', 'lpg', 'propane in the bilge', 'stove gas', 'propane gas'],
          ['gasoline', 'gas', 'petrol', 'gasoline vapour', 'gasoline vapor', 'diesel', 'fuel', 'gasoline or diesel', 'gasoline or diesel fuel', 'fuel vapour'],
        ], 'Hydrogen from battery charging, methane from the holding tank, propane in the bilge, and gasoline or diesel fuel. Everyone remembers fuel and propane; hydrogen and methane are the ones people forget. (Diesel vapour is far less volatile than gasoline, but it is on the slides’ list.)', { noun: 'hazard', key: 'deck3A:explosion-four' }),
      ]),
      ...inLesson('refuel', [
        mc('Charging batteries gives off which explosive gas?', 'Hydrogen', ['Methane', 'Propane', 'Carbon monoxide'], 'Charging, especially overcharging, releases hydrogen. It’s explosive, so keep battery compartments ventilated and sparks away.'),
        multiFrom('What are the dangers of recharging batteries? (Select all that apply.)', ['Explosive hydrogen gas is released', 'A spark nearby can ignite it', 'Battery acid can burn skin and eyes'], ['It produces carbon monoxide', 'The gas it gives off sinks into the bilge', 'Batteries can only be charged safely ashore'], 'Charging releases hydrogen, which a spark can ignite, and batteries contain acid. Ventilate, keep flames and sparks away, don’t overcharge, and protect your eyes and skin.'),
        fill('Name the often-overlooked explosive gas given off by charging batteries.', ['hydrogen', 'h2', 'hydrogen gas'], 'Hydrogen. The other often-overlooked gas in the Handout, answer key is methane, from the head or holding tank.', 'Name the gas'),
        fill('Name the often-overlooked explosive gas that comes from the head or holding tank.', ['methane', 'methane gas', 'ch4'], 'Methane. The other often-overlooked gas in the Handout, answer key is hydrogen, from charging batteries.', 'Name the gas'),
        tf('Hydrogen from charging batteries is lighter than air, while propane and gasoline vapour are heavier than air.', true, 'Hydrogen rises and needs ventilation up high; propane and gasoline vapour sink and collect in the bilge.'),
        multiFrom('Which are part of safe refuelling? (Select all that apply.)', ['Fill portable tanks on the dock', 'No smoking', 'Close hatches while fuelling', 'Ventilate before starting'], ['Leave the engine idling to save time', 'Fill the tank to the brim', 'Leave hatches open so vapour can escape'], 'Portable tanks are filled ashore, no smoking or flames, hatches closed while fuelling, and ventilate before starting. Leave room in the tank for fuel to expand.'),
        { ...num('How long should you ventilate (run the blower) after refuelling before starting a gas engine?', 4, 'minutes', 'At least 4 minutes, immediately before starting, then check the blower vent and sniff the bilge. If you smell gasoline, don’t start.', 0), key: 'deck3A:blower-minutes' },
        { ...fill('Run the engine compartment blower for at least _____ minutes, immediately before starting a gasoline engine.', ['4', 'four', 'at least 4', 'at least four', '4 min', '4 mins', '4 minutes', 'four minutes', 'at least 4 minutes', 'at least four minutes'], 'At least 4 minutes, immediately before starting, then check the air from the blower vent for fumes (Section III slides, step 12–13).', 'Minutes'), key: 'deck3A:blower-fill' },
        mc('Why keep the fuel nozzle touching the fill pipe while filling, as shown?', 'To prevent a static spark', ['To fill faster', 'To stop water getting in', 'To measure how much fuel went in'], 'Metal-to-metal contact grounds the nozzle so static electricity can’t build up and spark in the fuel vapour.', { type: 'refuel', step: 4 }),
        mc('The boat is closed up for refuelling, as shown. Why are the hatches and ports shut?', 'So fuel vapour can’t get below', ['So the fuel stays cool in the tank', 'So the blower can pull air from the dock', 'So static can’t build up in the cabin'], 'Gasoline vapour is heavier than air and would flow below and settle in the bilge. Open everything up again and ventilate after fuelling.', { type: 'refuel', step: 2 }),
        list('From memory, list the steps for safe refuelling (your Section III slides give 13).', [
          ['moor securely', 'moor the boat securely', 'tie up', 'tie up securely', 'moor', 'secure the boat'],
          ['shut off engines', 'engines off', 'engine off', 'stop the engine', 'shut off all engines', 'turn off the engine'],
          ['passengers ashore', 'passengers off', 'everyone off', 'get passengers off', 'all passengers ashore', 'passengers go ashore'],
          ['no open flames', 'extinguish open flames', 'put out flames', 'extinguish all open flames', 'flames out', 'no flames', 'turn off stoves', 'pilot lights off'],
          ['no smoking', 'dont smoke'],
          ['electrics off', 'battery switch off', 'turn off electrical switches', 'turn off electrics', 'batteries off', 'electrical switches off', 'turn off electrical switches and batteries', 'no electrical devices'],
          ['close hatches', 'close hatches ports and doors', 'close up', 'close windows', 'close ports', 'close all hatches', 'close windows ports hatches and doors', 'close hatches and ports'],
          ['portable tanks ashore', 'remove portable tanks', 'fill portable tanks ashore', 'portable tanks off', 'take portable tanks off', 'fill portable tanks on the dock'],
          ['ground the nozzle', 'nozzle against fill pipe', 'nozzle against the filler pipe', 'keep nozzle in contact', 'ground the nozzle against the filler pipe', 'nozzle touching fill pipe'],
          ['dont overfill', 'know tank capacity', 'know your tank capacity', 'dont overfill the tank', 'know the capacity of your tank', 'no overfilling'],
          ['wipe up spills', 'wipe spills', 'dispose of rag', 'wipe up spillage', 'clean up spills', 'dispose of the rag properly', 'wipe up spills and dispose of the rag'],
          ['run blower 4 minutes', 'run the blower', 'blower', 'run the blower for 4 minutes', 'ventilate', 'run blower for at least 4 minutes', 'operate the blower'],
          ['check blower vent', 'sniff for fumes', 'check for fumes', 'sniff the bilge', 'check the blower exhaust', 'check the blower vent for vapour', 'smell for fumes', 'sniff'],
        ], 'The slides’ 13: moor securely; shut off engines; passengers ashore; put out open flames; no smoking; electrical switches and batteries off; close windows, ports, hatches and doors; portable tanks ashore; ground the nozzle against the fill pipe; know your tank capacity and don’t overfill; wipe up spills and dispose of the rag; run the blower at least 4 minutes immediately before starting; check the blower vent for fumes before starting.', { noun: 'step', key: 'deck3A:refuel-list' }),
        {
          kind: 'multi',
          key: 'deck3A:refuel-order-before',
          prompt: 'Which of these refuelling steps must be done before any fuel flows? (Select all that apply.)',
          options: ['Shut off all engines', 'Put out all open flames', 'Turn off electrical switches and batteries', 'Take portable tanks off the boat', 'Run the blower for at least 4 minutes', 'Wipe up spills and dispose of the rag', 'Check the blower vent for fumes, then start'],
          answers: [0, 1, 2, 3],
          explain: 'Before any fuel flows: moor, engines off, passengers ashore, flames out, no smoking, electrics and batteries off, close everything up, and portable tanks ashore. The blower, the clean-up and the vent check come after filling. The slides’ eight are parallel precautions, so they are asked here as a select-all, not a ranking (their slide order puts the engines off before the passengers go ashore).',
        },
        {
          kind: 'order',
          key: 'deck3A:refuel-order-after',
          prompt: 'Put the last five refuelling steps in the order your Section III slides give them.',
          items: ['Ground the nozzle against the fill pipe', 'Know the tank’s capacity and don’t overfill', 'Wipe up spills and dispose of the rag', 'Run the blower for at least 4 minutes', 'Check the blower vent for fumes, then start'],
          requires: [[0, 2], [1, 2], [2, 3], [3, 4]],
          explain: 'Fill with the nozzle grounded and without overfilling, clean up, then run the blower at least 4 minutes immediately before starting and check its vent for vapour or odour.',
        },
      ]),
      ...inLesson('local', [
        // Section III Part B quiz (slide 41): any five of the slide 6–13 hazards (#166 item 8: Part A's hazards not counted)
        list(
          'Name five hazards to look out for, or consider, when sailing.',
          LOCAL_HAZARDS.flatMap(([name]) => LOCAL_HAZARD_ANSWERS[name] ?? []),
          'Course slides, Section III Part B, slides 6–13: overhead obstacles and bridges, power lines, underwater cables, shoals and shoaling waves, tides, currents, sudden or outflow winds, swimming areas, being too close to shore, low-head dams, and rapids or white water. Any five count.',
          { noun: 'hazard', key: 'deck3B:hazards-five', pick: 5 },
        ),
        mc('What makes a low-head dam so dangerous?', 'The current recirculating below it can trap a boat or a swimmer', ['Its tall concrete wall is hard to see in fog', 'It drains the water so fast the river runs dry below it', 'It blocks VHF signals along that stretch of river'], 'From upstream it can look like a harmless step in the water, but the current circulating back below it can hold a boat or swimmer. Find out where they are and keep well clear.'),
        fill('Which publication gives the times of high and low water for a port?', ['tide tables', 'tide table', 'canadian tide and current tables', 'tide and current tables', 'tables'], 'Tide tables give water levels and the times of high and low water. The current tables (and current atlases) give slack water and the direction and strength of the flow. Read the chart together with the Sailing Directions.', 'Publication'),
        mc('You’re heading into an area with no marine chart. Who can best tell you about low-head dams, rapids and local winds?', 'Local residents who know the water', ['The nearest Coast Guard radio station', 'The marina where you launched, far downstream', 'Nobody: uncharted water has no hazards worth knowing'], 'Where there’s no chart, people who know the water can point out low-head dams, rapids and white water, local winds and currents, and places where waves build quickly.'),
        tf('Swimming areas are no concern for a small, slow boat such as a canoe.', false, 'Keep clear of swimming areas: even a canoe can injure a swimmer.'),
        { ...fill('Name one local hazard to plan around before you head out.', ['overhead obstacles', 'overhead hazards', 'bridges', 'low bridges', 'power lines', 'overhead power lines', 'underwater cables', 'submarine cables', 'cables', 'shoals', 'shoaling', 'shoaling waves', 'large waves', 'tides', 'currents', 'tides and currents', 'sudden winds', 'outflow winds', 'local winds', 'swimming areas', 'swimmers', 'too close to shore', 'boating too close to shore', 'low head dams', 'low head dam', 'dams', 'weirs', 'rapids', 'white water', 'whitewater', 'rapids and white water'], 'Your Section III slides list: overhead obstacles and bridges, power lines, underwater cables, shoals and shoaling waves, tides and currents, sudden and outflow winds, swimming areas, being too close to shore, low-head dams, and rapids and white water.', 'One hazard'), keywords: [['overhead|bridge|power line|powerline|wires?', '!no$|not$|never|without|dont|nobod|none$'], ['underwater|submarine|submerged', 'cable|pipe|line', '!no$|not$|never|without|dont|nobod|none$'], ['cable', '!no$|not$|never|without|dont|nobod|none$'], ['shoal|shallow|sandbar', '!deep|no$|not$|never|without|dont'], ['wave|swell|surf|breaker', '!calm|flat|small|no$|not$|never|without|dont'], ['tide|tidal|currents|current$', '!no$|not$|never|without|dont'], ['wind|gust|squall', '!calm|light|gentle|no$|not$|never|without|dont'], ['swim|bather', '!no$|not$|never|without|dont|nobod|none$'], ['shore', 'close|near|too|hug', '!away|far|no$|not$|never|without|dont'], ['dam$|dams$|weir|low head', '!no$|not$|never|without|dont|nobod|none$'], ['rapid|white water|whitewater|waterfall', '!no$|not$|never|without|dont|nobod|none$']] },
      ]),
      ...inLesson('compass', [
        multiFrom('Which are precautions or limitations to remember with a radar reflector? (Select all that apply.)', ['A wet sail in front of it can block it', 'Mount it high, at least 4 m up', 'Mount it in the catch-rain position', 'Rough seas or a badly tuned radar can give a poor image or none'], ['It works best mounted low near the waterline', 'It makes a lookout unnecessary in fog', 'Mount it balanced on one point'], 'Course slides, Section III Part B, slide 22: wet sails block it; at least 4 m up (the Section III Part B slides say off the water, the Section II slides above the deck: #166); catch-rain position; rough seas, heavy weather or a badly tuned radar may show a poor echo or none.'),
        mc('Which radar reflector does the course deck say is more effective?', 'Octahedral', ['Tubular', 'They are the same', 'Neither: radar can’t see small boats'], 'Course slides, Section III Part B, slide 23: an octahedral reflector, mounted in the catch-rain position, beats a tubular one. (The Section II slides recommend a sectional panel type for small boats.)'),
        mc('Why might a big ship very close by not see you on its radar?', 'Its radar beam is narrow vertically and passes over you', ['Radar can’t see anything within a mile', 'Ships switch radar off near small boats', 'Your radar reflector only works far away'], 'Course slides, Section III Part B, slide 24: a ship’s radar beam is very narrow vertically, so close in it can “look over” a small boat. Keep well clear of big ships.'),
        tf('If a ship has radar, it has seen you.', false, 'False (Course slides, Section III Part B, slide 25): no one may be watching the screen, the set may be off or badly tuned. A reflector never replaces a proper lookout and early, substantial action.'),
        multiFrom('Which should be kept away from the compass? (Select all that apply.)', ['Mobile phones', 'Steel tools and knives', 'Speakers', 'An electric motor'], ['An aluminum drink can', 'A brass winch-handle fitting', 'A bronze seacock', 'A plastic water bottle'], 'Iron, steel (and some stainless steels), magnets, motors and electrical devices deflect the compass; speakers hold magnets. Course slides, Section VII Part D, slide 8 lists aluminum, brass, bronze, plastics and fibreglass as having no effect.'),
        tf('An aluminum drink can next to the compass will make it read wrong.', false, 'False. Course slides, Section VII Part D, slide 8: aluminum, brass, bronze, plastics and fibreglass don’t affect a compass. Iron, steel, some stainless steels, magnets, motors and electrical devices do.'),
        tf('Some stainless steels can deflect a compass.', true, 'True (Course slides, Section VII Part D, slide 8). Some stainless steels are magnetic: test a fitting with a magnet, or watch the compass as you bring it close.'),
        multiFrom('What are limitations of a yacht radar reflector? (Select all that apply.)', ['It doesn’t guarantee a ship sees you', 'Heeling reduces its effectiveness', 'Small reflectors give a weak echo'], ['It only works in daylight', 'It must hang below the boom to work', 'It interferes with your VHF radio'], 'It helps a ship’s radar see a fibreglass boat, but a small one gives a weak return, heeling and sea clutter reduce it, and nothing guarantees the ship is watching its radar. Keep a lookout.'),
        mc('Where should a radar reflector be mounted?', 'As high as possible', ['On the transom near the water', 'Inside the cabin', 'Under the boom'], 'Higher means it shows up at a greater range and above the wave clutter. Mount it the right way up, as the maker shows.'),
        num('Your Section II slides say a radar reflector should be mounted at least how many metres above the deck?', 4, 'm', 'At least 4 m off the deck, in the catch-rain position. Higher shows up at a greater range and above the wave clutter.', 0),
        mc('Which way up should an octahedral radar reflector be mounted?', 'In the catch-rain position, with an open corner facing up', ['Balanced on one point, like a diamond, with a corner pointing down', 'Lying flat on one of its sides, like a book on a table', 'Any way up; it makes no difference to how well it reflects radar'], 'The catch-rain position (a corner open to the sky, as if to catch rain) gives the strongest return. Balanced on a point it reflects poorly.'),
        mc('What type of radar reflector does the course recommend for a small boat?', 'A sectional panel type that folds flat', ['A solid metal sphere', 'A tube reflector inside the mast', 'None; small boats can’t carry one'], 'Your Section II slides recommend the sectional panel type for small boats: effective, and it folds flat when not in use.'),
        { ...fill('The compass should have a current deviation card. When should you check the card again?', ['after adding equipment', 'when new equipment is installed', 'when new equipment is added', 'after installing new equipment', 'whenever new equipment is added', 'whenever new equipment is installed', 'after new equipment', 'new equipment', 'when adding equipment', 'after adding new equipment', 'when you add equipment', 'when you install new equipment'], 'Whenever new equipment is installed: new electronics, wiring or metal near the compass can change its deviation.', 'When'), keywords: [['new|add|install|chang|more', 'equip|gear|electronic|instrument|radio|wiring|metal|speaker|stereo|engine', '!no$|not$|never|without|dont|remov|nobod|none$|unplug|less']] },
        mc('What does a deviation card record?', 'The compass error caused by the boat itself, heading by heading', ['The difference between true and magnetic north for the area', 'The dates the compass was serviced', 'The courses to steer between local marks'], 'Deviation is the error from the boat’s own engine, wiring and metal, and it changes with heading. (The true-to-magnetic difference is variation, printed on the chart.)'),
        mc('When is a radar reflector most useful?', 'In fog, rain or darkness', ['On a clear, sunny afternoon', 'When anchored in a busy marina', 'Only when out of VHF radio range'], 'Fibreglass boats barely show on radar. A reflector makes you a bigger target when ships can’t see you by eye.'),
      ]),
      ...inLesson('local', [
        fill('What is the chief danger to the crew when a mast comes into contact with a power line?', ['electrocution', 'electrocuted', 'being electrocuted', 'electric shock', 'electrical shock', 'shock'], 'Handout, answer key: electrocution. The current can travel down the mast and rigging to anyone touching the boat or standing in the water.', 'The danger'),
        tf('Electricity from a power line can arc to a mast that isn’t touching it.', true, 'High-voltage lines can arc across a gap, so keep well clear. Know your mast height (including antennas) and the charted clearance.'),
        { ...fill('What action should you take when you see a flag denoting divers?', ['slow down and keep well clear', 'slow down and keep clear', 'slow down and stay well clear', 'slow down and stay clear', 'keep well clear and slow down', 'keep clear and slow down', 'slow down keep clear', 'slow down and give them a wide berth', 'slow down and steer clear'], 'Handout, answer key: slow down and keep well clear. Divers may surface anywhere near the flag.', 'Your action'), keywords: [['slow', '!no$|not$|never|dont|ignore|speed|nobod'], ['clear|away|distance|berth|wide', '!no$|not$|never|dont|ignore|closer|close$|near|toward|nobod']] },
        mc('Which flag means “divers below” in North America?', 'Red with a white diagonal stripe', ['Yellow with a black diagonal stripe', 'Blue with a white diagonal cross', 'White with a red diagonal stripe'], 'The red flag with a white diagonal stripe is the recreational diver-down flag. The other diving flag is international code flag A (white and blue swallowtail).', { type: 'flag', flag: 'diver' }),
        mc('What does this flag mean?', 'Diver down; keep well clear at slow speed', ['I am taking on water and need assistance', 'I require a pilot to enter the harbour', 'Man overboard; keep a lookout for a person'], 'This is international code flag A (Alpha), the second of the two diving flags.', { type: 'flag', flag: 'alpha' }),
        list('Name and describe the two diving flags.', [
          ['red flag with a white diagonal stripe', 'red with a white diagonal stripe', 'red with white diagonal stripe', 'red flag with white stripe', 'red flag with a white stripe', 'red and white flag', 'red flag', 'diver down flag', 'diver flag', 'red with white stripe', 'red and white diver flag'],
          ['code flag a', 'flag a', 'alpha', 'alfa', 'alpha flag', 'flag alpha', 'code flag alpha', 'international code flag a', 'blue and white flag', 'blue and white', 'white and blue flag', 'white and blue swallowtail', 'blue and white code flag a'],
        ], 'The red flag with a white diagonal stripe (a diver in the water; in North America used on dive boats and floats) and the blue-and-white international code flag A (“I have a diver down; keep well clear at slow speed”). Either way: slow down and give a wide berth.', { noun: 'flag', key: 'deck3A:dive-flags' }),
        { ...fill('Which flag do the Collision Regulations require on a vessel engaged in diving operations?', ['alpha', 'alfa', 'flag a', 'code flag a', 'international code flag a', 'flag alpha', 'code flag alpha', 'a', 'the alpha flag', 'alpha flag'], 'A rigid replica of international code flag A (Alpha), at least 1 m high. The red-and-white flag is the recreational diver-down flag, common on dive boats and floats in North America.', 'The flag'), key: 'deck3A:alpha-regs' },
        { ...tf('A diver flag means the divers are right beside it.', false, 'Often only one flag is flown, on the dive boat, which can be hundreds of feet from the divers. Slow down and give a wide berth anyway.'), key: 'deck3A:flag-far' },
      ]),
    ],
  },
}

/* ============ 6. Emergencies, signals & float plans ============ */

export const distress: Section = {
  ...meta('distress'),
  lessons: [
    {
      id: 'rules',
      title: 'Rules for keeping safe',
      body: (
        <>
          <p>Most boating deaths come from a handful of avoidable mistakes. Your Section III slides gather the habits that prevent them into eight rules for keeping safe.</p>
          <Recall title="Eight rules for keeping safe: how many can you name?" items={SAFE_RULES.map(([rule]) => rule)} />
          <Legend items={SAFE_RULES} />
          <p>
            Capsizing, float plans and the pre-departure checklist are covered in <Link to={{ pathname: '/s/distress', search: '?lesson=capsize' }}>Capsize, float plans and checklists</Link>; distress signals in <Link to={{ pathname: '/s/distress', search: '?lesson=flares' }}>Flares and distress signals</Link>.
          </p>
        </>
      ),
    },
    {
      id: 'harness',
      title: 'Harnesses, pulpits and lifelines',
      body: (
        <>
          <p>A <strong>safety harness</strong> clipped to the boat keeps you aboard, or attached to the boat if you do go over. Wear one in rough weather, when sailing single-handed, and on deck at night. It only works if it <strong>fits</strong>: adjust it to you before you need it. Store it away from fuel, bilge water and sunlight, which weaken the webbing.</p>
          <Callout tone="warn" title="Improper attachment">
            <p>Clip to a strong point or a jackline, never to lifelines (they aren’t built for the load). Prefer the windward side, and keep the tether short: a long one lets you go over the side and be dragged alongside the hull, which can be worse than being free. Carry a knife in case you need to cut free.</p>
          </Callout>
          <p>
            <strong>Pulpits and lifelines</strong> are a fence and a handhold to help stop crew falling overboard, and somewhere to hang fenders. They aren’t strong enough to be a harness anchor.
          </p>
          <p>
            <strong>Try it:</strong> choose where to clip on, how long the tether is and which side the wind is on, then walk along the deck. The picture shows how far the tether lets you reach, and whether that keeps you aboard.
          </p>
          <TetherPicker />
        </>
      ),
    },
    {
      id: 'flares',
      title: 'Flares and distress signals',
      body: (
        <>
          <FlareTypesFigure />
          <Legend items={FLARE_TYPES} />
          <p>
            <strong>Launching safely:</strong> read the instructions before you need them. Use flares only when a boat or aircraft is likely to see them. Hold hand-held and smoke flares at arm’s length, downwind and over the leeward side, pointing away from yourself, the boat and the sails, and don’t look straight at a burning flare. Never point one at people or aircraft. Firing a flare when you aren’t in distress is prohibited by the Collision Regulations.
          </p>
          <p>
            <strong>Storing and carrying flares:</strong> keep them in a cool, dry place in a watertight container, where you can reach them quickly in an emergency. They’re valid for <strong>4 years</strong> from the date of manufacture stamped on each flare. Don’t put expired flares in the garbage or the water: handle them with care and ask your local fire department, the police or a Transport Canada Centre (or the retailer) how to dispose of them.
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
          <p>Step through it, one step at a time:</p>
          <CapsizeSteps />
          <p>
            A <strong>float plan</strong> tells someone responsible where you’re going and when to raise the alarm. File it with a friend, family member or marina office, not the Coast Guard, and close it when you get back.
          </p>
          <Recall
            title="What goes in a float plan"
            items={['Skipper’s name and contact details', 'Boat name, licence number, type, size and colours', 'Number of people aboard', 'Safety and communication gear (VHF, MMSI, phone, flares, life raft)', 'Departure point, route, stops and destination', 'Departure time and expected return', 'Car and trailer description and where it’s parked', 'Who to call if you’re overdue (JRCC or police) and when']}
          />
          <p>Try it: fill in the form and the plan writes itself. Any item you leave blank is flagged.</p>
          <FloatPlanBuilder />
          <p>
            A <strong>pre-departure checklist</strong> means nothing gets forgotten on a busy dock: weather checked, safety gear aboard and working, fuel, engine and steering checked, crew briefed, float plan filed. It’s the same every time, so a missed step stands out. The Sail Canada standard asks you to check the boat against Transport Canada’s requirements and the <strong>Sail Canada Cruising Boat Checklist</strong>.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('rules', [
        mc('Where should heavy gear and passengers go in a small boat?', 'Low and near the centre of the boat', ['High up, where they are easy to reach', 'Right forward, to keep the bow down', 'Along one side, out of the way of the crew'], 'Balance the load: weight low and near the centre keeps the boat stable. Weight high up or off to one side makes it easier to capsize.'),
        tf('The same impaired-driving rules apply to operating a boat as to driving a car.', true, 'True. Operating a boat is driving: the same impaired-driving rules apply, and the Criminal Code covers impaired operation of a vessel.'),
        tf('Once you’ve checked the forecast before leaving, there’s no need to keep watching the weather.', false, 'Check before you go and keep watching: weather can change quickly and do real damage if you aren’t ready for it.'),
        { ...fill('Name one of the rules for keeping safe from your Section III slides.', ['no alcohol', 'no alcohol or drugs', 'dont drink and drive', 'no drinking', 'no drugs', 'stay with the boat', 'stay with the vessel', 'watch the weather', 'check the weather', 'be prepared', 'file a float plan', 'float plan', 'pre departure checklist', 'wear your pfd', 'wear a pfd', 'wear a lifejacket', 'wear your lifejacket', 'balance the load', 'keep weight low', 'know your distress signals', 'know how to use distress signals', 'read the instructions', 'dont fend off with your arms or legs', 'never fend off with arms or legs', 'dont fend off with your body', 'keep hands and feet inside the boat', 'keep hands and feet inside'], 'The slides’ rules: no alcohol or drugs, stay with the boat, watch the weather, be prepared (float plan and checklist), wear your PFD, balance the load, know your distress signals, and never fend off with arms or legs.', 'One rule'), keywords: [['alcohol|drink|drug', 'no$|not$|dont|never|avoid|sober|without|zero|abstain|ban'], ['stay', 'boat|vessel|craft', '!off$|away|not$|dont|never|leave|no$'], ['weather', '!ignore|not$|dont|never|forget|bad$|no$'], ['float plan', '!no$|not$|dont|never|without|skip'], ['checklist', '!no$|not$|never|without|dont|nobod|none$'], ['prepar', '!no$|not$|never|without|dont|nobod|none$'], ['pfd|lifejacket|life jacket|life vest|personal flotation', '!off$|remov|take|not$|dont|never|no$|without'], ['balance|weight|load', '!unbalanc|overload|heavy|high|no$|not$|dont|never'], ['distress', 'signal', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['instruction|manual', '!no$|not$|never|without|dont|nobod|none$|off$|stop|ignore|skip|remov|dim$|cease'], ['fend', 'never|dont|not$|no$|avoid|without'], ['hands|feet|arms|legs|limbs', 'inside|aboard|within', '!out|off$|over|dangl|not$|dont|never']] },
        list('Name four of the rules for keeping safe (Course slides, Section III).', [
          ['no alcohol or drugs', 'no alcohol', 'no drugs', 'dont drink and drive', 'dont drink or do drugs', 'no drinking', 'sober'],
          ['stay with the boat', 'stay with the vessel', 'dont swim for shore'],
          ['watch the weather', 'check the weather', 'monitor the weather', 'weather'],
          ['be prepared', 'float plan', 'file a float plan', 'pre departure checklist', 'checklist', 'leave a float plan'],
          ['wear your pfd', 'wear a pfd', 'wear a lifejacket', 'wear your lifejacket', 'pfd', 'lifejacket'],
          ['balance the load', 'keep weight low', 'keep weight low and central', 'load low and centred'],
          ['know your distress signals', 'know how to use distress signals', 'read the instructions', 'know how to deploy distress signals', 'distress signals'],
          ['dont fend off with arms or legs', 'never fend off with arms or legs', 'dont fend off with your body', 'keep hands and feet inside', 'keep hands and feet inside the boat', 'dont fend off', 'no fending off with body parts'],
        ], 'The slides’ eight: no alcohol or drugs; stay with the boat; watch the weather; be prepared (float plan and checklist); wear your PFD; balance the load; know how to use your distress signals; and never fend off with arms or legs.', { noun: 'rule', key: 'deck3A:safe-rules', pick: 4 }),
        { ...num('Your Section III slides give a figure for boating drownings where the victim wasn’t wearing a PFD. What percentage?', 86, '%', '86%: the slides’ figure (from 2014). More recent reports give numbers in the same range. The message is the same: wear it.', 0), key: 'deck3A:pfd-86' },
        { ...fill('Balance the load: where should heavy items and passengers go?', ['low and near the centre', 'low and centred', 'low and in the centre', 'low and central', 'low and close to the centre', 'low in the middle', 'low and amidships', 'low and near the center', 'low and in the center', 'low and close to the center', 'low down in the middle'], 'Low and near the centre of the boat. Weight up high or off to one side makes the boat easier to capsize.', 'Where'), keywords: [['low', 'middl|centr|center|amidship', '!not$|high|no$|never|dont|side|edge']], key: 'deck3A:load-low' },
        { ...tf('Coming alongside too fast, it’s fine to put out a foot to soften the bump.', false, 'Never fend off with arms or legs: even in a small boat the forces can cause severe injury. Keep hands and feet inside and use a fender.'), key: 'deck3A:fend-off' },
      ]),
      ...inLesson('harness', [
        multiFrom('When should a safety harness be worn? (Select all that apply.)', ['In rough weather', 'When single-handed', 'On deck at night'], ['In light winds by day', 'When motoring in the harbour', 'Whenever you are below deck'], 'Handout, answer key: if the weather is rough, if you are single-handed, and on deck at night.'),
        mc('What is the purpose of a safety harness?', 'To keep you aboard, or attached to the boat if you do go over', ['To keep you afloat in the water if you fall overboard', 'To hold you in place at the helm so you can steer hands-free', 'To spread the load on your body when climbing the mast'], 'Clipped to a strong point, it stops you going overboard, or at least keeps you with the boat. It’s not a PFD: it won’t float you.'),
        mc('Where should you clip a safety harness tether?', 'To a jackline or a through-bolted strong point', ['To the lifelines on the windward side', 'To the boom, which is strong and central', 'To a stanchion base near the cockpit'], 'Lifelines and stanchions aren’t built for the shock load of a falling body, and the boom moves. Use a jackline or a through-bolted strong point.'),
        mc('Why is a long harness tether dangerous?', 'You can go over the side and be dragged alongside', ['It wraps around the winches and jams the sheets', 'It puts too much shock load on the jackline', 'It catches the wind and pulls you off balance'], 'A long tether lets you fall over the side and be towed through the water against the hull, which can be worse than being free. Keep it short.'),
        multiFrom('Which are improper ways to attach a harness? (Select all that apply.)', ['Clipping to the lifelines', 'Using a tether long enough to reach the water', 'Clipping to the boom'], ['Clipping to a jackline', 'Clipping to a through-bolted padeye', 'Clipping on before leaving the cockpit'], 'Lifelines and the boom aren’t strong points, and a long tether lets you be dragged alongside. Clip to jacklines or strong points, and clip on before you leave the cockpit.'),
        mc('What is the purpose of pulpits and lifelines?', 'To help prevent crew falling overboard', ['To give a strong anchor for harness tethers', 'To support the mast and rigging from the sides', 'To stop lines and sails washing over the side'], 'They’re a fence and a handhold around the deck. They aren’t strong enough to be a harness anchor.'),
        fill('Name one circumstance in which a safety harness is worn (the handout lists three).', ['rough weather', 'in rough weather', 'if the weather is rough', 'when the weather is rough', 'heavy weather', 'single handed', 'single handed sailing', 'sailing single handed', 'when single handed', 'if you are single handed', 'sailing alone', 'alone', 'solo', 'at night', 'on deck at night', 'night'], 'Handout, answer key: if the weather is rough, if you are single-handed, and on deck at night.', 'One circumstance'),
        tf('A safety harness should be clipped to a jackline or strong point, not to a lifeline.', true, 'True. Lifelines and stanchions are a fence, not an anchor. Clip to a jackline or strong point.'),
        multiFrom('How should a safety harness be looked after? (Select all that apply.)', ['Adjust it to fit the person wearing it', 'Store it away from fuel and bilge water', 'Keep it out of the sun when not in use'], ['Store it in the bilge so it’s out of the way', 'Leave it on deck so it’s ready to grab', 'Buy it loose so anyone aboard can wear it'], 'It must fit, and fuel, bilge water and UV all weaken the webbing, so store it dry and out of the sun.'),
      ]),
      // picture items (#341): the scene or icon is the question, so the options never name it
      ...inLesson('flares', [
        mc('This icon shows one of the visual-signal items a boat must carry. Which is it?', 'Flares', ['A watertight flashlight', 'A sound-signalling device', 'Navigation lights'], 'Flares are the pyrotechnic distress signals on the required list: six on a 6–9 m boat, twelve on a 9–12 m boat, in date and kept where you can reach them quickly.', { type: 'kit', id: 'flares' }),
      ]),
      ...inLesson('flares', [
        // Section III Part B slides 14–20; numbers from FLARE_SPECS, the data the flare figure draws
        multiFrom('How should flares be stored aboard? (Select all that apply.)', ['In a cool, dry place', 'In a watertight container', 'Where you can reach them quickly'], ['In the bilge, where it stays cool', 'Locked away below, out of reach of the crew', 'Next to the engine, where they stay dry'], 'Course slides, Section III Part B, slide 14: cool, dry, in a watertight container, and readily accessible. They’re valid for 4 years from the date of manufacture.'),
        multiFrom('Who can advise you on disposing of expired flares? (Select all that apply.)', ['Your local fire department', 'The police', 'A Transport Canada Centre'], ['The marina’s garbage collection', 'Any recycling depot', 'Nobody: fire them off on the next holiday'], 'Course slides, Section III Part B, slide 15: ask the fire department, the police or a Transport Canada Centre (the retailer may take them back too), and handle them with care. Never put them in the garbage or the water.'),
        tf('Firing a distress flare when you are not in distress is prohibited.', true, 'True (Course slides, Section III Part B, slide 16; Collision Regulations). Distress signals are only for distress: a false alarm sends rescuers out and makes real signals less trusted.'),
        num('About how high does a Type A (rocket parachute) flare climb?', FLARE_SPECS[0].heightM, 'm', `Type A: ${FLARE_SPECS[0].height}, then one red star drifts down under its parachute, burning ${FLARE_SPECS[0].burn} (Course slides, Section III Part B, slide 17).`, FLARE_SPECS[0].heightM * 0.1),
        num('A Type A (parachute) flare burns for at least how many seconds?', FLARE_SPECS[0].burnS, 's', `${FLARE_SPECS[0].burn} (Course slides, Section III Part B, slide 17), the longest of the aerial flares, falling slowly under its parachute from ${FLARE_SPECS[0].height}.`, 0),
        num('About how high do the stars of a Type B (multi-star) flare go?', FLARE_SPECS[1].heightM, 'm', `Type B: two red stars at ${FLARE_SPECS[1].height}, each burning ${FLARE_SPECS[1].burn} (Course slides, Section III Part B, slide 18).`, FLARE_SPECS[1].heightM * 0.1),
        // #166 item 7: the 2014 deck's single-star rule, kept pending the instructor
        num('With a single-star Type B launcher, you fire two cartridges within how many seconds?', 15, 's', 'Within 15 seconds (Course slides, Section III Part B, slide 18), so a single-star launcher needs double the number of cartridges to count as the required Type B flares.', 0),
        mc('What is a Type C (hand-held) flare best used for?', 'Pinpointing your position for an air search', ['Attracting attention from far over the horizon', 'Signalling by day only, as smoke', 'Lighting up the water to find a person overboard'], 'Course slides, Section III Part B, slide 19: a hand-held flare has limited visibility on the water but is best for pinpointing you for an aircraft or a nearby rescuer. Hold it clear, downwind, and don’t look at it.'),
        num('A Type C (hand-held) flare burns for at least how many minutes?', FLARE_SPECS[2].burnS / 60, 'min', `${FLARE_SPECS[2].burn} (Course slides, Section III Part B, slide 19).`, 0),
        num('About how many minutes does a Type D (smoke) signal give off orange smoke?', FLARE_SPECS[3].burnS / 60, 'min', `${FLARE_SPECS[3].burn} of dense orange smoke, by day only (Course slides, Section III Part B, slide 20). Some pleasure-craft ones last 1 minute and come in threes.`, 0.5),
        mc('On which side of the boat should you set off a Type D smoke signal?', 'Downwind (leeward)', ['Upwind (windward)', 'Whichever side is nearest the rescuer', 'In the cockpit, sheltered from the wind'], 'Downwind (Course slides, Section III Part B, slide 20), so the smoke blows away from the boat and the crew instead of over you.'),
        num('How many types of approved pyrotechnic distress signal (flare) are there?', 4, 'types', 'Four: Type A (rocket parachute), B (multi-star), C (hand-held) and D (smoke).', 0),
        { kind: 'match', prompt: 'Match each flare type to its description.', pairs: [['Type A', 'Rocket parachute'], ['Type B', 'Multi-star'], ['Type C', 'Hand-held'], ['Type D', 'Smoke (daytime)']], explain: 'A: rocket parachute (highest, seen farthest). B: multi-star (two or more red stars). C: hand-held (pinpoints your position). D: orange smoke, daytime only.' },
        mc('Which flare type is meant for daytime use only?', 'Type D (smoke)', ['Type A (parachute)', 'Type B (multi-star)', 'Type C (hand-held)'], 'Type D is orange smoke, which can’t be seen at night. Types A, B and C are red flares visible day or night.'),
        mc('Which flare is best for showing a nearby rescuer exactly where you are?', 'Type C (hand-held)', ['Type A (rocket parachute)', 'Type D (smoke) at night', 'None; flares only work far away'], 'A hand-held flare burns at your position, so a nearby boat or aircraft can home in on you. Aerial flares (A, B) attract attention from farther away.'),
        mc('How should a hand-held flare be held?', 'At arm’s length, downwind, over the leeward side', ['Over the windward side, held high above your head', 'Low inside the cockpit, sheltered from the wind', 'Pointed straight down at the water to stay safe'], 'Downwind and over the leeward side, so hot slag and smoke blow away from you, the boat and the sails.'),
        multiFrom('Which are safe practices when launching flares? (Select all that apply.)', ['Read the instructions before you need them', 'Fire only when a boat or aircraft is likely to see them', 'Hold at arm’s length, downwind, over the leeward side', 'Never point one at people or aircraft'], ['Fire them all at once for a bigger signal', 'Hold it over the windward side', 'Test-fire one at the dock'], 'Know how they work in advance, fire when someone is likely to see them, hold them downwind and away from yourself, the boat and the sails, and never aim at anyone.'),
        tf('Expired flares can be thrown in the garbage or the water.', false, 'Never. Ask your local fire department, the police, a Transport Canada Centre or the retailer how to dispose of them safely.'),
        () => ({ ...multiFrom('Which of these are recognized distress signals? (Select all that apply.)', ['Slowly raising and lowering outstretched arms', 'Continuous sounding of a fog horn', 'Orange smoke', 'SOS by flashlight', 'Mayday on VHF channel 16', 'A square flag with a ball above or below it'], ['Waving a white towel overhead quickly', 'Flying the burgee upside down', 'Three short horn blasts', 'One prolonged blast every two minutes'], 'Recognized signals include Mayday, red flares, orange smoke, slowly raising and lowering the arms, continuous sounding of a fog signal, SOS by light or sound, flames on the vessel, the square flag and ball, the orange sheet with black square and circle, and EPIRB/PLB/DSC alerts. Three short blasts means operating astern propulsion; one prolonged every two minutes is a fog signal.')(), visual: { type: 'hornset', patterns: ['continuous', ['s', 's', 's'], ['p']] } }),
        mc('A boat is flying an orange sheet showing a black square and a black circle. What does it mean?', 'It is in distress and needs help', ['It is racing and has right of way', 'It has a diver down; keep clear', 'It is at anchor in a channel'], 'The orange flag or sheet with a black square and circle is a recognized distress signal, visible from the air.'),
        fill('What is the international voice distress call, used on VHF channel 16 for grave and imminent danger?', ['mayday', 'mayday mayday mayday', 'may day'], 'Mayday (repeated three times) is for grave and imminent danger. Pan-Pan is urgency and Sécurité is a safety message.', 'The call'),
        fill('Which flare type is orange smoke, for daytime use only? (Type the letter.)', ['d', 'type d'], 'Type D: orange smoke, visible only by day. A is a rocket parachute, B multi-star, C hand-held.', 'Type letter'),
      ]),
      ...inLesson('capsize', [
        mc('The boat in the picture has capsized. What is the first thing to do?', 'Count heads: confirm the crew are all there and safe', ['Swim for the nearest shore to raise the alarm', 'Take your PFD off so you can swim to the boat', 'Climb back in and bail it out at once'], 'Confirm the presence and safety of the crew first. Then stay with the boat (it floats and is easier to see than heads in the water) and signal for help.', { type: 'emergency', id: 'capsize' }),
      ]),
      ...inLesson('capsize', [
        mc('Your boat capsizes. What’s the best general advice?', 'Account for everyone and stay with the boat', ['Swim for shore together while you still can', 'Take off PFDs so you can climb back aboard', 'Split up so that someone can fetch help'], 'Handout, answer key: confirm the presence and safety of the crew. Then stay with the boat: it floats, it’s easier to spot than heads in the water, and climbing onto it gets you out of the cold water.'),
        multiFrom('Why stay with a capsized boat? (Select all that apply.)', ['It’s much easier for rescuers to see than a head in the water', 'It floats and gives you something to hold', 'You can climb onto it and get more of your body out of the cold water'], ['Swimming to shore is always faster', 'The boat will right itself in a few minutes', 'Rescuers search the shoreline first'], 'Distances on the water are deceptive and swimming in cold water fails fast. The hull is a big target for rescuers and a platform to get out of the water.'),
        mc('Who should you file a float plan with?', 'A responsible person ashore, such as a friend or the marina', ['The Canadian Coast Guard station nearest your route', 'Transport Canada’s regional marine safety office', 'The harbour master at your destination'], 'Leave it with someone responsible who will notice if you’re overdue and call the JRCC or police. The Coast Guard doesn’t hold float plans.'),
        mc('Why file a float plan?', 'So someone knows your route and when to raise the alarm', ['Because the law requires one before every trip', 'So the marina can hold a slip for your return', 'So the Coast Guard can track you on radar'], 'If you don’t come back, searchers start from your route and description instead of from nothing, which saves time when it matters most.'),
        multiFrom('What belongs in a float plan? (Select all that apply.)', ['Boat description', 'Number of people aboard', 'Route and destination', 'Expected return time', 'Who to call if overdue', 'Safety and communication gear aboard'], ['The engine’s serial number', 'Your insurance policy number', 'The boat’s purchase price'], 'Who you are, what the boat looks like, how many aboard, what safety and radio gear you carry, where you’re going and when, your car and trailer, and who to call (JRCC or police) if you’re overdue.'),
        { ...fill('Your boat capsizes. Name the FIRST thing you do.', ['confirm presence and safety of crew', 'confirm the presence and safety of the crew', 'account for everyone', 'account for the crew', 'count heads', 'head count', 'headcount', 'check the crew', 'check everyone is safe', 'check that everyone is ok', 'make sure everyone is safe', 'ensure crew safety', 'count the crew'], 'Handout, answer key: confirm the presence and safety of the crew. Then stay with the boat.', 'First action'), keywords: [['crew|everyone|everybody|people|passengers|heads', 'ok|safe|check|account|count|confirm|ensure|present|there', '!ignore|leave|abandon|forget|swim|not$|dont|never|no$|without'], ['head count', '!no$|not$|never|without|dont|nobod|none$'], ['count', 'head|crew|everyone|people', '!no$|not$|never|without|dont|nobod|none$']] },
        { ...fill('Name one item of information that belongs in a float plan.', ['boat description', 'description of the boat', 'boat name', 'name of the boat', 'licence number', 'number of people aboard', 'number of people on board', 'people aboard', 'crew', 'route', 'destination', 'route and destination', 'departure time', 'return time', 'expected return time', 'expected return', 'when you expect to return', 'who to call', 'who to call if overdue', 'emergency contact', 'safety equipment', 'communication equipment', 'vhf', 'radio', 'mmsi', 'skippers name', 'skipper', 'car and trailer', 'vehicle description', 'phone number'], 'A float plan covers the skipper, boat description and licence number, number aboard, safety and radio gear, route and destination, departure and return times, car and trailer, and who to call (JRCC or police) if you’re overdue.', 'One item'), keywords: [['boat|vessel|craft', 'descri|name|type|colour|color|length|size', '!no$|not$|never|without|dont|nobod|none$'], ['licen|registr', '!no$|not$|never|without|dont|nobod|none$'], ['people|persons|passengers|crew|occupants', '!no$|not$|never|without|dont|nobod|none$'], ['number', 'aboard|on board|people|persons|passengers|crew', '!no$|not$|never|without|dont|nobod|none$'], ['route|destination|itinerary', '!no$|not$|never|without|dont|nobod|none$'], ['where', 'go|going|travel|trip|sail|heading', '!no$|not$|never|without|dont|nobod|none$'], ['depart|leav', 'time|date|when', '!no$|not$|never|without|dont|nobod|none$'], ['return|eta|arriv|overdue|due back', '!no$|not$|never|without|dont|nobod|none$'], ['emergency|contact|who to call|jrcc|police|coast guard', '!no$|not$|never|without|dont|nobod|none$'], ['equip|gear', '!no$|not$|never|without|dont|nobod|none$'], ['pfd|lifejacket|life jacket|flare', '!no$|not$|never|without|dont|nobod|none$'], ['vhf|radio|mmsi|satellite|phone|communicat', '!no$|not$|never|without|dont|nobod|none$'], ['skipper|owner|operator|captain', '!no$|not$|never|without|dont|nobod|none$'], ['car$|cars$|trailer|vehicle|truck', '!no$|not$|never|without|dont|nobod|none$']] },
        tf('You should close your float plan when you return.', true, 'Otherwise someone may start a search for you.'),
        mc('Why complete a pre-departure checklist?', 'So nothing important gets forgotten before leaving', ['Because the law requires one before every trip', 'So your insurer will cover the trip', 'To work out the tide heights for the day'], 'A checklist done the same way every time (weather, safety gear, fuel and engine, crew briefing, float plan) makes a missed step stand out on a busy dock.'),
      ]),
    ],
  },
}

extend({ cold, hazards, distress })
