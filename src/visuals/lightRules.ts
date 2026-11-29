import type { LightCase, LightHeading } from './lightCases'
import type { LightVessel } from './spec'

/* ---------- Set your lights ---------- */

/** the switches on your own boat's panel */
export type LightSwitch = 'sidelights' | 'stern' | 'masthead' | 'tricolour' | 'redgreen' | 'allround' | 'torch'

export const SWITCHES: { id: LightSwitch; label: string }[] = [
  { id: 'sidelights', label: 'Sidelights (red, green)' },
  { id: 'stern', label: 'Sternlight' },
  { id: 'masthead', label: 'Masthead (steaming) light' },
  { id: 'tricolour', label: 'Tricolour' },
  { id: 'redgreen', label: 'All-round red over green' },
  { id: 'allround', label: 'All-round white (anchor light)' },
  { id: 'torch', label: 'Flashlight ready to show' },
]

export const SWITCH_NAME: Record<LightSwitch, string> = {
  sidelights: 'the red and green sidelights',
  stern: 'the sternlight',
  masthead: 'the masthead light',
  tricolour: 'the tricolour',
  redgreen: 'the all-round red over green',
  allround: 'the all-round white light',
  torch: 'a flashlight or lantern',
}

export type LightSituation = 'sailing' | 'motoring' | 'anchored' | 'rowing' | 'daysailer'

interface SituationRule {
  text: string
  /** every acceptable set of switches; the first is the textbook answer */
  valid: LightSwitch[][]
  /** why a switch that's in no valid set is wrong here */
  extra: Partial<Record<LightSwitch, string>>
  /** shown when the answer is right */
  done: string
}

const UNDER_POWER = 'Masthead light while sailing: that says you’re under power.'

export const SITUATIONS: Record<LightSituation, SituationRule> = {
  sailing: {
    text: 'You’re sailing an 8 m sailboat at night, engine off.',
    valid: [['sidelights', 'stern'], ['tricolour'], ['sidelights', 'stern', 'redgreen']],
    extra: {
      masthead: UNDER_POWER,
      allround: 'All-round white while under way: that reads as a boat at anchor.',
      torch: 'A flashlight alone is only for sailboats under 7 m and boats under oars. At 8 m, show proper lights.',
    },
    done: 'Sidelights and sternlight on the hull, or a tricolour at the masthead instead (under 20 m). Red over green is optional, with the hull lights only.',
  },
  motoring: {
    text: 'Same 8 m sailboat, sails still up, but the engine is running and in gear.',
    valid: [['sidelights', 'stern', 'masthead'], ['sidelights', 'allround']],
    extra: {
      tricolour: 'Tricolour under power: it’s for sailing only. Turn it off once the engine is in gear.',
      redgreen: 'Red over green under power: it says “I am sailing”. Off once the engine is in gear.',
      torch: 'A flashlight isn’t enough for a boat under power.',
    },
    done: 'Engine in gear makes you a power-driven vessel: sidelights, sternlight and the masthead light. (Under 12 m, sidelights plus one all-round white is also allowed.)',
  },
  anchored: {
    text: 'You’re at anchor overnight in a bay.',
    valid: [['allround']],
    extra: {
      sidelights: 'Running lights at anchor: you’re not under way. Show only the all-round white anchor light.',
      stern: 'Running lights at anchor: you’re not under way. Show only the all-round white anchor light.',
      masthead: 'Masthead light at anchor: that says you’re under way under power.',
      tricolour: 'Tricolour at anchor: that says you’re sailing.',
      redgreen: 'Red over green at anchor: that says you’re sailing.',
      torch: 'A flashlight isn’t an anchor light: show the all-round white where it can best be seen.',
    },
    done: 'One all-round white light where it can best be seen. (Under 7 m, anchored away from channels and anchorages, you don’t need one.)',
  },
  rowing: {
    text: 'You’re rowing a dinghy back to the dock after dark.',
    // course deck slide 28 words it as an all-round white light (#166): accepted
    valid: [['torch'], ['sidelights', 'stern'], ['allround']],
    extra: {
      masthead: 'Masthead light: that says you’re under power.',
      tricolour: 'A tricolour is a sailing light at the top of a mast.',
      redgreen: 'Red over green is for sailing vessels.',
    },
    done: 'Under oars: sidelights and sternlight if you can, otherwise a flashlight or lantern showing white, ready in time to prevent a collision. (The Section III Part B slides say a white light visible all round.)',
  },
  daysailer: {
    text: 'You’re sailing a 6 m daysailer at dusk.',
    valid: [['torch'], ['sidelights', 'stern'], ['tricolour'], ['sidelights', 'stern', 'redgreen'], ['allround']],
    extra: {
      masthead: UNDER_POWER,
    },
    done: 'Under 7 m: the sailing lights (or a tricolour) if practicable; if not, a flashlight or lantern showing white, ready in time. (The Section III Part B slides say a white light visible all round.)',
  },
}

const same = (a: readonly LightSwitch[], b: readonly LightSwitch[]) => a.length === b.length && a.every(x => b.includes(x))
const diff = (a: readonly LightSwitch[], b: readonly LightSwitch[]) => a.filter(x => !b.includes(x)).length + b.filter(x => !a.includes(x)).length

/** Check the switches you've turned on for a situation: ok, or one line per problem. */
export function checkLights(situation: LightSituation, on: readonly LightSwitch[]): { ok: boolean; problems: string[] } {
  const rule = SITUATIONS[situation]
  if (rule.valid.some(v => same(v, on))) return { ok: true, problems: [] }
  if (on.length === 0) return { ok: false, problems: ['Nothing on: from sunset to sunrise you must show lights (or have them ready).'] }
  const has = (s: LightSwitch) => on.includes(s)
  const problems: string[] = []
  /** switches a combination rule has already explained */
  const covered = new Set<LightSwitch>()
  const combo = (when: boolean, msg: string, ...who: LightSwitch[]) => {
    if (!when) return
    problems.push(msg)
    who.forEach(w => covered.add(w))
  }
  const sailing = situation !== 'motoring' && situation !== 'anchored'
  combo(has('tricolour') && (has('sidelights') || has('stern')), 'Tricolour with the hull lights: show one or the other, never both.', 'tricolour', 'sidelights', 'stern')
  combo(has('tricolour') && has('masthead'), 'Tricolour with a masthead light: never together.', 'tricolour', 'masthead')
  combo(has('tricolour') && has('redgreen'), 'Tricolour with red over green: never together. Red over green goes with the hull lights.', 'tricolour', 'redgreen')
  combo(sailing && has('redgreen') && !has('sidelights'), 'Red over green goes in addition to the sidelights and sternlight, not instead of them.', 'redgreen')
  combo(situation === 'motoring' && has('allround') && (has('masthead') || has('stern')), 'All-round white as well as the masthead light or sternlight: under 12 m the all-round white replaces both, it isn’t added.', 'allround')
  // compare with the nearest acceptable set
  const nearest = [...rule.valid].sort((x, y) => diff(x, on) - diff(y, on))[0]
  for (const s of on) {
    if (nearest.includes(s)) continue
    const why = rule.extra[s] ?? (covered.has(s) ? undefined : `Not needed here: ${SWITCH_NAME[s]}.`)
    if (why && !problems.includes(why)) problems.push(why)
  }
  const missing = nearest.filter(s => !has(s))
  if (missing.length && problems.length === 0) problems.push(`Missing: ${missing.map(s => SWITCH_NAME[s]).join(' and ')}.`)
  else if (missing.length) problems.push(`Also check: ${missing.map(s => SWITCH_NAME[s]).join(' and ')}.`)
  return { ok: false, problems }
}

/* ---------- What's that at night? ---------- */

export type LightWhat = 'sail' | 'tricolour' | 'redgreen' | 'power' | 'anchor'

export const WHATS: { id: LightWhat; label: string }[] = [
  { id: 'sail', label: 'Under sail' },
  { id: 'tricolour', label: 'Under sail, tricolour' },
  { id: 'redgreen', label: 'Under sail, red over green' },
  { id: 'power', label: 'Under power' },
  { id: 'anchor', label: 'At anchor' },
]

export type HeadingAnswer = LightHeading | 'stopped'

export const HEADINGS: { id: HeadingAnswer; label: string }[] = [
  { id: 'towards', label: 'Towards me' },
  { id: 'leftToRight', label: 'Crossing left to right' },
  { id: 'rightToLeft', label: 'Crossing right to left' },
  { id: 'away', label: 'Away from me' },
  { id: 'stopped', label: 'Not moving (anchored)' },
]

/**
 * Grade an identification. A lone high white light is an anchor light, or the white sector of a tricolour seen from
 * astern, so for the anchor scene both “at anchor / not moving” and “tricolour / away” are accepted.
 */
export function gradeId(c: Pick<LightCase, 'vessel' | 'heading'>, what: LightWhat, heading: HeadingAnswer) {
  if (c.vessel === 'anchor') return { what: what === 'anchor' || what === 'tricolour', heading: heading === 'stopped' || heading === 'away' }
  return { what: what === (c.vessel as LightVessel), heading: heading === c.heading }
}
