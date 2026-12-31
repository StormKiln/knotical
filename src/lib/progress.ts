import { useSyncExternalStore } from 'react'
import { parseDay, parseHistory, type History } from './srs'
import { parseDrill, type DrillStats } from './drillStats'

export interface Progress {
  best: Record<string, number>
  attempts: Record<string, number>
  visited: Record<string, boolean>
  /** best "check yourself" result per lesson (key `<section>/<lesson>`, percent); kept apart from the section quiz scores */
  checks: Record<string, number>
  /** per-question answer history for the review deck, keyed by question id (see quiz/itemId.ts); see lib/history.ts */
  history: History
  /** the student's exam date as `YYYY-MM-DD`, if they entered one; compresses review gaps */
  examDate?: string
  /** when the exam date was last set or cleared (epoch ms), so synced devices agree on the latest choice */
  examDateAt?: number
  /** when progress was last reset (epoch ms), so a synced device drops what it had from before instead of bringing it back */
  resetAt?: number
  last?: string
  examBest?: number
  /** mock exam attempts, oldest first (epoch ms and percent); the last EXAM_LOG_MAX are kept. Feeds the readiness score. */
  exams?: ExamAttempt[]
  /** quick-drill totals and best streaks (see lib/drillStats.ts); absent until the student has a streak or drills */
  drill?: DrillStats
}

export interface ExamAttempt {
  at: number
  pct: number
}

export const EXAM_LOG_MAX = 12

const KEY = 'knotical:v1'
const empty = (): Progress => ({ best: {}, attempts: {}, visited: {}, checks: {}, history: {} })

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 8.64e15 ? v : undefined)
const clampPct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : undefined)

function mapValues<T>(v: unknown, f: (x: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {}
  if (isRecord(v)) {
    for (const [k, x] of Object.entries(v)) {
      const y = f(x)
      if (y !== undefined) out[k] = y
    }
  }
  return out
}

/** Turn whatever is in storage (missing, corrupt, old, hand-edited) into valid progress. */
export function parseProgress(raw: string | null): Progress {
  let data: unknown
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    return empty()
  }
  if (!isRecord(data)) return empty()
  const p: Progress = {
    best: mapValues(data.best, clampPct),
    attempts: mapValues(data.attempts, x => (typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : undefined)),
    visited: mapValues(data.visited, x => (x === true ? true : undefined)),
    checks: mapValues(data.checks, clampPct),
    // saves from before the review deck have no history: they load with an empty one and keep everything else
    history: parseHistory(data.history),
  }
  if (parseDay(data.examDate) !== undefined) p.examDate = data.examDate as string
  const examDateAt = time(data.examDateAt)
  if (examDateAt !== undefined) p.examDateAt = examDateAt
  const resetAt = time(data.resetAt)
  if (resetAt !== undefined) p.resetAt = resetAt
  if (typeof data.last === 'string') p.last = data.last
  const exam = clampPct(data.examBest)
  if (exam !== undefined) p.examBest = exam
  const exams = parseExams(data.exams)
  if (exams.length) p.exams = exams
  const drill = parseDrill(data.drill)
  if (drill) p.drill = drill
  return p
}

/** Two devices' mock exam logs as one: an attempt both have (an earlier merge) counts once, and the latest EXAM_LOG_MAX are kept. */
export function mergeExams(a: ExamAttempt[] = [], b: ExamAttempt[] = []): ExamAttempt[] {
  const byKey = new Map([...a, ...b].map(x => [`${x.at}:${x.pct}`, x]))
  return [...byKey.values()].sort((x, y) => x.at - y.at).slice(-EXAM_LOG_MAX)
}

function parseExams(v: unknown): ExamAttempt[] {
  if (!Array.isArray(v)) return []
  const out: ExamAttempt[] = []
  for (const x of v) {
    if (!isRecord(x)) continue
    const pct = clampPct(x.pct)
    if (typeof x.at === 'number' && Number.isFinite(x.at) && x.at > 0 && pct !== undefined) out.push({ at: x.at, pct })
  }
  return out.sort((a, b) => a.at - b.at).slice(-EXAM_LOG_MAX)
}

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(KEY))
  } catch {
    return empty() // storage unavailable (private mode, blocked)
  }
}

let state: Progress = load()
const listeners = new Set<() => void>()

// keep several open tabs in step
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return
    state = parseProgress(e.newValue)
    listeners.forEach(l => l())
  })
}

const savedHere = new Set<() => void>()
/** Hear about changes made in this tab (not ones another tab made). Returns the unsubscribe. */
export function onSaved(fn: () => void) {
  savedHere.add(fn)
  return () => void savedHere.delete(fn)
}

function save(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable */
  }
  listeners.forEach(l => l())
  savedHere.forEach(l => l())
}

/** The current progress, outside React. */
export const getProgress = () => state

export function useProgress() {
  return useSyncExternalStore(
    l => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export function markVisited(id: string) {
  if (state.visited[id] && state.last === id) return
  save({ ...state, visited: { ...state.visited, [id]: true }, last: id })
}

export function recordScore(id: string, pct: number) {
  save({
    ...state,
    best: { ...state.best, [id]: Math.max(state.best[id] ?? 0, pct) },
    attempts: { ...state.attempts, [id]: (state.attempts[id] ?? 0) + 1 },
    last: id,
  })
}

/** Record a lesson checkpoint. Deliberately leaves `best`, `attempts` and `last` (the section quiz record) alone. */
export const checkKey = (sectionId: string, lessonId: string) => `${sectionId}/${lessonId}`

export function recordCheck(sectionId: string, lessonId: string, pct: number) {
  const k = checkKey(sectionId, lessonId)
  save({ ...state, checks: { ...state.checks, [k]: Math.max(state.checks[k] ?? 0, pct) } })
}

export function recordExam(pct: number, now = Date.now()) {
  save({ ...state, examBest: Math.max(state.examBest ?? 0, pct), exams: [...(state.exams ?? []), { at: now, pct }].slice(-EXAM_LOG_MAX) })
}

/** Replace the progress with `fn(current)`; the one way other lib modules write to the store. */
export function updateProgress(fn: (p: Progress) => Progress) {
  save(fn(state))
}

/** A reset time that beats every earlier one, even one made by a device whose clock runs ahead. */
export const nextReset = (p: Progress, now = Date.now()) => Math.max(now, (p.resetAt ?? 0) + 1)

export function resetProgress(now = Date.now()) {
  save({ ...empty(), resetAt: nextReset(state, now) })
}

export const PASS = 70
