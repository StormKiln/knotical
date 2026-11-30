import { useEffect, useState } from 'react'
import { useReducedMotion } from '../lib/motion'
import { Visual } from '../visuals/Visual'
import type { VisualSpec } from '../visuals/spec'
import { ariaDisabled } from '../lib/ariaDisabled'

const PLAY_MS = 1000

/**
 * The procedure of an order question played in the correct order (#387): the frame for each step, the step's text
 * and Back, Play and Next. Play moves on a frame a second and stops at the end; it has a Pause so a long procedure
 * never runs unattended. With reduced motion there is no Play: the frames just swap.
 */
export function SequenceReveal({ items, frames }: { items: string[]; frames: VisualSpec[] }) {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const last = items.length - 1
  // playing stops by itself on the last frame
  const running = playing && i < last
  useEffect(() => {
    if (!running) return
    const t = window.setTimeout(() => setI(n => n + 1), PLAY_MS)
    return () => window.clearTimeout(t)
  }, [running, i])
  const play = () => {
    if (i >= last) setI(0)
    setPlaying(true)
  }
  return (
    <div className="seq-reveal">
      <p className="seq-title">The steps in order</p>
      <div className="q-visual seq-figure">
        <Visual spec={frames[i]} />
      </div>
      <ol className="seq-steps">
        {items.map((it, j) => (
          <li key={j} className={j === i ? 'on' : undefined} aria-current={j === i ? 'step' : undefined}>
            {it}
          </li>
        ))}
      </ol>
      {/* silent while playing; says the step on a manual move and when play stops */}
      <p className="sr-only" role="status" aria-live={running ? 'off' : 'polite'}>
        {running ? '' : `Step ${i + 1} of ${items.length}: ${items[i]}`}
      </p>
      <div className="seq-controls">
        <button type="button" className="btn-ghost" {...ariaDisabled(i === 0, () => { setPlaying(false); setI(i - 1) })}>
          Back
        </button>
        {!reduce &&
          (running ? (
            <button type="button" className="btn-ghost" onClick={() => setPlaying(false)}>
              Pause
            </button>
          ) : (
            <button type="button" className="btn-ghost" onClick={play}>
              Play
            </button>
          ))}
        <button type="button" className="btn-ghost" {...ariaDisabled(i === last, () => { setPlaying(false); setI(i + 1) })}>
          Next
        </button>
        <span className="seq-count" aria-hidden>
          {i + 1} / {items.length}
        </span>
      </div>
    </div>
  )
}
