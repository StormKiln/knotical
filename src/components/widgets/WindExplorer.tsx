import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTouchSafeDrag } from '../../lib/touchDrag'
import { useReducedMotion } from 'framer-motion'
import { TopBoat } from '../../visuals/TopBoat'
import { BANDS, norm } from '../../visuals/sailing'
import { CLOSEST, leewayAngle, leewayOffset, polar, turn, windName, windRelation } from '../../visuals/windGeometry'
import { useOnScreen, usePhase, useTween } from '../../lib/motion'
import { LiveReadout } from '../LiveReadout'

const WINDWARD = '#17598f'
const LEEWARD = '#a3500f'
const HULL = 'M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z'
const POINTS_8 = [0, 45, 90, 135, 180, 225, 270, 315]
const BIG = 2.2
const SMALL = 1.3
const R = 150

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const short = (p: string) => BANDS.find(b => b.name === p)?.short.toLowerCase() ?? p.toLowerCase()

/**
 * Rotate the wind round a boat (or turn the boat) and watch the names change: the wind's name, the windward and
 * leeward sides, the tack and point of sail, and leeway (Section I Part D, slides 5–9, 11, 15–16).
 */
export function WindExplorer() {
  const reduce = !!useReducedMotion()
  const id = useId().replace(/:/g, '')
  const [wind, setWind] = useState(0)
  const [heading, setHeading] = useState(90)
  const [said, setSaid] = useState('')
  const [leeway, setLeeway] = useState(false)
  const [speed, setSpeed] = useState(4)
  const ref = useRef<SVGSVGElement>(null)
  const shown = useTween(heading, reduce, { stiffness: 40, damping: 12 })
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const phase = usePhase(leeway && !reduce && onScreen)
  const SCALE = leeway ? SMALL : BIG
  const bowR = 32 * SCALE

  const r = windRelation(heading, wind)
  const name = windName(wind)
  const cog = heading + leewayOffset(heading, wind, speed)
  const angleOfLeeway = Math.abs(leewayOffset(heading, wind, speed))

  const changeWind = (w: number) => {
    setWind(norm(w))
    setSaid('')
  }
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons !== 1) return
    const b = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (b.left + b.width / 2)
    const dy = e.clientY - (b.top + b.height / 2)
    if (Math.hypot(dx, dy) < b.width * 0.22) return // the middle is the boat, not the wind ring
    changeWind(Math.round(norm((Math.atan2(dx, -dy) * 180) / Math.PI) / 5) * 5)
  }
  const touch = useTouchSafeDrag(drag, '.drag-handle', ref)
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 45 : 15
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') changeWind(wind + step)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') changeWind(wind - step)
    else if (e.key === 'Home') changeWind(0)
    else return
    e.preventDefault()
  }
  const steer = (dir: 'up' | 'away') => {
    const next = turn(heading, wind, dir)
    const after = windRelation(next, wind)
    if (next === heading) {
      setSaid(dir === 'up' ? (r.angle < CLOSEST - 2 ? 'In irons: you can’t head up any further. Bear away until the sails fill.' : 'Already close-hauled: as close to the wind as the boat will sail and still make way. Any further and you’d be in irons.') : 'Already dead downwind. Turning further would put the stern through the wind: a gybe.')
      return
    }
    setHeading(next)
    if (dir === 'up') setSaid(after.angle <= CLOSEST ? 'Heading up: the bow turns towards the wind, sheets hardened. Now close-hauled, as close as it will sail and still make way; any further and you’d be in irons.' : `Heading up: the bow turns towards the wind, sheets hardened. Now on a ${short(after.point)}.`)
    else setSaid(after.angle >= 180 ? 'Bearing away: the bow turns away from the wind, sheets eased. Now on a dead run; any further and you’d gybe.' : `Bearing away (bearing off): the bow turns away from the wind, sheets eased. Now on a ${short(after.point)}.`)
  }

  const hand = polar(wind, R)
  const tail = polar(wind, 92)
  const sides = r.windward ? { starboard: r.windward === 'starboard' ? WINDWARD : LEEWARD, port: r.windward === 'port' ? WINDWARD : LEEWARD } : null
  const travel = reduce ? 0.65 : (phase % 3.2) / 3.2
  const ghost = polar(cog, 72 + travel * 52)
  const tackText = r.tack === 'none' ? (r.runTack ? `${r.runTack} tack (named opposite the boom)` : 'head to wind') : `${r.tack} tack`
  const label = `Boat seen from above, heading ${Math.round(norm(heading))} degrees, with a ${name.adj} wind blowing from the ${name.word}. ${r.windward ? `Its windward side is ${r.windward}, its leeward side ${r.leeward}.` : 'The wind is straight along the boat.'}`

  return (
    <div className="widget wind-explorer" ref={onScreenRef}>
      <p className="widget-sub">Drag the wind round the boat (or focus it and use the arrow keys), then turn the boat with Head up and Bear away.</p>
      <div className="wx-stage">
        <svg
          ref={ref}
          viewBox="-172 -172 344 344"
          className="wx-svg"
          role="slider"
          tabIndex={0}
          aria-label="Wind direction (where the wind blows from)"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={wind}
          aria-valuetext={`${cap(name.adj)} wind, from the ${name.word}, ${wind} degrees`}
          {...touch}
          onKeyDown={key}
        >
          <title>{label}</title>
          <defs>
            <clipPath id={`${id}-s`}>
              <rect x="0" y="-40" width="20" height="80" />
            </clipPath>
            <clipPath id={`${id}-p`}>
              <rect x="-20" y="-40" width="20" height="80" />
            </clipPath>
          </defs>
          <circle r={R + 12} fill="#e6f1f8" />
          <circle r={R} fill="#cfe6f3" stroke="#7fb3d5" />
          {POINTS_8.map(b => {
            const p = polar(b, R - 18)
            return (
              <text key={b} x={p.x} y={p.y + 5} textAnchor="middle" className={`wx-pt${b === 0 ? ' n' : ''}`}>
                {windName(b).short}
              </text>
            )
          })}
          {leeway && (
            <g>
              <line x1={polar(heading, bowR).x} y1={polar(heading, bowR).y} x2={polar(heading, 146).x} y2={polar(heading, 146).y} stroke="#0f3a5c" strokeWidth="2.5" strokeDasharray="7 6" />
              <line x1={polar(heading, bowR).x} y1={polar(heading, bowR).y} x2={polar(cog, 146).x} y2={polar(cog, 146).y} stroke="#b0157a" strokeWidth="3" />
              <g opacity=".45">
                <TopBoat x={ghost.x} y={ghost.y} heading={norm(heading)} scale={0.9} showSails={false} />
              </g>
            </g>
          )}
          <g transform={`rotate(${wind})`}>
            <TopBoat heading={norm(shown - wind)} scale={SCALE} />
          </g>
          {sides &&
            (['starboard', 'port'] as const).map(s => (
              <g key={s} transform={`rotate(${shown}) scale(${SCALE})`}>
                <path d={HULL} fill="none" stroke={sides[s]} strokeWidth={4 / SCALE} clipPath={`url(#${id}-${s === 'starboard' ? 's' : 'p'})`} />
              </g>
            ))}
          <line x1={hand.x} y1={hand.y} x2={tail.x} y2={tail.y} stroke="#0f3a5c" strokeWidth="4" strokeLinecap="round" />
          <g transform={`translate(${tail.x} ${tail.y}) rotate(${wind})`}>
            <path d="M-9 -8 L0 6 L9 -8" fill="none" stroke="#0f3a5c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          <g className="drag-handle">
            <circle cx={hand.x} cy={hand.y} r="24" fill="transparent" />
            <circle cx={hand.x} cy={hand.y} r="10" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
          </g>
        </svg>
        <div className="wx-side">
          <LiveReadout className="wx-readout">
            <p className="wx-wind">
              {cap(name.adj)} wind <span>blowing from the {name.word}</span>
            </p>
            {r.windward ? (
              <ul className="wx-sides">
                <li>
                  <i style={{ background: WINDWARD }} /> <strong>Windward side: {r.windward}</strong> (upwind, to weather)
                </li>
                <li>
                  <i style={{ background: LEEWARD }} /> <strong>Leeward side: {r.leeward}</strong> (downwind, the lee)
                </li>
              </ul>
            ) : (
              <p>The wind is straight along the boat, so neither side is to windward.</p>
            )}
            <p>
              {cap(short(r.point))}, {tackText}, wind {r.angle}° off the bow.
            </p>
            {leeway && angleOfLeeway > 0 && (
              <p>
                At {speed} knots the boat slides about {Math.round(angleOfLeeway)}° to leeward: its course over ground (solid) is downwind of its heading (dashed).
              </p>
            )}
            {said && <p className="wx-said">{said}</p>}
          </LiveReadout>
          <div className="wx-row" role="group" aria-label="Steer">
            <button type="button" className="btn-ghost" onClick={() => steer('up')}>
              Head up
            </button>
            <button type="button" className="btn-ghost" onClick={() => steer('away')}>
              Bear away
            </button>
          </div>
          <label className="dial-wing">
            <input type="checkbox" checked={leeway} onChange={e => setLeeway(e.target.checked)} /> Show leeway
          </label>
          {leeway && (
            <label className="range">
              <span>
                Boat speed through the water: <strong>{speed} knots</strong>
              </span>
              <input type="range" min={1.5} max={7} step={0.5} value={speed} onChange={e => setSpeed(+e.target.value)} aria-valuetext={`${speed} knots, leeway about ${Math.round(leewayAngle(speed))} degrees on a beam reach`} />
              <span className="hint">Slower through the water, more leeway (drawn larger than life).</span>
            </label>
          )}
        </div>
      </div>
    </div>
  )
}
