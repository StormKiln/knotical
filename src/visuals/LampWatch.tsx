import { useRef, useState } from 'react'
import { useReducedMotion } from '../lib/motion'
import { LightCharBar } from './LightCharBar'
import { useRevealed } from './reveal'

/**
 * "Watch the light" (#383): a lamp blinking on a dark sea, no bar. The student can time a cycle with the stopwatch, then
 * answers; once answered the period bar slides in under the lamp, in step with it. Under reduced motion (or the site's
 * Pause animations switch) a steady lamp can't be watched, so the period bar is shown from the start instead.
 */
export function LampWatch({ char }: { char: string }) {
  const reduce = useReducedMotion()
  const revealed = useRevealed()
  const [paused, setPaused] = useState(false)
  const showBar = reduce || revealed
  return (
    <div className="lamp-watch">
      <div className="lamp-sea">
        <LightCharBar char={char} neutral bar={showBar} paused={paused} className="light-rhythm-quiz lamp-svg" />
      </div>
      {reduce ? (
        <p className="widget-note">Animation is off, so the period bar is shown instead of a blinking lamp.</p>
      ) : (
        <div className="lamp-tools">
          <button type="button" className="btn-ghost" aria-pressed={paused} onClick={() => setPaused(p => !p)}>
            {paused ? '▶ Resume the lamp' : '⏸ Pause the lamp'}
          </button>
          <Stopwatch />
        </div>
      )}
    </div>
  )
}

/** Tap at the start of each cycle; shows the seconds between taps. */
export function Stopwatch() {
  const [taps, setTaps] = useState<number[]>([])
  const [started, setStarted] = useState(false)
  const last = useRef<number | null>(null)
  const tap = () => {
    const now = performance.now()
    if (last.current !== null) {
      const secs = (now - last.current) / 1000
      setTaps(t => [...t.slice(-5), secs])
    }
    last.current = now
    setStarted(true)
  }
  const reset = () => {
    last.current = null
    setTaps([])
    setStarted(false)
  }
  const avg = taps.length ? taps.reduce((a, b) => a + b, 0) / taps.length : 0
  return (
    <div className="lamp-stopwatch">
      <button type="button" className="btn" onClick={tap}>
        ⏱ Tap at the start of each cycle
      </button>
      <span className="lamp-seconds" role="status" aria-live="polite">
        {taps.length ? `Last cycle ${taps[taps.length - 1].toFixed(1)} s${taps.length > 1 ? `, average ${avg.toFixed(1)} s` : ''}` : !started ? 'Tap to start timing.' : 'Tap again at the next cycle.'}
      </span>
      {started && (
        <button type="button" className="btn-ghost" onClick={reset}>
          Reset
        </button>
      )}
    </div>
  )
}

/** Just the lamp, for a flashcard (the period bar stays hidden); under reduced motion the full bar, never a steady lamp alone. */
export function LampOnly({ char }: { char: string }) {
  const reduce = useReducedMotion()
  return <LightCharBar char={char} neutral bar={reduce} className="light-rhythm-quiz lamp-svg" />
}
