import { useSyncExternalStore } from 'react'

export interface Progress {
  best: Record<string, number>
  attempts: Record<string, number>
  visited: Record<string, boolean>
  last?: string
  examBest?: number
}

const KEY = 'knotical:v1'
let state: Progress = load()
const listeners = new Set<() => void>()

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { best: {}, attempts: {}, visited: {}, ...JSON.parse(raw) }
  } catch {
    /* storage unavailable */
  }
  return { best: {}, attempts: {}, visited: {} }
}

function save(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable */
  }
  listeners.forEach(l => l())
}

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

export function recordExam(pct: number) {
  save({ ...state, examBest: Math.max(state.examBest ?? 0, pct) })
}

export function resetProgress() {
  save({ best: {}, attempts: {}, visited: {} })
}

export const PASS = 70
