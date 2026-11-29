import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { animate, useReducedMotion } from 'framer-motion'
import { LeeShoreChart, KIND_COLOUR } from '../../visuals/LeeShoreChart'
import { COMPASS_WORD, NM, compass, downwind, driftHit, norm, upwindHit, type Hit, type Pt } from '../../visuals/leeShore'
import { useOnScreen, usePhase } from '../../lib/motion'
import { LiveReadout } from '../LiveReadout'

/** Assumed drift speed of a disabled boat, for turning room into time. */
const DRIFT_KN = 2

const SPOTS: { label: string; p: Pt }[] = [
  { label: 'Mid-bay', p: { x: 300, y: 240 } },
  { label: 'Near the west shore', p: { x: 120, y: 230 } },
  { label: 'Beside the island', p: { x: 360, y: 150 } },
  { label: 'Off the south shore', p: { x: 330, y: 360 } },
]

const WINDS = [0, 45, 90, 135, 180, 225, 270, 315]

const where = (h: Hit) => (h.shore.side === 'island' ? 'the island' : `the ${COMPASS_WORD[compass(bearingFromCentre(h))]} shore`)
function bearingFromCentre(h: Hit) {
  return norm((Math.atan2(h.point.x - 320, -(h.point.y - 220)) * 180) / Math.PI)
}
const nm = (d: number) => (d / NM).toFixed(1)

/** Drag the wind round: the handle sits where the wind blows FROM. */
function WindDial({ wind, onChange, disabled }: { wind: number; onChange: (w: number) => void; disabled?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled || (e.type === 'pointermove' && e.buttons !== 1)) return
    const r = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    onChange(Math.round(norm((Math.atan2(dx, -dy) * 180) / Math.PI) / 5) * 5)
  }
  const key = (e: KeyboardEvent) => {
    if (disabled) return
    const step = e.shiftKey ? 45 : 15
    const k = e.key
    if (k === 'ArrowRight' || k === 'ArrowUp') onChange(norm(wind + step))
    else if (k === 'ArrowLeft' || k === 'ArrowDown') onChange(norm(wind - step))
    else if (k === 'Home') onChange(0)
    else return
    e.preventDefault()
  }
  const hx = Math.sin((wind * Math.PI) / 180) * 52
  const hy = -Math.cos((wind * Math.PI) / 180) * 52
  return (
    <svg
      ref={ref}
      viewBox="-70 -70 140 140"
      className="lee-dial"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      aria-label="Wind direction (where the wind blows from)"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={wind}
      aria-valuetext={`Wind from the ${COMPASS_WORD[compass(wind)]}, ${wind} degrees`}
      onPointerDown={drag}
      onPointerMove={drag}
      onKeyDown={key}
    >
      <circle r="62" fill="#e6f1f8" stroke="#7fb3d5" />
      {WINDS.map(w => (
        <text key={w} x={Math.sin((w * Math.PI) / 180) * 31} y={-Math.cos((w * Math.PI) / 180) * 31 + 3.5} textAnchor="middle" className="lee-dial-pt">
          {compass(w)}
        </text>
      ))}
      <line x1={hx} y1={hy} x2={-hx * 0.5} y2={-hy * 0.5} stroke="#0f3a5c" strokeWidth="4" strokeLinecap="round" />
      <g transform={`translate(${-hx * 0.5} ${-hy * 0.5}) rotate(${wind})`}>
        <path d="M-8 -6 L0 8 L8 -6" fill="none" stroke="#0f3a5c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <circle cx={hx} cy={hy} r="9" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
    </svg>
  )
}

/** Turn the wind, see which shores become lee and weather shores, then lose the engine and drift. */
export function LeeShore() {
  const reduce = !!useReducedMotion()
  const [wind, setWind] = useState(315)
  const [boat, setBoat] = useState<Pt>(SPOTS[0].p)
  const [drift, setDrift] = useState<number | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const phase = usePhase(!reduce && onScreen)
  const lee = driftHit(boat, wind)!
  const weather = upwindHit(boat, wind)!
  const drifting = drift !== null
  const aground = drift === 1
  const at = drifting ? { x: boat.x + (lee.point.x - boat.x) * drift, y: boat.y + (lee.point.y - boat.y) * drift } : null
  const reset = () => {
    stop.current?.()
    setDrift(null)
  }
  const fail = () => {
    reset()
    if (reduce) return setDrift(1)
    setDrift(0)
    const c = animate(0, 1, { duration: 1.4 + lee.dist / 110, ease: [0.3, 0, 0.6, 1], onUpdate: setDrift })
    stop.current = () => c.stop()
  }
  const changeWind = (w: number) => {
    reset()
    setWind(w)
  }
  const minutes = Math.round((lee.dist / NM / DRIFT_KN) * 60)
  const from = COMPASS_WORD[compass(wind)]
  const label = `Chart of a bay, wind from the ${from}. Your boat is ${nm(lee.dist)} nautical miles upwind of ${where(lee)}, the lee shore${aground ? '; it has drifted onto it and is aground' : ''}.`
  return (
    <div className="widget leeshore" ref={onScreenRef}>
      <p className="widget-sub">Turn the wind. Shores the wind blows onto turn red (lee shores); shores it blows off turn green (weather shores). Tap the water to move your boat.</p>
      <div className="lee-stage">
        <LeeShoreChart wind={wind} boat={boat} driftTo={at} aground={aground} phase={phase} label={label} onPick={drifting ? undefined : setBoat} />
      </div>
      <div className="lee-controls">
        <WindDial wind={wind} onChange={changeWind} />
        <div className="lee-side">
          <div className="chips" role="group" aria-label="Wind from">
            {WINDS.map(w => (
              <button key={w} type="button" className={`chip${wind === w ? ' on' : ''}`} aria-pressed={wind === w} onClick={() => changeWind(w)}>
                {compass(w)}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Move the boat">
            {SPOTS.map(s => (
              <button
                key={s.label}
                type="button"
                className={`chip${boat === s.p ? ' on' : ''}`}
                aria-pressed={boat === s.p}
                onClick={() => {
                  reset()
                  setBoat(s.p)
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="lee-actions">
            <button type="button" className="btn" onClick={fail} disabled={drifting && !aground}>
              Engine fails
            </button>
            {drifting && (
              <button type="button" className="btn-ghost" onClick={reset}>
                Start again
              </button>
            )}
          </div>
        </div>
      </div>
      <ul className="lee-key" aria-hidden="true">
        <li>
          <i style={{ background: KIND_COLOUR.lee }} /> Lee shore: wind blows onto it
        </li>
        <li>
          <i style={{ background: KIND_COLOUR.weather }} /> Weather shore: wind blows off it; close under it you’re in its lee
        </li>
        <li>
          <i style={{ background: KIND_COLOUR.along }} /> Wind along the shore
        </li>
      </ul>
      <LiveReadout className={`ws-readout ${aground ? 'bad' : 'ok'}`}>
        {aground ? (
          <>
            <p className="ws-cat">Aground on the lee shore.</p>
            <p>
              With no engine you drifted straight downwind ({compass(downwind(wind))}) onto {where(lee)}: {nm(lee.dist)} NM of room. At about {DRIFT_KN} knots of drift that’s roughly {minutes} minutes to get an anchor down, sail off or fix the engine, and the waves steepen and break as you get close.
            </p>
          </>
        ) : (
          <>
            <p className="ws-cat">Wind from the {from}.</p>
            <p>
              Your lee shore is {where(lee)}, {nm(lee.dist)} NM downwind: if anything fails, that’s where wind and waves push you. The weather shore is {where(weather)}, {nm(weather.dist)} NM upwind, where the wind blows off the land: tuck in close and you’re in the lee of the shore, sheltered from big waves, though the wind can bend round or over the land.
            </p>
          </>
        )}
      </LiveReadout>
    </div>
  )
}
