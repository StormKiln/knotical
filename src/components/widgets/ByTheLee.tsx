import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { DEAD_BAND, GYBE_AT, ZONE_TEXT, gybes, leeAngle, leeZone, turn, type LeeZone } from '../../visuals/byTheLee'
import { useOnScreen, useTween } from '../../lib/motion'
import '../../byTheLee.css'

const START = 168
const BOOM = 74
const SIDE = 1 as const // boom out to starboard: the wind should stay over the port quarter

/** Wave yaw in degrees per second: two swells plus a slow set that keeps nudging the stern towards the boom side. */
const yaw = (t: number) => 15 * Math.cos(t * 0.9) + 9 * Math.cos(t * 2.1 + 1) + 4.5

function Scene({ heading, boom, tiller, zone, label }: { heading: number; boom: number; tiller: number; zone: LeeZone | 'gybe'; label: string }) {
  const s = 2.7
  return (
    <svg viewBox="-150 -125 300 250" className="btl-svg" role="img" aria-label={label}>
      <rect x="-150" y="-125" width="300" height="250" rx="14" className={`btl-water ${zone}`} />
      <WindArrow x={-128} y={-116} len={38} />
      {/* the true wind sweeping past the boat */}
      {[-60, 0, 60].map(x => (
        <line key={x} x1={x} y1={-112} x2={x} y2={112} className="btl-streak" />
      ))}
      <g>
        <TopBoat heading={heading} scale={s} sailOverride={{ angle: Math.abs(boom), side: boom >= 0 ? 1 : -1 }} />
        <g transform={`rotate(${heading})`}>
          <line x1="0" y1={27 * s} x2={Math.sin((tiller * 32 * Math.PI) / 180) * 12 * s} y2={27 * s - Math.cos((tiller * 32 * Math.PI) / 180) * 12 * s} className="btl-tiller" />
        </g>
      </g>
    </svg>
  )
}

function Gauge({ lee }: { lee: number }) {
  const clamp = Math.max(-40, Math.min(40, lee))
  const x = 50 + (clamp / 40) * 50
  return (
    <div className="btl-gauge" aria-hidden="true">
      <div className="btl-bar">
        <span className="btl-z safe" style={{ width: `${50 - (DEAD_BAND / 40) * 50}%` }} />
        <span className="btl-z dead" style={{ width: `${(DEAD_BAND / 40) * 100}%` }} />
        <span className="btl-z bylee" style={{ width: `${50 - (DEAD_BAND / 40) * 50}%` }} />
        <span className="btl-needle" style={{ left: `${x}%` }} />
      </div>
      <div className="btl-scale">
        <span>Wind opposite the boom</span>
        <span>Dead astern</span>
        <span>Wind on the boom side</span>
      </div>
    </div>
  )
}

/** Hold a run in waves: keep the wind on the side opposite the boom, or the boom comes across. */
export function ByTheLee() {
  const reduce = !!useReducedMotion()
  const [heading, setHeading] = useState(START)
  const [tiller, setTiller] = useState(0)
  const [running, setRunning] = useState(false)
  const [gybed, setGybed] = useState(false)
  const [hint, setHint] = useState(false)
  const st = useRef({ heading: START, tiller: 0, t: 0, lee: 0 })
  useEffect(() => {
    st.current.tiller = tiller
  }, [tiller])

  // the run pauses while scrolled out of view and carries on when it comes back
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  useEffect(() => {
    if (!running || gybed || reduce || !onScreen) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const s = st.current
      s.t += dt
      s.heading += (turn(s.tiller) + yaw(s.t)) * dt
      const lee = leeAngle(s.heading, SIDE)
      s.lee = leeZone(lee) === 'bylee' ? s.lee + dt : 0
      setHeading(s.heading)
      if (gybes(lee, s.lee)) {
        setGybed(true)
        setRunning(false)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running, gybed, reduce, onScreen])

  const boom = useTween(gybed ? -SIDE * BOOM : SIDE * BOOM, reduce, { stiffness: 260, damping: 16 })
  const lee = leeAngle(heading, SIDE)
  const zone: LeeZone | 'gybe' = gybed ? 'gybe' : leeZone(lee)

  const reset = () => {
    st.current = { heading: START, tiller: 0, t: 0, lee: 0 }
    setHeading(START)
    setTiller(0)
    setGybed(false)
    setRunning(false)
  }
  const nudge = (d: number) => setTiller(t => Math.max(-1, Math.min(1, Math.round((t + d) * 2) / 2)))
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') nudge(-0.5)
    else if (e.key === 'ArrowRight') nudge(0.5)
    else if (e.key === 'ArrowDown' || e.key === 'Home') setTiller(0)
    else return
    e.preventDefault()
  }
  const tillerWord = tiller === 0 ? 'centred' : `${Math.abs(tiller) === 1 ? 'hard ' : ''}to ${tiller > 0 ? 'starboard (towards the boom)' : 'port (away from the boom)'}`

  if (reduce) return <StillFrames />

  const status = gybed ? 'Accidental gybe! The wind got behind the main and threw the boom across.' : ZONE_TEXT[zone as LeeZone]
  return (
    <div className="widget btl" onKeyDown={key} ref={onScreenRef}>
      <p className="widget-sub">You’re running in waves with the boom out to starboard. Each wave yaws the boat. Keep the wind on the side opposite the boom.</p>
      <div className="btl-stage">
        <Scene heading={heading} boom={boom} tiller={tiller} zone={zone} label={`Boat running with the boom out to starboard. ${status} Tiller ${tillerWord}.`} />
        <AnimatePresence>
          {gybed && (
            <motion.p className="btl-bang" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
              Accidental gybe!
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <Gauge lee={gybed ? GYBE_AT : lee} />
      <div className={`btl-status ${zone}`} aria-live="polite">
        <p>{status}</p>
        {gybed && <p>On a real boat that boom can injure the crew or damage the rig. Next time, move the tiller towards the boom as soon as the wind crosses the stern.</p>}
      </div>
      <div className="btl-controls" role="group" aria-label={`Tiller, now ${tillerWord}`}>
        <button type="button" className="btn-ghost" onClick={() => nudge(-0.5)} disabled={gybed || tiller <= -1}>
          ◀ Tiller to port
        </button>
        <button type="button" className="btn-ghost" onClick={() => setTiller(0)} disabled={gybed || tiller === 0}>
          Centre
        </button>
        <button type="button" className="btn-ghost" onClick={() => nudge(0.5)} disabled={gybed || tiller >= 1}>
          Tiller to starboard ▶
        </button>
      </div>
      <div className="btl-controls">
        {gybed ? (
          <button type="button" className="btn" onClick={reset}>
            Try again
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => setRunning(r => !r)}>
            {running ? 'Pause the waves' : 'Start the waves'}
          </button>
        )}
        <button type="button" className="btn-text" aria-expanded={hint} onClick={() => setHint(h => !h)}>
          {hint ? 'Hide the hint' : 'Hint'}
        </button>
      </div>
      {hint && <p className="widget-note">Move the tiller towards the boom. The bow turns away from the boom side, the stern swings back under the wind, and the wind returns to the side opposite the boom. The arrow keys move the tiller too.</p>}
    </div>
  )
}

/** Reduced motion: the same story as three still pictures. */
function StillFrames() {
  const frames: { h: number; boom: number; tiller: number; zone: LeeZone | 'gybe'; title: string; text: string }[] = [
    { h: 166, boom: BOOM, tiller: 0, zone: 'safe', title: '1. A safe run', text: 'Boom to starboard, wind over the port quarter: the side opposite the boom.' },
    { h: 194, boom: BOOM, tiller: 1, zone: 'bylee', title: '2. By the lee', text: 'A wave has pushed the stern round: the wind is now on the boom side. Fix it now: tiller towards the boom.' },
    { h: 196, boom: -BOOM, tiller: 0, zone: 'gybe', title: '3. Accidental gybe', text: 'Too late: the wind got behind the main and threw the boom across. It can injure crew or damage the boat.' },
  ]
  return (
    <div className="widget btl">
      <div className="btl-still">
        {frames.map(f => (
          <figure key={f.title} className="btl-frame">
            <Scene heading={f.h} boom={f.boom} tiller={f.tiller} zone={f.zone} label={`${f.title}. ${f.text}`} />
            <figcaption>
              <strong>{f.title}</strong> {f.text}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
