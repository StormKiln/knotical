import { useCallback, useEffect, useRef, useState } from 'react'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import { advanceTime, DAY_END, stepHours } from '../../visuals/tides'
import './timePlayer.css'

/**
 * Play and step controls for the tide and current time sliders (#428). Play runs the day through at a fixed speed
 * and stops at the end, on Pause, when the student moves the time themselves (slider, graph or step buttons), when
 * the widget scrolls out of view, under reduced motion or the site's Pause switch, and when it unmounts. Without
 * motion only the one-hour step buttons are offered.
 */
export function TimePlayer({ time, onTime, what }: { time: number; onTime: (m: number) => void; what: string }) {
  const [want, setWant] = useState(false)
  const reduce = useReducedMotion()
  const [watch, live] = useOnScreen<Element>()
  // watch the whole widget, not just this row, so scrolling down to the cross-section or readout doesn't stop play
  const ref = useCallback((el: HTMLDivElement | null) => watch(el?.closest('.widget') ?? el), [watch])
  const playing = want && !reduce && live
  // playing stops (and stays stopped) when motion is switched off or the widget leaves the screen
  if (want && (reduce || !live)) setWant(false)
  const timeRef = useRef(time)
  useEffect(() => {
    timeRef.current = time
  }, [time])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = -1
    let pos = timeRef.current
    const tick = (t: number) => {
      if (last < 0) last = t
      // the student moved the time themselves (slider drag, a tap on the graph): they've taken over, so stop
      // (a tap on the graph can land between whole minutes, so compare whole minutes)
      if (Math.round(pos) !== Math.round(timeRef.current)) {
        setWant(false)
        return
      }
      const next = advanceTime(pos, (t - last) / 1000)
      last = t
      pos = next.time
      timeRef.current = Math.round(pos)
      onTime(timeRef.current)
      if (next.done) setWant(false)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, onTime])

  const play = () => {
    if (time >= DAY_END) {
      timeRef.current = 0
      onTime(0)
    }
    setWant(w => !w)
  }
  const step = (h: number) => {
    setWant(false)
    onTime(stepHours(time, h))
  }
  return (
    <div className="time-player" ref={ref} role="group" aria-label={`Play or step the ${what}`}>
      <button type="button" className="tp-btn" onClick={() => step(-1)} disabled={time <= 0}>
        Back 1 hour
      </button>
      {!reduce && (
        <button type="button" className={`tp-btn tp-play${playing ? ' tp-on' : ''}`} onClick={play}>
          {playing ? 'Pause' : time >= DAY_END ? 'Play again' : 'Play the day'}
        </button>
      )}
      <button type="button" className="tp-btn" onClick={() => step(1)} disabled={time >= DAY_END}>
        Forward 1 hour
      </button>
      {reduce && <span className="tp-note">Animation is off, so step through the day with these buttons or the slider.</span>}
    </div>
  )
}
