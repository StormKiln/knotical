import { useState } from 'react'
import { useReducedMotion } from '../../lib/motion'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { LuffSection } from '../../visuals/LuffSection'
import { ADVICE, attack, NO_GO, telltales } from '../../visuals/telltales'
import { pointOfSail } from '../../visuals/sailing'

const MIN_TWA = 30
const MAX_TWA = 150

/** Steer and trim: the jib's telltales show when the sheet suits the course. */
export function TelltaleTrim() {
  const reduce = useReducedMotion() ?? false
  const [twa, setTwa] = useState(60)
  const [sheet, setSheet] = useState(34)
  const state = telltales(twa, sheet)
  const steer = (d: number) => setTwa(a => Math.max(MIN_TWA, Math.min(MAX_TWA, a + d)))
  const shift = () => {
    // a wind shift: the course relative to the wind jumps, the trim doesn't
    const d = (Math.random() < 0.5 ? -1 : 1) * (12 + Math.round(Math.random() * 10))
    setTwa(a => {
      const n = a + d
      return n < NO_GO + 4 || n > MAX_TWA ? a - d : n
    })
  }
  // drawn on port tack: wind from the top, the boat heading to the right of it
  const heading = twa
  const boomish = sheet / 0.75
  return (
    <div className="widget telltales">
      <div className="tt-stage">
        <svg viewBox="-150 -150 300 300" className="tt-boat" role="img" aria-label={`Boat seen from above, ${Math.round(twa)} degrees off the wind (${pointOfSail(twa).toLowerCase()}), jib sheeted ${Math.round(sheet)} degrees off the centreline.`}>
          <circle r="146" fill="#e6f1f8" />
          <path d={`M0 0 L${Math.sin((-NO_GO * Math.PI) / 180) * 140} ${-Math.cos((NO_GO * Math.PI) / 180) * 140} A140 140 0 0 1 ${Math.sin((NO_GO * Math.PI) / 180) * 140} ${-Math.cos((NO_GO * Math.PI) / 180) * 140} Z`} fill="#d2232a" opacity=".1" />
          <WindArrow x={-118} y={-140} len={52} />
          <TopBoat heading={heading} scale={2.6} sailOverride={{ angle: boomish, side: 1, luffing: state === 'irons' }} />
          <text y="138" textAnchor="middle" className="dial-label strong">
            {pointOfSail(twa)}
          </text>
        </svg>
        <LuffSection state={state} attack={attack(twa, sheet)} still={reduce} />
      </div>
      <div className="tt-controls">
        <div className="tt-row" role="group" aria-label="Steer">
          <button className="btn-ghost" onClick={() => steer(-5)} disabled={twa <= MIN_TWA}>
            ↺ Head up
          </button>
          <button className="btn-ghost" onClick={() => steer(5)} disabled={twa >= MAX_TWA}>
            Bear away ↻
          </button>
          <button className="btn-text" onClick={shift}>
            Wind shift!
          </button>
        </div>
        <label className="range">
          <span>
            Jib sheet: <strong>{Math.round(sheet)}°</strong> off the centreline
          </span>
          <input type="range" min={0} max={70} value={78 - sheet} onChange={e => setSheet(78 - +e.target.value)} aria-valuetext={`Jib sheeted ${Math.round(sheet)} degrees off the centreline`} />
          <span className="up-scale" aria-hidden>
            <span>← ease</span>
            <span>trim in →</span>
          </span>
        </label>
        <p className={`tt-advice ${state}`} aria-live="polite">
          {ADVICE[state]}
        </p>
      </div>
    </div>
  )
}

export default TelltaleTrim
