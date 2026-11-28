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
      let p = boat('sail', pt(between(45, 140)), 120, L[1])
      if (Math.abs(norm(s.heading - p.heading) - 180) < 25) p = boat('sail', pt(60), 120, L[1])
      return {
        kind,
        scenario: { boats: [s, p] },
        answer: L[1] as 'A' | 'B',
        stem: 'Two sailboats under sail are converging. Who must keep clear?',
        explain: `Boat ${L[0]} is on starboard tack (${pos(s)}: wind over its starboard side, boom out to port). Boat ${L[1]} is on port tack (${pos(p)}: wind over its port side, boom out to starboard). On opposite tacks, the port-tack boat keeps clear of the starboard-tack boat (Rule 12), so Boat ${L[1]} gives way.`,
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
        explain: `Both boats are on ${t} tack: Boat ${L[0]} is ${pos(close)} and Boat ${L[1]} is ${pos(reach)}. Boat ${L[1]} is further upwind, so it is the windward boat. On the same tack, the windward boat keeps clear of the leeward boat (Rule 12), so Boat ${L[1]} gives way.`,
      }
    }
    case 'overtaking': {
      const type = coin() ? 'sail' : 'power'
      const h = type === 'sail' ? pick([sb(90), pt(90), sb(130), pt(130)]) : between(0, 359)
      const ahead = boat(type, h, 40, L[0])
      const behind = boat(coin() ? 'sail' : 'power', h, 140, L[1])
      // nudge sideways so they don't overlap
      const r = (h * Math.PI) / 180
      behind.x += Math.cos(r) * 14
      behind.y += Math.sin(r) * 14
      return {
        kind,
        scenario: { boats: [ahead, behind] },
        answer: L[1] as 'A' | 'B',
        stem: `Boat ${L[1]} is coming up from astern and is faster. Who must keep clear?`,
        explain: `Boat ${L[1]} (${behind.type === 'sail' ? 'a sailboat' : 'power-driven'}) is coming up from more than 22.5° abaft Boat ${L[0]}’s beam, so it is overtaking. An overtaking vessel keeps clear of the vessel being overtaken (Rule 13), whatever type either vessel is, so Boat ${L[1]} gives way.`,
      }
    }
    case 'headon': {
      const h = between(0, 359)
      return {
        kind,
        scenario: { boats: [boat('power', h, 120, L[0]), boat('power', h + 180, 120, L[1])] },
        answer: 'both',
        stem: 'Two power-driven vessels are meeting head-on. What should happen?',
        explain: `Boats ${L[0]} and ${L[1]} are both power-driven and on reciprocal courses, each seeing the other dead ahead. Each alters course to starboard so they pass port to port (Rule 14). Neither is the stand-on vessel.`,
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
        explain: `Boat ${L[1]} is on Boat ${L[0]}’s starboard side, so Boat ${L[0]} sees Boat ${L[1]}’s red (port) sidelight. When two power-driven vessels cross, the one that has the other on its own starboard side keeps clear and should avoid crossing ahead (Rule 15), so Boat ${L[0]} gives way.`,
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
        explain: `Boat ${L[1]} is power-driven and Boat ${L[0]} is under sail (${tackOf(s.heading)} tack, ${pos(s)}). A power-driven vessel keeps clear of a sailing vessel (Rule 18), so Boat ${L[1]} gives way. The exceptions: an overtaking sailboat must keep clear, and a sailboat must not impede a vessel confined to a narrow channel or following a traffic lane.`,
      }
    }
  }
}
