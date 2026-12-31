/**
 * Spaced repetition for the review deck: pure functions over a per-question history, no storage, no React.
 *
 * A Leitner ladder with five boxes. A correct answer climbs one box, a miss drops the item to box 0. The gap before
 * the next review depends on the box (BOX_GAPS_DAYS). If the student has entered an exam date, each gap is capped
 * at half the days left to the exam (never less than one day), so reviews keep arriving before the exam instead
 * of being scheduled after it.
 *
 * Time is handled in whole local calendar days (`dayOf`): "due tomorrow" means tomorrow morning, not 24 hours
 * after the last answer, so a student who studies each evening finds yesterday's items waiting.
 */

/** Days to wait after an answer that leaves the item in box 1..5. Box 0 (just missed) uses the first gap. */
export const BOX_GAPS_DAYS = [1, 3, 7, 14, 30] as const
export const MAX_BOX = BOX_GAPS_DAYS.length

export interface HistoryEntry {
  /** section the question belongs to */
  sec: string
  /** lesson that teaches it, when the question names one (updated on every answer) */
  lesson?: string
  /** question kind: mcq, tf, fill, ... */
  kind: string
  /** times answered, and how many of those were right */
  attempts: number
  correct: number
  /** Leitner box: 0 = missed last time, 1..5 = consecutive-ish successes */
  box: number
  /** epoch ms of the last answer */
  last: number
  /** whether the last answer was right */
  lastOk: boolean
}

export type History = Record<string, HistoryEntry>

/** The most entries kept; beyond that the ones answered longest ago are dropped. */
export const MAX_ENTRIES = 2500

const MS_DAY = 86_400_000

/** Whole local calendar days since the epoch (DST-safe: built from the local date, not from 24h arithmetic). */
export function dayOf(ts: number): number {
  const d = new Date(ts)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_DAY)
}

/** `YYYY-MM-DD` as a local day number, or undefined when it is not a real date. */
export function parseDay(s: unknown): number | undefined {
  if (typeof s !== 'string') return undefined
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return undefined
  const [y, mo, d] = [+m[1], +m[2], +m[3]]
  const t = Date.UTC(y, mo - 1, d)
  const back = new Date(t)
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return undefined
  return Math.round(t / MS_DAY)
}

/** Local `YYYY-MM-DD` for an epoch ms. */
export function formatDay(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Days from `now` to the exam (0 on the day itself), or undefined when no exam date is set or it has passed. */
export function daysToExam(examDate: string | undefined, now: number): number | undefined {
  const exam = parseDay(examDate)
  if (exam === undefined) return undefined
  const n = exam - dayOf(now)
  return n >= 0 ? n : undefined
}

/** Gap in days after an answer left the item in `box`, compressed so nothing lands after the exam. */
export function gapDays(box: number, lastTs: number, examDate?: string): number {
  const base = BOX_GAPS_DAYS[Math.min(Math.max(box, 1), MAX_BOX) - 1]
  const exam = parseDay(examDate)
  if (exam === undefined) return base
  const left = exam - dayOf(lastTs)
  if (left <= 0) return base // answered on or after the exam day: nothing left to compress for
  return Math.min(base, Math.max(1, Math.floor(left / 2)))
}

/** The local day number this entry comes due. */
export function dueDay(e: Pick<HistoryEntry, 'box' | 'last'>, examDate?: string): number {
  return dayOf(e.last) + gapDays(e.box, e.last, examDate)
}

export const isDue = (e: HistoryEntry, now: number, examDate?: string) => dueDay(e, examDate) <= dayOf(now)

/** The entry after one more answer. `prev` is undefined the first time an item is seen. */
export function applyAnswer(prev: HistoryEntry | undefined, meta: { sec: string; lesson?: string; kind: string }, correct: boolean, now: number): HistoryEntry {
  // a miss starts over; a right answer climbs one box; a first-ever right answer enters at box 2 (3 days), so an exam's worth of known items does not flood tomorrow
  const box = !correct ? 0 : prev ? Math.min(prev.box + 1, MAX_BOX) : 2
  const lesson = meta.lesson ?? prev?.lesson
  return {
    sec: meta.sec,
    ...(lesson ? { lesson } : {}),
    kind: meta.kind,
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    box,
    last: now,
    lastOk: correct,
  }
}

/**
 * Flashcard answers are tracked in the same history (kind "card", ids like `lights:card:1k3x9qa`) so a section's
 * weakness reflects them, but a card is not a question: the review deck cannot ask it, so it is never "due".
 */
export const isCard = (e: Pick<HistoryEntry, 'kind'>) => e.kind === 'card'

export interface DueItem {
  id: string
  entry: HistoryEntry
  /** local day number it came due */
  dueDay: number
  /** whole days past due (0 = due today) */
  overdueDays: number
}

/**
 * Items due on or before `now`, most urgent first: missed last time, then lowest box, then longest overdue,
 * then id (so the order is stable and testable).
 */
export function dueItems(history: History, now: number, examDate?: string, section?: string): DueItem[] {
  const today = dayOf(now)
  const out: DueItem[] = []
  for (const [id, entry] of Object.entries(history)) {
    if ((section && entry.sec !== section) || isCard(entry)) continue
    const d = dueDay(entry, examDate)
    if (d <= today) out.push({ id, entry, dueDay: d, overdueDays: today - d })
  }
  return out.sort(
    (a, b) => Number(a.entry.lastOk) - Number(b.entry.lastOk) || a.entry.box - b.entry.box || b.overdueDays - a.overdueDays || (a.id < b.id ? -1 : 1),
  )
}

/** The soonest future due day across `history`, or undefined when nothing is waiting or everything is due now. */
export function nextDueDay(history: History, now: number, examDate?: string): number | undefined {
  const today = dayOf(now)
  let best: number | undefined
  for (const e of Object.values(history)) {
    if (isCard(e)) continue
    const d = dueDay(e, examDate)
    if (d > today && (best === undefined || d < best)) best = d
  }
  return best
}

export interface Weakness {
  section: string
  /** distinct questions answered in this section */
  seen: number
  /** of those, due today or earlier */
  due: number
  /** of those, missed last time */
  lapsed: number
  /** share of answers that were right, 0..1 (undefined with no answers) */
  accuracy?: number
  /**
   * 0 (solid) .. 1 (weak), or null when there are too few answers (< MIN_EVIDENCE questions) to say.
   * Each question counts 1 - box/5 (so a miss counts fully and a question at box 5 counts nothing), plus a
   * quarter-weight penalty if it is overdue; the result is the mean over the section's questions.
   */
  score: number | null
}

export const MIN_EVIDENCE = 3

export function sectionWeakness(history: History, section: string, now: number, examDate?: string): Weakness {
  const today = dayOf(now)
  let seen = 0
  let due = 0
  let lapsed = 0
  let attempts = 0
  let correct = 0
  let sum = 0
  for (const e of Object.values(history)) {
    if (e.sec !== section) continue
    seen++
    attempts += e.attempts
    correct += e.correct
    if (!e.lastOk) lapsed++
    const overdue = dueDay(e, examDate) <= today
    if (overdue && !isCard(e)) due++
    sum += Math.min(1, 1 - e.box / MAX_BOX + (overdue && e.lastOk ? 0.25 * (e.box / MAX_BOX) : 0))
  }
  return {
    section,
    seen,
    due,
    lapsed,
    accuracy: attempts ? correct / attempts : undefined,
    score: seen >= MIN_EVIDENCE ? Math.round((sum / seen) * 1000) / 1000 : null,
  }
}

/** Sections that have a weakness score, weakest first (ties: more due first, then section id). */
export function weakestSections(history: History, sections: readonly string[], now: number, examDate?: string): Weakness[] {
  return sections
    .map(s => sectionWeakness(history, s, now, examDate))
    .filter(w => w.score !== null)
    .sort((a, b) => b.score! - a.score! || b.due - a.due || (a.section < b.section ? -1 : 1))
}

// ---------- validation and merging (storage, export/import, shared links) ----------

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const nonNegInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e9
const SHORT = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80

/** One entry from untrusted data, or undefined if it cannot be used. Counts are made consistent (correct <= attempts). */
export function parseEntry(v: unknown): HistoryEntry | undefined {
  if (!isRecord(v)) return undefined
  const { sec, lesson, kind, attempts, correct, box, last, lastOk } = v
  if (!SHORT(sec) || !SHORT(kind) || !nonNegInt(attempts) || attempts < 1 || !nonNegInt(correct) || !nonNegInt(box)) return undefined
  if (typeof last !== 'number' || !Number.isFinite(last) || last < 0 || last > 8.64e15) return undefined
  return {
    sec,
    ...(SHORT(lesson) ? { lesson } : {}),
    kind,
    attempts,
    correct: Math.min(correct, attempts),
    box: Math.min(box, MAX_BOX),
    last,
    lastOk: lastOk === true,
  }
}

/** A history from untrusted data: bad entries are dropped, the rest kept, newest `MAX_ENTRIES` at most. */
export function parseHistory(v: unknown): History {
  const out: History = {}
  if (!isRecord(v)) return out
  for (const [id, raw] of Object.entries(v)) {
    if (!SHORT(id)) continue
    const e = parseEntry(raw)
    if (e) out[id] = e
  }
  return capHistory(out)
}

/** Keep the `max` most recently answered entries. */
export function capHistory(h: History, max = MAX_ENTRIES): History {
  const ids = Object.keys(h)
  if (ids.length <= max) return h
  ids.sort((a, b) => h[b].last - h[a].last || (a < b ? -1 : 1))
  return Object.fromEntries(ids.slice(0, max).map(id => [id, h[id]]))
}

/** Which of two devices' entries was answered later. The tie-breaks only have to pick the same one from either side. */
function newerEntry(a: HistoryEntry, b: HistoryEntry): HistoryEntry {
  const d = a.last - b.last || a.attempts - b.attempts || b.box - a.box
  return d > 0 || (d === 0 && JSON.stringify(a) >= JSON.stringify(b)) ? a : b
}

/**
 * One question answered on two devices: the later answer decides the box and when it is next due (a miss on the phone
 * today beats last week's streak on the laptop); the attempt counts come from the side with more of them.
 */
export function mergeEntry(a: HistoryEntry, b: HistoryEntry): HistoryEntry {
  const newer = newerEntry(a, b)
  const more = a.attempts - b.attempts || a.correct - b.correct
  const { attempts, correct } = more >= 0 ? a : b
  return { ...newer, attempts, correct }
}

/** Combine two histories (two devices), question by question. The result is the same whichever side merges. */
export function mergeHistory(a: History, b: History): History {
  const out: History = { ...a }
  for (const [id, e] of Object.entries(b)) {
    const m = out[id]
    out[id] = m ? mergeEntry(m, e) : e
  }
  return capHistory(out)
}
