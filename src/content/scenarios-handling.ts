import type { BankItem, Question } from '../quiz/types'
import { mc, multi } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import { KNOTS, knot } from './knots'
import { lesson, mt, ord } from './extraHelpers'

/**
 * Scenario ("you are… what do you do?") and why items for the five handling sections (#340): parts, sailing,
 * undersail, knots and crew. Every fact comes from that lesson's text and the course materials; each explanation
 * gives the reason and says where it is from.
 */

/* ---------- generators ---------- */

const HEADSAIL_SCENES: { prompt: string; key: string; wrong: string[]; why: string }[] = [
  {
    prompt: 'The forecast is for very light air and you want all the drive you can get. Which headsail do you set?',
    key: 'A #1 genoa',
    wrong: ['A working jib', 'A storm jib', 'No headsail at all'],
    why: 'The #1 genoa (about 155% of the foretriangle) is the biggest headsail, so it gives the most drive in light air.',
  },
  {
    prompt: 'The wind has risen and your genoa is overpowering the boat, but it is not yet heavy weather. Which headsail do you change to?',
    key: 'A working jib',
    wrong: ['A #1 genoa', 'A storm jib', 'A spinnaker, to keep the speed up'],
    why: 'The #3 working jib (85% of the foretriangle or less) is the sail for heavier wind, when a genoa would overpower the boat.',
  },
  {
    prompt: 'Heavy weather has arrived and even the working jib is too much. Which headsail do you set?',
    key: 'A storm jib',
    wrong: ['A #1 genoa', 'A #2 genoa', 'A working jib'],
    why: 'The #4 storm jib is small and very strong: it is the headsail for strong wind and heavy weather.',
  },
]

/** Which headsail for these conditions? (Course slides, Section I Part C, slides 8–9.) */
export const headsailSceneQ = (): Question => {
  const s = pick(HEADSAIL_SCENES)
  return { ...mc(s.prompt, s.key, s.wrong, `${s.why} (Course slides, Section I Part C, slides 8–9)`), key: `scenario-handling:headsail:${s.key}` }
}

/** Leeway: the track is downwind of the heading. (Course quiz, Section I Part D.) */
export const leewayTrackQ = (): Question => {
  const head = pick(['north', 'south'] as const)
  const from = pick(['west', 'east'] as const)
  const lee = from === 'west' ? 'east' : 'west'
  return {
    ...mc(
      `You steer due ${head} in a ${from}erly wind. With leeway, which describes the track you actually make over the water?`,
      `A little to the ${lee} of ${head}`,
      [`A little to the ${from} of ${head}`, `Exactly ${head}: leeway only changes the speed`, `Due ${from}`],
      `A ${from}erly wind blows from the ${from} towards the ${lee}. It pushes the boat sideways to leeward, away from the wind, so the track is a little to the ${lee} of the heading. The sideways slip is leeway (Course quiz, Section I Part D).`,
    ),
    key: `scenario-handling:leeway:${head}:${from}`,
  }
}

/** Tack or gybe? (Course slides, Section I Part F.) */
export const tackOrGybeQ = (): Question => {
  const tack = pick([true, false])
  const start = tack ? 'close-hauled' : pick(['on a broad reach', 'on a run'])
  return {
    ...mc(
      `You are sailing ${start} and want the wind on the other side. Which manoeuvre does the course normally use?`,
      tack ? 'A tack, bow through the wind' : 'A gybe, stern through the wind',
      tack ? ['A gybe, stern through the wind', 'Heaving to, with the jib sheet left cleated', 'Sailing by the lee, with the boom out'] : ['A tack, bow through the wind', 'Heaving to, with the jib sheet left cleated', 'Heading up into irons to stop first'],
      tack
        ? 'You normally tack from close-hauled to close-hauled: the bow turns through the wind and the wind ends up on the other side (Course slides, Section I Part F).'
        : 'A gybe starts on a broad reach or a run: you bear away gently until the stern passes through the wind and the boom and jib cross to the other side (Course slides, Section I Part F).',
    ),
    key: `scenario-handling:tack-or-gybe:${tack}`,
  }
}

const KNOT_JOBS: Record<string, string[]> = {
  'figure-eight': [
    'The tail of your halyard keeps slipping out through the rope clutch. Which knot do you tie in its end to stop that?',
    'The end of a jib sheet keeps running out through the fairlead. Which knot in the end stops it?',
  ],
  reef: ['You have lowered the mainsail and want to tie the two ends of a sail tie round it. Which knot joins the ends of the same line?'],
  'sheet-bend': [
    'Your dock line is too short and the only spare line is a good deal thinner. Which knot joins the two?',
    'You must join two lines of different thickness. Which bend do you use?',
  ],
  bowline: [
    'You are tying a jib sheet to the clew of the sail. You want a loop that will not slip and will still come undone after a gust loads it. Which knot?',
    'You need a loop in the end of a line that will not slip or jam, and that unties easily after a heavy load. Which knot?',
  ],
  clove: ['You are docked and want to hold the tiller centred in the cockpit. Which hitch do you use?'],
  rolling: ['A loaded sheet has an override on the winch. Which hitch lets you take the load off it with a second line to another winch?'],
}

/** Which knot for the job? Option names always include a longer one than the key, so the key is never the longest option. */
export const knotJobQ = (): Question => {
  const id = pick(Object.keys(KNOT_JOBS)) as keyof typeof KNOT_JOBS
  const k = knot(id as never)
  const pool = KNOTS.filter(x => x.id !== id && x.id !== 'cleat' && !(id === 'clove' && x.id === 'rt2hh'))
  let wrong = sample(pool, 3).map(x => x.name)
  if (!wrong.some(w => w.length > k.name.length)) wrong = [pool.reduce((a, b) => (b.name.length > a.name.length ? b : a)).name, ...wrong.slice(1)]
  const lower = k.use.charAt(0).toLowerCase() + k.use.slice(1)
  return { ...mc(pick(KNOT_JOBS[id]), k.name, wrong, `${k.name}: ${lower} (Course slides, Section VII Part D, slides 5–6)`), key: `scenario-handling:knot-job:${id}` }
}

/* ---------- items ---------- */

export const SCENARIOS_HANDLING: Record<string, BankItem[]> = {
  parts: [
    ...lesson('explore', [
      mc(
        'The rudder has come unhooked from the back of the boat. Which two fittings hang it there, and so should be checked?',
        'The pintles and gudgeons',
        ['The shrouds and chainplates', 'The gooseneck and the boom vang', 'The cleats and the fairleads'],
        'A transom-hung rudder hangs on pintles (the pins) that drop into gudgeons (the sockets). Shrouds and chainplates, the gooseneck and vang belong to the rig, and cleats and fairleads to the deck (Handout, exam figure).',
      ),
      mc(
        'You are steering with a tiller and want the bow to turn to starboard. Which way do you move the tiller?',
        'Towards port: the rudder swings the other way',
        ['Towards starboard, the same way as the turn you want', 'Straight up, to lift the rudder out of the water', 'Straight forward, towards the mast and the cabin'],
        'Tiller and rudder are one lever pivoting at the transom, so pushing the tiller one way swings the rudder blade the other way. The rudder then pushes the stern to port and the bow turns to starboard (Course slides, Section I Part B).',
      ),
      mc(
        'You are asked to stow the spare dock lines in the lazarette. Where do you put them?',
        'In the locker under the cockpit seats',
        ['In the anchor locker, right up by the bow roller', 'In the space behind the sails on the boom', 'In the bilge, under the cabin sole'],
        'The lazarette is the storage locker under the cockpit seats, whose lids double as seating. The anchor locker is at the bow (Course slides, Section I Part B).',
      ),
      mc(
        'Heavy rain and spray fill the cockpit, but it empties itself within moments. Why?',
        'The sole is above the waterline and the drains run water overboard',
        ['A bilge pump under the sole starts by itself and pumps it out', 'The cockpit seats float and lift the water out over the transom', 'The water drains into the lazarette, which is sealed off from the hull'],
        'A self-bailing cockpit has its floor (the sole) above the waterline and cockpit drains that let water run out overboard on its own (Course slides, Section I Part B).',
      ),
      ord(
        'You walk along the centreline of a cruising boat from the bow to the stern. Put the areas in the order you pass through them.',
        ['Foredeck', 'Cabin', 'Cockpit', 'Transom'],
        'From the bow: the foredeck, then the cabin (with its hatch), then the cockpit, and last the transom, the flat back of the boat (Course slides, Section I Part B).',
      ),
      mc(
        'You are working on the foredeck and want a rail to hold on to at the very front of the boat. Which one is it?',
        'The pulpit',
        ['The pushpit', 'The toe rail', 'The lazarette'],
        'The pulpit is the stainless-steel guard rail around the bow, where the lifelines start. The pushpit is the matching rail at the stern (Course slides, Section I Part B).',
      ),
      mc(
        'You are stepping along the sidedeck while the boat is heeled. What gives your feet a stop at the edge?',
        'The toe rail',
        ['The pushpit', 'The bow roller', 'The cockpit drains'],
        'The toe rail is the low rail where the hull meets the deck. It gives your feet a stop on a heeling deck (Course slides, Section I Part B).',
      ),
    ]),
    ...lesson('sailtypes', [
      headsailSceneQ,
      mc(
        'At the dock you see a headsail whose clew reaches back past the mast. What kind of sail is it?',
        'A genoa',
        ['A working jib', 'A storm jib', 'A spinnaker'],
        'A genoa is a big jib too large for the foretriangle, so it overlaps the mainsail: its clew reaches back past the mast. A working jib fits inside the foretriangle (Course slides, Section I Part C, slides 7–9).',
      ),
      mc(
        'Why does the course call the working jib the sail for heavier winds?',
        'It is smaller, so it overpowers the boat less',
        ['It is bigger than a genoa, so it catches more of the wind', 'Its overlap shelters the mainsail from the gusts', 'It is hanked on, so it cannot be furled in a squall'],
        'A working jib is about 85% of the foretriangle or less. Its smaller area means less force on the rig and less heeling when the wind builds (Course slides, Section I Part C, slides 8–9).',
      ),
      mc(
        'A boat’s forestay meets the mast about 7/8 of the way up, not at the masthead. What rig is it?',
        'A fractional rig',
        ['A masthead rig', 'A spinnaker rig', 'A roller-furling rig'],
        'On a masthead rig the forestay runs to the top of the mast. On a fractional rig it meets the mast at a fraction of its height, giving a smaller foretriangle and a bigger mainsail (Course slides, Section I Part C, slide 10).',
      ),
      ord(
        'Put the headsails in order, from the one you would set in the lightest air to the one for heavy weather.',
        ['#1 genoa', '#2 genoa', '#3 working jib', '#4 storm jib'],
        'The wardrobe runs from the biggest sail down: #1 genoa (about 155%) for light air, #2 genoa (125–140%) for light to moderate wind, the #3 working jib (85% or less) for heavier wind, and the #4 storm jib for heavy weather (Course slides, Section I Part C, slides 8–9).',
      ),
    ]),
    ...lesson('headsailgear', [
      mc(
        'Why do some sailors still choose a hanked-on headsail over roller furling?',
        'It usually sets a better airfoil shape',
        ['It can be partly furled from the cockpit to reduce sail', 'It never needs anyone to go forward to the foredeck', 'It is safer to handle in a rising wind'],
        'A hanked sail usually sets a better airfoil shape. Roller furling is easier and safer to handle, and can be partly furled to reduce sail, which suits cruising (Course slides, Section I Part C, slide 12).',
      ),
      mc(
        'The wind is rising and you must change a hanked-on headsail. Where will you be working?',
        'On the foredeck, by hand',
        ['In the cockpit, pulling a furling line', 'Up the mast, at the swivel', 'In the cabin, at the drum'],
        'A hanked-on sail is clipped to the forestay with hanks and hoisted and lowered by hand, usually on the foredeck. A furling sail is rolled up from the cockpit with its furling line (Course slides, Section I Part C, slide 12).',
      ),
    ]),
    ...lesson('sails', [
      mc(
        'You want to flatten the foot of the mainsail. Which line do you tighten?',
        'The outhaul',
        ['The topping lift', 'The reef points', 'The forestay'],
        'The outhaul pulls the clew of the mainsail out along the boom, and tightening it flattens the foot (Course slides, Section I Part C).',
      ),
      mc(
        'Why do you haul the reef cringles down as tight as you can, but tie the reef points only loosely?',
        'The cringles carry the load; the points just cradle loose cloth',
        ['The points are made of thicker rope, so they never need any tension', 'The cringles are small and tighten themselves as the load comes on', 'Tight reef points hold the sail flatter and stop it flogging in gusts'],
        'Once reefed, the new tack and clew (the reef cringles) take the strain of the sail. Reef points pulled tight take a load they are not made for and can tear the sail (Course slides, Section I Part C, slide 17).',
      ),
      mc(
        'A crew member points at the row of short ties across a mainsail. What are they for?',
        'Bundling the loose cloth after a reef',
        ['Holding the battens in their pockets', 'Attaching the luff to the mast track', 'Pulling the clew out to the end of the boom'],
        'Reef points are short ties across the sail that bundle up the loose cloth after reefing; tie them loosely, just cradling the bundle (Course slides, Section I Part C, slides 15–17).',
      ),
    ]),
    ...lesson('rigging', [
      mc(
        'Why do the upper shrouds lead over the tips of the spreaders?',
        'The spreaders hold them out, so they support the mast sideways',
        ['The spreaders keep the boom from touching the shrouds when it swings out', 'The spreaders stop the forestay from slackening as the mast bends', 'The spreaders take the strain off the backstay in strong winds'],
        'Shrouds give sideways support to the mast. The spreader is the strut that holds each shroud out from the mast, which gives them a wider, stronger angle (Course slides, Section I Part B).',
      ),
      mt(
        'Match each line to the job you would use it for.',
        [['Halyard', 'Hoist a sail'], ['Sheet', 'Trim a sail in or out'], ['Boom vang', 'Pull the boom down'], ['Topping lift', 'Hold the boom up when the main is lowered']],
        'Halyards raise sails and sheets trim them. Two control lines work on the boom: the vang pulls it down, and the topping lift holds it up when the main is down (Course slides, Section I Part B).',
      ),
      multi(
        'Before sailing you check the standing rigging. Which of these do you inspect? (Select all that apply.)',
        ['The forestay', 'The backstay', 'The shrouds'],
        ['The halyards', 'The jib sheets', 'The mainsheet'],
        'Standing rigging is the fixed wire that holds up the mast and the foresail: the forestay, the backstay and the shrouds. Halyards and sheets are running rigging, the lines you pull on (Course slides, Section I Part B).',
      ),
    ]),
  ],

  sailing: [
    ...lesson('directions', [
      mc(
        'You are in the cockpit and see another boat in the water, off at right angles to your side. Where is it?',
        'Abeam',
        ['Ahead', 'Astern', 'Amidships'],
        'Abeam means out to the side in the water, at right angles to the boat. Ahead and astern are in front and behind in the water; amidships is a place on board (Course quiz, Section I Part A).',
      ),
      mc(
        'At night you see another boat’s red sidelight and no green one. Which side of that boat are you looking at?',
        'Its port side',
        ['Its starboard side', 'Its stern', 'Its bow'],
        'The port sidelight is red and the starboard sidelight is green, so a red light alone means you see the boat’s port side (Course quiz, Section I Part A).',
      ),
    ]),
    ...lesson('wind', [
      leewayTrackQ,
      mc(
        'You are motoring slowly in a strong beam wind. Compared with going fast, how much will you slide sideways?',
        'More: the slower you go, the more leeway',
        ['Less: the slower you go, the less leeway', 'The same: leeway depends only on the wind', 'None, because you are under power'],
        'The wind pushes sideways on the hull and sails, and the slower a boat moves through the water, the more leeway it makes (Course quiz, Section I Part D).',
      ),
      mc(
        'You are anchored just downwind of an island and the big waves are blocked by the land. Where are you?',
        'In the lee of the shore, sheltered from waves',
        ['On a lee shore, in danger from the breaking waves', 'In irons, stuck in the no-sail zone', 'Sailing by the lee, with the wind on the boom side'],
        'The land is upwind of you, so it shelters you: you are in the lee of the shore. A lee shore is the opposite: it is downwind of you, and leeway and breaking waves carry you onto it (Course quiz, Section I Part D).',
      ),
    ]),
    ...lesson('circle', [
      mc(
        'The boat stops, the sails flap and the bow points straight at the wind. What got you there?',
        'You headed up into the no-go zone',
        ['You bore away so far that you were sailing by the lee', 'The sheets were left too far out on a beam reach', 'You gybed and the boom crossed to the other side'],
        'Heading up past close-hauled takes the boat into the no-go zone, about 45° either side of the wind. The sails stop driving and the boat is in irons (Course quiz, Section I Part E).',
      ),
      mc(
        'Why are the sails sheeted in near the centreline when you are close-hauled?',
        'The wind is nearly ahead, so the sails must be close in to draw',
        ['It spills wind on purpose, which slows the boat down to a safe speed in a blow', 'The boom would hit the shrouds if it were let out any further than that', 'It keeps the wind on the same side as the boom at all times'],
        'Close-hauled the boat sails as near the wind as it can, about 40–45° off it. With the wind that far forward the sails must be pulled in near the centreline to keep driving the boat (Course quiz, Section I Part E).',
      ),
      mc(
        'You are running with the main out to port and want the jib to catch more wind too. Where do you set it?',
        'Out on the starboard side, opposite the main',
        ['Out on the port side, on the same side as the main', 'Sheeted in tight on the centreline of the boat', 'Backed against the shrouds on the port side'],
        'On a run the jib can be set out on the opposite side from the mainsail to catch more wind. That is wing on wing (also goosewinged) (Course quiz, Section I Part E).',
      ),
    ]),
    ...lesson('tacking', [
      mc(
        'The boat has just come through the wind in a tack and the new jib sheet is hardened. What does the helm call next?',
        '“Trim for close-hauled”',
        ['“Ready about, helm’s a-lee”', '“Gybe-ho”', '“Trim for broad reach”'],
        'After a tack the helm calls “Trim for …” with the new point of sail. A tack ends close-hauled, so the call is “Trim for close-hauled”, and the crew trim until the telltales fly (Course slides, Section I Part F, slide 9).',
      ),
      mc(
        'Why does the helm pick a target on the windward beam before a tack?',
        'So the helm knows where to stop the turn',
        ['So the crew know which winch to use', 'So the boom can be centred in time', 'So the boat can pass through irons more quickly'],
        'The helm picks a target about 90–100° off, on the windward beam, at the “Prepare to tack” call. When the bow reaches it the turn is stopped on a close-hauled course (Course slides, Section I Part F, slides 7–9).',
      ),
    ]),
    ...lesson('gybing', [tackOrGybeQ]),
    ...lesson('bythelee', [
      mc(
        'Why does moving the tiller towards the boom stop you sailing by the lee?',
        'The bow turns away from the boom side and the wind is back opposite it',
        ['It slows the boat right down, so the boom has no time to swing across the cockpit', 'It pulls the mainsail in towards the centreline and keeps it clear of the shrouds', 'It turns the stern towards the boom side, so the wind stays on that side as before'],
        'Tiller towards the boom turns the bow away from the boom side and swings the stern back under the wind. The wind is then on the side opposite the boom again, before the main can gybe (Course quiz, Section I Part F).',
      ),
    ]),
  ],

  undersail: [
    ...lesson('prelims', [
      mc(
        'You have furled a roller-furling jib at the end of the sail. What do you do to keep it from unrolling in the wind?',
        'Wrap a few turns of the sheet round it',
        ['Pull the halyard tight and leave the sheet slack', 'Nothing: a furled sail cannot unroll', 'Tie it to the pulpit with a clove hitch'],
        'Check and stow: furl a roller-furling headsail with a few turns of the sheet round it so it stays rolled (Standard, afloat item 4).',
      ),
    ]),
    ...lesson('sails', [
      mc(
        'During a crew-overboard drill you lose sight of the person and the marker for a minute, then find them again. Does the drill count as done correctly?',
        'No: it must be done without losing sight of them',
        ['Yes, because finding them again is all the standard asks for', 'Yes, because waves make it normal to lose sight of someone for a while', 'Yes, if the spotter and the helm change places for that minute'],
        'Both crew-overboard drills must be done without losing sight of the victim or the marker. Losing sight of the person is the biggest danger in a real recovery (Standard, afloat item 18; Course slides, Section VIII, slide 7).',
      ),
      ord(
        'You are about to hoist the sails. Put the steps in order.',
        ['Point the boat head to wind', 'Hoist the mainsail', 'Hoist the headsail'],
        'Head to wind so the sails go up without filling, the mainsail first and then the headsail (Standard, afloat item 14).',
      ),
      ord(
        'You are finishing the sail under power. Put the steps for lowering the sails in order.',
        ['Head to wind under power', 'Lower or furl the headsail', 'Lower the mainsail', 'Flake the main on the boom and tie it with sail ties'],
        'Head to wind first, then the headsail, then the main, and flake it on the boom and tie it with sail ties (Standard, afloat item 20).',
        [[0, 1], [0, 2], [1, 2], [2, 3]],
      ),
      mc(
        'Why do you point the boat head to wind before hoisting the sails?',
        'The sails go up without filling, so they do not fight you',
        ['The sails fill at once and the boat sails away from the dock', 'The halyard needs the wind behind it to run freely', 'The battens must lie across the wind to slide up'],
        'Head to wind the sails can go up without filling, and the battens will not catch on the shrouds (Standard, afloat item 14).',
      ),
      mc(
        'Why do you head to wind before lowering or furling the sails?',
        'They stop filling, so they come down easily',
        ['The sails fill more, which makes them easier to flake', 'The boom swings across and clears the cockpit', 'The halyards run best with the wind behind them'],
        'Head to wind the sails spill their wind, so they come down or furl easily; under power, at anchor or on a mooring (Standard, afloat item 20).',
      ),
      mc(
        'You have hoisted the main and see horizontal creases running out from the luff. What do you do?',
        'Tension the halyard or cunningham until the creases go',
        ['Ease the halyard right off until the creases pull out of the luff', 'Tighten the outhaul hard to flatten the foot and pull them out', 'Leave them alone: creases along the luff are quite normal'],
        'Horizontal wrinkles along the luff show it is too slack. Tension the halyard (and cunningham) until they just disappear, and no further (Standard, afloat item 14).',
      ),
    ]),
    ...lesson('cob', [
      mc(
        'You are the first to see a crew member fall overboard and you have shouted. What is your job from then on?',
        'Keep pointing at them, never losing sight',
        ['Take the helm and sail the boat back to them', 'Trim the sails for the return', 'Rig the boarding ladder'],
        'The person who shouts becomes the spotter (the standard says lookout). They keep eyes on, and an arm pointed at, the person and tell the helm where they are, until they are back at the boat (Course slides, Section VIII, slide 6).',
      ),
      mc(
        'Why do you throw buoyancy and a marker as soon as someone goes overboard?',
        'It supports them and marks the spot if you lose sight of them',
        ['It lets you stop the boat without having to sail all the way back to them', 'It slows the boat by dragging in the water behind it', 'It tells other boats nearby to launch a rescue boat at once'],
        'Standard, afloat item 18: sound the alarm, then deploy a marker and buoyant objects. Losing sight of the person is the biggest danger, and the marker still shows the spot (Standard, afloat item 18).',
      ),
      mc(
        'You have practised crew overboard on your own boat. Today you are on a boat you have never sailed. What do you do?',
        'Practise the drill on it to learn how it handles',
        ['Nothing, since the drill is the same on every boat', 'Leave the practice for a real emergency', 'Use the engine and skip the sails'],
        'Practise on any new or unfamiliar boat, to learn how she handles before anyone goes over. It happens to experienced sailors too (Course slides, Section VIII, slide 4).',
      ),
      mc(
        'The only experienced sailor aboard is the one who has fallen over, and the two crew left are new. Which of the three factors that decide the method does this change?',
        'The competence of the crew left aboard',
        ['The boat’s manoeuvrability when under power', 'The speed of the current at the time', 'The depth of the water where you are'],
        'Your slides give three factors: the competence of the crew left aboard, the circumstances, and how manoeuvrable the boat is. Two new crew changes the first one (Course slides, Section VIII, slide 4).',
      ),
    ]),
  ],

  knots: [
    ...lesson('knots', [
      knotJobQ,
      mc(
        'Why is a bowline the usual knot for tying the jib sheets to the clew?',
        'It will not slip, yet it unties easily after a load',
        ['It is the quickest knot to tie, and it never needs checking', 'It lets the sheet run freely through the clew ring', 'It can only be tied while the line is under load'],
        'A bowline makes a loop that will not slip or jam, yet comes undone easily after the sheet has been loaded (Course slides, Section VII Part D, slide 5).',
      ),
      mc(
        'You tie a reef knot and find that each end lies across its own standing part, not beside it. What have you tied?',
        'A granny knot',
        ['A double sheet bend', 'A bowline, tied backwards', 'A properly set reef knot'],
        'In a reef knot each end lies beside its own standing part. If they do not, it is a granny (Course slides, Section VII Part D, slide 6).',
      ),
      {
        ...ord(
          'Put the steps for tying a round turn and two half hitches in order.',
          knot('rt2hh').steps!.map(x => x.replace(/\.$/, '')),
          'Round the post once, round again for the round turn that takes the load, then two half hitches on the standing part, snugged up to the post (Course slides, Section VII Part D, slide 5).',
        ),
        key: 'scenario-handling:order-rt2hh',
      },
      mc(
        'Why do you take a full turn round the base of the cleat before the figure eights?',
        'It takes the load, so you can ease the line under strain',
        ['It stops the line from rubbing against either horn of the cleat', 'It lets the locking hitch be left off when the line is quiet', 'It keeps the tail short enough to stow neatly afterwards'],
        'The full turn round the base takes the load, so you can ease the line under strain; the figure eights hold it, and the locking hitch finishes it (Standard, afloat item 23g).',
      ),
    ]),
    ...lesson('lines', [
      mc(
        'You have left the dock and fenders are still dangling from the lifelines. What do you do?',
        'Bring them aboard and stow them',
        ['Leave them hanging in case you need them soon', 'Tie them higher so they clear the water', 'Move them to the stern to balance the boat'],
        'Stow lines coiled and out of the way, and bring the fenders aboard once you leave the dock. Dangling fenders look sloppy and fall off (Course slides, Section VII).',
      ),
    ]),
    ...lesson('docking', [
      mc(
        'You are putting fenders out before coming alongside. Where do they go?',
        'At the widest part of the hull',
        ['At the bow only, where the boat meets the dock first', 'On the stern, as it is the last part to touch', 'Hung high on the shrouds, clear of the hull'],
        'Put fenders out at the widest part of the hull, where it would touch the dock (Handout, dock diagram).',
      ),
      mc(
        'Why do spring lines lead at an angle and cross near the middle of the boat?',
        'An angled line resists fore-and-aft movement',
        ['They hold the bow and stern in against the dock, side to side', 'They cushion the hull from the dock when the wind pushes it', 'They keep the sails from filling while the boat is at the dock'],
        'A line led square across holds the boat in, but only an angled line can resist the boat moving forward and back along the dock. That is the spring’s job (Handout, dock diagram).',
      ),
      mt(
        'Match each problem at the dock to what deals with it.',
        [['The boat surges forward and back along the dock', 'Spring lines'], ['The bow swings away from the dock', 'A breast line'], ['The hull scrapes against the dock', 'Fenders']],
        'Spring lines stop movement fore and aft, breast lines hold the boat in against the dock, and fenders cushion the hull (Handout, dock diagram).',
      ),
      mc(
        'You are leaving the boat at the dock for the night and the sails are still on the boom. What do you do with them?',
        'Furl or cover them',
        ['Leave them hoisted, ready for the morning', 'Take them down and leave them in the cockpit', 'Ease the sheets and leave them flapping'],
        'Leaving the boat for the night means furling or covering the sails, along with stopping the engine, switching off the electrics, stowing lines, closing the hatches and checking the dock lines (Standard, afloat item 22).',
      ),
    ]),
  ],

  crew: [
    ...lesson('duties', [
      mc(
        'You are skipper and see a distress signal from a boat nearby. Conditions are fine for you. What are you required to do?',
        'Go to their aid',
        ['Report it at the next marina you pass', 'Keep clear so you do not get involved', 'Wait to see whether another boat responds first'],
        'The law requires you to go to the aid of a boater in distress, as long as you can do it without risking your life or your boat (Course slides, Section VI, slide 5; Canada Shipping Act, 2001).',
      ),
      mc(
        'Your boat touches another boat while docking and nobody is hurt. What must you do?',
        'Stop, offer help and exchange details',
        ['Carry on if the other boat is not damaged', 'Leave quickly so you do not block the fairway', 'Wait until the other skipper asks you for your details'],
        'If you are involved in a collision, stop, help, and exchange details. That is part of the skipper’s obligations on an accident (Canada Shipping Act, 2001; Course slides, Section VI, slide 5).',
      ),
      mc(
        'You are crew and notice a floating log ahead that the skipper has not seen. What do you do?',
        'Say so clearly, then do as the skipper decides',
        ['Take the helm yourself and steer round it at once', 'Say nothing, since only the skipper decides', 'Call a vote among the crew'],
        'If you see something the skipper has not, say so clearly, but there is one decision-maker on a boat. The crew obey and assist the skipper (Course slides, Section VI, slide 9).',
      ),
      mc(
        'Having passed Basic Cruising, which trip fits what the course prepares you for?',
        'Skipper an 8 m boat in familiar waters, by day, in 12 knots',
        ['Skipper a 12 m boat, 80 miles offshore, day and night, in 20 knots', 'Crew a 10 m boat in 30 knots, in unfamiliar waters', 'Skipper a 13 m boat in coastal waters in 25 knots'],
        'Basic Cruising prepares you to act as skipper or crew of a 6–10 m boat in familiar waters, by day, in winds under 15 knots (Handout, Sailing for Life chart).',
      ),
    ]),
    ...lesson('briefing', [
      mc(
        'It is spring on the Ottawa River and you are planning the day’s sail. Which check takes the place of the tide table?',
        'The river’s water level and flow',
        ['Only the wind speed, the one thing that varies on a river', 'The tide times at the nearest ocean port', 'The depth of the water at the marina fuel dock'],
        'There are no tides to look up here. The tide table becomes a check of the river’s water level and flow, which the Ottawa River Regulating Committee publishes; high water in spring changes the currents, the depths and what is floating down the river (Course slides, Section VI, slide 6).',
      ),
      ord(
        'Put the skipper’s preparation in order, from the first step.',
        ['Get the weather and decide if the trip suits this boat and crew', 'Check the boat: safety gear, bilge, engine, rigging, fuel', 'Brief the crew', 'Assign jobs: helm, sheets, lines and fenders, lookout', 'Confirm the boat and everyone aboard are fit for the trip'],
        'Weather and the boat check come first, because they decide whether and how you go. Then the briefing and the jobs, and last the confirmation that boat and crew are fit (Standard, afloat item 3).',
        [[0, 2], [1, 2], [2, 4], [3, 4]],
      ),
      mc(
        'You are heading out for the day. Who should know where you are going and when you expect to return?',
        'Someone ashore, who has your float plan',
        ['Only the crew aboard', 'The attendant at the fuel dock as you leave', 'Nobody, as long as you have a VHF radio'],
        'Leave a float plan with someone ashore before you go, so they know your route and when to raise the alarm (Course slides, Section VI, slide 6).',
      ),
    ]),
    ...lesson('commands', [
      mc(
        'The helm calls “Ready about”, but your jib sheet is not yet on the winch. What do you answer?',
        'Wait: answer “Ready” only when you are set',
        ['“Ready”, so the helm can start the turn right away', '“Helm’s a-lee”, to warn the helm', '“Gybe-ho”, to warn the crew'],
        'The crew’s response is “Ready”, given only when they are actually set. An early “Ready” starts the turn before the crew can handle the sheets (Course slides, Section I Part F).',
      ),
      mc(
        'You are helming and call “Bear away”. What does the boat do, and what do the crew do with the sheets?',
        'The bow turns away from the wind, and the sheets are eased',
        ['The bow turns towards the wind, and the sheets are hardened', 'The bow turns towards the wind, and the sheets are eased', 'The bow turns away from the wind, and the sheets are hardened'],
        'Bearing away turns the bow away from the wind and the sheets are eased (let out). Heading up turns it towards the wind, and the sheets are hardened (pulled in) (Course slides, Section I Part E).',
      ),
    ]),
  ],
}
