import type { BankItem, Question } from '../quiz/types'
import { fill, mc, multiFrom } from '../quiz/helpers'
import { coin, pick, sample } from '../lib/random'
import { norm, pointOfSail } from '../visuals/sailing'
import { lesson, mt, ord } from './extraHelpers'

/**
 * Scenario ("you are… what do you do?") and why items for Sailing and Under sail (#340, round 2). The decision skills
 * are the point of sail for a wind and a heading, which way to turn and trim, tack or gybe, heaving to, and the
 * crew-overboard calls. Facts come from each lesson's text and the course slides.
 */

/* ---------- generators ---------- */

const WINDS: [name: string, deg: number][] = [
  ['north', 0], ['north-east', 45], ['east', 90], ['south-east', 135], ['south', 180], ['south-west', 225], ['west', 270], ['north-west', 315],
]
const deg3 = (d: number) => String(d).padStart(3, '0')
const POINT_ORDER = ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Running'] as const
const ANGLES: Record<(typeof POINT_ORDER)[number], number[]> = {
  'Close-hauled': [45],
  'Close reach': [60, 65, 70, 75],
  'Beam reach': [90],
  'Broad reach': [120, 130, 140, 150],
  Running: [170, 175],
}

/** A wind from a compass direction and a compass heading: which point of sail, which tack, or which side is the boom? */
export const compassSailQ = (): Question => {
  const [windName, wind] = pick(WINDS)
  const point = pick(POINT_ORDER)
  const angle = pick(ANGLES[point])
  const starboard = coin()
  const heading = norm(starboard ? wind - angle : wind + angle)
  const tack = starboard ? 'Starboard' : 'Port'
  const boom = starboard ? 'port' : 'starboard'
  const setup = `The wind is blowing from the ${windName} (${deg3(wind)}°) and you are steering ${deg3(heading)}°.`
  const why = `The wind comes from ${deg3(wind)}° and the bow points to ${deg3(heading)}°, so the wind is ${angle}° off the bow, over the ${starboard ? 'starboard' : 'port'} side: ${point.toLowerCase()} on ${tack.toLowerCase()} tack, boom out to ${boom} (Course slides, Section I Part E).`
  const form = point === 'Running' ? 'point' : pick(['point', 'tack', 'boom'] as const)
  if (form === 'tack')
    return { ...mc(`${setup} Which tack are you on?`, `${tack} tack`, [`${starboard ? 'Port' : 'Starboard'} tack`, 'Neither: you are in irons'], why), key: 'compass-sail:tack' }
  if (form === 'boom')
    return { ...mc(`${setup} Which side of the boat is the boom on?`, `The ${boom} side`, [`The ${starboard ? 'starboard' : 'port'} side`, 'On the centreline, whatever the heading'], why), key: 'compass-sail:boom' }
  const name = pointOfSail(angle)
  return { ...mc(`${setup} Which point of sail are you on?`, name, [...sample(POINT_ORDER.filter(p => p !== name), 3), 'In irons, in the no-go zone'], why), key: 'compass-sail:point' }
}

/** On a tack, which way does the bow turn to head up or bear away? */
export const turnSideQ = (): Question => {
  const tack = coin() ? 'port' : 'starboard'
  const up = coin()
  const windSide = tack
  const side = up ? windSide : windSide === 'port' ? 'starboard' : 'port'
  return {
    ...fill(
      `You are sailing on ${tack} tack and want to ${up ? 'head up' : 'bear away'}. Which way does the bow turn: to port or to starboard?`,
      [side, `to ${side}`, `${side} side`, `towards ${side}`],
      `On ${tack} tack the wind comes over your ${tack} side. Heading up turns the bow towards the wind, so to ${windSide}; bearing away turns it away from the wind, so to ${windSide === 'port' ? 'starboard' : 'port'}. Here that is to ${side} (Course slides, Section I Part D).`,
      'port or starboard',
    ),
    key: 'turn-side',
  }
}

/** After a gybe the boom is on the other side: which tack are you on now? */
export const gybeTackQ = (): Question => {
  const before = coin() ? 'port' : 'starboard'
  const after = before === 'port' ? 'starboard' : 'port'
  const tack = after === 'starboard' ? 'Port' : 'Starboard'
  const p = pick(['on a run', 'on a broad reach'])
  return {
    ...mc(
      `You are sailing ${p} with the boom out to ${before}, and you gybe. Which tack are you on once the boom is out on the other side?`,
      `${tack} tack`,
      [`${tack === 'Port' ? 'Starboard' : 'Port'} tack`, 'Neither: you are in irons'],
      `The boom goes to leeward, so after the gybe it is out to ${after} and the wind comes over the ${before} side: ${tack.toLowerCase()} tack. A gybe turns the stern through the wind and leaves you on the other tack (Course slides, Section I Part F).`,
    ),
    key: 'gybe-tack',
  }
}

/* ---------- items ---------- */

export const SCENARIOS_SAILING: Record<string, BankItem[]> = {
  sailing: [
    ...lesson('directions', [
      mc(
        'You are at the helm facing the bow, and the skipper asks you to check the fender on the port side. Which side is that?',
        'Your left',
        ['Your right', 'Behind you, on the stern', 'The side the wind is coming over'],
        'Port is the left side as you face the bow; starboard is the right (Course quiz, Section I Part A). It has nothing to do with the wind.',
      ),
      mc(
        'The skipper says, “Bring the fenders amidships on the starboard side.” Where do they go?',
        'Right side, in the middle of the boat',
        ['Along the left side, in the middle of the boat', 'On the right side, towards the bow', 'Over the stern, in the water behind the boat'],
        'Amidships is the middle of the boat, on board, and starboard is the right-hand side facing the bow (Course quiz, Section I Part A).',
      ),
      mt(
        'You are sailing and call out what you see. Match each sighting to the right word.',
        [['A swimmer in the water, off to the side at right angles to the boat', 'Abeam'], ['A buoy in the water in front of the bow', 'Ahead'], ['Another boat in your wake, behind the transom', 'Astern'], ['A crew member walking from the cockpit to the bow', 'Forward']],
        'Abeam, ahead and astern describe things off the boat in the water; forward, amidships and aft are places on board (Course quiz, Section I Part A).',
      ),
    ]),
    ...lesson('wind', [
      mc(
        'You are on the dock and a flag streams out towards the south. What is the wind called?',
        'A north wind, or northerly',
        ['A south wind, because it blows towards the south', 'A leeward wind, because it blows downwind', 'A westerly wind, because it passes the dock'],
        'Wind is named for the direction it blows from, so a wind blowing towards the south is a north wind (Course quiz, Section I Part D).',
      ),
      mc(
        'You are sailing with the wind coming over your starboard side. Which side of the boat is the windward side?',
        'The starboard side',
        ['The port side', 'Both, since the wind goes round the sails', 'Whichever side the boom is on'],
        'Windward is the side nearest the wind, here the starboard side. The boom and sails swing out to leeward, so the boom is on the port side (Course slides, Section I Part D).',
      ),
      mc(
        'You are sailing slowly in a rising wind, and the shore downwind of you is rocky. What do you call that shore, and why is it a worry?',
        'A lee shore: leeway and waves push you onto it',
        ['A weather shore: it shelters you from the waves', 'A lee shore: the wind blows you away from it', 'A weather shore: the wind cannot reach you there'],
        'A lee shore is whatever is downwind of you. Leeway, and near land breaking waves, push you onto it (Course slides, Section I Part D).',
      ),
      mt(
        'You are describing what the boat is doing. Match each situation to its term.',
        [['The bow swings towards the wind', 'Heading up'], ['The bow swings away from the wind', 'Bearing away'], ['The boat slides sideways downwind of its heading', 'Making leeway'], ['An island upwind of you shelters you from big waves', 'In the lee of the shore']],
        'Heading up turns towards the wind and bearing away turns away from it; leeway is the sideways slide to leeward; and the land upwind of you puts you in its lee (Course quiz, Section I Part D).',
      ),
      turnSideQ,
      mc(
        'You are sailing a close reach on port tack. Which side of the boat is the leeward side?',
        'The starboard side',
        ['The port side', 'The side the jib is hardened on', 'Both sides, because the wind is forward of the beam'],
        'On port tack the wind comes over the port side, so port is windward and the starboard side, away from the wind, is leeward. The boom and sails swing out to leeward (Course slides, Section I Part D).',
      ),
    ]),
    ...lesson('circle', [
      mc(
        'You are close-hauled when a wind shift leaves the bow pointing 20° into the wind: the sails flap and the boat slows. Which way do you steer to get the sails drawing again?',
        'Bear away, away from the wind',
        ['Head up, towards the wind', 'Keep the course and ease the sheets right out', 'Tack at once, whatever the speed'],
        'Within about 45° of the wind is the no-go zone, where the sails stop driving the boat. Bearing away takes you back to close-hauled or the next point of sail (Course slides, Section I Part E).',
      ),
      mc(
        'Your mark is 30° off the direction the wind is coming from. Can you point straight at it?',
        'No: it is in the no-go zone, so zigzag close-hauled',
        ['Yes, if you sheet the sails in as far as they will go', 'Yes, on a close reach with the sails eased', 'No: you must wait for the wind to shift before sailing'],
        'The no-go zone is about 45° either side of the wind, so a mark inside it cannot be sailed to directly. You beat to it, tacking from close-hauled to close-hauled (Course slides, Section I Part E).',
      ),
      mc(
        'Why do you sail zigzag on close-hauled courses to reach a mark dead upwind?',
        'A boat cannot sail inside the no-go zone, about 45° off the wind',
        ['The sails work only when the wind is on the beam, so you must reach', 'The boom would hit the shrouds if you sailed a straight course upwind', 'It is the quickest way to get the bow head to wind and stop'],
        'About 45° either side of the wind the sails stop driving the boat, so you sail as close as you can on one tack, then tack and sail close on the other (Course slides, Section I Part E).',
      ),
      mt(
        'You are describing your sailing. Match each description to the point of sail.',
        [['The wind is straight across the boat, from abeam', 'Beam reach'], ['The wind is from dead astern and the sails are right out', 'Run'], ['As close to the wind as you can sail, sails pulled in near the centreline', 'Close-hauled'], ['The wind is forward of the beam and the sails are eased a little', 'Close reach']],
        'The five points of sail from the wind: close-hauled, close reach, beam reach, broad reach and run (Course slides, Section I Part E).',
      ),
      ord(
        'You are close-hauled and bear away until you are running. Put the points of sail you pass through in order.',
        ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Run'],
        'Bearing away from the wind you pass through the points in turn: close-hauled, close reach, beam reach, broad reach, then a run (Course slides, Section I Part E).',
        [[0, 1], [1, 2], [2, 3], [3, 4]],
      ),
      multiFrom(
        'You are sailing with the wind forward of the beam. Which points of sail could you be on? (Select all that apply.)',
        ['Close-hauled', 'Close reach'],
        ['Broad reach', 'Run'],
        'Forward of the beam means the wind is within about 80° of the bow: close-hauled and close reach. A broad reach and a run have the wind aft of the beam (Course slides, Section I Part E).',
      ),
      compassSailQ,
      compassSailQ,
      mc(
        'You are steering for a mark and the skipper calls “Bear away”. What do you do with the sheets as the boat turns?',
        'Ease them',
        ['Harden them', 'Leave them cleated', 'Take them off the winches and let go'],
        'Bearing away turns the bow away from the wind, so the sails are eased out as you go. Heading up is the opposite: harden the sheets (Course slides, Section I Part E).',
      ),
    ]),
    ...lesson('tacking', [
      mc(
        'You are on the jib sheets during a tack. You have put one clockwise wrap on the new winch. When do you take the old sheet off its winch?',
        'Once the jib comes across, pulled straight up off the drum',
        ['Before the helm calls “Prepare to tack”, so that it is out of the way of the new sheet', 'After the boat has finished the tack and the new jib sheet has filled the sail', 'As the helm calls “Helm’s a-lee”, by letting go so that the winch can spin it off'],
        'Once the jib starts to come across, the crew pull the old sheet straight up off the top of the drum so all the wraps come off together (Course slides, Section I Part F, slides 7–9).',
      ),
      mc(
        'You are the helm in a tack, and the bow is nearly on your target on the windward beam. What do you do with the tiller?',
        'Centre it, push it briefly the other way, then centre it',
        ['Hold it hard over to leeward until the jib has filled on the new side', 'Pull it to windward and keep it there until the boat is settled', 'Let it go and let the boat finish the turn on its own, then pick it up'],
        'As the bow nears the target the tiller is centred, pushed briefly the other way to stop the turn, then centred (Course slides, Section I Part F, slides 7–9).',
      ),
      ord(
        'You are trimming the jib in a tack. Put your jobs in order.',
        ['Put one clockwise wrap of the new sheet on the winch', 'Say “Ready”', 'Pull the old sheet straight up off its winch as the jib crosses', 'Harden the new sheet, adding one or two more wraps'],
        'The wrap goes on before the helm puts the tiller over, and you answer “Ready”. Then the old sheet comes off as the jib crosses, and the new one is hardened (Course slides, Section I Part F, slides 7–9).',
        [[0, 1], [1, 2], [2, 3]],
      ),
    ]),
    ...lesson('gybing', [
      mc(
        'You are the helm, running, and you have called “Gybe-ho”. The stern is about to cross the wind. What do you do?',
        'Pause briefly, then centre the tiller and steer onto the target',
        ['Hold the tiller hard to windward until the boom has come right across', 'Push the tiller to leeward to turn the boat up into the wind again', 'Let go of the tiller as the boom comes across, and sit down quickly'],
        'In a gybe the helm gently pushes the tiller to windward, pauses as the stern crosses the wind, then centres it and counter-steers onto the target (Course slides, Section I Part F, slides 12–16).',
      ),
      ord(
        'You are the main trimmer and hear “Prepare to gybe”. Put your jobs in order.',
        ['Centre the boom', 'Say “Ready”', 'Hear “Gybe-ho”', 'Let the boom out on the new side'],
        'The boom is centred first, before the boat changes course; then you answer “Ready”. After “Gybe-ho” and the cross, the trimmer lets the boom out on the new side (Course slides, Section I Part F, slides 12–16).',
        [[0, 1], [1, 2], [2, 3]],
      ),
      gybeTackQ,
    ]),
    ...lesson('bythelee', [
      mc(
        'You are crew on a run in big waves, and the helm warns that the boat is by the lee. Where do you keep your head?',
        'Low and clear of the boom’s path',
        ['Under the boom, so you can grab the mainsheet', 'Over the stern, watching the waves', 'Beside the mast, holding the boom'],
        'By the lee the wind can get behind the main and throw the boom across without warning. That accidental gybe injures anyone in its path (Course slides, Section I Part F).',
      ),
      mc(
        'You are running with the boom out to starboard, and the wind has crept round so it is on your starboard quarter. What is happening?',
        'You are sailing by the lee',
        ['You are wing on wing', 'You have tacked without noticing', 'You are close-hauled on port tack'],
        'On a run the wind should stay on the side opposite the boom. Wind on the boom side means you are sailing by the lee, and an accidental gybe can follow at any moment (Course slides, Section I Part F).',
      ),
      mc(
        'You are sailing by the lee with the boom out to port. Which way do you move the tiller, quickly?',
        'To port, towards the boom',
        ['To starboard, away from the boom', 'Straight to the centreline, and hold it', 'Right over to leeward, whichever side that is'],
        'Move the tiller towards the boom. The bow turns away from the boom side, the stern swings back under the wind and the wind returns to the side opposite the boom (Course slides, Section I Part F).',
      ),
    ]),
  ],

  undersail: [
    ...lesson('prelims', [
      mc(
        'You are bending on the mainsail at the dock. Where do the luff slides go?',
        'Into the track on the mast',
        ['Onto the forestay, from the bottom up', 'Into the groove in the boom', 'Round the shrouds, one at a time'],
        'The foot goes into the boom, the tack and clew are attached, and the luff slides go into the mast track (Standard, afloat item 4).',
      ),
      mc(
        'You have shackled the tack of a hanked jib and clipped the hanks onto the forestay. Where do the jib sheets tie on?',
        'The clew, with bowlines',
        ['The head, with a reef knot', 'The tack, with a clove hitch', 'The halyard, with a cleat hitch'],
        'The halyard goes to the head; the sheets are led through the fairleads and tied to the clew with bowlines (Standard, afloat item 4).',
      ),
      fill(
        'You are bending on a hanked jib. Which corner of the sail do you shackle to the stem fitting first?',
        ['tack', 'the tack', 'the tack of the sail', 'tack of the sail'],
        'The tack goes to the stem fitting, then the hanks are clipped on from the bottom up, the halyard goes to the head and the sheets to the clew (Standard, afloat item 4).',
        'Type the corner',
      ),
      mc(
        'You have checked that your boat carries everything Transport Canada requires. Is that all the standard asks you to check against?',
        'No: also the Sail Canada Cruising Boat Checklist',
        ['Yes: the Transport Canada list is the only one you must check against', 'No: you must also check the tide table and forecast for the day', 'Yes, provided that all the sails are bent on and the sheets rigged'],
        'The standard asks you to check the boat against Transport Canada’s requirements and the Sail Canada Cruising Boat Checklist, a fuller pre-departure list (Standard, afloat item 2).',
      ),
    ]),
    ...lesson('sails', [
      mc(
        'You are on a close reach and the front edge of the jib starts to flutter. What do you do?',
        'Trim in a little until it stops',
        ['Ease the sheet right out', 'Pull the sheet in as hard as it will go', 'Head up until it fills'],
        'Ease the sheet until the sail just starts to luff, then bring it back in a little. A luffing sail is just a bit too far out (Standard, afloat item 17).',
      ),
      mc(
        'You have hoisted the mainsail and see horizontal wrinkles along its luff. What do you do?',
        'Take up the halyard or cunningham until they just go',
        ['Ease the halyard until the sail is full and loose along its luff', 'Pull the mainsheet in as hard as you can to flatten the whole sail', 'Tension it until vertical creases appear along the luff'],
        'Set luff tension with the halyard and cunningham: just enough to remove the wrinkles along the luff (Standard, afloat item 14).',
      ),
      mc(
        'You are sailing and need a pause to reef or deal with a problem, without anchoring. What do you do?',
        'Heave to',
        ['Gybe and let the boom swing free', 'Head up and tie the tiller amidships', 'Bear away onto a run and drop the main'],
        'Heaving to leaves the boat almost stopped and drifting slowly, a good way to pause, reef or deal with a problem (Course lesson: Hoisting, trimming and dousing).',
      ),
      mc(
        'Why do you tack without releasing the jib sheet when you heave to?',
        'So the jib stays backed against the wind',
        ['So the boat keeps full speed through the turn', 'So the main can be lowered more easily', 'So the boom is centred for the gybe'],
        'The backed jib pushes the bow away from the wind while the tiller, lashed to leeward, pushes it back. The two balance and the boat sits almost stopped (Course lesson: Hoisting, trimming and dousing).',
      ),
      fill(
        'You are heaving to. Which way do you put the tiller and lash it: to windward or to leeward?',
        ['leeward', 'to leeward', 'the lee', 'lee'],
        'After tacking without releasing the jib sheet, put the tiller to leeward and lash it. It balances the backed jib and the boat sits almost stopped (Course lesson: Hoisting, trimming and dousing).',
        'windward or leeward',
      ),
      ord(
        'You are sailing close-hauled and want to heave to. Put the steps in order.',
        ['Tack without releasing the jib sheet', 'The jib is now backed', 'Put the tiller to leeward', 'Lash the tiller'],
        'Tack and leave the jib sheet fast so the jib is backed, then put the tiller to leeward and lash it (Course lesson: Hoisting, trimming and dousing).',
        [[0, 1], [1, 2], [2, 3]],
      ),
      mt(
        'You are trimming and hoisting. Match each thing you see or do to the adjustment.',
        [['The front edge of the jib flutters', 'Trim in a little'], ['The leeward telltale flutters and you must hold your course', 'Ease the sheet a little'], ['You head up towards the wind', 'Harden the sheets right in'], ['Horizontal wrinkles show along the luff after hoisting', 'Take up the halyard or cunningham']],
        'Luffing means a little too far out; a fluttering leeward telltale means too far in; heading up needs the sheets hardened; and luff wrinkles mean the halyard or cunningham needs tension (Standard, afloat items 14 and 17).',
      ),
    ]),
    ...lesson('cob', [
      mc(
        'You are at the helm and hear “Crew overboard!” What do you do first?',
        'Turn onto a beam reach at once and tell the crew to trim',
        ['Wait until the crew have trimmed the sails, and only then start the turn', 'Tack straight away, to get the boat back close to the person quickly', 'Stop the boat head to wind and drop the sails to go back under power'],
        'The helm turns straight onto a beam reach without waiting for the sails to be trimmed, and calls the trim (Course slides, Section VIII, slide 9).',
      ),
      mc(
        'You are spare crew on a boat with a person overboard and a spotter already pointing at them. How can you help?',
        'Act as an extra spotter',
        ['Take over from the spotter after a few minutes', 'Take the tiller from the helm', 'Go below to prepare dry clothes'],
        'Keep the same spotter all the way through, but spare crew can be extra spotters. Never losing sight of the person is the key (Course slides, Section VIII, slide 6).',
      ),
      ord(
        'You are the only other person aboard a two-person boat and the skipper has fallen overboard. Put your actions in order.',
        ['Keep sight of them and throw buoyancy', 'Stop the boat by heaving to or tacking', 'Send a Mayday or DSC alert', 'Return under power or sail'],
        'The person left aboard keeps sight, throws buoyancy, stops the boat, sends a Mayday or DSC alert, and returns under power or sail (Course slides, Section VIII).',
        [[0, 1], [1, 2], [2, 3]],
      ),
    ]),
    ...lesson('cob-return', [
      mc(
        'You are returning to a person in the water at about 3 knots. Why is that too fast?',
        'Over about 1 knot they may be unable to hold the line',
        ['The jib sheet will not run properly through the blocks at that speed', 'The engine must be in neutral for any speed above 2 knots', 'The boat will gybe by itself at that speed, whatever the wind'],
        'Arrive almost stopped. Over about 1 knot they may be unable to grasp a heaving line (Course slides, Section VIII, slide 8).',
      ),
      mc(
        'You are coming up on a close reach a few boat lengths from the person. How do you slow the boat?',
        'Ease the sails to let them luff and spill wind',
        ['Bear away onto a run, so that the sails stop drawing at once', 'Pull the sails in hard so that the boat stops sooner', 'Gybe the boat so that the boom brakes the speed of the boat'],
        'A close reach gives the most control of speed: ease the sails to slow and stop, and trim in to move again (Course slides, Section VIII, slide 10).',
      ),
      mc(
        'You are returning under power and the person is in the water ahead. How should you arrive?',
        'Slowly, from downwind, coasting in neutral',
        ['At speed, then reverse hard beside them', 'From upwind, with the boat drifting onto them', 'In forward gear, to keep steerage'],
        'Approach slowly from downwind, shift to neutral and coast the last part, and switch the engine off when you reach them (Course slides, Section VIII, slide 12).',
      ),
    ]),
    ...lesson('aboard', [
      mc(
        'You are using the jib as a sling and have lowered it over the side. Where does the person go?',
        'Into the belly of the sail, then haul on the halyard',
        ['Over the top of the sail, with the sheet held tight, and lift', 'Under the sail, held in place with the sheet by the crew', 'Beside the sail, held on with a boathook while crew pull it'],
        'Float them into the belly of the lowered jib and haul on the halyard: the sail rolls them up the side (Course slides, Section VIII, slide 13).',
      ),
      fill(
        'You are using the jib as a sling with the person floating in its belly. Which line do you haul on to roll them up the side?',
        ['halyard', 'the halyard', 'jib halyard', 'the jib halyard'],
        'Float them into the belly of the lowered jib and haul on the halyard (with a winch): the sail rolls them up the side (Course slides, Section VIII, slide 13).',
        'Type the line',
      ),
      mc(
        'You are using a dinghy to get a person back aboard. Why is it only partly inflated?',
        'So they can roll over its soft side and climb up',
        ['So that it floats lower in the water, out of the way of the hull', 'So that it cannot capsize on its own in the waves alongside', 'So that it takes less space on the foredeck when stowed afterwards'],
        'A partly blown-up dinghy alongside lets them roll over its soft side, then climb up from it (Course slides, Section VIII, slide 13).',
      ),
    ]),
  ],
}
