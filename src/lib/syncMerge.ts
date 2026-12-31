/** How two synced devices' progress becomes one. Pure, and the shared part comes out the same whichever device does it. */
import { mergeProgress } from './crew'
import { parseProgress, type Progress } from './progress'
import { mergeHistory } from './srs'

/** The later choice (setting or clearing) wins; an undated one, from before sync existed, loses to any dated one. */
function pickExamDate(a: Progress, b: Progress): Pick<Progress, 'examDate' | 'examDateAt'> {
  const d = (a.examDateAt ?? 0) - (b.examDateAt ?? 0) || (a.examDate ?? '').localeCompare(b.examDate ?? '')
  const { examDate, examDateAt } = d >= 0 ? a : b
  return { ...(examDate ? { examDate } : {}), ...(examDateAt ? { examDateAt } : {}) }
}

function combine(a: Progress, b: Progress, resetAt: number): Progress {
  const { examDate: _d, examDateAt: _a, resetAt: _r, ...rest } = mergeProgress(a, b)
  return { ...rest, history: mergeHistory(a.history, b.history), ...pickExamDate(a, b), ...(resetAt ? { resetAt } : {}) }
}

/** What `p` holds that was certainly done after `t`. Best scores carry no date, so they can't be counted. */
function since(p: Progress, t: number): Progress {
  const exams = (p.exams ?? []).filter(x => x.at > t)
  return {
    best: {},
    attempts: {},
    visited: {},
    checks: {},
    history: Object.fromEntries(Object.entries(p.history).filter(([, e]) => e.last > t)),
    ...((p.examDateAt ?? 0) > t ? pickExamDate(p, p) : {}),
    ...(exams.length ? { exams, examBest: Math.max(...exams.map(x => x.pct)) } : {}),
  }
}

/** Device-only values (where you were, whether the streak chip shows) stay as they are here. */
function keepOwn(merged: Progress, local: Progress): Progress {
  const { last: _l, drill, ...rest } = merged
  const { hideStreaks: _h, ...counts } = drill ?? {}
  const hide = local.drill?.hideStreaks
  return {
    ...rest,
    ...(local.last ? { last: local.last } : {}),
    ...(drill || hide ? { drill: { best: {}, answered: {}, right: {}, ...counts, ...(hide ? { hideStreaks: true } : {}) } } : {}),
  }
}

/** Fold the synced copy into this device. A reset on either side discards what the other had from before it. */
export function mergeSynced(local: Progress, remote: Progress): Progress {
  const l = local.resetAt ?? 0
  const r = remote.resetAt ?? 0
  const merged = l === r ? combine(local, remote, l) : l > r ? combine(local, since(remote, l), l) : combine(remote, since(local, r), r)
  return keepOwn(merged, local)
}

/** A device joining for the first time: nothing on either side is discarded, whatever was reset before they met. */
export const mergeJoining = (local: Progress, remote: Progress): Progress => keepOwn(combine(local, remote, remote.resetAt ?? 0), local)

const sortKeys = (_k: string, v: unknown) =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v

/** The shared part of `p` as canonical text: equal text means there is nothing to send. */
export function shared(p: Progress): string {
  const { last: _l, drill, ...rest } = p
  const { hideStreaks: _h, ...counts } = drill ?? {}
  return JSON.stringify(parseProgress(JSON.stringify({ ...rest, ...(drill ? { drill: counts } : {}) })), sortKeys)
}
