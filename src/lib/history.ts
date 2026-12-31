/**
 * The per-question history API. Everything that wants to know "how have I done on this question / this section,
 * and what is due" goes through here (the review deck, "what to study next", flashcards, share-by-link).
 *
 * It is content-free (it knows section ids and question ids, not question text), so the home page can use it
 * without pulling in the question banks. Question ids come from `questionId` in quiz/itemId.ts.
 *
 * Reads:  getItemHistory(id), dueItems({ section?, limit? }), dueCount(section?), nextDue(),
 *         sectionWeakness(section), weakestSections(n), useReviewSummary()
 * Writes: recordAnswer(id, meta, correct), setExamDate(date | undefined), importHistory(...)
 * Export: exportHistory() / parseHistoryExport(raw) / importHistory(parsed, 'merge' | 'replace')
 */
import { useEffect, useMemo, useState } from 'react'
import { getProgress, updateProgress, useProgress } from './progress'
import {
  MAX_BOX,
  applyAnswer,
  capHistory,
  dayOf,
  daysToExam as daysToExamAt,
  dueDay as dueDayOf,
  dueItems as dueItemsOf,
  isCard,
  mergeHistory,
  nextDueDay,
  parseDay,
  parseHistory,
  sectionWeakness as sectionWeaknessOf,
  weakestSections as weakestSectionsOf,
  type DueItem,
  type History,
  type HistoryEntry,
  type Weakness,
} from './srs'
import { SECTION_META } from '../content/meta'

export type { DueItem, History, HistoryEntry, Weakness } from './srs'
export { BOX_GAPS_DAYS, MAX_BOX, formatDay, dayOf } from './srs'

/** Everything the scheduler needs to know about the question that was answered. */
export interface AnswerMeta {
  sec: string
  lesson?: string
  kind: string
}

export const getItemHistory = (id: string): HistoryEntry | undefined => getProgress().history[id]

/** Record one answer. `now` is injectable for tests. */
export function recordAnswer(id: string, meta: AnswerMeta, correct: boolean, now = Date.now()) {
  updateProgress(p => ({ ...p, history: capHistory({ ...p.history, [id]: applyAnswer(p.history[id], meta, correct, now) }) }))
}

/** Drop history entries (questions that no longer exist). */
export function forgetItems(ids: string[]) {
  if (!ids.length) return
  updateProgress(p => {
    const history = { ...p.history }
    for (const id of ids) delete history[id]
    return { ...p, history }
  })
}

/** Set or clear (undefined / invalid) the exam date, `YYYY-MM-DD`. */
export function setExamDate(date: string | undefined, now = Date.now()) {
  updateProgress(p => {
    const { examDate: _drop, ...rest } = p
    const examDateAt = Math.max(now, (p.examDateAt ?? 0) + 1)
    return parseDay(date) === undefined ? { ...rest, examDateAt } : { ...rest, examDate: date, examDateAt }
  })
}

export const getExamDate = () => getProgress().examDate

/** Whole days until the exam (0 = today), undefined when no exam date or it has passed. */
export const daysToExam = (now = Date.now()) => daysToExamAt(getProgress().examDate, now)

/** Questions due now or overdue, most urgent first. */
export function dueItems(opts: { now?: number; section?: string; limit?: number } = {}): DueItem[] {
  const p = getProgress()
  const all = dueItemsOf(p.history, opts.now ?? Date.now(), p.examDate, opts.section)
  return opts.limit === undefined ? all : all.slice(0, opts.limit)
}

/** The `limit` shakiest tracked questions whether due or not (missed last time first, then lowest box, then least recent). */
export function weakItems(limit: number, section?: string): DueItem[] {
  const p = getProgress()
  const today = dayOf(Date.now())
  return Object.entries(p.history)
    .filter(([, e]) => !isCard(e) && (!section || e.sec === section))
    .sort(([ia, a], [ib, b]) => Number(a.lastOk) - Number(b.lastOk) || a.box - b.box || a.last - b.last || (ia < ib ? -1 : 1))
    .slice(0, limit)
    .map(([id, entry]) => {
      const d = dueDayOf(entry, p.examDate)
      return { id, entry, dueDay: d, overdueDays: Math.max(0, today - d) }
    })
}

export const dueCount = (section?: string, now = Date.now()) => dueItems({ now, section }).length

/** Local day number of the next review that is not yet due, or undefined. */
export const nextDue = (now = Date.now()) => nextDueDay(getProgress().history, now, getProgress().examDate)

/** 0 (solid) .. 1 (weak) per section; `score` is null until there are enough answers to judge. */
export const sectionWeakness = (section: string, now = Date.now()): Weakness => sectionWeaknessOf(getProgress().history, section, now, getProgress().examDate)

/** Sections with a weakness score, weakest first; `n` limits the list. */
export function weakestSections(n = Infinity, now = Date.now()): Weakness[] {
  const p = getProgress()
  return weakestSectionsOf(p.history, SECTION_META.map(s => s.id), now, p.examDate).slice(0, n)
}

export interface ReviewSummary {
  /** questions answered at least once */
  tracked: number
  due: DueItem[]
  /** days until the next not-yet-due review (relative to today), undefined if none */
  nextInDays?: number
  weakest: Weakness[]
  examDate?: string
  daysToExam?: number
  /** questions in each Leitner box: index 0 = missed last time, 1..5 */
  boxCounts: number[]
  /** due count per section id */
  dueBySection: Record<string, number>
}

/** The current time, refreshed when the tab regains focus (so a tab left open overnight shows the new day). */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(n => (dayOf(n) === dayOf(Date.now()) ? n : Date.now()))
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => {
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
    }
  }, [])
  return now
}

/** The review state as React state: re-renders when the history or exam date changes. */
export function useReviewSummary(): ReviewSummary {
  const { history, examDate } = useProgress()
  const now = useNow()
  return useMemo(() => {
    const due = dueItemsOf(history, now, examDate)
    const next = nextDueDay(history, now, examDate)
    const dueBySection: Record<string, number> = {}
    for (const d of due) dueBySection[d.entry.sec] = (dueBySection[d.entry.sec] ?? 0) + 1
    return {
      tracked: Object.values(history).filter(e => !isCard(e)).length,
      due,
      nextInDays: next === undefined ? undefined : next - dayOf(now),
      weakest: weakestSectionsOf(history, SECTION_META.map(s => s.id), now, examDate),
      examDate,
      daysToExam: daysToExamAt(examDate, now),
      boxCounts: Array.from({ length: MAX_BOX + 1 }, (_, b) => Object.values(history).filter(e => !isCard(e) && e.box === b).length),
      dueBySection,
    }
  }, [history, examDate, now])
}

// ---------- export / import ----------

/** The portable shape: also what a share link or a device-to-device transfer carries. */
export interface HistoryExport {
  version: 1
  examDate?: string
  history: History
}

export function exportHistory(): HistoryExport {
  const { history, examDate } = getProgress()
  return { version: 1, ...(examDate ? { examDate } : {}), history }
}

/** Validate untrusted export data (an object or a JSON string). Never throws; returns undefined if unusable. */
export function parseHistoryExport(raw: unknown): HistoryExport | undefined {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return undefined
    }
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return undefined
  const d = data as Record<string, unknown>
  if (d.version !== 1) return undefined
  const history = parseHistory(d.history)
  const examDate = parseDay(d.examDate) !== undefined ? (d.examDate as string) : undefined
  return { version: 1, ...(examDate ? { examDate } : {}), history }
}

/** Bring validated export data into this device: merge keeps the richer side per question, replace swaps it wholesale. */
export function importHistory(data: HistoryExport, mode: 'merge' | 'replace' = 'merge') {
  updateProgress(p => {
    const history = mode === 'replace' ? data.history : mergeHistory(p.history, data.history)
    const examDate = data.examDate ?? (mode === 'replace' ? undefined : p.examDate)
    const { examDate: _drop, ...rest } = p
    return { ...rest, history, ...(examDate ? { examDate } : {}) }
  })
}
