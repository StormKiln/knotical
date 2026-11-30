/**
 * Crew overboard, first actions: the timed crew-roles drill (#415).
 * The roles and what each one does are the lesson's own (sectionsE “cob”, from COB_ROLES): the person who sees the
 * crew member go shouts and becomes the spotter, who keeps eyes and an arm on them and stays the spotter all the way
 * through; the helm turns straight onto a beam reach; the crew throw buoyant things at once. Pure state, no clock:
 * every call is handed the time (in ms) it happened.
 */

export type RoleId = 'spotter' | 'helm' | 'thrower' | 'trimmer' | 'line'

export interface DrillRole {
  id: RoleId
  name: string
  /** the lesson's words for the job (Who does what) */
  job: string
}

/** In the order a crew of 3, 4 or 5 takes them: a crew of n uses the first n. */
export const DRILL_ROLES: DrillRole[] = [
  { id: 'spotter', name: 'Spotter', job: 'Keeps eyes on the person, with an arm pointing at them, until they’re back at the boat.' },
  { id: 'helm', name: 'Helm', job: 'Turns straight onto a beam reach without waiting for the sails to be trimmed, and keeps the person in sight.' },
  { id: 'thrower', name: 'Thrower', job: 'Throws buoyant things at once and shouts “Are you OK?”' },
  { id: 'trimmer', name: 'Sail trimmer', job: 'Trims the sails to each call.' },
  { id: 'line', name: 'Heaving line', job: 'Gets the heaving line ready on the windward side, ready to throw it.' },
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
  crewId: string
  /** ms after the alarm */
  at: number
}

export interface Drill {
  crew: Member[]
  roles: DrillRole[]
  /** the crew member who saw the person go */
  sawId: string
  startedAt: number | null
  finishedAt: number | null
  /** the current holder of each role */
  held: Partial<Record<RoleId, Placement>>
  /** every naming, in order, so the debrief can see changes */
  log: { role: RoleId; crewId: string; at: number }[]
}

/** A new drill; `sawIndex` picks who saw the person go (the app passes a random one). */
export function newDrill(size: CrewSize, sawIndex: number): Drill {
  const crew = NAMES.slice(0, size).map(name => ({ id: name.toLowerCase(), name }))
  return { crew, roles: DRILL_ROLES.slice(0, size), sawId: crew[sawIndex % size].id, startedAt: null, finishedAt: null, held: {}, log: [] }
}

export const start = (d: Drill, now: number): Drill => (d.startedAt === null ? { ...d, startedAt: now } : d)

export const isRunning = (d: Drill) => d.startedAt !== null && d.finishedAt === null

/** Give `role` to `crewId`. A person holds one role, so whatever they held before is empty again. */
export function assign(d: Drill, role: RoleId, crewId: string, now: number): Drill {
  if (!isRunning(d) || d.startedAt === null) return d
  if (d.held[role]?.crewId === crewId) return d
  const at = now - d.startedAt
  const held: Drill['held'] = {}
  for (const r of d.roles) {
    const h = d.held[r.id]
    if (h && h.crewId !== crewId && r.id !== role) held[r.id] = h
  }
  held[role] = { crewId, at }
  const done = d.roles.every(r => held[r.id])
  return { ...d, held, log: [...d.log, { role, crewId, at }], finishedAt: done ? now : null }
}

/** The role a person holds, if any. */
export const roleOf = (d: Drill, crewId: string): DrillRole | undefined => d.roles.find(r => d.held[r.id]?.crewId === crewId)

/** The first role (in the usual order) nobody holds, or undefined when every role is named. */
export const nextOpen = (d: Drill): RoleId | undefined => d.roles.find(r => !d.held[r.id])?.id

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
 * What the drill shows afterwards. Only three things are judged, and each comes from the lesson: the spotter is the
 * person who saw them go, the spotter stays the same person, and the spotter is named before anything else
 * (the aim is never to lose sight of them). The other roles are just timed.
 */
export function debrief(d: Drill): Finding[] {
  const out: Finding[] = []
  const spotterNamings = d.log.filter(l => l.role === 'spotter')
  const first = spotterNamings[0]
  if (!first) return out
  const others = d.log.filter(l => l.role !== 'spotter' && l.at < first.at)
  if (others.length > 0) out.push({ tone: 'slip', text: `No spotter for ${secs(first.at)} s: with nobody pointing at the person, they can be lost from sight. The spotter comes first.` })
  else out.push({ tone: 'ok', text: `Spotter named first, after ${secs(first.at)} s.` })
  const spotter = d.held.spotter
  if (spotter && spotter.crewId !== d.sawId) out.push({ tone: 'slip', text: `${name(d, d.sawId)} saw the person go. Whoever sees them go shouts “Crew overboard!” and becomes the spotter, so ${name(d, d.sawId)} was the one to name.` })
  else if (spotter) out.push({ tone: 'ok', text: `${name(d, d.sawId)} saw them go and became the spotter.` })
  if (spotterNamings.length > 1) out.push({ tone: 'slip', text: `The spotter changed ${spotterNamings.length - 1} ${spotterNamings.length === 2 ? 'time' : 'times'}. Keep the same spotter all the way through.` })
  return out
}
