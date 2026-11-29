import { getProgress, updateProgress, useProgress } from './progress'
import { emptyDrill, withBestStreak, withDrillAnswer, type DrillStats } from './drillStats'

export { QUIZ_KEY } from './drillStats'
export type { DrillStats } from './drillStats'

/** Drill and streak numbers, reactive. */
export const useDrillStats = (): DrillStats => useProgress().drill ?? emptyDrill()

export const getDrillStats = (): DrillStats => getProgress().drill ?? emptyDrill()

/** Remember `n` as the best streak for `key` if it beats the old one (no write otherwise). */
export function recordStreak(key: string, n: number) {
  if (n <= (getProgress().drill?.best[key] ?? 0)) return
  updateProgress(p => ({ ...p, drill: withBestStreak(p.drill, key, n) }))
}

/** Count one quick-drill answer for the skill. */
export function recordDrillAnswer(skill: string, correct: boolean) {
  updateProgress(p => ({ ...p, drill: withDrillAnswer(p.drill, skill, correct) }))
}

export function setHideStreaks(hide: boolean) {
  updateProgress(p => {
    const next = { ...(p.drill ?? emptyDrill()) }
    if (hide) next.hideStreaks = true
    else delete next.hideStreaks
    return { ...p, drill: next }
  })
}
