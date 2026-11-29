import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { LuffSection } from '../visuals/LuffSection'
import { TopBoat } from '../visuals/TopBoat'
import { wedge } from '../visuals/NavLights'
import { TideGraph } from '../visuals/TideGraph'
import { RodeFigure, TideSection } from '../visuals/SetScenes'
import { useTouchSafeDrag } from '../lib/touchDrag'
import { NO_GO, norm } from '../visuals/sailing'
import { COMPASS_WORD, compass } from '../visuals/leeShore'
import { attack, telltales } from '../visuals/telltales'
import { TIDE_TABLE, fmt, tideAt, toMin } from '../visuals/tides'
import { setControl, setValueText } from './set'
import type { SetQ } from './types'

/** Props every figure of a `set` question gets: the value to draw (it springs to the answer once shown) and how to change it. */
export interface FigureProps {
  q: SetQ
  /** drawn value */
  value: number
  /** the student's own value, shown next to the keyed one once the answer is revealed */
  mine: number
  revealed: boolean
  locked: boolean
  reduce: boolean
  onChange: (v: number) => void
  onKey: (e: KeyboardEvent) => void
}

const rad = (d: number) => (d * Math.PI) / 180
const at = (bearing: number, r: number) => ({ x: +(Math.sin(rad(bearing)) * r).toFixed(2), y: +(-Math.cos(rad(bearing)) * r).toFixed(2) })

const COMPASS = [0, 45, 90, 135, 180, 225, 270, 315]
const R = 104

/**
 * The round control: the boat turned to any heading (pos) or the wind arrow turned to any bearing (wind). Drag the
 * handle or the dial, or use the keys and the buttons below it (see SetView); the dial is a slider for a screen reader.
 */
export function Dial({ q, value, mine, revealed, locked, onChange, onKey }: FigureProps) {
  const ref = useRef<SVGSVGElement>(null)
  const wind = q.figure === 'pos' ? (q.scene?.wind ?? 0) : 0
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (locked || (e.type === 'pointermove' && e.buttons !== 1)) return
    const r = ref.current!.getBoundingClientRect()
    onChange((Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI)
  }
  const touch = useTouchSafeDrag(drag, '.drag-handle', ref)
  const handle = at(value, R)
  const { min, max } = q.target
  const pos = q.figure === 'pos'
  return (
    <svg
      ref={ref}
      viewBox="-146 -146 292 292"
      className="dial-svg set-dial"
      {...touch}
      role="slider"
      aria-label={pos ? 'Boat heading' : 'Wind arrow'}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={Math.round(norm(value))}
      aria-valuetext={setValueText(q, norm(value), revealed)}
      aria-disabled={locked}
      tabIndex={0}
      onKeyDown={onKey}
    >
      <circle r={R + 6} fill="#cfe6f3" />
      <circle r={R} fill="none" stroke="#7fb3d5" strokeDasharray="2 6" />
      {revealed && <path d={wedge(min, max, R)} fill="#1f8a4c" opacity=".3" className="set-band" />}
      {pos ? (
        <>
          {[45, 90, 135].flatMap(a => [a, -a]).map(a => {
            const p = at(wind + a, R + 16)
            return (
              <text key={a} x={p.x} y={p.y + 4} textAnchor="middle" className="dial-label">
                {Math.abs(a)}°
              </text>
            )
          })}
          {wind !== 0 &&
            [0, 90, 180, 270].map(b => (
              <text key={b} x={at(b, R - 14).x} y={at(b, R - 14).y + 4} textAnchor="middle" className="dial-label">
                {COMPASS_WORD[compass(b)][0].toUpperCase()}
              </text>
            ))}
          <WindIn bearing={wind} />
          <text x={at(wind, 132).x + 14} y={at(wind, 132).y + 4} className="dial-label strong">
            Wind
          </text>
          <g transform={`rotate(${wind})`}>
            <TopBoat heading={norm(value - wind)} scale={1.9} />
          </g>
          {revealed && Math.abs(norm(mine - value + 180) - 180) > 1 && <line x1="0" y1="0" x2={at(mine, R).x} y2={at(mine, R).y} stroke="#b0157a" strokeWidth="2" strokeDasharray="4 5" opacity=".7" />}
          <line x1="0" y1="0" x2={handle.x} y2={handle.y} stroke="#b0157a" strokeWidth="2" strokeDasharray="4 5" />
        </>
      ) : (
        <>
          {COMPASS.map(b => (
            <text key={b} x={at(b, R + 18).x} y={at(b, R + 18).y + 4} textAnchor="middle" className="dial-label strong">
              {COMPASS_WORD[compass(b)] === 'north' ? 'N' : compass(b)}
            </text>
          ))}
          {revealed && Math.abs(norm(mine - value + 180) - 180) > 1 && <WindIn bearing={mine} ghost />}
          <WindIn bearing={value} from={R - 8} to={34} />
        </>
      )}
      <g className="drag-handle">
        <circle cx={handle.x} cy={handle.y} r="24" fill="transparent" />
        <circle cx={handle.x} cy={handle.y} r="9" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
      </g>
    </svg>
  )
}

/** An arrow pointing in towards the middle from `bearing` (the way the wind blows in from it). */
function WindIn({ bearing, from = 140, to = 112, ghost = false }: { bearing: number; from?: number; to?: number; ghost?: boolean }) {
  const a = at(bearing, from)
  const b = at(bearing, to)
  return (
    <g stroke="#0f3a5c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={ghost ? 0.4 : 1} strokeDasharray={ghost ? '3 6' : undefined} className="wind-arrow">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      <path d="M-8 -9 L0 4 L8 -9" transform={`translate(${b.x} ${b.y}) rotate(${bearing})`} />
    </g>
  )
}

/** A boat on port tack with its jib sheet, and the luff section with the telltales: the picture follows the control. */
export function TrimFigure({ q, value, reduce }: FigureProps) {
  const s = q.scene ?? {}
  const steer = !!s.steer
  const twa = steer ? value : (s.twa ?? 60)
  const sheet = steer ? (s.sheet ?? 30) : value
  const state = telltales(twa, sheet)
  return (
    <div className="tt-stage set-trim">
      <svg viewBox="-150 -150 300 300" className="tt-boat" role="img" aria-label={`Boat seen from above, ${Math.round(twa)} degrees off the wind, jib sheeted ${Math.round(sheet)} degrees off the centreline.`}>
        <circle r="146" fill="#e6f1f8" />
        <path d={`M0 0 L${at(-NO_GO, 140).x} ${at(-NO_GO, 140).y} A140 140 0 0 1 ${at(NO_GO, 140).x} ${at(NO_GO, 140).y} Z`} fill="#d2232a" opacity=".1" />
        <g transform="translate(-118 -140)" className="wind-arrow">
          <line y2="52" stroke="#0f3a5c" strokeWidth="3" />
          <path d="M-8 42 L0 54 L8 42" fill="none" stroke="#0f3a5c" strokeWidth="3" strokeLinejoin="round" />
          <text x="12" y="26" fontSize="13" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed" fontWeight="600">
            Wind
          </text>
        </g>
        <TopBoat heading={twa} scale={2.6} sailOverride={{ angle: sheet / 0.75, side: 1, luffing: state === 'irons' }} />
      </svg>
      <LuffSection state={state} attack={attack(twa, sheet)} still={reduce} />
    </div>
  )
}

/** The tide graph with its cursor at the control's time, and the boat over the seabed at that moment. */
export function TideFigure({ q, value, revealed, locked, onChange }: FigureProps) {
  const charted = q.scene?.charted ?? 6
  return (
    <div className="set-tide">
      <TideGraph time={value} dst onTime={locked ? undefined : onChange} band={revealed ? [q.target.min, q.target.max] : undefined} />
      <TideSection charted={charted} tide={tideAt(value)} />
      {/* the graph is a picture of the table the exam uses, so a screen reader gets the rows themselves */}
      <ul className="sr-only" aria-label="The tide table for 14 July 2021, Point Perfection">
        {TIDE_TABLE[14].map(r => (
          <li key={r.t}>
            {r.type} water {r.t} PST ({fmt(toMin(r.t) + 60)} DST), {r.h} feet
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The rode paid out to the control's length. */
export function ScopeFigure({ q, value, mine, revealed }: FigureProps) {
  const s = q.scene ?? {}
  const c = setControl(q)
  return <RodeFigure charted={s.charted ?? 12} rise={s.rise ?? 0} bow={s.bow ?? 3} rode={value} longest={c.max} ghost={revealed && Math.abs(mine - value) > 1 ? mine : null} ratio={revealed ? s.ratio : undefined} />
}
