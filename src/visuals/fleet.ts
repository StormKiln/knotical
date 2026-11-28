import type { FleetBoat, FleetScenario } from './spec'
import { between, shuffle } from '../lib/random'
import { norm, pointOfSail, tackOf } from './sailing'

/**
 * Several boats converging on one point (the handout's "scientific balloon", Section B Q1), wind from the top.
 * Every boat heads for the centre, so no boat is overtaking another: who gives way follows from Rules 12, 15 and 18.
 */

export const FLEET_CENTRE = { x: 200, y: 175 }
const R = 128

/** A boat on the ring at `bearing` (degrees clockwise from north, seen from the centre), heading for the centre. */
function onRing(label: string, bearing: number, type: FleetBoat['type'], heading = norm(bearing + 180)): FleetBoat {
  const r = (bearing * Math.PI) / 180
  return { label, type, heading, x: Math.round(FLEET_CENTRE.x + Math.sin(r) * R), y: Math.round(FLEET_CENTRE.y - Math.cos(r) * R) }
}

/**
 * The handout's figure (p. 34): H runs down from dead upwind with its boom out to starboard (port tack),
 * A, B and C are on starboard tack, E and F on port tack, D is a powerboat and G a sailboat motoring.
 */
export const BALLOON: FleetScenario = {
  boats: [
    onRing('H', 0, 'sail', 178),
    onRing('A', 35, 'sail'),
    onRing('B', 85, 'sail'),
    onRing('C', 135, 'sail'),
    onRing('D', 180, 'power'),
    onRing('E', 225, 'sail'),
    onRing('F', 272, 'sail'),
    onRing('G', 318, 'motoring'),
  ].sort((a, b) => a.label.localeCompare(b.label)),
}

/** The handout's answer key (p. 39). */
export const BALLOON_KEY: Record<string, string[]> = {
  A: ['B', 'C'],
  B: ['C'],
  C: [],
  D: ['A', 'B', 'C', 'E', 'F', 'H'],
  E: ['A', 'B', 'C'],
  F: ['A', 'B', 'C', 'E'],
  G: ['A', 'B', 'C', 'D', 'E', 'F', 'H'],
  H: ['A', 'B', 'C', 'E', 'F'],
}

const underSail = (b: FleetBoat) => b.type === 'sail'

/** Relative bearing of `to` from `from`'s bow, degrees clockwise. SVG y grows downwards. */
const relBearing = (from: FleetBoat, to: FleetBoat) => norm((Math.atan2(to.x - from.x, -(to.y - from.y)) * 180) / Math.PI - from.heading)

/** Does `a` have to keep clear of `b`? */
export function givesWay(a: FleetBoat, b: FleetBoat): boolean {
  if (!underSail(a) && underSail(b)) return true // Rule 18: power-driven keeps clear of sail
  if (underSail(a) && !underSail(b)) return false
  if (!underSail(a)) {
    // two power-driven vessels crossing (Rule 15): keep clear of the one on your own starboard side
    const brg = relBearing(a, b)
    return brg > 0 && brg < 180
  }
  const ta = tackOf(a.heading)
  const tb = tackOf(b.heading)
  if (ta !== tb) return ta === 'port' // Rule 12(a)(i)
  return a.y < b.y // Rule 12(a)(ii): same tack, the windward (upwind, higher in the picture) boat keeps clear
}

export const giveWayList = (boat: FleetBoat, boats: FleetBoat[]) =>
  boats
    .filter(o => o !== boat && givesWay(boat, o))
    .map(o => o.label)
    .sort()

export function describe(b: FleetBoat): string {
  if (b.type === 'power') return `Boat ${b.label} is a powerboat (power-driven)`
  if (b.type === 'motoring') return `Boat ${b.label} is a sailboat with its engine running, so it is power-driven`
  return `Boat ${b.label} is under sail on ${tackOf(b.heading)} tack (${pointOfSail(b.heading).toLowerCase()})`
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** Why `boat` gives way to exactly the boats it does. */
export function explainBoat(boat: FleetBoat, boats: FleetBoat[]): string {
  const others = boats.filter(o => o !== boat)
  const parts: string[] = [`${describe(boat)}.`]
  const sails = others.filter(underSail)
  const powers = others.filter(o => !underSail(o))
  if (underSail(boat)) {
    const t = tackOf(boat.heading)
    const opp = sails.filter(o => tackOf(o.heading) !== t).map(o => o.label).sort()
    const same = sails.filter(o => tackOf(o.heading) === t)
    const lee = same.filter(o => givesWay(boat, o)).map(o => o.label).sort()
    const wind = same.filter(o => !givesWay(boat, o)).map(o => o.label).sort()
    if (opp.length) parts.push(t === 'port' ? `On port tack it keeps clear of the starboard-tack boats ${list(opp)} (Rule 12).` : `On starboard tack it stands on against the port-tack boats ${list(opp)} (Rule 12).`)
    if (lee.length) parts.push(`${list(lee)} ${lee.length > 1 ? 'are' : 'is'} on the same tack and further downwind (leeward), so ${boat.label} as the windward boat keeps clear (Rule 12).`)
    if (wind.length) parts.push(`${list(wind)} ${wind.length > 1 ? 'are' : 'is'} on the same tack but to windward, so ${wind.length > 1 ? 'they keep' : 'it keeps'} clear of ${boat.label}.`)
    if (powers.length) parts.push(`Power-driven ${list(powers.map(o => o.label).sort())} ${powers.length > 1 ? 'keep' : 'keeps'} clear of a sailing vessel (Rule 18).`)
  } else {
    if (sails.length) parts.push(`A power-driven vessel keeps clear of every boat under sail (Rule 18): ${list(sails.map(o => o.label).sort())}.`)
    for (const p of powers) {
      parts.push(givesWay(boat, p) ? `${p.label} is also power-driven and on ${boat.label}’s starboard side, so ${boat.label} keeps clear (Rule 15).` : `${p.label} is also power-driven, with ${boat.label} on its starboard side, so ${p.label} keeps clear (Rule 15).`)
    }
  }
  const gw = giveWayList(boat, boats)
  parts.push(gw.length ? `So Boat ${boat.label} gives way to ${list(gw)}.` : `So Boat ${boat.label} gives way to no one.`)
  return parts.join(' ')
}

/** The one boat that gives way to nobody, if there is exactly one. */
export function standOnOverAll(boats: FleetBoat[]): FleetBoat | undefined {
  const free = boats.filter(b => giveWayList(b, boats).length === 0)
  return free.length === 1 ? free[0] : undefined
}

/**
 * A random 4- or 5-boat scene: 3–5 sailboats on headings they can actually sail (out of the no-go zone,
 * not dead downwind), at most one power-driven boat, same-tack boats clearly apart up and down the picture.
 */
export function randomFleet(): FleetScenario {
  for (;;) {
    const n = Math.random() < 0.5 ? 4 : 5
    const power = Math.random() < 0.6 ? 1 : 0
    // sailing slots: bearings from which heading to the centre is between 45° and 165° off the wind
    const sailSlots = shuffle([20, 55, 95, 130, -20, -55, -95, -130]).map(b => b + between(-6, 6))
    const bearings: number[] = []
    for (const b of sailSlots) {
      if (bearings.length === n - power) break
      if (bearings.every(o => Math.abs(norm(o - b + 180) - 180) >= 34)) bearings.push(b)
    }
    if (bearings.length < n - power) continue
    const types: FleetBoat['type'][] = bearings.map(() => 'sail')
    if (power) {
      const free = [180, 160, 200, 145, 215].map(b => b + between(-5, 5)).filter(b => bearings.every(o => Math.abs(norm(o - b + 180) - 180) >= 34))
      if (!free.length) continue
      bearings.push(free[0])
      types.push(Math.random() < 0.5 ? 'power' : 'motoring')
    }
    const labels = 'ABCDEFGH'.split('').slice(0, bearings.length)
    const order = shuffle(bearings.map((_, i) => i))
    const boats = order.map((i, k) => onRing(labels[k], bearings[i], types[i])).sort((a, b) => a.label.localeCompare(b.label))
    // same-tack boats must be clearly apart vertically, so "windward" is obvious from the picture
    const sails = boats.filter(underSail)
    const clear = sails.every(a => sails.every(b => a === b || tackOf(a.heading) !== tackOf(b.heading) || Math.abs(a.y - b.y) >= 24))
    if (!clear || !standOnOverAll(boats)) continue
    return { boats }
  }
}
