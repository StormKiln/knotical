import { useEffect, useRef, useState } from 'react'
import { useOnScreen, useReducedMotion } from '../lib/motion'
import { NightView } from './NavLights'
import type { LightVessel } from './spec'
import { NIGHT_SECONDS, aspectDelta, lampWords, nightLabel, type NightChange } from './nightScene'

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * "Night watch" (#388): the lights of a vessel at night while it turns (its aspect to you changes) or while its lights
 * are switched, then settle. It plays once, in about 3.5 seconds, and has a Replay button. Under reduced motion, or on
 * request, two still panels, Before and After, carry the same information.
 */
export function NightWatch({ vessel, aspect, to }: { vessel: LightVessel; aspect: number; to: NightChange }) {
  const reduce = useReducedMotion()
  const [stills, setStills] = useState(false)
  const [ref, onScreen] = useOnScreen<HTMLDivElement>()
  const [run, setRun] = useState(0)
  const [p, setP] = useState(0)
  const done = useRef(false)
  const still = reduce || stills
  useEffect(() => {
    if (still) return
    if (done.current) {
      setP(1)
      return
    }
    if (!onScreen || typeof requestAnimationFrame === 'undefined') return
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const x = Math.min(1, (now - t0) / (NIGHT_SECONDS * 1000))
      setP(x)
      if (x < 1) raf = requestAnimationFrame(tick)
      else done.current = true
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [still, onScreen, run])
  const replay = () => {
    done.current = false
    setP(0)
    setRun(r => r + 1)
  }
  const label = nightLabel(vessel, aspect, to)
  // hold the first picture for a moment, change, then hold the last
  const turned = to.aspect === undefined ? aspect : aspect + aspectDelta(aspect, to.aspect) * ease(Math.min(1, Math.max(0, (p - 0.25) / 0.6)))
  const lit = to.vessel !== undefined && p >= 0.4 ? to.vessel : vessel
  return (
    <figure className="night-watch" ref={ref}>
      <div role="img" aria-label={label}>
        {still ? (
          <div className="night-panels">
            <figure className="night-panel">
              <NightView vessel={vessel} aspect={aspect} label={`Before: ${lampWords(vessel, aspect)}`} />
              <figcaption>Before</figcaption>
            </figure>
            <figure className="night-panel">
              <NightView vessel={to.vessel ?? vessel} aspect={to.aspect ?? aspect} label={`After: ${lampWords(to.vessel ?? vessel, to.aspect ?? aspect)}`} />
              <figcaption>After</figcaption>
            </figure>
          </div>
        ) : (
          <NightView vessel={lit} aspect={turned} label="Lights seen at night, changing" />
        )}
      </div>
      <div className="bearing-controls">
        {!still && (
          <button type="button" className="btn-ghost btn-sm" onClick={replay}>
            ↻ Replay
          </button>
        )}
        {!reduce && (
          <button type="button" className="btn-ghost btn-sm" aria-pressed={stills} onClick={() => setStills(s => !s)}>
            {stills ? 'Watch it change' : 'Show before and after'}
          </button>
        )}
      </div>
    </figure>
  )
}
