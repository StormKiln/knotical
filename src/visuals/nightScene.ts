import type { LightVessel } from './spec'
import { norm } from './sailing'
import { seenFrom, type Lamp } from './NavLights'

/** What changes in a night-watch scene (#388): the vessel turns (its aspect to you changes) or its lights are switched (it keeps its heading). */
export interface NightChange {
  vessel?: LightVessel
  aspect?: number
}

/** The seconds a night-watch scene plays for. */
export const NIGHT_SECONDS = 3.5

/** The short way round from one aspect to another, in degrees, -180 to 180. */
export const aspectDelta = (from: number, to: number) => norm(to - from + 180) - 180

const NAME: Record<Lamp['id'], string> = {
  red: 'red sidelight',
  green: 'green sidelight',
  stern: 'white sternlight',
  masthead: 'white masthead light',
  anchor: 'all-round white light',
  torch: 'white light',
  allred: 'all-round red light',
  allgreen: 'all-round green light',
}
const MAST_NAME: Partial<Record<Lamp['id'], string>> = { red: 'red light at the masthead', green: 'green light at the masthead', stern: 'white light at the masthead' }

/** One lamp in words, for a vessel (a tricolour's red is a light at the masthead, not a sidelight). */
export const lampName = (vessel: LightVessel, l: Lamp) => (vessel === 'tricolour' ? MAST_NAME[l.id] : undefined) ?? NAME[l.id]

/** The lamps visible from `aspect`, in words: "red sidelight and green sidelight". */
export function lampWords(vessel: LightVessel, aspect: number): string {
  const names = seenFrom(vessel, aspect).map(l => lampName(vessel, l))
  if (names.length === 0) return 'no lights'
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** A screen reader's equivalent of watching: the lamps seen before and after, never the manoeuvre. */
export function nightLabel(vessel: LightVessel, aspect: number, to: NightChange): string {
  return `Before: ${lampWords(vessel, aspect)}. After: ${lampWords(to.vessel ?? vessel, to.aspect ?? aspect)}.`
}

/** The set of lamps seen, as keys (a tricolour's red is a different lamp from a hull sidelight, as NightView keys them). */
export const lampKeys = (vessel: LightVessel, aspect: number) => seenFrom(vessel, aspect).map(l => `${l.id}@${l.h}`).sort().join('|')

/** Does the picture actually change between the two states? */
export const changes = (vessel: LightVessel, aspect: number, to: NightChange) => lampKeys(vessel, aspect) !== lampKeys(to.vessel ?? vessel, to.aspect ?? aspect)
