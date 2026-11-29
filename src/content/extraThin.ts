import type { Question } from '../quiz/types'
import type { BankItem } from '../quiz/types'
import { fill, list, mc, multi, num, tf } from '../quiz/helpers'
import { pick, sample, coin } from '../lib/random'
import { cap, lesson, mt, ord } from './extraHelpers'

/**
 * Items for the thin lessons (#345): every lesson here now has at least 10 distinct items, with generators for the
 * facts that have a natural variable. Facts come from the lesson text of each lesson (the course slides, the handout,
 * Transport Canada and the Collision Regulations); each explanation says where.
 */

/* ---------- generators ---------- */

const FACTORS = ['Lack of judgement', 'Alcohol', 'Excessive speed', 'Lack of familiarity with the boat'] as const
const INCIDENTS: Record<(typeof FACTORS)[number], string[]> = {
  'Lack of judgement': ['The forecast is worsening, but the skipper keeps sailing out “to see how it goes” and leaves the lifejackets below.', 'Conditions turn bad and a skipper decides that wearing a PFD is not worth the bother.', 'A skipper takes a crew out past dusk with no lights aboard, ignoring a warning that the weather would turn.'],
  Alcohol: ['A skipper has a few beers at the dock, then casts off for the ride home.', 'After a long lunch with wine, the skipper takes the tiller for the return trip.', 'The crew pass drinks round while the skipper steers the motorboat back to the marina.'],
  'Excessive speed': ['Late for dinner, a skipper motors at full throttle through a crowded anchorage.', 'A skipper keeps the throttle wide open in thick fog on a busy channel.', 'A motorboat planes past a row of moored boats, throwing a big wake.'],
  'Lack of familiarity with the boat': ['A friend lends you a boat and you take it out without learning where the kill cord, fuel valve or reefing lines are.', 'On a first day aboard a bigger boat, a skipper sails well offshore with no checkout.', 'A charter skipper sets off without a briefing on the boat’s systems or the plan for emergencies.'],
}
/** Which of the four incident factors is at work? (Section VI slide 8.) */
export const incidentFactorQ = (): Question => {
  const f = pick(FACTORS)
  return { ...mc(`Which of the four incident factors on your Section VI slides is at work here? ${pick(INCIDENTS[f])}`, f, FACTORS.filter(x => x !== f), `The slides’ four factors behind most boating incidents are lack of judgement, alcohol, excessive speed and lack of familiarity with the boat. This is ${f.toLowerCase()}.`), key: 'crew:factor' }
}

const CHECKS: [string, 'Before every sail' | 'Periodically' | 'Each season'][] = [
  ['the bilge', 'Before every sail'],
  ['the engine’s fuel and the kill cord', 'Before every sail'],
  ['rigging pins and turnbuckles', 'Before every sail'],
  ['the safety gear', 'Before every sail'],
  ['through-hulls and hoses', 'Periodically'],
  ['sails and lines for chafe', 'Periodically'],
  ['electrical connections', 'Periodically'],
  ['the hull, zincs and an engine service at haul-out', 'Each season'],
  ['a full inventory of required equipment and its expiry dates', 'Each season'],
]
/** How often is each maintenance check done? (gear/stowage) */
export const maintenanceQ = (): Question => {
  const [what, when] = pick(CHECKS)
  const all = ['Before every sail', 'Periodically', 'Each season']
  return { ...mc(`When do you check ${what}?`, when, [...all.filter(x => x !== when), 'Only when something breaks'], 'Your stowage and maintenance lesson: before every sail, check the bilge, the engine (fuel, kill cord), rigging pins and turnbuckles and the safety gear. Periodically check through-hulls and hoses, sails and lines for chafe, and electrical connections. Each season do the haul-out jobs (hull, zincs, engine service) and a full inventory of required equipment and expiry dates.'), key: 'maintenance-when' }
}

/** Sailing by the lee: which way to move the tiller, which side the wind should be on. */
export const byTheLeeQ = (): Question => {
  const boom = coin() ? 'port' : 'starboard'
  const other = boom === 'port' ? 'starboard' : 'port'
  const form = pick(['tiller', 'side', 'lee'] as const)
  const why = 'Running, keep the wind on the side opposite the boom. If it creeps onto the boom side you are sailing by the lee, and the main can gybe without warning. The fix: move the tiller quickly towards the boom; the bow turns away from the boom side and the wind returns to the other side.'
  if (form === 'tiller') return { ...mc(`You are running with the boom out to ${boom}. You notice the wind creeping round onto your ${boom} quarter. Which way do you move the tiller?`, `Quickly towards the boom (to ${boom})`, [`Towards the ${other} side, away from the boom`, 'Hold it still: the boom is held by the vang', 'Centre it and ease the mainsheet'], why), key: 'bythelee:tiller' }
  if (form === 'side') return { ...mc(`Sailing downwind with the boom out to ${boom}, which side should the wind stay on?`, `The ${other} side, opposite the boom`, [`The ${boom} side, with the boom`, 'Dead astern, so the main is blanketed', 'It does not matter on a run'], why), key: 'bythelee:side' }
  const by = coin()
  return { ...mc(`You are running with the boom out to ${boom} and the wind is coming over your ${by ? boom : other} quarter. Are you sailing by the lee?`, by ? `Yes: the wind is on the boom side` : `No: the wind is on the side opposite the boom`, [by ? 'No: the wind is on the side opposite the boom' : 'Yes: the wind is on the boom side', 'Only if the jib is also on that side'], why), key: 'bythelee:is' }
}

const REQUIRED = ['a PFD or lifejacket for each person aboard', 'a buoyant heaving line (or a lifebuoy on a line)', 'a watertight flashlight', 'a sound-signalling device', 'a bailer or manual bilge pump', 'the flares', 'a 5BC fire extinguisher (on a boat with a motor)']
const RECOMMENDED = ['a headlamp or personal light', 'a first-aid kit', 'tools and spare parts', 'softwood plugs for the through-hulls', 'a safety harness and tether', 'emergency steering', 'a VHF radio', 'a depth sounder or lead line', 'a qualified crew member']
/** On the Transport Canada required list, or only on Sail Canada’s recommended list? (gear/recommended) */
export const requiredOrRecommendedQ = (): Question => {
  const req = coin()
  const item = pick(req ? REQUIRED : RECOMMENDED)
  const right = req ? 'Required by Transport Canada' : 'Only recommended by Sail Canada'
  return { ...mc(`For a 6–9 m sailboat, is ${item} on the Transport Canada required list, or only on Sail Canada’s recommended list?`, right, ['Required by Transport Canada', 'Only recommended by Sail Canada', 'Required only on boats over 9 m', 'Required only after dark'].filter(x => x !== right).slice(0, 3), req ? 'It is on the Transport Canada list for a 6–9 m boat: PFDs, heaving line or lifebuoy, flashlight, sound signal, bailer or pump, flares and the extinguisher are legal minimums.' : 'The Transport Canada list is the legal minimum. Sail Canada’s recommended list adds a headlamp, first-aid kit, tools and spares, softwood plugs, a harness and tether, emergency steering, charts and publications, a VHF, a compass with deviation card, a depth sounder or lead line and a qualified crew member. These are recommended, not required.'), key: 'required-or-recommended' }
}

const DIRS = ['southwest', 'east', 'northwest', 'south', 'northeast']
/** A forecast with the wind building: go, or be in before it arrives? (weather/sources, Basic Cruising scope: under 15 knots) */
export const forecastPlanQ = (): Question => {
  const n = pick([8, 10, 12, 18, 20, 25])
  const go = n < 15
  const right = go ? 'Go: the forecast stays inside your scope, and keep watching the sky' : 'Be back in, or reefed and near shelter, before the wind arrives'
  return { ...mc(`The marine forecast reads: “Wind light increasing to ${pick(DIRS)} ${n} knots this afternoon.” Your crew works inside the Basic Cruising scope (under 15 knots). You planned to sail all afternoon. What is the best plan?`, right, [go ? 'Be back in, or reefed and near shelter, before the wind arrives' : 'Go: the forecast stays inside your scope, and keep watching the sky', 'Ignore it: forecasts are always too high', 'Go, and reef later if the wind arrives'].filter(x => x !== right), `The course scope is winds under 15 knots, by day, in familiar waters. ${n} knots is ${go ? 'inside' : 'outside'} it. Decide before you go whether the boat and crew are safe for the next six hours; if the forecast says the wind will build past your limit this afternoon, plan to be home before then.`), key: 'forecast-plan' }
}

const WORDS: [string, string][] = [['this morning', 'until noon'], ['early this afternoon', 'about noon to 3 p.m.'], ['late this afternoon', 'about 3 p.m. to 6 p.m.'], ['this evening', 'about 6 p.m. to midnight']]
/** Forecast timing words and the clock times they cover. */
export const forecastTimeQ = (): Question => {
  const [w, t] = pick(WORDS)
  const why = 'Marine forecast timing words: “this morning” is until noon, “early this afternoon” about noon to 3, “late this afternoon” about 3 to 6, and “this evening” 6 to midnight.'
  if (coin()) return { ...mc(`In a marine forecast, “${w}” means roughly…`, t, WORDS.filter(x => x[1] !== t).map(x => x[1]), why), key: 'forecast-time:words' }
  const at = { 'this morning': '9 a.m.', 'early this afternoon': '1 p.m.', 'late this afternoon': '4 p.m.', 'this evening': '8 p.m.' }[w]!
  return { ...mc(`The wind is forecast to build at about ${at}. What wording would the forecast use?`, `“${w}”`, WORDS.filter(x => x[0] !== w).map(x => `“${x[0]}”`), why), key: 'forecast-time:at' }
}

const CARD = {
  N: { name: 'north', bands: 'black over yellow', top: 'both cones point up', light: 'continuous quick (Q) or very quick (VQ) flashes', side: 'north' },
  E: { name: 'east', bands: 'black, yellow, black', top: 'cones point apart (base to base)', light: '3 flashes (Q(3) or VQ(3))', side: 'east' },
  S: { name: 'south', bands: 'yellow over black', top: 'both cones point down', light: '6 quick flashes and a long flash (Q(6)+LFl)', side: 'south' },
  W: { name: 'west', bands: 'yellow, black, yellow', top: 'cones point together (point to point)', light: '9 flashes (Q(9) or VQ(9))', side: 'west' },
} as const
const CARDS = ['N', 'E', 'S', 'W'] as const
/** Cardinal marks: which side to pass, colours, topmark and light for a given mark. */
export const cardinalQ = (): Question => {
  const c = pick(CARDS)
  const k = CARD[c]
  const form = pick(['pass', 'bands', 'top', 'light', 'which'] as const)
  const others = CARDS.filter(x => x !== c)
  const why = `A ${k.name} cardinal buoy has ${k.bands} bands, a topmark with ${k.top}, and a white light showing ${k.light}. The safe water is on the named side: pass ${k.side} of it. The cones point to where the black bands are.`
  if (form === 'pass') return { ...mc(`You see a ${k.name} cardinal buoy marking a danger. Which side do you pass it on?`, `On its ${k.side} side`, others.map(x => `On its ${CARD[x].side} side`), why), key: 'cardinal:pass' }
  if (form === 'bands') return { ...mc(`What colour bands does a ${k.name} cardinal buoy have?`, cap(k.bands), others.map(x => cap(CARD[x].bands)), why), key: 'cardinal:bands' }
  if (form === 'top') return { ...mc(`What is the topmark of a ${k.name} cardinal buoy?`, cap(k.top), others.map(x => cap(CARD[x].top)), why), key: 'cardinal:top' }
  if (form === 'light') return { ...mc(`A lit ${k.name} cardinal buoy shows a white light with…`, cap(k.light), others.map(x => cap(CARD[x].light)), why), key: 'cardinal:light' }
  return { ...mc(`You see a buoy with ${k.bands} bands and a topmark with ${k.top}. Where is the safe water?`, `To the ${k.side} of it`, others.map(x => `To the ${CARD[x].side} of it`), why), key: 'cardinal:which' }
}

const CALLS = [
  { call: 'Mayday', text: 'Your boat is sinking fast and you are 2 km from shore.', why: 'Mayday is for grave and imminent danger to a vessel or a person, needing immediate help.' },
  { call: 'Mayday', text: 'A fire has started in the galley and you cannot put it out.', why: 'Mayday is for grave and imminent danger to a vessel or a person, needing immediate help.' },
  { call: 'Mayday', text: 'A crew member has gone overboard and you cannot reach them.', why: 'A person in the water is grave and imminent danger: Mayday.' },
  { call: 'Pan-Pan', text: 'Your engine has failed and you are drifting slowly in light wind with nobody hurt, away from any hazard.', why: 'Pan-Pan is the urgency call: a problem that needs help but is not yet grave and imminent danger.' },
  { call: 'Pan-Pan', text: 'You are out of fuel and need a tow, but you are safely at anchor.', why: 'Pan-Pan is the urgency call: you need help, but the vessel and crew are not in grave and imminent danger.' },
  { call: 'Pan-Pan', text: 'A crew member has been injured and you want medical advice, but they are conscious and stable.', why: 'Pan-Pan is the urgency call: you need help but there is no grave and imminent danger.' },
  { call: 'Sécurité', text: 'You see a large log floating in the shipping channel.', why: 'Sécurité is the safety call: a hazard to navigation or a weather warning for other vessels.' },
  { call: 'Sécurité', text: 'A buoy you passed has gone off station and is no longer where the chart shows it.', why: 'Sécurité is the safety call: a hazard to navigation or a weather warning for other vessels.' },
] as const
/** Mayday, Pan-Pan or Sécurité? */
export const radioCallQ = (): Question => {
  const c = pick(CALLS)
  const all = ['Mayday', 'Pan-Pan', 'Sécurité']
  return { ...mc(`You are on VHF channel 16. ${c.text} Which call do you make?`, c.call, [...all.filter(x => x !== c.call), 'No call: just keep going'], `${c.why} Mayday: grave and imminent danger. Pan-Pan: urgency. Sécurité: a safety message.`), key: 'radio-call' }
}

const MAYDAY_SCRIPT = ['“MAYDAY” three times', '“This is” and your boat’s name three times (and your call sign or MMSI)', '“MAYDAY” and your boat’s name', 'Your position', 'What is wrong', 'The help you need', 'The number of people on board', 'A description of the boat and any other useful information', '“Over”'] as const
/** What comes next in a Mayday call? */
export const maydayNextQ = (): Question => {
  const i = pick([0, 1, 2, 3, 4, 5, 6, 7])
  const next = MAYDAY_SCRIPT[i + 1]
  return { ...mc(`In a Mayday call, what comes right after ${MAYDAY_SCRIPT[i]}?`, next, sample(MAYDAY_SCRIPT.filter((_, j) => j !== i + 1 && j !== i), 3), 'The script: MAYDAY ×3; This is (boat name ×3); MAYDAY and the boat’s name; your position; what is wrong; the help you need; people on board; a description; Over. Then release the button and listen.'), key: 'mayday-next' }
}

const RULES8 = ['No alcohol or drugs', 'Stay with the boat', 'Watch the weather', 'Be prepared', 'Wear your PFD', 'Balance the load', 'Know your distress signals', 'Never fend off with arms or legs'] as const
const RULE_SCENES: Record<(typeof RULES8)[number], string[]> = {
  'No alcohol or drugs': ['A friend offers you a beer while you drive the motorboat home.', 'The skipper has been drinking and wants to take the helm back to the dock.'],
  'Stay with the boat': ['Your dinghy capsizes 300 m from shore. You can swim, but the boat floats.', 'You are thrown in when the boat capsizes and the shore looks close.'],
  'Watch the weather': ['The forecast was fine at the dock, but the sky is darkening and the wind is rising.', 'You checked the forecast an hour ago, and now there is a squall line to the west.'],
  'Be prepared': ['Before leaving, you leave a float plan with a friend and run through a pre-departure checklist.', 'You tell a responsible person where you are going and when to expect you back.'],
  'Wear your PFD': ['A guest sits on the bow with a lifejacket stowed in the locker.', 'Your lifejacket hangs on a hook below, undone, as you head out in a chop.'],
  'Balance the load': ['Passengers and the cooler all pile up on one gunwale of a small boat.', 'Heavy gear is stowed high on deck while the passengers stand in the bow.'],
  'Know your distress signals': ['You have flares aboard but have never read the maker’s instructions.', 'You carry a signal kit and have never practised using it.'],
  'Never fend off with arms or legs': ['Coming alongside a bit fast, your crew puts out a foot to push the boat off the dock.', 'A crew member puts a hand between the hull and the dock to stop the bump.'],
}
/** Which of the eight rules for keeping safe applies? */
export const safetyRuleQ = (): Question => {
  const r = pick(RULES8)
  return { ...mc(`Which of your Section III rules for keeping safe applies here? ${pick(RULE_SCENES[r])}`, r, sample(RULES8.filter(x => x !== r), 3), `${r}: one of the eight rules for keeping safe on your Section III slides.`), key: 'safety-rule' }
}

const SHEET_PARTS = [
  { name: 'Shackle', def: 'joins the jib sheet to the clew of the jib' },
  { name: 'Jib sheet', def: 'the line that trims the jib, one each side, led aft from the clew' },
  { name: 'Fairlead', def: 'a block or eye, often on a car on a track, that leads the sheet at the right angle without chafe' },
  { name: 'Winch', def: 'the drum that gives you the power to haul the sheet in and hold it' },
  { name: 'Cleat', def: 'holds the sheet once it is trimmed' },
] as const
/** The jib sheet’s path: name a part from what it does, or say what it does. */
export const headsailPathQ = (): Question => {
  const p = pick(SHEET_PARTS)
  const others = SHEET_PARTS.filter(x => x !== p)
  const why = 'The jib sheet’s path from the sail to the crew: shackle (or a bowline) at the clew, the jib sheet, the fairlead, the winch, then the cleat.'
  if (coin()) return { ...mc(`Which part of the jib sheet’s path ${p.def}?`, p.name, sample(others, 3).map(x => x.name), why), key: 'jib-path:name' }
  return { ...mc(`On the jib sheet’s path from the sail to the cockpit, what does the ${p.name.toLowerCase()} do?`, cap(p.def), sample(others, 3).map(x => cap(x.def)), why), key: 'jib-path:job' }
}


const PROCS = {
  heaving: { name: 'throwing a heaving line', steps: ['coil or flake the line so it runs free', 'keep hold of the bitter end, or stand on it', 'shout to get the person’s attention', 'throw past them and upwind', 'pull them in steadily, hand over hand'], why: 'Afloat item 1b: ready the line, hold the bitter end, get their attention, throw past them and upwind so the line drifts onto them, then haul them in.' },
  main: { name: 'bending on the mainsail', steps: ['feed the foot into the boom and attach the tack and the clew', 'slide the luff slides into the mast track', 'fit the battens', 'attach the halyard to the head', 'check the sail for tears and missing slides'], why: 'Afloat item 4: foot into the boom with the tack and clew, luff slides into the track, battens, halyard on the head, then check.' },
  jib: { name: 'bending on a hanked jib', steps: ['shackle the tack to the stem fitting', 'clip the hanks onto the forestay from the bottom up', 'shackle the halyard to the head', 'lead the sheets through the fairleads and tie them to the clew'], why: 'Afloat item 4, hanked jib: tack to the stem fitting, hanks on from the bottom up, halyard to the head, then the sheets through the fairleads and bowlines on the clew.' },
} as const
/** What comes next when preparing the boat (undersail/prelims)? */
export const prelimNextQ = (): Question => {
  const key = pick(['heaving', 'main', 'jib'] as const)
  const p = PROCS[key]
  const i = pick(p.steps.slice(0, -1).map((_, j) => j))
  const next = p.steps[i + 1]
  const wrong = sample(p.steps.filter((_, j) => j !== i && j !== i + 1), Math.min(3, p.steps.length - 2))
  return { ...mc(`When ${p.name}, what comes right after you ${p.steps[i]}?`, cap(next), wrong.map(cap), p.why), key: `prelims-next:${key}` }
}

const WINCH = [
  { did: 'wraps the line anticlockwise round the winch drum', problem: 'Almost all winches turn clockwise, so the line must go on clockwise' },
  { did: 'holds the line with a loop wrapped around a hand', problem: 'Never wrap the line around your hand: winch loads can injure you' },
  { did: 'lets the tail go slack while the winch is loaded', problem: 'Without tension on the tail a turn can be trapped under another: an override' },
  { did: 'leaves the winch handle in after the line is cleated', problem: 'A handle left in can spin or fly off: take it out when done' },
  { did: 'keeps fingers close to the drum while the sheet is hauled in', problem: 'Keep hands flat and fingers well away from the drum' },
] as const
/** What is wrong with the way the crew is using the winch? (knots/lines) */
export const winchFaultQ = (): Question => {
  const w = pick(WINCH)
  return { ...mc(`A crew member ${w.did}. What is wrong?`, w.problem, sample(WINCH.filter(x => x !== w), 3).map(x => x.problem), 'Winch safety: wrap clockwise, usually three or four turns, from the bottom up; hands flat and fingers away from the drum; never wrap the line around your hand; keep tension on the tail to avoid an override; fit the handle after the line is loaded and take it out when done.'), key: 'winch-fault' }
}

const WAYS = [
  { way: 'A boarding ladder', when: 'The boat has a boarding ladder on the transom and the person is strong enough to climb it' },
  { way: 'A line draped over the hull to stand on', when: 'There is no ladder, but you have a long line to drape over the side as a foothold' },
  { way: 'A partially inflated dinghy', when: 'A dinghy is alongside and can be part-inflated so the person can roll into it' },
  { way: 'The jib used as a sling', when: 'The person is cold and too weak to climb at all, and you have a jib halyard and a winch' },
] as const
/** Which of the four ways back aboard fits? (undersail/aboard) */
export const reboardQ = (): Question => {
  const w = pick(WAYS)
  return { ...mc(`A person in the water is alongside and you have secured them to the boat. ${w.when}. Which of your slides’ four ways back aboard fits best?`, w.way, WAYS.filter(x => x !== w).map(x => x.way), 'Your course slides’ four ways: a boarding ladder, a line draped over the hull to stand on, a partially inflated dinghy, and the jib used as a sling. A rescue sling (such as a Lifesling) hauled up with a halyard works like the jib sling.'), key: 'reboard-way' }
}

/* ---------- static items by lesson ---------- */

export const THIN: Record<string, BankItem[]> = {
  crew: [
    ...lesson('statistic', [
      incidentFactorQ,
      mc('A skipper’s two beers at the dock are part of which incident factor?', 'Alcohol', ['Excessive speed', 'Lack of judgement only: drinking is not a separate factor', 'Lack of familiarity with the boat'], 'Alcohol is one of the four factors on your Section VI slides. It dulls judgement, balance and reactions, and impaired operation of a boat is a Criminal Code offence, as it is in a car.'),
      tf('Impaired operation of a boat is a Criminal Code offence, as it is in a car.', true, 'Section VI slide 8 names alcohol among the four factors, and the Criminal Code covers impaired operation of a boat as it does a car.'),
      mc('You are about to take a friend’s unfamiliar boat out. Which of the four incident factors does a pre-trip checkout help keep off the boat?', 'Lack of familiarity with the boat', ['Excessive speed', 'Alcohol', 'Lack of judgement'], 'A checkout and this course help you know the boat before you take it out: that is the “lack of familiarity” factor.'),
      mc('Why do the four incident factors matter to a skipper?', 'A knowledgeable skipper who keeps all four off the boat avoids most reported incidents', ['They are the only four causes of incidents', 'They only apply to powerboats', 'They are the four things the exam always asks'], 'Your Section VI slides say most reported boating incidents come down to these four, so a responsible, knowledgeable skipper keeps all four off the boat.'),
      mt('Match each incident factor to the example behind it.', [['Lack of judgement', 'Not wearing a PFD when conditions turn bad'], ['Alcohol', 'Dulled balance and reactions at the helm'], ['Excessive speed', 'Too fast for the conditions, traffic or visibility'], ['Lack of familiarity', 'Not knowing the boat or the trip’s demands']], 'The slides’ four factors and their typical examples.'),
      fill('Name the factor: going too fast for the conditions, the traffic or the visibility.', ['excessive speed', 'speed', 'speeding', 'too fast', 'going too fast'], 'Excessive speed: one of the four factors on your Section VI slides.', 'Type the factor'),
    ]),
  ],
  undersail: [
    ...lesson('prelims', [
      prelimNextQ,
      ord('Throwing a heaving line to a person in the water: put the steps in order.', ['Coil or flake the line so it runs free', 'Keep hold of the bitter end, or stand on it', 'Shout to get the person’s attention', 'Throw past them and upwind, so the line drifts down onto them', 'Pull them in steadily, hand over hand'], 'Afloat item 1b: ready the line and anchor the bitter end, get their attention, throw past them and upwind so it drifts onto them, then haul them in. The line must be ready and held before you throw.', [[0, 3], [1, 3], [2, 3], [3, 4]]),
      mc('You throw a heaving line to a person in the water. Where do you aim?', 'Past them and upwind, so the line drifts down onto them', ['Straight at them, as hard as you can', 'Downwind of them, so it floats away from the boat', 'At the boat’s stern, so it does not tangle'], 'Item 1b: throw past them and upwind (or up-current) so the line drifts onto them.'),
      mc('Why do you keep hold of the bitter end, or stand on it, when you throw a heaving line?', 'So you do not throw the whole line away', ['So the line sinks faster', 'So the person can pull the boat to them', 'So the line does not tangle in the sails'], 'Item 1b: keep hold of the bitter end or stand on it, or the whole line goes with the throw and you have nothing to pull them in with.'),
      mc('Why practise putting on a PFD in the water?', 'You may end up in the water without one on', ['It is quicker than putting it on dry', 'Transport Canada requires it in the test only', 'It keeps the straps from tangling on deck'], 'Item 1a (practised on land): you may end up in the water without a PFD on, so know how to put one on there.'),
      ord('Bending on the mainsail: put the steps in order.', ['Feed the foot into the boom and attach the tack and the clew', 'Slide the luff slides into the mast track', 'Fit the battens', 'Attach the halyard to the head', 'Check the sail for tears and missing slides'], 'Afloat item 4: foot into the boom with the tack and clew, luff slides into the track, battens in, halyard on the head, then check the sail.', [[0, 4], [1, 3], [2, 3], [3, 4]]),
      mc('You are bending on a hanked jib. What do you shackle to the stem fitting first?', 'The tack of the sail', ['The head of the sail', 'The clew of the sail', 'The jib sheet'], 'Hanked jib: shackle the tack to the stem fitting, clip the hanks onto the forestay from the bottom up, shackle the halyard to the head, then lead the sheets through the fairleads and tie them to the clew.'),
      mc('After bending on a sail, what should you look for?', 'Tears, and missing hanks or slides', ['Fresh paint on the boltrope', 'Whether the sail is the same colour as the other', 'Whether the sheets are the same length as the boat'], 'Item 4 check: look for tears and missing hanks or slides; flake and tie the sail on the boom, or furl a roller-furling headsail with a few turns of the sheet round it.'),
      mt('Match each preliminary to its afloat item.', [['Put on a PFD in the water; use a heaving line', 'Item 1'], ['Check the boat against the Transport Canada list and the Sail Canada checklist', 'Item 2'], ['Choose, attach, check and stow the sails', 'Item 4']], 'The preliminaries in the Sail Canada standard are afloat items 1, 2 and 4.'),
      mc('Which two lists is the boat checked against before leaving the dock?', 'Transport Canada’s requirements and the Sail Canada Cruising Boat Checklist', ['The Collision Regulations and Chart 1', 'The tide table and the forecast', 'The float plan and the radio log'], 'Afloat item 2: check the gear against Transport Canada’s requirements and the Sail Canada Cruising Boat Checklist, a fuller pre-departure list of the boat’s gear and systems.'),
    ]),
    ...lesson('aboard', [
      reboardQ,
      mc('A cold, exhausted person is alongside and cannot climb a ladder. Which way back aboard can the crew use?', 'A jib sling or a rescue sling hauled up with a halyard on a winch', ['Ask them to swim round to the stern', 'Tow them to shore and ask them to walk back', 'Wait for them to warm up before trying anything'], 'Course slides: the jib used as a sling. A rescue sling (such as a Lifesling) hauled up with a halyard on a winch works the same way.'),
      tf('A rescue sling hauled up with a halyard on a winch works the same way as the jib sling.', true, 'Both lift the person from the water with a halyard and winch, so a tired, cold person does not have to climb.'),
      mc('A boat has 0.7 m of freeboard. Does it need a reboarding device?', 'Yes: it is required once the freeboard is over 0.5 m', ['No: only boats over 9 m need one', 'No: a paddle is enough', 'Yes, but only at night'], 'A reboarding device is required when the freeboard (the height from the water to the deck you climb onto) is more than 0.5 m.'),
      ord('A person in the water has taken your heaving line. Put what you do next in order.', ['Pull them alongside', 'Secure them to the boat', 'Rig the way back aboard', 'Bring them aboard', 'Treat them for cold'], 'Pull them alongside and secure them before you rig the way back aboard; once aboard, treat them for cold: handle them gently, get them dry and insulated and watch for hypothermia.', [[0, 1], [1, 2], [2, 3], [3, 4]]),
      mc('Which is not one of your course slides’ four ways to get a person back aboard?', 'Lifting them over the rail by hand, with no gear', ['Boarding ladder', 'A line draped over the hull to stand on', 'The jib used as a sling'], 'The four: boarding ladder, a line draped over the hull to stand on, a partially inflated dinghy, and the jib used as a sling.'),
      mc('The person is aboard and shivering. What do you do first?', 'Handle them gently, get them dry and insulated, and watch for hypothermia', ['Let them walk around to warm up', 'Rub their arms and legs briskly', 'Give them a hot drink with alcohol'], 'Treat them for cold: handle gently, get them dry and insulated and watch for hypothermia. Rubbing the limbs and alcohol make it worse.'),
    ]),
  ],
  gear: [
    ...lesson('stowage', [
      maintenanceQ,
      mc('Why must some gear, like a speaker or a steel tool, be kept away from the compass?', 'It can pull the compass needle off, so the compass reads wrongly', ['It makes the compass heavier to read', 'It drains the compass light’s battery', 'It stops the compass card from turning freely at sea'], 'Iron, magnets and electrical equipment near the compass cause deviation, so the stowage plan keeps them clear of it.'),
      tf('On a heeling, pitching boat, loose gear becomes a projectile and a trip hazard.', true, 'This is why gear has an assigned place and is stowed securely.'),
      mc('A through-hull hose splits and water sprays in. Where are the soft wooden plugs?', 'Tied to each through-hull fitting', ['In the cockpit locker', 'In the grab bag', 'In the bilge'], 'They are kept tied to each through-hull fitting so they are right there, ready to be hammered into the failed fitting.'),
      ord('Put these checks in order from most often to least often.', ['Bilge, fuel and engine kill cord', 'Through-hulls, hoses and chafe on lines', 'Haul-out jobs and an inventory with expiry dates'], 'Before every sail, periodically, then each season.', undefined),
      list('Name three of the checks you make before every sail.', [['bilge', 'the bilge', 'check the bilge'], ['engine', 'fuel', 'engine fuel', 'kill cord', 'engine and kill cord', 'engine fuel and kill cord', 'the engine'], ['rigging pins', 'turnbuckles', 'rigging pins and turnbuckles', 'rigging'], ['safety gear', 'the safety gear']], 'Before every sail: the bilge, the engine (fuel, kill cord), rigging pins and turnbuckles, and the safety gear.', { noun: 'check', key: 'gear:before-sail', pick: 3 }),
    ]),
    ...lesson('recommended', [
      requiredOrRecommendedQ,
      mt('Match each recommended item to what it is for.', [['Softwood plugs', 'Hammered into a failed through-hull'], ['Headlamp', 'Night work, and it can flash SOS'], ['Deviation card', 'Corrects the compass for the boat’s own magnetism'], ['Emergency steering', 'Controls the boat when the steering has gone']], 'Sail Canada’s recommended list, beyond the Transport Canada minimum.'),
      mc('Why try the emergency steering at the dock before you need it?', 'The emergency tiller is often awkward to fit, and you do not want to find that out in a blow', ['It is required by Transport Canada', 'Practice makes the steering lighter', 'To check the dock lines'], 'Sail Canada: know where it is and how it fits, try it before you need it, and improve an awkward set-up.'),
      mc('Where does Sail Canada recommend mounting the radar reflector?', 'High in the rigging, in the catch-rain position', ['On the stern pulpit, close to the water', 'Flat on the cabin top', 'Inside the cockpit locker'], 'A radar reflector is required (with exceptions); the recommendation adds mounting it well: high in the rigging, in the catch-rain position.'),
    ]),
  ],
  sailing: [
    ...lesson('bythelee', [
      byTheLeeQ,
      mc('Why can the boom whip across when you sail by the lee?', 'The wind gets behind the mainsail and throws the boom to the other side', ['The vang is too loose', 'The sheet jams in the block', 'The boom is too heavy for the mast'], 'With the wind on the same side as the boom it can get behind the mainsail, giving an accidental (uncontrolled) gybe that can damage the boat or injure someone.'),
      ord('You find yourself sailing by the lee. Put the recovery in order.', ['Notice the wind on the boom side', 'Move the tiller quickly towards the boom', 'The bow turns away from the boom side', 'The wind returns to the side opposite the boom'], 'The fix: tiller towards the boom, so the bow turns away from the boom side and the wind comes back to the opposite side before the main can gybe.', [[0, 1], [1, 2], [2, 3]]),
      mc('Who is most often caught out by sailing by the lee?', 'New sailors and racers, though experienced sailors can be too if they stop paying attention', ['Only sailors on powerboats', 'Only sailors in light wind', 'Nobody: it is rare at sea'], 'It usually happens through inattention or waves pushing the stern round.'),
    ]),
  ],
  weather: [
    ...lesson('sources', [
      forecastPlanQ,
      tf('A weather fax is a good source for a small-boat go or no-go decision.', false, 'A weather fax is a ship’s service, and a newspaper is too old for a go/no-go decision. Use weather.gc.ca, WeatherCAN, or the Coast Guard broadcast.'),
      mc('Which is a current Environment Canada source for marine forecasts?', 'The WeatherCAN app', ['The 162 MHz Weatheradio broadcast', 'Hello Weather by phone', 'A printed newspaper forecast'], 'Weatheradio and the Hello Weather phone line were discontinued in 2026; weather.gc.ca, WeatherCAN and the Coast Guard’s Continuous Marine Broadcast remain.'),
      mc('Why does the standard ask you to think about the next six hours of the forecast?', 'What will change over the trip decides whether the plan is safe for this boat and crew', ['Forecasts are only accurate for six hours', 'Warnings expire after six hours', 'The tide table only covers six hours'], 'Before you go: is it safe for this boat and this crew? What will change over the next six hours, and what does that mean for the plan?'),
    ]),
    ...lesson('reading', [
      forecastTimeQ,
      tf('A wind range such as “15 to 20 knots” means you should expect the top of it, and gusts above.', true, 'In a marine forecast a range means expect the top of it, and gusts above that.'),
      mc('A forecast says the wind will be “backing”. What is it doing?', 'Shifting anticlockwise, for example south to east, often a sign of worsening weather', ['Shifting clockwise, for example south to west', 'Dropping in speed', 'Staying steady but gusty'], 'Veering is clockwise; backing is anticlockwise and is often a sign of worsening weather.'),
      mc('A strong wind warning is at the top of the forecast and the morning wind is light. What does the warning cover?', 'The whole forecast period, even the light morning', ['Only the time it names', 'Only the afternoon', 'Only the lake’s far shore'], 'Any warning in effect is listed first and covers the whole forecast period, even if the morning is light.'),
    ]),
  ],
  buoys: [
    ...lesson('cardinal', [
      cardinalQ,
      ord('Put the cardinal marks in order by the number of flashes in their light, from the continuous light to the most flashes.', ['North (continuous flashes)', 'East (3 flashes)', 'South (6 flashes and a long flash)', 'West (9 flashes)'], 'The lights follow a clock face: continuous at north, 3 flashes east, 6 south, 9 west.'),
      mt('Match each cardinal buoy to its colour bands.', [['North', 'Black over yellow'], ['South', 'Yellow over black'], ['East', 'Black, yellow, black'], ['West', 'Yellow, black, yellow']], 'The topmark cones point to where the black bands are: both up is black on top (north), both down is black on the bottom (south), apart is black top and bottom (east), together is black in the middle (west).'),
      tf('The two cones of a cardinal topmark point towards the black bands.', true, 'Both up: black on top, north. Both down: black on the bottom, south. Apart: black top and bottom, east. Together: black in the middle, west.'),
    ]),
  ],
  radio: [
    ...lesson('mayday', [
      radioCallQ,
      maydayNextQ,
      mc('You have a DSC radio and your boat is sinking. What do you do first?', 'Lift the cover and hold the red DISTRESS button, then make the voice Mayday on channel 16', ['Call Pan-Pan on channel 9', 'Wait for the Coast Guard to call you', 'Send a Sécurité call on channel 70'], 'With DSC: hold the red DISTRESS button (about 5 seconds) to send a digital alert on channel 70, then make the voice Mayday on channel 16.'),
      mc('Your DSC radio is not connected to a GPS. What does the digital alert lack?', 'Your position, so say it clearly by voice', ['The boat’s name', 'The channel number', 'Nothing: the alert always carries your position'], 'Without a GPS connection the alert cannot include your position, so give it clearly on the voice Mayday.'),
    ]),
  ],
  parts: [
    ...lesson('headsailgear', [
      headsailPathQ,
      mt('Match each part of the jib sheet’s path to its job.', [['Fairlead', 'Leads the sheet at the right angle without chafe'], ['Winch', 'Gives you the power to haul the sheet in'], ['Cleat', 'Holds the sheet once it is trimmed'], ['Shackle', 'Joins the sheet to the clew']], 'The jib sheet’s path: shackle at the clew, jib sheet, fairlead, winch, cleat.'),
      mc('A squall is coming and you want less headsail without going to the foredeck. Which headsail lets you do that?', 'A roller-furling headsail, partly furled from the cockpit', ['A hanked-on headsail', 'A storm jib hanked on the forestay', 'A spinnaker'], 'A roller-furling headsail rolls up round the forestay from the cockpit with the furling line; partly furled, it is a reefed headsail.'),
      fill('Name the fitting, often on a sliding car on a track, that leads the jib sheet at the right angle without chafe.', ['fairlead', 'fair lead', 'lead', 'jib lead', 'block'], 'The fairlead: a block or eye that leads the sheet at the right angle without chafe.', 'Type the fitting'),
    ]),
  ],
  distress: [
    ...lesson('rules', [
      safetyRuleQ,
      mc('Why do the rules for keeping safe say to stay with the boat?', 'People drown trying to swim ashore, while those who stay with the boat are rescued', ['The boat will always float', 'Swimming ashore is illegal', 'Rescuers only look for the boat'], 'Every year people drown trying to swim ashore; a boat is also much easier for rescuers to see than heads in the water.'),
      mt('Match each situation to the rule for keeping safe.', [['Your guest’s lifejacket is stowed below', 'Wear your PFD'], ['The sky darkens an hour after you left', 'Watch the weather'], ['The cooler and crew pile up on one side', 'Balance the load'], ['A foot goes out to fend off the dock', 'Never fend off with arms or legs']], 'Four of the eight rules for keeping safe on your Section III slides.'),
    ]),
  ],
  knots: [
    ...lesson('lines', [
      winchFaultQ,
      ord('Putting a line on a winch: put the steps in order.', ['Wrap the line clockwise, three or four turns, from the bottom up', 'Keep tension on the tail', 'Fit the handle after the line is loaded', 'Take the handle out when you are done'], 'Winch safety: wrap clockwise from the bottom up, keep tension on the tail to avoid an override, fit the handle after the line is loaded and take it out when you are done so it cannot spin or fly off.', [[0, 1], [1, 2], [2, 3]]),
      mc('Why do you wrap a line clockwise on a winch?', 'Almost all winches turn clockwise', ['Clockwise wraps are faster to take off', 'It stops the sheet chafing', 'It is a Transport Canada rule'], 'Wrap in the direction the winch turns, which for almost all winches is clockwise.'),
      mc('Why keep tension on the tail of a line on a winch?', 'To avoid an override, a turn trapped under another', ['To keep the winch handle in place', 'To stop the line being too loose in the fairlead', 'To make the sheet easier to cleat'], 'Keep tension on the tail; to clear an override, take the load off with another line (a rolling hitch to a second winch).'),
      mc('Why do you fit the winch handle after the line is loaded and remove it when done?', 'So it cannot spin or fly off', ['So the winch stays cool', 'To stop the line slipping', 'So crew cannot cleat the sheet'], 'A handle left in a winch can spin or fly off and hurt someone.'),
      mc('A line is already made fast to a cleat and you want to stow its tail. Which securing method do you use?', 'Pull-through', ['Sea-coil', 'Temporary coil', 'Figure-eight coil'], 'Pull-through is for a line already made fast to a cleat: reach through the coil, pull a loop of the cleated part back through, twist it and hang it over the cleat.'),
      tf('A sea-coil is secured by wrapping the tail round the top of the coil and pushing a loop through.', true, 'Sea-coil: the tail is wrapped several times round the top of the coil, then a loop is pushed through the coil and back over its top, so it cannot shake loose at sea.'),
    ]),
  ],
  regs: [
    ...lesson('licensing', [
      num('What service fee do you pay for a new, renewed or transferred pleasure craft licence, in dollars (before yearly inflation adjustments)?', 24, '$', 'A $24 service fee, adjusted yearly for inflation; licences are valid for 5 years since 31 December 2025.', 0),
      tf('From 31 December 2027, a 7 m sailboat with no engine will need a pleasure craft licence.', true, 'From 31 December 2027, sailboats (wind-powered pleasure craft) over 6 m need a licence whatever their engine power (SOR/2025-272).'),
      mc('A 16-ton cruiser is in the Canadian Register of Vessels. Does it need a pleasure craft licence?', 'No: it follows the registry’s own marking rules', ['Yes: every boat needs one', 'Yes, but only on the Great Lakes', 'No, but it must carry a licence number anyway'], 'A boat registered in the Canadian Register of Vessels does not need a licence; it follows the registry’s own marking rules instead.'),
      multi('Which are correct about displaying a pleasure craft licence number? (Select all that apply.)', ['On both sides of the bow', 'Above the waterline', 'In block characters at least 7.5 cm high', 'In a colour that contrasts with the hull'], ['On the transom only', 'In cursive script, 5 cm high', 'In any colour that matches the hull'], 'The licence number goes on both sides of the bow, as far forward as practical and above the waterline, in block characters at least 7.5 cm (3 in) high that contrast with the hull.'),
      mc('You paint the hull a dark blue. What colour should the licence number be?', 'A colour that contrasts with the hull, such as white', ['Dark blue, to match', 'Any colour but white', 'Black'], 'The number must contrast with the hull so it can be read easily.'),
    ]),
  ],
}

