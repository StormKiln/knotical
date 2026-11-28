/** The crew board: snapshots from friends' crew links, saved on this device only. */
import { useSyncExternalStore } from 'react'
import { SECTION_META } from '../content/meta'
import { cleanName, type CrewSummary } from './crew'
import { parseDay } from './srs'

export interface Member extends CrewSummary {
  id: string
}
interface Board {
  /** the name this student last typed for their own link */
  me: string
  members: Member[]
}

const KEY = 'knotical:crew:v1'
export const MAX_MEMBERS = 40
const IDS = new Set(SECTION_META.map(s => s.id))
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const pct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : undefined)

export function parseBoard(raw: string | null): Board {
  let data: unknown
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    return { me: '', members: [] }
  }
  if (!isRecord(data)) return { me: '', members: [] }
  const members: Member[] = []
  const seen = new Set<string>()
  for (const m of Array.isArray(data.members) ? data.members : []) {
    if (!isRecord(m) || typeof m.id !== 'string' || seen.has(m.id) || parseDay(m.day) === undefined) continue
    const best: Record<string, number> = {}
    if (isRecord(m.best)) for (const [k, v] of Object.entries(m.best)) if (IDS.has(k) && pct(v) !== undefined) best[k] = pct(v) as number
    const mock = pct(m.mock)
    seen.add(m.id)
    members.push({ id: m.id, name: cleanName(m.name), best, ...(mock !== undefined ? { mock } : {}), ready: pct(m.ready) ?? 0, day: m.day as string })
    if (members.length >= MAX_MEMBERS) break
  }
  return { me: cleanName(data.me), members }
}

function load(): Board {
  try {
    return parseBoard(localStorage.getItem(KEY))
  } catch {
    return { me: '', members: [] }
  }
}

let state: Board = load()
const listeners = new Set<() => void>()

function save(next: Board) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable */
  }
  listeners.forEach(l => l())
}

export const getBoard = () => state
export const useBoard = () =>
  useSyncExternalStore(
    l => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase()

/** The member who would be updated if `name` were saved (same name, case-insensitive; unnamed links never match). */
export const findByName = (name: string) => (name ? state.members.find(m => sameName(m.name, name)) : undefined)

/** Save a snapshot. A name already on the board updates that sailor; otherwise a new one joins. */
export function saveMember(s: CrewSummary): { member: Member; updated: boolean } | undefined {
  const existing = findByName(s.name)
  if (existing) {
    const member = { ...s, id: existing.id }
    save({ ...state, members: state.members.map(m => (m.id === existing.id ? member : m)) })
    return { member, updated: true }
  }
  if (state.members.length >= MAX_MEMBERS) return undefined
  let n = state.members.length + 1
  while (!s.name && state.members.some(m => sameName(m.name, `Crewmate ${n}`))) n++
  const member: Member = { ...s, name: s.name || `Crewmate ${n}`, id: crypto.randomUUID() }
  save({ ...state, members: [...state.members, member] })
  return { member, updated: false }
}

/** Rename; refuses an empty name or one another sailor already has. */
export function renameMember(id: string, name: string): boolean {
  const n = cleanName(name)
  if (!n || state.members.some(m => m.id !== id && sameName(m.name, n))) return false
  save({ ...state, members: state.members.map(m => (m.id === id ? { ...m, name: n } : m)) })
  return true
}

export const removeMember = (id: string) => save({ ...state, members: state.members.filter(m => m.id !== id) })
export const setMyName = (name: string) => save({ ...state, me: cleanName(name) })
