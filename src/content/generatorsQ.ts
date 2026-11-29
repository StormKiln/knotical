import type { Question } from '../quiz/types'
import { mc, num, fill } from '../quiz/helpers'
import { between, coin, pick, sample } from '../lib/random'
import { FLARE_SPECS } from '../visuals/SafetyKit'
import { TIDE_TABLE, fmt, toMin } from '../visuals/tides'
import { DOCK_LINES } from '../visuals/DockLines'

/**
 * Generators that turn fixed numeric or table-lookup facts into a fresh draw each visit (#366, #377). Every item has a
 * `key` where its wording varies, so the review history keeps one question per fact (see quiz/itemId.ts).
 */

/* ---------- equipment by boat length (Small Vessel Regulations, Part 2, ss. 204-208) ---------- */

const LENGTHS = [5.5, 7.5, 8.9, 9.1, 10.5, 11.8] as const
const band = (m: number) => (m <= 6 ? 'up to 6 m' : m <= 9 ? 'over 6 m up to 9 m' : 'over 9 m up to 12 m')
const CITE = 'Small Vessel Regulations (SOR/2010-91), Part 2'

/** "A 9.1 m boat…": which length band the boat is in decides the number, which is where students slip. */
export const lengthBandQ = (): Question => {
  const form = pick(['flares', 'flaresD', 'rode', 'extinguisher', 'heaving'] as const)
  if (form === 'flares' || form === 'flaresD') {
    const m = pick(LENGTHS.filter(l => l > 6))
    const big = m > 9
    if (form === 'flares')
      return { ...num(`A ${m} m sailboat sails where flares are required. What is the least number of flares it must carry?`, big ? 12 : 6, 'flares', `${m} m is ${band(m)}: ${big ? '12' : '6'} pyrotechnic distress signals (${CITE}, s. 205). The break is at 9 m: over 6 m up to and including 9 m is 6, over 9 m up to 12 m is 12.`, 0), key: 'length-band:flares' }
    return { ...num(`A ${m} m sailboat carries its flares. At most how many of them may be Type D (smoke)?`, big ? 6 : 2, 'flares', `${m} m is ${band(m)}: no more than ${big ? '6 of the 12' : '2 of the 6'} may be Type D (${CITE}, s. 205). Smoke works by day only, so the rest must be A, B or C.`, 0), key: 'length-band:smoke' }
  }
  if (form === 'rode') {
    const m = pick(LENGTHS)
    const big = m > 9
    return { ...num(`A ${m} m sailboat carries an anchor and no paddle. What is the least length of anchor rode (cable, rope or chain) it must have, in metres?`, big ? 30 : 15, 'm', `${m} m is ${band(m)}: ${big ? '30' : '15'} m of rode (${CITE}, s. 206). Up to 9 m a manual propelling device (a paddle) may be carried instead of the anchor; over 9 m the anchor and 30 m of rode are required.`, 0), key: 'length-band:rode' }
  }
  if (form === 'extinguisher') {
    const m = pick(LENGTHS.filter(l => l > 6))
    const big = m > 9
    return { ...mc(`A ${m} m sailboat has an inboard engine and no stove. Which fire extinguisher must it carry?`, big ? 'One 10BC' : 'One 5BC', big ? ['One 5BC', 'Two 5BC', 'One 20BC'] : ['One 10BC', 'Two 10BC', 'None: sailboats are exempt'], `${m} m is ${band(m)}: a power-driven vessel needs ${big ? '10BC' : '5BC'} (${CITE}, s. 208). The size steps up over 9 m. A fuel-burning stove, heater or fridge would add a second one.`), key: 'length-band:extinguisher' }
  }
  const m = pick(LENGTHS.filter(l => l > 6))
  const big = m > 9
  const kit = pick(['a 15 m buoyant heaving line and nothing else', 'a lifebuoy on a 15 m buoyant line and nothing else', 'both a 15 m buoyant heaving line and a lifebuoy on a 15 m buoyant line'] as const)
  const ok = big ? kit.startsWith('both') : true
  const yes = 'Yes, it meets the requirement'
  const no = 'No: it needs both a heaving line and a lifebuoy'
  const right = ok ? yes : no
  return { ...mc(`A ${m} m sailboat carries ${kit}. Does that meet the Small Vessel Regulations for rescue gear?`, right, [yes, no, 'No: it needs a life raft', 'No: the line must be 30 m'].filter(x => x !== right), `${m} m is ${band(m)}: ${big ? 'over 9 m a boat needs both the heaving line and the lifebuoy on a line' : 'up to 9 m either one meets the requirement (a lifebuoy needs a buoyant line of at least 15 m)'} (${CITE}, s. 204).`), key: 'length-band:rescue' }
}

/* ---------- flares (data from FLARE_SPECS) ---------- */

export const flareQ = (): Question => {
  const form = pick(['height', 'burn', 'use', 'type'] as const)
  if (form === 'height') {
    const f = pick(FLARE_SPECS.filter(s => s.heightM > 0))
    return { ...num(`About how high (in metres) does a Type ${f.type} (${f.name.toLowerCase()}) flare climb?`, f.heightM, 'm', `Type ${f.type}: ${f.height}. ${f.note}`, f.heightM * 0.1), key: 'flare:height' }
  }
  if (form === 'burn') {
    const f = pick(FLARE_SPECS.filter(s => s.type !== 'D'))
    const mins = f.burnS >= 60
    return { ...num(`A Type ${f.type} (${f.name.toLowerCase()}) flare burns for about ${f.type === 'A' ? 'at least ' : f.type === 'C' ? 'at least ' : ''}how many ${mins ? 'minutes' : 'seconds'}?`, mins ? f.burnS / 60 : f.type === 'B' ? 4.5 : f.burnS, mins ? 'min' : 's', `Type ${f.type}: burns ${f.burn}.`, f.type === 'B' ? 0.5 : 0), key: 'flare:burn' }
  }
  const uses = [
    { type: 'A', ask: 'Which flare type climbs highest and burns longest, to be seen from far away?', why: 'Type A, the rocket parachute: about 300 m up, burning at least 40 s as it drifts down.' },
    { type: 'B', ask: 'Which flare type fires two red stars to about 100 m?', why: 'Type B, multi-star: two red stars at about 100 m, each burning 4 to 5 s.' },
    { type: 'C', ask: 'Which flare type is best for pinpointing your position for an aircraft or a rescuer close by?', why: 'Type C, hand-held: it burns at the surface for at least 1 minute, so it marks exactly where you are.' },
    { type: 'D', ask: 'Which flare type works by day only?', why: 'Type D: dense orange smoke, visible by day only. A, B and C are red flares seen day or night.' },
  ] as const
  const u = pick(uses)
  const names = Object.fromEntries(FLARE_SPECS.map(f => [f.type, `Type ${f.type} (${f.name.toLowerCase()})`]))
  if (form === 'use') return { ...mc(u.ask, names[u.type], FLARE_SPECS.filter(f => f.type !== u.type).map(f => names[f.type]), u.why), key: 'flare:use' }
  const colour = { A: 'Red (one star under a parachute)', B: 'Red (two stars)', C: 'Red (hand-held flame)', D: 'Orange smoke' } as const
  const t = pick(FLARE_SPECS)
  return { ...mc(`What does a Type ${t.type} (${t.name.toLowerCase()}) signal give off?`, colour[t.type], (['A', 'B', 'C', 'D'] as const).filter(x => x !== t.type).map(x => colour[x]).slice(0, 3), `Types A, B and C are red; Type D is orange smoke for daytime. ${t.note}`), key: 'flare:type' }
}

/* ---------- light arcs (Collision Regulations, Rule 21) ---------- */

const LIGHTS = [
  { name: 'each sidelight (red to port, green to starboard)', short: 'sidelight', arc: 112.5, edge: 'from dead ahead to 22.5° abaft the beam on its own side' },
  { name: 'the sternlight (white)', short: 'sternlight', arc: 135, edge: 'over 67.5° each side of dead astern' },
  { name: 'the masthead light (white)', short: 'masthead light', arc: 225, edge: 'from 22.5° abaft the beam on one side, round the bow, to 22.5° abaft the beam on the other' },
  { name: 'an all-round white light (anchor light)', short: 'all-round light', arc: 360, edge: 'all the way round' },
] as const

export const lightArcQ = (): Question => {
  const form = pick(['arc', 'which', 'sum', 'gap', 'half'] as const)
  const l = pick(LIGHTS)
  if (form === 'arc') return { ...num(`Through how many degrees does ${l.name} shine?`, l.arc, '°', `${l.arc}°, ${l.edge} (Collision Regulations, Rule 21).`, l.arc === 112.5 ? 0.6 : 0), key: 'light-arc:arc' }
  if (form === 'which') {
    const wrong = LIGHTS.filter(x => x !== l).map(x => cap(x.name.replace(/^an? |^the /, '')))
    const right = cap(l.name.replace(/^an? |^the /, ''))
    return { ...mc(`Which light shines over an arc of ${l.arc}°?`, right, wrong, `${right}: ${l.arc}°, ${l.edge} (Collision Regulations, Rule 21). The two sidelights and the sternlight add up to 112.5 + 112.5 + 135 = 360.`), key: 'light-arc:which' }
  }
  if (form === 'sum') return { ...num('The two sidelights and the sternlight together cover how many degrees?', 360, '°', '112.5 + 112.5 + 135 = 360: between them the hull lights cover the full circle, so from any direction you see at least one of them (Collision Regulations, Rule 21).', 0), key: 'light-arc:sum' }
  if (form === 'gap') {
    const [given, ask, a] = pick([
      ['the two sidelights shine over 112.5° each (225° together)', 'the sternlight', 135],
      ['the sternlight shines over 135° and one sidelight over 112.5°', 'the other sidelight', 112.5],
      ['the masthead light shines over 225°', 'the part of the circle it does not cover', 135],
    ] as const)
    return { ...num(`A full circle is 360°. If ${given}, how many degrees does ${ask} shine over (or cover)?`, a, '°', `360 − ${360 - a} = ${a}°. The arcs of Rule 21 are 112.5° (each sidelight), 135° (sternlight) and 225° (masthead light).`, 0), key: 'light-arc:gap' }
  }
  const half = pick([[135, 'sternlight', 67.5], [225, 'masthead light', 112.5], [112.5, 'sidelight', 56.25]] as const)
  if (half[0] === 112.5) return { ...mc('A sidelight shines from dead ahead to how many degrees abaft the beam?', '22.5°', ['45°', 'Exactly abeam (0°)', '67.5°'], '112.5° = 90° to the beam + 22.5° more (Collision Regulations, Rule 21). Beyond that you see only the sternlight, the sign of an overtaking situation.'), key: 'light-arc:abaft' }
  return { ...num(`The ${half[1]} covers ${half[0]}°. Measured from dead ${half[1] === 'sternlight' ? 'astern' : 'ahead'}, how many degrees either side does it shine?`, half[2], '°', `${half[0]} ÷ 2 = ${half[2]}° each side of dead ${half[1] === 'sternlight' ? 'astern' : 'ahead'} (Collision Regulations, Rule 21).`, 0), key: 'light-arc:half' }
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/* ---------- chart scale ---------- */

const sc = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const SCALES = [20000, 40000, 80000, 150000] as const

export const chartScaleQ = (): Question => {
  const s = pick(SCALES)
  const cm = between(1, 9)
  const m = (cm * s) / 100
  if (coin()) return { ...num(`On a 1:${sc(s)} chart, ${cm} cm measured on the chart is how many metres on the water?`, m, 'm', `${cm} cm × ${sc(s)} = ${sc(cm * s)} cm = ${m} m. (1 cm is ${s / 100} m at this scale.)`, 0), key: 'chart-scale:to-water' }
  return { ...num(`A mark is ${m} m from you on the water. On a 1:${sc(s)} chart, how many centimetres apart are you and the mark?`, cm, 'cm', `${m} m = ${m * 100} cm; ÷ ${sc(s)} = ${cm} cm. (1 cm is ${s / 100} m at this scale.)`, 0), key: 'chart-scale:to-chart' }
}

/* ---------- soundings ---------- */

const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => String(n).split('').map(d => SUB[+d]).join('')

export const soundingQ = (): Question => {
  const form = pick(['fathoms', 'metric', 'read'] as const)
  if (form === 'fathoms') {
    const f = between(1, 9)
    const ft = between(0, 5)
    return { ...num(`On an older imperial chart a sounding is printed ${f}${sub(ft)} (fathoms, with a small figure for feet). How deep is that, in feet?`, f * 6 + ft, 'ft', `${f} fathoms ${ft} feet = ${f} × 6 + ${ft} = ${f * 6 + ft} ft. A fathom is 6 ft; the small figure is feet, never a fraction.`, 0), key: 'sounding:fathoms' }
  }
  if (form === 'metric') {
    const m = between(1, 9)
    const dm = between(1, 9)
    return { ...num(`On a metric chart a sounding is printed ${m}${sub(dm)}. How deep is that, in metres below chart datum?`, +(m + dm / 10).toFixed(1), 'm', `On metric charts the small figure is decimetres (tenths of a metre): ${m}${sub(dm)} is ${m}.${dm} m below chart datum.`, 0.05), key: 'sounding:metric' }
  }
  const m = between(1, 9)
  let dm = between(1, 9)
  while (dm === m) dm = between(1, 9)
  const right = `${m}${sub(dm)}`
  return { ...mc(`A metric chart shows ${m}.${dm} m of water at a spot. How is the sounding printed?`, right, [`${m}${dm}`, `${m}.${dm}`, `${dm}${sub(m)}`], `Metres in full size and decimetres as a small subscript: ${m}.${dm} m is printed ${right}. (${dm}${sub(m)} would be ${dm}.${m} m.)`), key: 'sounding:read' }
}

/* ---------- cold-water phases (1-10-1) ---------- */

const STAGES = [
  { lo: 0, hi: 1, name: 'Cold-water shock', todo: 'Control your breathing and keep your head up; don’t try to swim yet', say: 'the gasp reflex and rapid breathing' },
  { lo: 1, hi: 10, name: 'The window of meaningful movement (cold incapacitation is coming)', todo: 'Use it now: get out, or climb onto something that floats, and signal for help', say: 'your arms and legs still work' },
  { lo: 10, hi: 60, name: 'Cold incapacitation has set in; hypothermia is building', todo: 'Don’t swim: stay still in the HELP or huddle position, PFD on, and conserve heat', say: 'your limbs are failing' },
  { lo: 60, hi: 1e9, name: 'Severe hypothermia: unconsciousness is near', todo: 'You are past the hour mark: you may lose consciousness at any moment, so only the PFD holding your face up matters now', say: 'hypothermia is knocking you out' },
] as const

export const coldPhaseQ = (): Question => {
  const stage = pick(STAGES)
  const t = stage === STAGES[0] ? pick(['20 seconds', '30 seconds', '45 seconds']) : stage === STAGES[1] ? `${pick([2, 3, 5, 7, 8])} minutes` : stage === STAGES[2] ? `${pick([12, 15, 20, 30, 45, 55])} minutes` : `${pick([65, 70, 80, 90])} minutes`
  const why = 'The 1-10-1 principle: 1 minute of cold shock, about 10 minutes of meaningful movement before cold incapacitation, about 1 hour before hypothermia makes you unconscious.'
  if (coin()) return { ...mc(`You have been in cold water for ${t}. Which stage is this?`, stage.name, STAGES.filter(s => s !== stage).map(s => s.name), `${why} At ${t}, ${stage.say}.`), key: 'cold-phase:stage' }
  return { ...mc(`You fell into cold water ${t} ago and are still afloat in your PFD. What is the right priority?`, stage.todo, STAGES.filter(s => s !== stage).map(s => s.todo), `${why} After ${t}: ${stage.say}.`), key: 'cold-phase:do' }
}

/* ---------- fog signals (Collision Regulations, Rule 35) ---------- */

const FOG = [
  { who: 'a power-driven vessel making way through the water', sig: 'One prolonged blast', gap: 'every 2 minutes at most', pattern: ['p'] },
  { who: 'a power-driven vessel underway but stopped, not making way', sig: 'Two prolonged blasts in succession', gap: 'every 2 minutes at most', pattern: ['p', 'p'] },
  { who: 'a sailing vessel underway', sig: 'One prolonged blast followed by two short', gap: 'every 2 minutes at most', pattern: ['p', 's', 's'] },
  { who: 'a vessel engaged in fishing, underway', sig: 'One prolonged blast followed by two short', gap: 'every 2 minutes at most', pattern: ['p', 's', 's'] },
  { who: 'a vessel not under command, underway', sig: 'One prolonged blast followed by two short', gap: 'every 2 minutes at most', pattern: ['p', 's', 's'] },
  { who: 'a vessel at anchor', sig: 'A bell rung rapidly for about 5 seconds', gap: 'every minute at most', pattern: 'bell' },
] as const

export const fogSignalQ = (): Question => {
  const f = pick(FOG)
  const form = pick(['signal', 'who', 'gap'] as const)
  const why = `Rule 35: ${f.who} sounds ${f.sig.toLowerCase()}, ${f.gap}. A vessel under 12 m may instead make some other efficient sound signal at intervals of not more than 2 minutes.`
  const visual = { type: 'horn' as const, pattern: (f.pattern === 'bell' ? 'bell' : [...f.pattern]) as ('p' | 's')[] | 'bell', mode: 'after' as const }
  if (form === 'signal') return { ...mc(`In fog, what does ${f.who} sound?`, f.sig, sample([...new Set(FOG.filter(x => x.sig !== f.sig).map(x => x.sig))], 3), why, visual), key: 'fog-signal:signal' }
  if (form === 'who') return { ...mc(`In fog you hear: ${f.sig.toLowerCase()}. Which of these could be sounding it?`, cap(f.who), sample(FOG.filter(x => x.sig !== f.sig).map(x => cap(x.who)), 3), why, visual), key: 'fog-signal:who' }
  return { ...num(`In fog, ${f.who} repeats its signal at intervals of not more than how many minutes?`, f.pattern === 'bell' ? 1 : 2, 'minutes', why, 0), visual, key: 'fog-signal:gap' }
}

/* ---------- run, tack and boom (sailing) ---------- */

const POINTS = ['close-hauled', 'on a close reach', 'on a beam reach', 'on a broad reach', 'on a run'] as const
const pointText = (p: (typeof POINTS)[number]) => p

/** The boom sits on the leeward side, so the tack (named for the side the wind comes over) is on the other side (Section I Part E). */
export const runTackQ = (): Question => {
  const p = pick(POINTS)
  const boom = coin() ? 'starboard' : 'port'
  const tack = boom === 'starboard' ? 'Port' : 'Starboard'
  const why = `The boom is out on the leeward side, away from the wind, so the wind is over the opposite side: boom to ${boom}, wind over the ${boom === 'port' ? 'starboard' : 'port'} side, ${tack.toLowerCase()} tack. On a run the course’s secondary definition says the same: the tack is named opposite the boom (Section I Part E).`
  if (coin()) return { ...mc(`A boat is ${pointText(p)} with its boom out to ${boom}. Which tack is it on?`, `${tack} tack`, [`${tack === 'Port' ? 'Starboard' : 'Port'} tack`, 'Neither: the tack depends only on the jib'], why), key: 'tack-from-boom' }
  return { ...mc(`A boat is ${pointText(p)} on ${tack.toLowerCase()} tack. Which side is its boom on?`, `The ${boom} side`, [`The ${boom === 'port' ? 'starboard' : 'port'} side`, 'On the centreline, whatever the tack'], why), key: 'boom-from-tack' }
}

/* ---------- telltales: one "read the picture" item with follow-ups ---------- */

const TT_DO = { windward: 'Trim in, or bear away', leeward: 'Ease the sheet, or head up', both: 'Leave it: the trim is right' } as const

export const telltaleQ = (): Question => {
  const state = pick(['windward', 'leeward', 'windward', 'leeward', 'both'] as const)
  const point = pick(['a close reach', 'a beam reach', 'a broad reach'])
  const right = TT_DO[state]
  const wrong = ['Trim in, or head up', 'Ease the sheet, or bear away', ...Object.values(TT_DO).filter(v => v !== right)].filter(v => v !== right).slice(0, 3)
  return {
    ...mc(
      `Sailing on ${point}, you look at the telltales near the jib’s luff (shown from above). What should you do?`,
      right,
      wrong,
      state === 'windward' ? 'The windward (inside) telltale is lifting: the sail is too far out for the course, or you are pinching. Trim in, or bear away, until both stream aft.' : state === 'leeward' ? 'The leeward (outside) telltale is fluttering: the sail is stalled, in too far for the course. Ease the sheet, or head up, until both stream aft.' : 'Both telltales are streaming aft, so the air is flowing smoothly on both sides. Leave the trim alone (and keep checking: when in doubt, let it out).',
      { type: 'telltales', state },
    ),
    key: 'telltale-read',
  }
}

/** Follow-ups with different boats: the sheet is cleated and the speed is dropping, or the helm can’t steer. */
export const telltaleFollowQ = (): Question => {
  const windward = coin()
  const speed = pick(['slowing', 'steady', 'slowing'])
  const t = windward ? 'windward (inside)' : 'leeward (outside)'
  const form = pick(['steer', 'sheet'] as const)
  if (form === 'steer')
    return { ...fill(`Your jib sheet is cleated and the boat is ${speed}. The ${t} telltale starts to flutter. Which way do you steer: head up or bear away?`, windward ? ['bear away', 'bear off', 'bearing away', 'away'] : ['head up', 'heading up', 'luff up', 'up'], windward ? 'A lifting windward telltale means the wind is meeting the sail too fine: you are pinching. Bear away (or trim in) until it streams.' : 'A fluttering leeward telltale means the sail is stalled: you have borne away too far for the trim. Head up (or ease) until it streams.', 'head up or bear away'), key: 'telltale-steer' }
  return { ...mc(`You must hold your course and the ${t} telltale is fluttering, the boat ${speed}. What do you do with the jib sheet?`, windward ? 'Trim it in' : 'Ease it', [windward ? 'Ease it' : 'Trim it in', 'Leave it: telltales do not matter on a steady course'], windward ? 'Windward telltale lifting at a fixed course: the sail is too far out, so trim in until both stream.' : 'Leeward telltale fluttering at a fixed course: the sail is stalled, in too far, so ease it until both stream.'), key: 'telltale-sheet' }
}

/* ---------- prop walk ---------- */

export const propWalkQ = (): Question => {
  const rh = coin()
  const side = rh ? 'port' : 'starboard'
  const form = pick(['stern', 'dock', 'prop'] as const)
  const why = `Prop walk: in reverse a right-hand propeller walks the stern to port and a left-hand propeller to starboard, strongest before the boat has sternway. Learn which way your boat kicks and use it.`
  if (form === 'stern') return { ...fill(`Your boat has a ${rh ? 'right' : 'left'}-hand propeller. From a standstill you go into reverse with the tiller centred. Which way does the stern walk: port or starboard?`, [side, `to ${side}`, `the stern goes to ${side}`], why, 'port or starboard'), key: 'propwalk-side' }
  if (form === 'dock') return { ...mc(`Your boat has a ${rh ? 'right' : 'left'}-hand propeller. You want the stern to walk towards the dock as you back in alongside. Which side should the dock be on?`, `${cap(side)} side`, [`${rh ? 'Starboard' : 'Port'} side`, 'Either: prop walk does not matter in reverse'], why), key: 'propwalk-dock' }
  return { ...mc(`Backing out from the dock, the stern kicks to ${side} every time. What propeller is likely fitted?`, `${rh ? 'Right' : 'Left'}-hand`, [`${rh ? 'Left' : 'Right'}-hand`, 'A feathering propeller, which never walks'], why), key: 'propwalk-prop' }
}

/* ---------- tide change between two table entries ---------- */

export const tideChangeQ = (): Question => {
  const day = pick([14, 29] as const)
  const t = TIDE_TABLE[day]
  const i = between(0, 2)
  const [a, b] = [t[i], t[i + 1]]
  const diff = +Math.abs(b.h - a.h).toFixed(1)
  const rising = b.h > a.h
  const form = coin()
  // the answered picture: the 14 July graph with both times marked (#384)
  const show = day === 14 ? { visual: { type: 'tidegraph' as const, reveal: { at: toMin(a.t), also: toMin(b.t) } } } : {}
  if (form)
    return { ...show, ...num(`Using the Point Perfection table for ${day} July 2021, how much does the water ${rising ? 'rise' : 'fall'} from the ${a.when} (${fmt(toMin(a.t) + 60)} DST) to the ${b.when} (${fmt(toMin(b.t) + 60)} DST)? (feet)`, diff, 'ft', `${b.h} ft − ${a.h} ft = ${rising ? '+' : '−'}${diff} ft, ${rising ? 'a rising' : 'a falling'} tide.`, 0.05), key: 'tide-change' }
  const mins = toMin(b.t) - toMin(a.t)
  return { ...show, ...num(`Using the Point Perfection table for ${day} July 2021, how many minutes pass between the ${a.when} and the ${b.when}?`, mins, 'min', `${b.t} − ${a.t} PST = ${mins} minutes (the DST shift moves both times, so it cancels).`, 0), key: 'tide-time-between' }
}

/* ---------- dock lines: vary what is asked about the highlighted line ---------- */

export const dockLineQ = (id: string) => (): Question => {
  const l = DOCK_LINES.find(x => x.id === id)!
  const same = DOCK_LINES.filter(x => x.layout === l.layout && x.id !== l.id)
  const visual = { type: 'docklines' as const, highlight: l.id, layout: l.layout }
  const form = pick(['name', 'job', 'stay'] as const)
  if (form === 'name') return { ...mc('Which dock line is highlighted?', l.name, sample(same, Math.min(3, same.length)).map(x => x.name), `${l.def} (${l.note}.)`, visual), key: `dock:${l.id}:name` }
  if (form === 'job') return { ...mc('What does the highlighted dock line do?', l.def, sample(same, Math.min(3, same.length)).map(x => x.def), `${l.name}. ${l.def} (${l.note}.)`, visual), key: `dock:${l.id}:job` }
  const bring = l.note.toLowerCase().startsWith('bring')
  return { ...mc(`When you leave, does the highlighted line (${l.name.toLowerCase()}) come with you or stay on the dock?`, bring ? 'It comes with you' : 'It stays on the dock', [bring ? 'It stays on the dock' : 'It comes with you'], `${l.name}: ${l.note.toLowerCase()}. ${l.def}`, visual), key: `dock:${l.id}:stay` }
}
