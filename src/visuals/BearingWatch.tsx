import { useEffect, useRef, useState } from 'react'
import { useOnScreen, useReducedMotion } from '../lib/motion'
import { TopBoat } from './TopBoat'
import { WATCH_H, WATCH_MOMENTS, WATCH_SECONDS, WATCH_W, bowText, watchFrame, watchLabel, type WatchFrame, type WatchSpec } from './bearingScene'

/**
 * "Watch B approach" (#386): about four seconds of two boats seen from above, with a bearing line from you to B drawn
 * at three moments. Under reduced motion, or on request, the same information is a filmstrip of three stills with the
 * angle on each. The scene plays once and has a Replay button: there is no time limit on answering.
 */

const SEA = [...Array(9)].map((_, i) => `M${(i * 83) % 360} ${24 + ((i * 59) % 240)} q10 -5 20 0 t20 0`)

function Scene({ spec, frames, now, small }: { spec: WatchSpec; frames: number[]; now: number; small?: boolean }) {
  const cur = watchFrame(spec, now)
  const sc = small ? 1.15 : 0.9
  return (
    <svg viewBox={`0 0 ${WATCH_W} ${WATCH_H}`} className="bearing-scene" aria-hidden="true">
      <rect width={WATCH_W} height={WATCH_H} rx="12" fill="#cfe6f3" />
      {SEA.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#7fb3d5" strokeWidth="1.3" />
      ))}
      {frames.map((u, k) => {
        const f = watchFrame(spec, u)
        const last = k === frames.length - 1
        return (
          <g key={u} opacity={last ? 1 : 0.55}>
            <line x1={f.you.x} y1={f.you.y} x2={f.other.x} y2={f.other.y} stroke="#b0157a" strokeWidth={last ? 3 : 2.2} strokeDasharray="7 5" />
            {!last && (
              <>
                <circle cx={f.you.x} cy={f.you.y} r="4" fill="#0f3a5c" />
                <circle cx={f.other.x} cy={f.other.y} r="4" fill="#0f3a5c" />
              </>
            )}
          </g>
        )
      })}
      <Boats cur={cur} scale={sc} />
    </svg>
  )
}

function Boats({ cur, scale }: { cur: WatchFrame; scale: number }) {
  return (
    <>
      <TopBoat x={cur.other.x} y={cur.other.y} heading={cur.otherHeading} type="power" label="B" scale={scale} hull="#fdf1d8" />
      <circle cx={cur.you.x} cy={cur.you.y} r={30 * (scale / 0.9)} fill="none" stroke="#b0157a" strokeWidth="2.5" />
      <TopBoat x={cur.you.x} y={cur.you.y} heading={0} type="power" label="A" scale={scale} hull="#fdf1d8" />
    </>
  )
}

export function BearingWatch({ spec }: { spec: WatchSpec }) {
  const reduce = useReducedMotion()
  const [stills, setStills] = useState(false)
  const [ref, onScreen] = useOnScreen<HTMLDivElement>()
  const [run, setRun] = useState(0)
  const [u, setU] = useState(0)
  const done = useRef(false)
  const still = reduce || stills
  useEffect(() => {
    if (still) return
    if (done.current) {
      setU(1)
      return
    }
    if (!onScreen || typeof requestAnimationFrame === 'undefined') return
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const x = Math.min(1, (now - t0) / (WATCH_SECONDS * 1000))
      setU(x)
      if (x < 1) raf = requestAnimationFrame(tick)
      else done.current = true
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [still, onScreen, run])
  const replay = () => {
    done.current = false
    setU(0)
    setRun(r => r + 1)
  }
  const shown = WATCH_MOMENTS.filter(m => m <= u + 1e-9)
  return (
    <figure className="bearing-watch" ref={ref}>
      <div role="img" aria-label={watchLabel(spec)}>
        {still ? (
          <div className="bearing-stills">
            {WATCH_MOMENTS.map(m => (
              <div key={m} className="bearing-still">
                <Scene spec={spec} frames={[m]} now={m} small />
                <figcaption>
                  <strong>t = {Math.round(m * WATCH_SECONDS)} s</strong>
                  <span>{bowText(watchFrame(spec, m))}</span>
                </figcaption>
              </div>
            ))}
          </div>
        ) : (
          <Scene spec={spec} frames={shown.length ? shown : [0]} now={u} />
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
            {stills ? 'Watch it moving' : 'Show three still frames'}
          </button>
        )}
      </div>
    </figure>
  )
}
