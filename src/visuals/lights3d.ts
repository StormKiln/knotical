import type { LightVessel } from './spec'
import { ARCS, arcSpan, lampsFor, visible, type Lamp, type SectorLamp } from './NavLights'
import { lampWords } from './nightScene'
import { norm } from './sailing'

/**
 * The 3D night-lights scene's logic (#432), with no three.js in it. Everything here is derived from NavLights
 * (`lampsFor`, `ARCS`, `visible`) and nightScene (`lampWords`), the same data the 2D LightsExplorer and NightView
 * draw from, so the 3D view can't disagree with the 2D one.
 *
 * Frames: a vessel's own frame is x to starboard, y forward (the bow), h up (NavLights). In the 3D scene that is
 * three.js x = px, y = h, z = -py, and the camera (the observer) sits on +z looking at the vessel.
 */

/** Plain-English name for a bearing around the vessel, 0 = dead ahead, clockwise. */
export function aspectName(a: number) {
  const names = ['Ahead', 'Starboard bow', 'Starboard beam', 'Starboard quarter', 'Astern', 'Port quarter', 'Port beam', 'Port bow']
  return names[Math.round(norm(a) / 45) % 8]
}

/** What the observer sees from relative bearing `aspect`, in words, for the readout under the scene. */
export function lightsReadout(vessel: LightVessel, aspect: number): string {
  const a = Math.round(norm(aspect))
  const name = aspectName(a).toLowerCase()
  return `From ${name === 'ahead' || name === 'astern' ? name : `the ${name}`} (${a}°) you see: ${lampWords(vessel, a)}.`
}

export interface Lamp3D extends Lamp {
  /** unique per vessel: a tricolour's red sector and a hull sidelight are different lamps (as NightView keys them) */
  key: string
  /** three.js position in the vessel's frame */
  pos: [number, number, number]
}

export const lamps3d = (vessel: LightVessel): Lamp3D[] => lampsFor(vessel).map(l => ({ ...l, key: `${l.id}@${l.h}`, pos: [l.px, l.h, -l.py] }))

/** The keys of the lamps the 3D scene lights for an observer at `aspect` (the scene sets each lamp's visibility this way). */
export const litKeys = (vessel: LightVessel, aspect: number) =>
  lamps3d(vessel)
    .filter(l => visible(l.id, aspect))
    .map(l => l.key)
    .sort()

/** The vessel's turn about the vertical (radians) that puts an observer at relative bearing `aspect` on the camera's side (+z). */
export const vesselYaw = (aspect: number) => ((norm(aspect) + 180) * Math.PI) / 180

/**
 * A three.js CircleGeometry's thetaStart and thetaLength for the arc a lamp shines over, once the circle is laid flat
 * (rotated -90° about x): bearing β then points along (sin β, 0, -cos β), so θ = 90° - β, and clockwise is decreasing θ.
 */
export function arcTheta(arc: { from: number; to: number }) {
  const span = arcSpan(arc)
  return { start: ((90 - arc.from - span) * Math.PI) / 180, length: (span * Math.PI) / 180 }
}

export type Fan = { kind: 'sector'; id: SectorLamp; color: string; from: number; to: number; r: number } | { kind: 'round'; id: Lamp['id']; color: string; r: number; ring: boolean }

/** radius of the sidelight and sternlight fans on the water, in scene units (a hull is 10 long) */
export const FAN_R = 12

const SECTOR_R: Record<SectorLamp, number> = { green: FAN_R, red: FAN_R, stern: FAN_R, masthead: FAN_R * 1.15 }
const ROUND: Partial<Record<Lamp['id'], { r: number; ring: boolean }>> = {
  anchor: { r: FAN_R, ring: false },
  torch: { r: FAN_R * 0.6, ring: false },
  allred: { r: FAN_R * 1.3, ring: true },
  allgreen: { r: FAN_R * 1.23, ring: true },
}

/** The arcs to lay on the water round a vessel, one per kind of lamp it shows (as ArcView draws them from above). */
export function fansFor(vessel: LightVessel): Fan[] {
  const seen = new Set<Lamp['id']>()
  const out: Fan[] = []
  for (const l of lampsFor(vessel)) {
    if (seen.has(l.id)) continue
    seen.add(l.id)
    if (l.id in ARCS) {
      const id = l.id as SectorLamp
      out.push({ kind: 'sector', id, color: l.color, ...ARCS[id], r: SECTOR_R[id] })
    } else {
      const r = ROUND[l.id]
      if (r) out.push({ kind: 'round', id: l.id, color: l.color, ...r })
    }
  }
  return out
}

/** The bearing after a drag of `dx` pixels across a stage `width` wide: a full width is half a circle. Dragging right moves you clockwise round the vessel. */
export const dragAspect = (start: number, dx: number, width: number) => Math.round(norm(start + (dx / Math.max(1, width)) * 180))
