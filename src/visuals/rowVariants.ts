import type { RowBoat, RowScenario, LightVessel } from './spec'
import { between, coin, pick } from '../lib/random'
import { norm, tackOf } from './sailing'
import { rowCase, type RowCase, type RowKind } from './rightOfWay'
import { CENTRE, turn } from './rotateScene'

/**
 * Right-of-way scenes for the quiz (#372): the same cases as rightOfWay.ts, drawn with the wind from any side of the
 * picture, with more kinds of vessel (fishing, not under command, restricted in ability to manoeuvre, a sailboat
 * motoring, power and sail meeting head-on) and a night version that shows only lights. Every case carries the rule
 * of the Collision Regulations that settles it, so the keyed answer and the explanation cite the same rule.
 */

export type WindSide = 0 | 90 | 180 | 270
export const SIDE_WORD: Record<WindSide, string> = { 0: 'top', 90: 'right', 180: 'bottom', 270: 'left' }
export type Rule = 12 | 13 | 14 | 15 | 18
export const RULE_TITLE: Record<Rule, string> = {
  12: 'Rule 12: sailing vessels',
  13: 'Rule 13: overtaking',
  14: 'Rule 14: head-on situation',
  15: 'Rule 15: crossing situation',
  18: 'Rule 18: responsibilities between vessels',
}

export type VariantKind = RowKind | 'headonMix' | 'fishing' | 'nuc' | 'ram' | 'motoring'
export const VARIANT_KINDS: VariantKind[] = ['opposite', 'same', 'overtaking', 'headonMix', 'crossing', 'powersail', 'fishing', 'nuc', 'ram', 'motoring']

export interface VariantCase {
  kind: VariantKind
  scenario: RowScenario
  answer: 'A' | 'B' | 'both'
  rule: Rule
  /** a stem that names the encounter (the original style) */
  named: string
  /** a stem that names nothing: the student works out which rule applies */
  plain: string
  explain: string
  /** the kind the avoiding-action animation plans with (#379): only overtaking is planned differently */
  avoidKind: RowKind
  /** true when the picture carries a wind arrow */
  hasWind: boolean
  /** may the "which rule?" question be asked? (not where Rule 15 or 18 could both be argued) */
  ruleQuestion: boolean
}

const M = CENTRE
const place = (heading: number, d: number) => {
  const r = (heading * Math.PI) / 180
  return { x: M.x - Math.sin(r) * d, y: M.y + Math.cos(r) * d }
}
const boat = (type: 'sail' | 'power', heading: number, d: number, label: string, tag?: string): RowBoat => ({ type, heading: norm(heading), label, tag, ...place(heading, d) })
const sb = (a: number) => norm(-a)
const pt = (a: number) => norm(a)

/** Turn the whole scene clockwise by `theta` about its centre, so the wind (drawn from the top) now blows from another side. */
export function rotateScenario(s: RowScenario, theta: WindSide): RowScenario {
  return { ...s, boats: s.boats.map(b => turn(b, theta)), wind: theta }
}

const ruleFor: Record<RowKind, Rule> = { opposite: 12, same: 12, overtaking: 13, headon: 14, crossing: 15, powersail: 18 }
const GOOD_FOR_ROTATION = 128 // keep every boat well inside the 400 x 310 picture after a quarter turn

/** Two boats converging on the centre: `first` along its own heading, the other at right angles to it. */
function crossingPair(first: RowBoat, type: 'sail' | 'power', label: string, tag: string | undefined, side: 1 | -1) {
  return boat(type, first.heading + side * 90, 120, label, tag)
}

export function variantCase(kind: VariantKind = pick(VARIANT_KINDS)): VariantCase {
  const swap = coin()
  const L = swap ? ['B', 'A'] : ['A', 'B']
  const plainStem = 'Two boats are converging, as shown. Who must keep clear?'
  switch (kind) {
    case 'headonMix': {
      const v = pick(['pp', 'ps', 'ss'] as const)
      if (v === 'pp') {
        const c = rowCase('headon')
        return { kind, scenario: c.scenario, answer: 'both', rule: 14, named: 'Two power-driven vessels are meeting head-on. What should happen?', plain: 'Two boats are approaching each other bow to bow, as shown. What should happen?', explain: c.explain, hasWind: false, avoidKind: 'headon', ruleQuestion: true }
      }
      if (v === 'ps') {
        const h = coin() ? sb(between(60, 120)) : pt(between(60, 120))
        const s = boat('sail', h, 120, L[0])
        const p = boat('power', h + 180, 120, L[1])
        return {
          kind,
          scenario: { boats: [s, p] },
          answer: L[1] as 'A' | 'B',
          rule: 18,
          named: 'A power-driven vessel and a sailboat under sail are meeting head-on. Who must keep clear?',
          plain: 'A sailboat under sail and a motorboat are approaching each other bow to bow, as shown. Who must keep clear?',
          explain: `Boat ${L[1]} is power-driven and Boat ${L[0]} is under sail (${tackOf(s.heading)} tack). Rule 14 (head-on) applies only when both vessels are power-driven, so it does not apply here. Rule 18: a power-driven vessel keeps out of the way of a sailing vessel, so Boat ${L[1]} gives way and Boat ${L[0]} stands on (Collision Regulations, Rule 17).`,
          hasWind: true,
          avoidKind: 'powersail',
          ruleQuestion: true,
        }
      }
      // two sailboats on reciprocal courses are on opposite tacks: the port-tack boat gives way
      const a = between(60, 120)
      const port = boat('sail', pt(a), 120, L[0])
      const star = boat('sail', pt(a) + 180, 120, L[1])
      return {
        kind,
        scenario: { boats: [port, star] },
        answer: L[0] as 'A' | 'B',
        rule: 12,
        named: 'Two sailboats under sail are meeting nearly head-on, one on each tack. Who must keep clear?',
        plain: 'Two sailboats are approaching each other bow to bow, as shown. Who must keep clear?',
        explain: `Boat ${L[0]} has the wind over its port side (port tack) and Boat ${L[1]} over its starboard side (starboard tack). Rule 14 (head-on) is only for two power-driven vessels. Two sailing vessels on opposite tacks come under Rule 12: the port-tack boat keeps clear, so Boat ${L[0]} gives way.`,
        hasWind: true,
        avoidKind: 'powersail',
        ruleQuestion: true,
      }
    }
    case 'fishing':
    case 'nuc':
    case 'ram': {
      const tag = kind === 'fishing' ? 'Fishing, nets out' : kind === 'nuc' ? 'Not under command' : 'Restricted in ability to manoeuvre'
      const who = kind === 'fishing' ? 'a vessel engaged in fishing' : kind === 'nuc' ? 'a vessel not under command' : 'a vessel restricted in its ability to manoeuvre'
      const other = coin() ? 'sail' : 'power'
      const h = other === 'sail' ? (coin() ? sb(between(60, 120)) : pt(between(60, 120))) : between(0, 359)
      const o = boat(other, h, 120, L[0])
      const f = crossingPair(o, 'power', L[1], tag, coin() ? 1 : -1)
      const sub = other === 'sail' ? 'a sailing vessel' : 'a power-driven vessel'
      const para = kind === 'fishing' ? '(a)(iii) and (b)(iii)' : kind === 'nuc' ? '(a)(i) and (b)(i)' : '(a)(ii) and (b)(ii)'
      return {
        kind,
        scenario: { boats: [o, f] },
        answer: L[0] as 'A' | 'B',
        rule: 18,
        named: `${other === 'sail' ? 'A sailboat under sail' : 'A power-driven vessel'} meets ${who}. Who must keep clear?`,
        plain: plainStem,
        explain: `Boat ${L[1]} is ${who} (see the caption). Rule 18 ${para}: ${sub} underway keeps out of the way of ${who}, so Boat ${L[0]} gives way and Boat ${L[1]} stands on (Collision Regulations, Rule 17). (Only an overtaking vessel is the exception: Rule 13 comes first.)`,
        hasWind: other === 'sail',
        avoidKind: 'crossing',
        ruleQuestion: false,
      }
    }
    case 'motoring': {
      const v = pick(['sail', 'power'] as const)
      if (v === 'sail') {
        const h = coin() ? sb(between(60, 120)) : pt(between(60, 120))
        const s = boat('sail', h, 120, L[0])
        const m = crossingPair(s, 'power', L[1], 'Sailboat, motoring', coin() ? 1 : -1)
        return {
          kind,
          scenario: { boats: [s, m] },
          answer: L[1] as 'A' | 'B',
          rule: 18,
          named: 'A sailboat under sail and a sailboat motoring with its sails down are crossing. Who must keep clear?',
          plain: plainStem,
          explain: `Boat ${L[1]} has its engine in gear with its sails down, so it is a power-driven vessel, whatever kind of boat it is. Rule 18: a power-driven vessel keeps out of the way of a sailing vessel, so Boat ${L[1]} gives way and Boat ${L[0]} (under sail, ${tackOf(s.heading)} tack) stands on.`,
          hasWind: true,
          avoidKind: 'powersail',
          ruleQuestion: true,
        }
      }
      const h = between(0, 359)
      const giveWay = boat('power', h, 120, L[0], 'Sailboat, motoring')
      const standOn = boat('power', h - between(70, 110), 120, L[1])
      return {
        kind,
        scenario: { boats: [giveWay, standOn] },
        answer: L[0] as 'A' | 'B',
        rule: 15,
        named: 'A sailboat motoring with its sails down and a powerboat are crossing. Who must keep clear?',
        plain: plainStem,
        explain: `Boat ${L[0]} is a sailboat with its engine in gear: it counts as power-driven, so this is two power-driven vessels crossing (Collision Regulations, Rule 15). Boat ${L[1]} is on Boat ${L[0]}’s starboard side, so Boat ${L[0]} gives way and should avoid crossing ahead of it.`,
        hasWind: false,
        avoidKind: 'crossing',
        ruleQuestion: true,
      }
    }
    default: {
      const c: RowCase = rowCase(kind)
      return { kind, scenario: c.scenario, answer: c.answer, rule: ruleFor[kind], named: c.stem, plain: plainStem, explain: c.explain, avoidKind: kind as RowKind, hasWind: c.scenario.boats.some(b => b.type === 'sail'), ruleQuestion: true }
    }
  }
}

/** A case drawn with the wind from a random side (only where the picture has a wind arrow). */
export function windyCase(kind?: VariantKind): VariantCase & { side: WindSide } {
  const c = variantCase(kind)
  if (!c.hasWind) return { ...c, side: 0 }
  // keep every boat well inside the frame after the quarter turn
  const side = pick<WindSide>([0, 90, 180, 270])
  const rotated = rotateScenario(c.scenario, side)
  const ok = rotated.boats.every(b => b.x > 30 && b.x < 370 && b.y > 30 && b.y < 285 && Math.hypot(b.x - M.x, b.y - M.y) < GOOD_FOR_ROTATION + 30)
  return ok ? { ...c, scenario: rotated, side } : { ...c, scenario: { ...c.scenario, wind: 0 }, side: 0 }
}

/* ---------- night: only the lights of the other vessel show ---------- */

export interface NightCase {
  /** the vessel to draw */
  vessel?: LightVessel
  aspect?: number
  /** what you are */
  you: 'power' | 'sail'
  prompt: string
  answer: string
  wrong: string[]
  explain: string
  rule: Rule
  key: string
}

const GIVE = 'Give way: alter course early, to starboard, and pass astern'
const STAND = 'Stand on: hold your course and speed, and keep watching it'

/** `only: 'specials'` draws the lights with no picture (not under command, restricted, fishing); otherwise a picture case */
export function nightCase(only?: 'specials'): NightCase {
  const kind = only ?? pick(['crossPP', 'crossPP', 'powerGivesWay', 'sailStandsOn', 'headOn', 'overtaking'] as const)
  const youLine = (y: 'power' | 'sail') => (y === 'power' ? 'You are at the helm of a power-driven boat at night' : 'You are at the helm of a sailboat under sail at night')
  const opts = (right: string, ...rest: string[]) => ({ answer: right, wrong: rest })
  switch (kind) {
    case 'crossPP': {
      const red = coin()
      const aspect = red ? between(255, 295) : between(65, 105)
      return {
        vessel: 'power',
        aspect,
        you: 'power',
        prompt: `${youLine('power')}. The picture shows the lights of another power-driven vessel crossing your path from your ${red ? 'right to your left' : 'left to your right'} on a steady bearing. What do you do?`,
        ...opts(red ? `${GIVE} (Collision Regulations, Rule 15)` : `${STAND} (Collision Regulations, Rules 15 and 17)`, red ? `${STAND}` : GIVE, 'Both alter course to starboard (Collision Regulations, Rule 14)', 'Nothing: the give-way rules apply only by day'),
        explain: red
          ? 'You see its red (port) sidelight, so it is on your starboard side. Two power-driven vessels crossing: the one with the other on its starboard side gives way and should avoid crossing ahead (Collision Regulations, Rule 15). The rules for vessels in sight of one another (Collision Regulations, Rules 11 to 18) apply at night too.'
          : 'You see its green (starboard) sidelight, so it is on your port side and must give way to you (Collision Regulations, Rule 15). You are the stand-on vessel: hold course and speed (Collision Regulations, Rule 17), but be ready to act if it does not keep clear.',
        rule: 15,
        key: red ? 'night:cross-red' : 'night:cross-green',
      }
    }
    case 'powerGivesWay': {
      const red = coin()
      return {
        vessel: 'sail',
        aspect: red ? between(255, 295) : between(65, 105),
        you: 'power',
        prompt: `${youLine('power')}. The picture shows the lights of a sailing vessel under sail crossing your path from your ${red ? 'right to your left' : 'left to your right'}. What do you do?`,
        ...opts('Give way: keep clear in good time and pass astern of it (Collision Regulations, Rule 18)', STAND, 'Give way only if you see its red light', 'Both alter course to starboard (Collision Regulations, Rule 14)'),
        explain: `A sailing vessel shows sidelights and a sternlight but no masthead light. A power-driven vessel keeps out of the way of a sailing vessel (Collision Regulations, Rule 18), whichever sidelight you see. (Red or green only matters between two power-driven vessels.)`,
        rule: 18,
        key: 'night:power-gives-way',
      }
    }
    case 'sailStandsOn': {
      const red = coin()
      return {
        vessel: 'power',
        aspect: red ? between(255, 295) : between(65, 105),
        you: 'sail',
        prompt: `${youLine('sail')}. The picture shows the lights of a power-driven vessel crossing your path from your ${red ? 'right to your left' : 'left to your right'} on a steady bearing. What do you do?`,
        ...opts(`${STAND} (Collision Regulations, Rules 17 and 18)`, 'Give way: a vessel showing a masthead light has right of way', 'Give way only if you see its red light', 'Both alter course to starboard (Collision Regulations, Rule 14)'),
        explain: 'The white masthead light tells you it is power-driven. A power-driven vessel keeps out of the way of a sailing vessel (Collision Regulations, Rule 18), so you stand on (Collision Regulations, Rule 17), watching it. If it does not keep clear, you may act, and must act when collision can no longer be avoided by its action alone.',
        rule: 18,
        key: 'night:sail-stands-on',
      }
    }
    case 'headOn': {
      const you = pick(['power', 'sail'] as const)
      return you === 'power'
        ? {
            vessel: 'power',
            aspect: 0,
            you,
            prompt: `${youLine('power')}. The picture shows a power-driven vessel dead ahead, showing both sidelights and a masthead light. What do you do?`,
            ...opts('Alter course to starboard; the other vessel should do the same (Collision Regulations, Rule 14)', 'Stand on: you are privileged because it is dead ahead', 'Alter course to port and pass starboard to starboard', 'Give way only if it shows a red light'),
            explain: 'Red and green together with a masthead light: a power-driven vessel on a reciprocal or nearly reciprocal course. Both power-driven vessels alter course to starboard and pass port to port (Collision Regulations, Rule 14). Neither is stand-on.',
            rule: 14,
            key: 'night:head-on-power',
          }
        : {
            vessel: 'power',
            aspect: 0,
            you,
            prompt: `${youLine('sail')}. The picture shows a power-driven vessel dead ahead, showing both sidelights and a masthead light. What do you do?`,
            ...opts(`${STAND} (Collision Regulations, Rules 17 and 18)`, 'Alter course to starboard: both vessels give way (Collision Regulations, Rule 14)', 'Alter course to port to pass starboard to starboard', 'Give way: it is the larger vessel'),
            explain: 'Rule 14 (head-on) applies only when both vessels are power-driven. You are under sail, so Rule 18 applies: the power-driven vessel keeps out of your way and you stand on, holding course and speed, ready to act if it does not.',
            rule: 18,
            key: 'night:head-on-sail',
          }
    }
    case 'overtaking': {
      const you = pick(['power', 'sail'] as const)
      const other = pick(['power', 'sail'] as const)
      return {
        vessel: other,
        aspect: between(160, 200),
        you,
        prompt: `${youLine(you)}. You are coming up astern of a vessel and steadily closing on it. The picture shows the only light you can see on it. What do you do?`,
        ...opts('Give way: you are overtaking, so you keep clear until past and clear (Collision Regulations, Rule 13)', 'Stand on: you are faster, so you have the right of way', you === 'power' ? 'Stand on: it is under sail' : 'Stand on: you are under sail', 'Both alter course to starboard (Collision Regulations, Rule 14)'),
        explain: 'A white light seen from astern is a sternlight (135° arc): you are coming up from more than 22.5° abaft its beam, so you are overtaking. An overtaking vessel keeps clear, sail or power (Collision Regulations, Rule 13), and if in doubt whether you are overtaking you must assume you are.',
        rule: 13,
        key: 'night:overtaking',
      }
    }
    default: {
      const cases = [
        { lights: 'two all-round red lights, one above the other', type: 'a vessel not under command', ref: 'Rule 27(a)' },
        { lights: 'three all-round lights in a vertical line: red, white, red', type: 'a vessel restricted in its ability to manoeuvre', ref: 'Rule 27(b)' },
        { lights: 'an all-round red light over an all-round white light', type: 'a vessel engaged in fishing (other than trawling)', ref: 'Rule 26' },
        { lights: 'an all-round green light over an all-round white light', type: 'a vessel engaged in trawling', ref: 'Rule 26' },
      ]
      const c = pick(cases)
      const you = pick(['power', 'sail'] as const)
      const types = cases.map(x => x.type)
      return {
        you,
        prompt: `${youLine(you)}. Ahead you see ${c.lights}. Which vessel is it, and what must you do?`,
        answer: `${cap(c.type)}: keep clear (Collision Regulations, Rule 18)`,
        wrong: types.filter(t => t !== c.type).map(t => `${cap(t)}: keep clear (Collision Regulations, Rule 18)`),
        explain: `${cap(c.lights)} show ${c.type} (Collision Regulations, ${c.ref}). ${you === 'power' ? 'A power-driven vessel' : 'A sailing vessel'} underway keeps out of the way of vessels not under command, restricted in their ability to manoeuvre and engaged in fishing (Collision Regulations, Rule 18).`,
        rule: 18,
        key: 'night:special-lights',
      }
    }
  }
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
