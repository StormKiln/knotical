import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { useReducedMotion } from '../lib/motion'
import { QUIZ_KEY, recordStreak, setHideStreaks, useDrillStats } from '../lib/drill'

/** A streak chip shows from this many right answers in a row. */
export const STREAK_MIN = 3
/** A small confetti burst marks this streak, once. */
export const STREAK_BURST = 10

/** Right answers in a row, counting back from the latest answered question. A miss resets it; unanswered slots are skipped. */
export function trailingStreak(answers: readonly ({ correct: boolean } | null)[]): number {
  let n = 0
  for (let i = answers.length - 1; i >= 0; i--) {
    const a = answers[i]
    if (!a) continue
    if (!a.correct) break
    n++
  }
  return n
}

/** Screen readers hear 3, then every fifth, so a long run is not read out after every answer. */
const announce = (n: number) => n === STREAK_MIN || (n > STREAK_MIN && n % 5 === 0)

/**
 * "5 in a row": appears at 3 and goes quietly when the run ends (no "streak lost" message). It is a small chip with a
 * hide button; the choice is kept. The count is text, never only an animation, and the burst skips reduced motion.
 */
export function StreakChip({ n, statKey }: { n: number; statKey: string }) {
  const reduce = useReducedMotion()
  const hidden = !!useDrillStats().hideStreaks
  const chip = useRef<HTMLDivElement>(null)
  const prev = useRef(0)

  useEffect(() => {
    recordStreak(statKey, n)
  }, [n, statKey])

  useEffect(() => {
    const was = prev.current
    prev.current = n
    if (n !== STREAK_BURST || was >= n || reduce || hidden) return
    const r = chip.current?.getBoundingClientRect()
    const origin = r && window.innerWidth > 0 ? { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight } : { x: 0.5, y: 0.3 }
    confetti({ particleCount: 30, spread: 60, startVelocity: 25, scalar: 0.8, origin, colors: ['#0f3a5c', '#b0157a', '#1f8a4c', '#d2232a', '#f2c230'] })
  }, [n, reduce, hidden])

  const show = n >= STREAK_MIN && !hidden
  return (
    <div className="streak-slot" aria-live="polite">
      <AnimatePresence>
        {show && (
          <motion.div ref={chip} className="streak-chip" initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <span aria-hidden>
              <span className="streak-n">{n}</span> in a row
            </span>
            <span className="sr-only">{announce(n) ? `${n} in a row` : ''}</span>
            <button type="button" className="streak-hide" aria-label="Hide streak counts" onClick={() => setHideStreaks(true)}>
              <span aria-hidden>×</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The chip for a quiz runner: its streak from the answers so far. Not shown when answers are held back (the mock exam). */
export function QuizStreak({ answers, deferFeedback }: { answers: readonly ({ correct: boolean } | null)[]; deferFeedback?: boolean }) {
  if (deferFeedback) return null
  return <StreakChip n={trailingStreak(answers)} statKey={QUIZ_KEY} />
}
