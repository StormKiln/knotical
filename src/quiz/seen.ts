import type { HistoryEntry } from '../lib/history'
import { getItemHistory } from '../lib/history'
import type { Question } from './types'
import { questionRef } from './itemId'

const DAY = 86_400_000

/**
 * How worth asking again a history entry is, for a draw that prefers what the student has not seen (#376): lower is
 * asked first. Never answered 0, last answered wrong 1, answered right 2 to 3 with the longest ago nearest 2. With no
 * history every question ranks 0 and the draw is plain random.
 */
export function rankEntry(h: HistoryEntry | undefined, now = Date.now()): number {
  if (!h) return 0
  if (!h.lastOk) return 1
  return 2 + 1 / (1 + Math.max(0, now - h.last) / DAY)
}

/** `rank` for buildQuiz, from the stored history. A question with no known section ranks as unseen. */
export function historyRank(q: Question): number {
  const ref = questionRef(q)
  return rankEntry(ref ? getItemHistory(ref.id) : undefined)
}
