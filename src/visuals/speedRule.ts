/**
 * The shoreline speed rule of the Vessel Operation Restriction Regulations (SOR/2008-120, s. 2(7)–(9)), as taught in the
 * `regs` lesson `speed` (#197). Section IV Part B slide 10 names the older "Boating Restriction Regulations", which the
 * VORR replaced in 2008.
 */

/** No power-driven or electrically propelled vessel above this speed… */
export const SHORE_KMH = 10
/** …within this distance of shore, in the waters below. */
export const SHORE_M = 30

/** Where the rule applies (VORR s. 2(7)). Quebec is not on the list: it is not a Canada-wide rule. */
export const SHORE_RULE_WATERS = ['All waters in Ontario, Manitoba, Saskatchewan and Alberta', 'Rivers and lakes in British Columbia and Nova Scotia', 'Other waters listed in the regulations']

/** Kinds of water the diagram can show: the first is where the rule applies, the rest are its exceptions (s. 2(8)–(9)). */
export type SpeedWater = 'lake' | 'canal' | 'river' | 'channel' | 'ski'

export const WATERS: Record<SpeedWater, { label: string; applies: boolean; why: string }> = {
  lake: { label: 'Ontario lake', applies: true, why: `The shoreline rule applies: no more than ${SHORE_KMH} km/h within ${SHORE_M} m of shore.` },
  canal: { label: 'Canal', applies: false, why: 'Canals are exempt from the shoreline rule: they have their own posted limits (Parks Canada sets the Rideau Canal’s).' },
  river: { label: 'River under 100 m wide', applies: false, why: 'Rivers under 100 m wide are exempt: every boat would be within 30 m of a shore. Watch for posted local limits.' },
  channel: { label: 'Buoyed channel', applies: false, why: 'Buoyed channels are exempt, so traffic can keep moving along a marked route. Posted limits still apply.' },
  ski: { label: 'Towing a skier', applies: false, why: 'Towing a water-skier on a course straight out from shore (at right angles to it) is exempt, so the skier can start from the beach.' },
}

export const WATER_ORDER: SpeedWater[] = ['lake', 'canal', 'river', 'channel', 'ski']

/** Is this speed legal this far off the shore under the shoreline rule? Posted local limits aside. */
export function shoreLegal(water: SpeedWater, distM: number, kmh: number): boolean {
  return !WATERS[water].applies || distM > SHORE_M || kmh <= SHORE_KMH
}

/** One-line verdict for the diagram and the quiz explanation. */
export function shoreVerdict(water: SpeedWater, distM: number, kmh: number): string {
  if (!WATERS[water].applies) return WATERS[water].why
  if (distM > SHORE_M) return `${distM} m off is outside the ${SHORE_M} m band, so the shoreline rule doesn’t limit you (a safe speed and your wake still do).`
  if (kmh <= SHORE_KMH) return `${kmh} km/h within ${SHORE_M} m of shore is within the ${SHORE_KMH} km/h limit.`
  return `Too fast: within ${SHORE_M} m of shore the limit is ${SHORE_KMH} km/h, and this boat is doing ${kmh} km/h.`
}
