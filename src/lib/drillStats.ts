/**
 * Quick-drill and streak numbers kept in the progress record (`Progress.drill`). Pure helpers only (no store access),
 * so progress.ts can parse them without a circular import; the store functions are in drill.ts.
 *
 * Keys are a drill skill id ('rules', 'buoys', 'lights', 'sailing') or QUIZ_KEY for streaks made in ordinary quizzes.
 */
export const QUIZ_KEY = 'quiz'

export interface DrillStats {
  /** longest run of right answers in a row, per key */
  best: Record<string, number>
  /** drill answers given and right, per skill (lifetime) */
  answered: Record<string, number>
  right: Record<string, number>
  /** the student switched the streak chip off */
  hideStreaks?: boolean
}

export const emptyDrill = (): DrillStats => ({ best: {}, answered: {}, right: {} })

const count = (v: unknown): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1_000_000 ? v : undefined)

function counts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
    for (const [k, x] of Object.entries(v)) {
      const n = count(x)
      if (n !== undefined) out[k] = n
    }
  }
  return out
}

/** Whatever is stored under `drill` (missing, old, hand-edited) as valid stats, or undefined when there is nothing to keep. */
export function parseDrill(v: unknown): DrillStats | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined
  const d = v as Record<string, unknown>
  const out: DrillStats = { best: counts(d.best), answered: counts(d.answered), right: counts(d.right) }
  // a right count can never exceed the answers behind it
  for (const k of Object.keys(out.right)) out.right[k] = Math.min(out.right[k], out.answered[k] ?? 0)
  if (d.hideStreaks === true) out.hideStreaks = true
  const empty = !Object.keys(out.best).length && !Object.keys(out.answered).length && !out.hideStreaks
  return empty ? undefined : out
}

/**
 * Two devices' stats as one: the higher count per key. Counts are not added up, because merging the same two devices
 * twice would then double them. Hiding the streak chip is this device's own choice, so `local` decides it.
 */
export function mergeDrill(local: DrillStats | undefined, incoming: DrillStats | undefined): DrillStats | undefined {
  if (!local && !incoming) return undefined
  const a = local ?? emptyDrill()
  const b = incoming ?? emptyDrill()
  const max = (x: Record<string, number>, y: Record<string, number>) => {
    const out = { ...x }
    for (const [k, v] of Object.entries(y)) out[k] = Math.max(out[k] ?? 0, v)
    return out
  }
  return {
    best: max(a.best, b.best),
    answered: max(a.answered, b.answered),
    right: max(a.right, b.right),
    ...(a.hideStreaks ? { hideStreaks: true } : {}),
  }
}

/** Raise the best streak for `key` to `n` if it is higher. */
export function withBestStreak(d: DrillStats | undefined, key: string, n: number): DrillStats {
  const cur = d ?? emptyDrill()
  if (n <= (cur.best[key] ?? 0)) return cur
  return { ...cur, best: { ...cur.best, [key]: n } }
}

/** Count one drill answer. */
export function withDrillAnswer(d: DrillStats | undefined, skill: string, correct: boolean): DrillStats {
  const cur = d ?? emptyDrill()
  return {
    ...cur,
    answered: { ...cur.answered, [skill]: (cur.answered[skill] ?? 0) + 1 },
    right: { ...cur.right, [skill]: (cur.right[skill] ?? 0) + (correct ? 1 : 0) },
  }
}
