/**
 * Exam readiness and "what to study next": pure functions of the student's progress, no storage, no React
 * (apart from the small `useReadiness` hook at the bottom). Same inputs, same answer, so it is easy to test and
 * safe for other screens (crew sharing) to import.
 *
 * The score is a weighted sum of four components, each 0..1 and each shown to the student:
 *   coverage   sections whose quiz is passed                 25%
 *   recall     how well the questions answered stick         30%  (1 - weakness per section, unseen sections count 0)
 *   mock       mean of the last two mock exams               35%
 *   freshness  how recently they studied                     10%  (linear over the decay window)
 *
 * The decay window is about three weeks (21 days). With an exam date set it shrinks towards the exam (never below
 * a week, never above three), so the score asks for fresher practice as the exam approaches.
 *
 * "Ready" is gated: the two most recent mock exams must both be at least PASS (70%) and recent (within 28 days).
 * Without that, the best level is "close", however high the number.
 */
import { useMemo } from 'react'
import { SECTION_META } from '../content/meta'
import { PASS, useProgress, type Progress } from './progress'
import { useNow } from './history'
import { dayOf, dueItems, daysToExam, sectionWeakness, type History } from './srs'

export const WEIGHTS = { coverage: 0.25, recall: 0.3, mock: 0.35, freshness: 0.1 } as const
export const DECAY_DAYS = 21
export const MOCK_RECENT_DAYS = 28
/** A section this weak (0 solid .. 1 weak) is called out. */
export const WEAK_AT = 0.5
export const READY_AT = 75

export type ReadinessLevel = 'new' | 'building' | 'close' | 'ready'

export interface ReadinessComponent {
  id: keyof typeof WEIGHTS
  label: string
  /** 0..1 */
  value: number
  weight: number
  /** one plain sentence saying what the number is made of */
  detail: string
}

export interface Recommendation {
  kind: 'start' | 'drill' | 'weak' | 'continue' | 'review' | 'mock' | 'refresh' | 'maintain'
  /** the buoy the boat sails to; undefined means the harbour (mock exam) */
  sectionId?: string
  /** where the button goes (HashRouter path) */
  to: string
  title: string
  reason: string
}

export interface Readiness {
  /** 0..100 */
  score: number
  level: ReadinessLevel
  label: string
  components: ReadinessComponent[]
  /** the two latest mock exams are both >= PASS and recent */
  mockGate: boolean
  /** why it is not "Ready", when it is not */
  blocker?: string
  daysSinceStudy?: number
  daysToExam?: number
  decayDays: number
  recommendation: Recommendation
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The decay window in days: three weeks, or the days left to the exam clamped to 7..21 when one is set. */
export function decayWindow(daysLeft: number | undefined): number {
  return daysLeft === undefined ? DECAY_DAYS : Math.min(DECAY_DAYS, Math.max(7, daysLeft))
}

/** Local day of the most recent study activity (any answer or mock exam), or undefined when there is none. */
function lastStudyDay(progress: Progress, history: History): number | undefined {
  let last = 0
  for (const e of Object.values(history)) last = Math.max(last, e.last)
  for (const x of progress.exams ?? []) last = Math.max(last, x.at)
  return last > 0 ? dayOf(last) : undefined
}

function hasStarted(progress: Progress, history: History): boolean {
  return Object.keys(history).length > 0 || Object.keys(progress.best).length > 0 || Object.keys(progress.visited).length > 0 || (progress.exams?.length ?? 0) > 0 || progress.examBest !== undefined
}

/** Compute readiness and the single next recommendation. `history` is normally `progress.history`. */
export function computeReadiness(progress: Progress, history: History = progress.history, now: number = Date.now()): Readiness {
  const sections = SECTION_META.map(s => s.id)
  const today = dayOf(now)
  const examDate = progress.examDate
  const daysLeft = daysToExam(examDate, now)
  const decayDays = decayWindow(daysLeft)

  const passedIds = sections.filter(id => (progress.best[id] ?? 0) >= PASS)
  const coverage = passedIds.length / sections.length

  const weak = sections.map(id => sectionWeakness(history, id, now, examDate))
  const withEvidence = weak.filter(w => w.score !== null)
  const recall = weak.reduce((sum, w) => sum + (w.score === null ? 0 : 1 - w.score), 0) / sections.length

  const exams = [...(progress.exams ?? [])].sort((a, b) => a.at - b.at)
  const lastTwo = exams.slice(-2)
  const recentTwo = lastTwo.filter(x => today - dayOf(x.at) <= MOCK_RECENT_DAYS)
  const mockGate = lastTwo.length === 2 && recentTwo.length === 2 && lastTwo.every(x => x.pct >= PASS)
  const mock = lastTwo.length ? lastTwo.reduce((s, x) => s + x.pct, 0) / lastTwo.length / 100 : 0

  const lastDay = lastStudyDay(progress, history)
  const daysSinceStudy = lastDay === undefined ? undefined : Math.max(0, today - lastDay)
  const freshness = daysSinceStudy === undefined ? 0 : Math.max(0, 1 - daysSinceStudy / decayDays)

  const components: ReadinessComponent[] = [
    {
      id: 'coverage',
      label: 'Sections passed',
      value: coverage,
      weight: WEIGHTS.coverage,
      detail: `${passedIds.length} of ${sections.length} section quizzes at ${PASS}% or better`,
    },
    {
      id: 'recall',
      label: 'Recall',
      value: recall,
      weight: WEIGHTS.recall,
      detail: withEvidence.length ? `How well answers stick across ${plural(withEvidence.length, 'section')} with enough answers` : 'Answer quiz questions to build this',
    },
    {
      id: 'mock',
      label: 'Mock exams',
      value: mock,
      weight: WEIGHTS.mock,
      detail: lastTwo.length === 0 ? 'No mock exam yet' : lastTwo.length === 1 ? `One mock so far, ${lastTwo[0].pct}%; you need two` : `Last two: ${lastTwo[0].pct}% and ${lastTwo[1].pct}%`,
    },
    {
      id: 'freshness',
      label: 'Freshness',
      value: freshness,
      weight: WEIGHTS.freshness,
      detail:
        daysSinceStudy === undefined
          ? 'Not studied yet'
          : daysSinceStudy === 0
            ? 'Studied today'
            : `Last studied ${plural(daysSinceStudy, 'day')} ago; fades over ${decayDays} days${daysLeft === undefined ? '' : ' (set by your exam date)'}`,
    },
  ]

  const started = hasStarted(progress, history)
  const raw = components.reduce((s, c) => s + c.value * c.weight, 0)
  const score = started ? Math.round(raw * 100) : 0

  let blocker: string | undefined
  if (!mockGate) {
    blocker =
      lastTwo.length < 2
        ? `Take ${lastTwo.length === 0 ? 'two mock exams' : 'one more mock exam'} and score ${PASS}% on both`
        : lastTwo.some(x => x.pct < PASS)
          ? `Both of your last two mock exams need ${PASS}% or better`
          : `Your last two mock exams are more than ${MOCK_RECENT_DAYS} days old; take a fresh one`
  }

  let level: ReadinessLevel
  if (!started) level = 'new'
  else if (score >= READY_AT && mockGate) level = 'ready'
  else if (score >= 50) level = 'close'
  else level = 'building'
  const label = { new: 'Not started', building: 'Building', close: 'Getting close', ready: 'Ready' }[level]
  if (level === 'ready') blocker = undefined

  const recommendation = recommend({ progress, history, now, started, weak, lastTwo, mockGate, daysSinceStudy, decayDays, daysLeft, passedCount: passedIds.length })

  return { score, level, label, components, mockGate, blocker, daysSinceStudy, daysToExam: daysLeft, decayDays, recommendation }
}

interface RecInput {
  progress: Progress
  history: History
  now: number
  started: boolean
  weak: ReturnType<typeof sectionWeakness>[]
  lastTwo: { at: number; pct: number }[]
  mockGate: boolean
  daysSinceStudy?: number
  decayDays: number
  daysLeft?: number
  passedCount: number
}

const shortOf = (id: string) => SECTION_META.find(s => s.id === id)?.short ?? id
const lessonsTo = (id: string) => `/s/${id}`
const quizTo = (id: string) => `/s/${id}/quiz`

/**
 * One next step, by fixed priority (first match wins), so a given progress state always gives the same answer:
 *  1 never started        start at the first buoy
 *  2 latest mock failed   drill the weakest section (the failed mock is the strongest signal)
 *  3 a weak section       lessons for the weakest one
 *  4 reviews due          the review deck (aimed at the section with most due)
 *  5 an unpassed section  continue with the first one
 *  6 stale                refresh, via a mock exam, when everything is passed but it has been a while
 *  7 mock gate unmet      take a mock exam
 *  8 otherwise            keep sharp with another mock exam
 */
function recommend(i: RecInput): Recommendation {
  const { progress, history, started, weak, lastTwo, daysSinceStudy, decayDays } = i
  const sections = SECTION_META.map(s => s.id)
  if (!started) {
    const first = SECTION_META[0]
    return { kind: 'start', sectionId: first.id, to: lessonsTo(first.id), title: `Start with ${first.short}`, reason: 'Begin at the first buoy; the chart gets easier to read as you go.' }
  }

  const weakest = [...weak].filter(w => w.score !== null).sort((a, b) => b.score! - a.score! || b.due - a.due || (a.section < b.section ? -1 : 1))[0]
  const weakSection = weakest && weakest.score! >= WEAK_AT ? weakest : undefined
  const unpassed = sections.filter(id => (progress.best[id] ?? 0) < PASS)
  const due = dueItems(history, i.now, progress.examDate)

  const lastMock = lastTwo[lastTwo.length - 1]
  if (lastMock && lastMock.pct < PASS) {
    // the section to drill: the weakest by history, else the attempted-but-unpassed one with the lowest best score, else the first unpassed
    const target = weakest?.section ?? [...unpassed].filter(id => progress.best[id] !== undefined).sort((a, b) => progress.best[a] - progress.best[b] || (a < b ? -1 : 1))[0] ?? unpassed[0] ?? sections[0]
    return { kind: 'drill', sectionId: target, to: quizTo(target), title: `Drill ${shortOf(target)}`, reason: `Your last mock exam was ${lastMock.pct}%, under the ${PASS}% pass mark. ${shortOf(target)} is the best place to win points back.` }
  }
  if (weakSection) {
    const id = weakSection.section
    return {
      kind: 'weak',
      sectionId: id,
      to: lessonsTo(id),
      title: `Strengthen ${shortOf(id)}`,
      reason: weakSection.lapsed > 0 ? `You missed ${plural(weakSection.lapsed, 'question')} here last time, and it is your weakest area.` : 'It is your weakest area; a short revisit will firm it up.',
    }
  }
  if (due.length > 0) {
    const bySec: Record<string, number> = {}
    for (const d of due) bySec[d.entry.sec] = (bySec[d.entry.sec] ?? 0) + 1
    const top = Object.entries(bySec).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0]
    const stale = daysSinceStudy !== undefined && daysSinceStudy >= decayDays / 2
    return {
      kind: 'review',
      sectionId: top,
      to: '/review',
      title: `Review ${plural(due.length, 'question')}`,
      reason: `${stale ? `It has been ${plural(daysSinceStudy!, 'day')}; answers fade without a refresh. ` : 'Spaced reviews are due. '}Most are from ${shortOf(top)}.`,
    }
  }
  if (unpassed.length > 0) {
    const id = unpassed[0]
    return { kind: 'continue', sectionId: id, to: quizTo(id), title: `Pass ${shortOf(id)}`, reason: `${plural(unpassed.length, 'section')} still to pass. This is the next buoy up the channel.` }
  }
  if (daysSinceStudy !== undefined && daysSinceStudy >= decayDays / 2 && !i.mockGate) {
    return { kind: 'refresh', to: '/exam', title: 'Refresh with a mock exam', reason: `All sections are passed, but it has been ${plural(daysSinceStudy, 'day')}. A mock exam brings it back and tests the whole course.` }
  }
  if (!i.mockGate) {
    return {
      kind: 'mock',
      to: '/exam',
      title: 'Take a mock exam',
      reason: lastTwo.length === 0 ? `All sections are passed. Two mock exams at ${PASS}% or better show you are ready for the real thing.` : `You need two recent mock exams at ${PASS}% or better; keep going.`,
    }
  }
  return { kind: 'maintain', to: '/exam', title: 'Keep sharp with a mock exam', reason: 'You are ready. A mock exam now and then keeps it that way.' }
}

/** The readiness as React state: recomputed when progress changes or the day rolls over. */
export function useReadiness(): Readiness {
  const progress = useProgress()
  const now = useNow()
  return useMemo(() => computeReadiness(progress, progress.history, now), [progress, now])
}
