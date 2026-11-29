import type { RowBoat, RowScenario } from './spec'
import { between, coin, pick } from '../lib/random'
import { norm, pointOfSail, tackOf } from './sailing'

const pos = (b: RowBoat) => pointOfSail(b.heading).toLowerCase()

export type RowKind = 'opposite' | 'same' | 'overtaking' | 'headon' | 'crossing' | 'powersail'
export interface RowCase {
  kind: RowKind
  scenario: RowScenario
  answer: 'A' | 'B' | 'both'
  explain: string
  stem: string
  /** stable id for a fixed case from the course slides, e.g. 'deck4B:s13a' */
  id?: string
  /** where a fixed case comes from, shown in the trainer, e.g. 'Course slide 13' */
  source?: string
}

const M = { x: 200, y: 155 }
const place = (heading: number, d: number) => {
  const r = (heading * Math.PI) / 180
  return { x: M.x - Math.sin(r) * d, y: M.y + Math.cos(r) * d }
}

function boat(type: 'sail' | 'power', heading: number, d: number, label: string): RowBoat {
  return { type, heading: norm(heading), label, ...place(heading, d) }
}

const sb = (a: number) => norm(-a) // starboard-tack heading for wind angle a
const pt = (a: number) => norm(a) // port-tack heading

export function rowCase(kind: RowKind = pick(['opposite', 'opposite', 'same', 'same', 'overtaking', 'headon', 'crossing', 'crossing', 'powersail'] as RowKind[])): RowCase {
  const swap = coin()
  const L = swap ? ['B', 'A'] : ['A', 'B']
  switch (kind) {
    case 'opposite': {
      const s = boat('sail', sb(between(45, 140)), 120, L[0])
      // not nearly reciprocal: a real crossing, where the port-tack boat can bear away and pass astern
      let p = boat('sail', pt(between(45, 140)), 120, L[1])
      while (Math.abs(norm(s.heading - p.heading) - 180) < 40) p = boat('sail', pt(between(45, 140)), 120, L[1])
      return {
        kind,
        scenario: { boats: [s, p] },
        answer: L[1] as 'A' | 'B',
        stem: 'Two sailboats under sail are converging. Who must keep clear?',
        explain: `Boat ${L[0]} is on starboard tack (${pos(s)}: wind over its starboard side, boom out to port). Boat ${L[1]} is on port tack (${pos(p)}: wind over its port side, boom out to starboard). On opposite tacks, the port-tack boat keeps clear of the starboard-tack boat (Collision Regulations, Rule 12), so Boat ${L[1]} gives way.`,
      }
    }
    case 'same': {
      const tack = coin() ? sb : pt
      const close = boat('sail', tack(between(45, 60)), 125, L[0])
      const reach = boat('sail', tack(between(105, 145)), 125, L[1])
      const t = tackOf(close.heading)
      return {
        kind,
        scenario: { boats: [close, reach] },
        answer: L[1] as 'A' | 'B',
        stem: 'Both sailboats are on the same tack. Who must keep clear?',
        explain: `Both boats are on ${t} tack: Boat ${L[0]} is ${pos(close)} and Boat ${L[1]} is ${pos(reach)}. Boat ${L[1]} is further upwind, so it is the windward boat. On the same tack, the windward boat keeps clear of the leeward boat (Collision Regulations, Rule 12), so Boat ${L[1]} gives way.`,
      }
    }
    case 'overtaking': {
      const type = coin() ? 'sail' : 'power'
      const behindType = coin() ? 'sail' : 'power'
      // a sailboat (either one) needs a heading it can sail: a reach, not the no-go zone or a dead run
      const h = type === 'sail' || behindType === 'sail' ? pick([sb(90), pt(90), sb(130), pt(130)]) : between(0, 359)
      const ahead = boat(type, h, 40, L[0])
      const behind = boat(behindType, h, 140, L[1])
      // nudge sideways so they don't overlap
      const r = (h * Math.PI) / 180
      behind.x += Math.cos(r) * 14
      behind.y += Math.sin(r) * 14
      return {
        kind,
        scenario: { boats: [ahead, behind] },
        answer: L[1] as 'A' | 'B',
        stem: `Boat ${L[1]} is coming up from astern and is faster. Who must keep clear?`,
        explain: `Boat ${L[1]} (${behind.type === 'sail' ? 'a sailboat' : 'power-driven'}) is coming up from more than 22.5° abaft Boat ${L[0]}’s beam, so it is overtaking. An overtaking vessel keeps clear of the vessel being overtaken (Collision Regulations, Rule 13), whatever type either vessel is, so Boat ${L[1]} gives way.`,
      }
    }
    case 'headon': {
      const h = between(0, 359)
      return {
        kind,
        scenario: { boats: [boat('power', h, 120, L[0]), boat('power', h + 180, 120, L[1])] },
        answer: 'both',
        stem: 'Two power-driven vessels are meeting head-on. What should happen?',
        explain: `Boats ${L[0]} and ${L[1]} are both power-driven and on reciprocal courses, each seeing the other dead ahead. Each alters course to starboard so they pass port to port (Collision Regulations, Rule 14). Neither is the stand-on vessel.`,
      }
    }
    case 'crossing': {
      const h = between(0, 359)
      const giveWay = boat('power', h, 120, L[0])
      const standOn = boat('power', h - between(70, 110), 120, L[1])
      return {
        kind,
        scenario: { boats: [giveWay, standOn] },
        answer: L[0] as 'A' | 'B',
        stem: 'Two power-driven vessels are crossing. Who must keep clear?',
        explain: `Boat ${L[1]} is on Boat ${L[0]}’s starboard side, so Boat ${L[0]} sees Boat ${L[1]}’s red (port) sidelight. When two power-driven vessels cross, the one that has the other on its own starboard side keeps clear and should avoid crossing ahead (Collision Regulations, Rule 15), so Boat ${L[0]} gives way.`,
      }
    }
    case 'powersail': {
      const s = boat('sail', coin() ? sb(between(60, 120)) : pt(between(60, 120)), 120, L[0])
      const p = boat('power', s.heading + (coin() ? 90 : -90), 120, L[1])
      return {
        kind,
        scenario: { boats: [s, p] },
        answer: L[1] as 'A' | 'B',
        stem: 'A sailboat under sail and a motorboat are crossing. Who must keep clear?',
        explain: `Boat ${L[1]} is power-driven and Boat ${L[0]} is under sail (${tackOf(s.heading)} tack, ${pos(s)}). A power-driven vessel keeps clear of a sailing vessel (Collision Regulations, Rule 18), so Boat ${L[1]} gives way. The exceptions: an overtaking sailboat must keep clear, and a sailboat must not impede a vessel confined to a narrow channel or following a traffic lane.`,
      }
    }
  }
}

/** One fixed picture for each “who gives way” flashcard (#341): wind from the top, Boat A and Boat B converging. */
export const SITUATION_SCENARIOS: Record<'opposite' | 'same' | 'overtaking' | 'headon' | 'crossing', RowScenario> = {
  opposite: { boats: [boat('sail', sb(100), 120, 'A'), boat('sail', pt(100), 120, 'B')] },
  same: { boats: [boat('sail', sb(50), 125, 'A'), boat('sail', sb(125), 125, 'B')] },
  overtaking: { boats: [boat('power', 20, 40, 'A'), { ...boat('power', 20, 140, 'B'), x: boat('power', 20, 140, 'B').x + 14 }] },
  headon: { boats: [boat('power', 20, 120, 'A'), boat('power', 200, 120, 'B')] },
  crossing: { boats: [boat('power', 20, 120, 'A'), boat('power', 290, 120, 'B')] },
}

/* ---------- Section IV Part B deck, slides 11–13: the figures as fixed cases ---------- */

/**
 * Slide 13, left (also the deck quiz, slide 20): wind from the top, A heading up and to the right with the wind over
 * its port side (port tack, close-hauled), B heading up and to the left on starboard tack. A gives way (Rule 12(a)(i)).
 */
export const DECK4B_SLIDE13A: RowCase = {
  id: 'deck4B:s13a',
  source: 'Course slides, slide 13 (left)',
  kind: 'opposite',
  scenario: { boats: [boat('sail', 50, 125, 'A'), boat('sail', 310, 125, 'B')] },
  answer: 'A',
  stem: 'Wind from the top. Boat A is heading up to the right, Boat B up to the left. Who must keep clear?',
  explain: 'Boat A has the wind over its port side, so it is on port tack; Boat B has it over its starboard side, so it is on starboard tack. On opposite tacks the port-tack boat keeps clear (Collision Regulations, Rule 12(a)(i)): A is the give-way vessel and should alter course early, here by bearing away, and pass astern of B. B is the stand-on vessel.',
}

/** The six right-of-way figures on slides 11–13, in slide order, labelled as on the slides. */
export const DECK4B_CASES: RowCase[] = [
  {
    id: 'deck4B:s11-headon',
    source: 'Course slides, slide 11 (top)',
    kind: 'headon',
    scenario: { boats: [boat('power', 90, 125, 'A'), boat('power', 270, 125, 'B')] },
    answer: 'both',
    stem: 'Two power-driven boats are meeting head-on. What should happen?',
    explain: 'Neither is the stand-on vessel: both give way. Each alters course to starboard so they pass port to port (Collision Regulations, Rule 14). Make the turn early and big enough for the other skipper to see.',
  },
  {
    id: 'deck4B:s11-crossing',
    source: 'Course slides, slide 11 (middle)',
    kind: 'crossing',
    scenario: { boats: [boat('power', 45, 120, 'A'), boat('power', 270, 120, 'B')] },
    answer: 'A',
    stem: 'Two power-driven boats are crossing. Who must keep clear?',
    explain: 'B is on A’s starboard side (A sees B’s red sidelight), so A is the give-way vessel and B stands on (Collision Regulations, Rule 15). A alters course to starboard, passes astern of B rather than crossing ahead, then resumes its course.',
  },
  {
    id: 'deck4B:s11-overtaking',
    source: 'Course slides, slide 11 (bottom)',
    kind: 'overtaking',
    scenario: { boats: [boat('power', 90, 30, 'B'), boat('power', 90, 135, 'A')] },
    answer: 'A',
    stem: 'Boat A is coming up from astern of Boat B and is faster. Who must keep clear?',
    explain: 'A is overtaking, so A gives way and B stands on, holding its course and speed (Collision Regulations, Rule 13). A may pass on either side, keeping well clear until it is past and clear ahead.',
  },
  {
    id: 'deck4B:s12-powersail',
    source: 'Course slides, slide 12 (bottom)',
    kind: 'powersail',
    scenario: { boats: [boat('sail', 300, 120, 'A'), boat('power', 90, 120, 'B')] },
    answer: 'B',
    stem: 'Sailboat A is under sail; motorboat B is crossing its path. Who must keep clear?',
    explain: 'Power gives way to sail (Collision Regulations, Rule 18): B is the give-way vessel and A stands on. B alters course in good time and passes astern of A instead of crossing ahead of it.',
  },
  DECK4B_SLIDE13A,
  {
    id: 'deck4B:s13b',
    source: 'Course slides, slide 13 (right)',
    kind: 'same',
    scenario: { boats: [boat('sail', 315, 125, 'A'), boat('sail', 225, 125, 'B')] },
    answer: 'B',
    stem: 'Wind from the top. Both sailboats are on starboard tack. Who must keep clear?',
    explain: 'Both have the wind over their starboard side, so they are on the same tack. B is further upwind, so B is the windward boat and keeps clear of A, the leeward boat (Collision Regulations, Rule 12(a)(ii)). B alters course early and passes astern of A.',
  },
]

/* ---------- Section IV Part B deck, slides 14–16: "you are at the helm", another boat on a steady bearing ---------- */

export interface HelmCase {
  id: string
  source: string
  scenario: RowScenario
  /** what you do */
  answer: 'give way' | 'stand on'
}

/**
 * Both boats are placed the same distance from the point where their courses meet, so at equal speeds they get there
 * together: the bearing between them stays steady (Rule 7), as the slides say. You are Boat A.
 */
export const HELM_CASES: HelmCase[] = [
  {
    // slide 14: same tack (starboard), you to windward of the other boat
    id: 'deck4B:helm-windward',
    source: 'Course slides, slide 14',
    scenario: { boats: [boat('sail', 225, 120, 'A'), boat('sail', 300, 120, 'B')], you: 'A' },
    answer: 'give way',
  },
  {
    // slide 15: you on starboard tack, the other boat on port tack
    id: 'deck4B:helm-starboard',
    source: 'Course slides, slide 15',
    scenario: { boats: [boat('sail', 300, 120, 'A'), boat('sail', 60, 120, 'B')], you: 'A' },
    answer: 'stand on',
  },
  {
    // slide 16: you on port tack, the other boat to windward running before the wind, its tack unclear
    id: 'deck4B:helm-unsure',
    source: 'Course slides, slide 16',
    scenario: { boats: [boat('sail', 60, 120, 'A'), boat('sail', 185, 120, 'B')], you: 'A', unsure: 'B' },
    answer: 'give way',
  },
]
