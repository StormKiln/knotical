/**
 * An illustrative model of a 6–10 m sloop going to windward: how heel, weather helm, leeway and speed respond
 * to wind strength and sail area. The numbers are for teaching the shape of the curve (more sail is not always
 * faster), not performance figures for any real boat.
 */

export type SailPlanId = 'full' | 'depower' | 'headsail' | 'reef1' | 'reef2'

export interface SailPlan {
  id: SailPlanId
  label: string
  /** effective sail power relative to full, flat-out sail */
  power: number
  /** how far down the mainsail the head comes (0 = full hoist), for drawing */
  mainDrop: number
  /** headsail size relative to the full genoa, for drawing */
  jib: number
}

/** In the order of the reef lesson's sequence. */
export const SAIL_PLANS: SailPlan[] = [
  { id: 'full', label: 'Full sail', power: 1, mainDrop: 0, jib: 1 },
  { id: 'depower', label: 'Depowered', power: 0.82, mainDrop: 0, jib: 1 },
  { id: 'headsail', label: 'Headsail reduced', power: 0.66, mainDrop: 0, jib: 0.7 },
  { id: 'reef1', label: 'First reef', power: 0.5, mainDrop: 0.2, jib: 0.7 },
  { id: 'reef2', label: 'Second reef', power: 0.36, mainDrop: 0.36, jib: 0.5 },
]

export const plan = (id: SailPlanId) => SAIL_PLANS.find(p => p.id === id)!

/** Above these, the handout's two signs say reduce sail. */
export const EXCESSIVE_HEEL = 25
export const STRONG_HELM = 10

const HULL_SPEED = 6.2

export interface HeelState {
  heel: number
  /** tiller angle to windward needed to hold a straight course */
  helm: number
  leeway: number
  speed: number
  excessiveHeel: boolean
  strongHelm: boolean
}

export function heelState(kn: number, id: SailPlanId): HeelState {
  const p = plan(id)
  const w = Math.max(0, kn)
  const heel = 46 * (1 - Math.exp(-(w * w * p.power) / 420))
  const over = Math.max(0, heel - 18)
  const helm = (w > 0 ? 1 : 0) + heel * 0.3 + over * 0.35
  const leeway = (w > 0 ? 2 : 0) + heel * 0.08 + over * 0.3
  const drive = HULL_SPEED * (1 - Math.exp(-(w * Math.sqrt(p.power)) / 7))
  const drag = Math.min(0.7, over * 0.022 + Math.max(0, helm - 8) * 0.01)
  return { heel, helm, leeway, speed: drive * (1 - drag), excessiveHeel: heel > EXCESSIVE_HEEL, strongHelm: helm > STRONG_HELM }
}

/** The fastest sail plan for this wind that keeps both signs away (the full plan when nothing is needed). */
export function bestPlan(kn: number): SailPlanId {
  const ok = SAIL_PLANS.filter(p => {
    const s = heelState(kn, p.id)
    return !s.excessiveHeel && !s.strongHelm
  })
  const pool = ok.length ? ok : [SAIL_PLANS[SAIL_PLANS.length - 1]]
  return pool.reduce((a, b) => (heelState(kn, b.id).speed > heelState(kn, a.id).speed ? b : a)).id
}
