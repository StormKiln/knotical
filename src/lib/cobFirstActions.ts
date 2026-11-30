/**
 * Crew overboard, first actions: the timed crew-roles drill (#415).
 * The roles are the lesson's three (sectionsE “cob”, COB_ROLES): spotter, helm and crew. Whoever sees the person go
 * shouts “Crew overboard!” and becomes the spotter, and stays the spotter all the way through; the helm turns onto a
 * beam reach and calls each step; everyone else is crew, who throw buoyant things, trim and ready the heaving line.
 * There is one helm; spare crew can be extra spotters, as the lesson says, so long as someone is still crew. Pure state, no clock: every call is handed the time (in
 * ms) it happened.
 */
import { COB_ROLES } from '../content/terms'

export type RoleId = 'spotter' | 'helm' | 'crew'

export interface DrillRole {
  id: RoleId
  name: string
  /** short reminders, each in the lesson's own words (a test keeps them in COB_ROLES) */
  duties: string[]
  /** only one person holds it */
  single: boolean
}

const roleName = (i: number) => COB_ROLES[i][0]

/** The lesson's three roles, in the order the drill asks for them. */
export const DRILL_ROLES: DrillRole[] = [
  { id: 'spotter', name: roleName(0), single: false, duties: ['Keep your eyes on the person, with an arm pointing at them, until they’re back at the boat', 'spare crew can be extra spotters'] },
  { id: 'helm', name: roleName(1), single: true, duties: ['Turns straight onto a beam reach', 'calls each step of the manoeuvre'] },
  { id: 'crew', name: roleName(2), single: false, duties: ['Throw buoyant things at once and shout “Are you OK?”', 'trim the sails to each call', 'get the heaving line ready on the windward side'] },
]

export const CREW_SIZES = [3, 4, 5] as const
export type CrewSize = (typeof CREW_SIZES)[number]

/** Fictional first names; the deck is the same for everyone. */
const NAMES = ['Ash', 'Bea', 'Cal', 'Dev', 'Eli']

export interface Member {
  id: string
  name: string
}

export interface Placement {
  role: RoleId
  /** ms after the alarm */
  at: number
}

export interface Drill {
  crew: Member[]
  /** the crew member who saw the person go */
  sawId: string
  startedAt: number | null
  finishedAt: number | null
  /** each person's current role */
  placed: Record<string, Placement>
  /** every naming, in order, so the debrief can see changes */
  log: { role: RoleId; crewId: string; at: number }[]
}

/** A new drill; `sawIndex` picks who saw the person go (the app passes a random one). */
export function newDrill(size: CrewSize, sawIndex: number): Drill {
  const crew = NAMES.slice(0, size).map(name => ({ id: name.toLowerCase(), name }))
  return { crew, sawId: crew[sawIndex % size].id, startedAt: null, finishedAt: null, placed: {}, log: [] }
}

export const start = (d: Drill, now: number): Drill => (d.startedAt === null ? { ...d, startedAt: now } : d)

export const isRunning = (d: Drill) => d.startedAt !== null && d.finishedAt === null

export const roleById = (id: RoleId) => DRILL_ROLES.find(r => r.id === id)!

/** Who holds `role` now (several for crew). */
export const holders = (d: Drill, role: RoleId): string[] => d.crew.filter(m => d.placed[m.id]?.role === role).map(m => m.id)

/** The role a person holds, if any. */
export const roleOf = (d: Drill, crewId: string): DrillRole | undefined => {
  const p = d.placed[crewId]
  return p ? roleById(p.role) : undefined
}

/** What still needs naming: the spotter, then the helm, then crew (at least one, and anyone left); undefined when done. */
export function nextOpen(d: Drill): RoleId | undefined {
  if (holders(d, 'spotter').length === 0) return 'spotter'
  if (holders(d, 'helm').length === 0) return 'helm'
  if (holders(d, 'crew').length === 0 || d.crew.some(m => !d.placed[m.id])) return 'crew'
  return undefined
}

/**
 * Give `role` to `crewId`. A person holds one role, so a new one replaces theirs; the helm is one person, so naming
 * someone else leaves the previous helm with no role. A second spotter is an extra one: the first keeps the job.
 */
export function assign(d: Drill, role: RoleId, crewId: string, now: number): Drill {
  if (!isRunning(d) || d.startedAt === null) return d
  if (d.placed[crewId]?.role === role) return d
  const at = now - d.startedAt
  const placed: Drill['placed'] = {}
  for (const [id, p] of Object.entries(d.placed)) if (id !== crewId && !(roleById(role).single && p.role === role)) placed[id] = p
  placed[crewId] = { role, at }
  const next = { ...d, placed, log: [...d.log, { role, crewId, at }] }
  return { ...next, finishedAt: nextOpen(next) === undefined ? now : null }
}

/** Seconds, one decimal place: 6.4 */
export const secs = (ms: number) => (Math.round(ms / 100) / 10).toFixed(1)

/** m:ss for the running clock */
export function clock(ms: number) {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export interface Finding {
  tone: 'ok' | 'slip'
  text: string
}

const name = (d: Drill, id: string) => d.crew.find(m => m.id === id)?.name ?? id

/**
 * What the drill shows afterwards. Only the spotter is judged, on the lesson's three points: whoever sees the person
 * go shouts and becomes the spotter (so at once, and that person), and the spotter stays the same all the way
 * through (extra spotters are fine). The other roles are just timed.
 */
export function debrief(d: Drill): Finding[] {
  const out: Finding[] = []
  const spotterNamings = d.log.filter(l => l.role === 'spotter')
  const first = spotterNamings[0]
  if (!first) return out
  const before = d.log.filter(l => l.role !== 'spotter' && l.at < first.at)
  if (before.length > 0) out.push({ tone: 'slip', text: `No spotter for ${secs(first.at)} s: with nobody keeping their eyes on the person and pointing, they can be lost from sight. Whoever sees them go becomes the spotter as they shout.` })
  else out.push({ tone: 'ok', text: `Spotter named first, after ${secs(first.at)} s.` })
  const spotter = first.crewId
  if (spotter !== d.sawId) out.push({ tone: 'slip', text: `${name(d, d.sawId)} saw the person go. Whoever sees them go shouts “Crew overboard!” and becomes the spotter, so ${name(d, d.sawId)} was the one to name.` })
  else out.push({ tone: 'ok', text: `${name(d, d.sawId)} saw them go and became the spotter.` })
  if (d.placed[spotter]?.role !== 'spotter') out.push({ tone: 'slip', text: `${name(d, spotter)}, the first spotter, was moved to another role. Keep the same spotter all the way through; spare crew can be extra spotters.` })
  return out
}
