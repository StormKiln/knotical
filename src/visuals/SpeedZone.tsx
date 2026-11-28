import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { TopBoat } from './TopBoat'
import { SHORE_KMH, SHORE_M, WATERS, WATER_ORDER, shoreVerdict, type SpeedWater } from './speedRule'

/**
 * Speed limits near shore, seen from above (#197): a shoreline with the 30 m band shaded, a control buoy showing the
 * 10 km/h limit, a dock and a paddler, and a motorboat running in towards the dock. Its wake spreads out behind it;
 * slow down early and the waves that reach the dock and the paddler are small. viewBox 0 0 640 380.
 */

const W = 640
const H = 380
/** pixels per metre: the 30 m band is 90 px deep */
const PX_M = 3
const SHORE_Y = 290
const BAND = SHORE_M * PX_M
const SHORE_D = 'M0 292 C110 284 220 298 330 290 S540 283 640 291 L640 380 L0 380 Z'
const SHORE_LINE = 'M0 292 C110 284 220 298 330 290 S540 283 640 291'

/** the boat runs in from offshore to just off the end of the dock */
const START = { x: 560, y: 40 }
const END = { x: 424, y: 238 }
const HEADING = (Math.atan2(END.x - START.x, -(END.y - START.y)) * 180) / Math.PI
const at = (t: number) => ({ x: START.x + (END.x - START.x) * t, y: START.y + (END.y - START.y) * t })
/** progress at which the boat's bow crosses into the band */
const T_BAND = (SHORE_Y - BAND - START.y) / (END.y - START.y)
const metresOff = (y: number) => Math.max(0, Math.round((SHORE_Y - y) / PX_M))

const PADDLER = { x: 364, y: 258 }
const DOCK = { x: 462, y: 224 }

const FAST = 25
const RUN_RATE = 0.24 // progress per second at FAST
const EMIT = 0.12 // seconds between wake rings
const LIFE = 2.4 // seconds a ring lasts
const SPREAD = 46 // px per second a ring grows
export const RUN_SECONDS = 8

interface Ring {
  x: number
  y: number
  amp: number
  age: number
}
export interface Frame {
  t: number
  kmh: number
  rings: Ring[]
  hitPaddler: boolean
  hitDock: boolean
  /** the boat is in and the result can be shown */
  done: boolean
}

/** seconds after arriving before the result shows: long enough for the last big waves to reach the paddler */
const SETTLE = 1.2

/** Speed at progress t: slowing starts a little before the band so the boat is at 10 km/h when it crosses. */
export function speedAt(t: number, slow: boolean) {
  if (t >= 1) return 0
  if (!slow) return FAST
  const from = T_BAND - 0.3
  const to = T_BAND - 0.06
  if (t < from) return FAST
  if (t < to) return FAST + (SHORE_KMH - FAST) * ((t - from) / (to - from))
  return SHORE_KMH
}

/** a ring still big when it reaches a point: its height fades as it spreads */
const touches = (r: Ring, p: { x: number; y: number }) => r.amp * (1 - r.age / LIFE) >= 0.5 && Math.abs(Math.hypot(r.x - p.x, r.y - p.y) - r.age * SPREAD) < 12

/** When the result of a run shows. */
export function resultClock(slow: boolean) {
  let c = 0
  while (c < RUN_SECONDS * 3 && !simulate(slow, c).done) c += 0.1
  return c
}

/** The state of the run `clock` seconds after the start: a pure function, so reduced motion can jump to the end. */
export function simulate(slow: boolean, clock: number): Frame {
  const dt = 1 / 60
  let t = 0
  let c = 0
  let next = 0
  let hitPaddler = false
  let hitDock = false
  let arrived = Infinity
  const born: { x: number; y: number; amp: number; c: number }[] = []
  while (c < clock) {
    const s = speedAt(t, slow)
    t = Math.min(1, t + (dt * s * RUN_RATE) / FAST)
    c += dt
    if (t >= 1 && arrived === Infinity) arrived = c
    if (c >= next && t < 1) {
      const p = at(t)
      born.push({ x: p.x, y: p.y + 8, amp: s / FAST, c })
      next += EMIT
    }
    for (const b of born) {
      const r = { x: b.x, y: b.y, amp: b.amp, age: c - b.c }
      if (r.age > LIFE) continue
      if (touches(r, PADDLER)) hitPaddler = true
      if (touches(r, DOCK)) hitDock = true
    }
  }
  const rings = born.map(b => ({ x: b.x, y: b.y, amp: b.amp, age: c - b.c })).filter(r => r.age <= LIFE)
  return { t, kmh: Math.round(speedAt(t, slow)), rings, hitPaddler, hitDock, done: clock >= arrived + SETTLE }
}

function ControlBuoy({ x, y, faded }: { x: number; y: number; faded?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={faded ? 0.35 : 1} className="sz-buoy">
      <ellipse cx="0" cy="20" rx="20" ry="5" fill="#0f3a5c" opacity=".12" />
      <rect x="-15" y="-26" width="30" height="46" rx="6" fill="#fff" stroke="#1c2733" strokeWidth="1.4" />
      <rect x="-15" y="-22" width="30" height="4" fill="#f07c00" />
      <rect x="-15" y="12" width="30" height="4" fill="#f07c00" />
      <circle cx="0" cy="-3" r="11" fill="#fff" stroke="#f07c00" strokeWidth="3" />
      <text x="0" y="1" textAnchor="middle" className="sz-limit">
        {SHORE_KMH}
      </text>
      <text x="0" y="34" textAnchor="middle" className="sz-small">
        km/h
      </text>
    </g>
  )
}

function Paddler({ rock }: { rock: number }) {
  return (
    <g transform={`translate(${PADDLER.x} ${PADDLER.y}) rotate(${-8 + rock})`}>
      <path d="M-30 0 Q0 -7 30 0 Q0 7 -30 0 Z" fill="#e0a100" stroke="#1c2733" strokeWidth="1.2" />
      <line x1="-6" y1="-16" x2="6" y2="16" stroke="#1c2733" strokeWidth="2" strokeLinecap="round" />
      <circle r="5" fill="#b0157a" stroke="#1c2733" strokeWidth="1" />
    </g>
  )
}

function Dock() {
  return (
    <g>
      <rect x="448" y="222" width="28" height="78" fill="#b98d5a" stroke="#6f5230" strokeWidth="1.2" />
      {[232, 246, 260, 274, 288].map(y => (
        <line key={y} x1="448" x2="476" y1={y} y2={y} stroke="#6f5230" strokeWidth=".8" />
      ))}
      <circle cx="450" cy="224" r="3" fill="#6f5230" />
      <circle cx="474" cy="224" r="3" fill="#6f5230" />
      <TopBoat x={498} y={262} heading={4} scale={0.55} type="sail" showSails={false} />
    </g>
  )
}

/** The scene. `water` sets whether the band applies; `quiz` hides the band and the buoy (that is what's being asked). */
export function SpeedZoneScene({ water, frame, quiz, label, rock = 0 }: { water: SpeedWater; frame: Frame; quiz?: { dist: number; kmh: number }; label: string; rock?: number }) {
  const applies = WATERS[water].applies
  const p = quiz ? { x: START.x + (END.x - START.x) * ((SHORE_Y - quiz.dist * PX_M - START.y) / (END.y - START.y)), y: SHORE_Y - quiz.dist * PX_M } : at(frame.t)
  const kmh = quiz ? quiz.kmh : frame.kmh
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sz-svg" role="img" aria-label={label}>
      <defs>
        <linearGradient id="sz-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc0dd" />
          <stop offset="1" stopColor="#cfe6f3" />
        </linearGradient>
        <pattern id="sz-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#8a97a3" strokeWidth="3" opacity=".35" />
        </pattern>
        <clipPath id="sz-wet">
          <rect width={W} height={SHORE_Y + 4} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#sz-water)" />
      {!quiz && (
        <g transform={`translate(0 ${-BAND})`} className={`sz-band${applies ? '' : ' off'}`}>
          <path d={SHORE_D} fill={applies ? '#ffffff' : 'url(#sz-hatch)'} opacity={applies ? 0.4 : 1} />
          <path d={SHORE_LINE} fill="none" stroke={applies ? '#c76500' : '#8a97a3'} strokeWidth="2" strokeDasharray="8 6" />
        </g>
      )}
      <g clipPath="url(#sz-wet)">
        {frame.rings.map((r, i) => (
          <circle key={i} cx={r.x} cy={r.y} r={Math.max(1, r.age * SPREAD)} fill="none" stroke="#fff" strokeWidth={1 + r.amp * 2.4} opacity={r.amp * (1 - r.age / LIFE) * 0.9} />
        ))}
      </g>
      <path d={SHORE_D} fill="#ebd9a6" />
      <path d="M0 330 C140 322 260 338 380 328 S560 322 640 330 L640 380 L0 380 Z" fill="#9cc48a" />
      {[[40, 352], [96, 360], [300, 356], [560, 352], [610, 362]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="13" fill="#5f9a54" stroke="#3f6f3a" strokeWidth="1" />
      ))}
      <path d={SHORE_LINE} fill="none" stroke="#c9b27a" strokeWidth="2" />
      <Dock />
      <Paddler rock={rock} />
      {!quiz && (
        <>
          <ControlBuoy x={92} y={SHORE_Y - BAND - 4} faded={!applies} />
          <g className="sz-dim">
            <line x1="150" x2="150" y1={SHORE_Y - BAND} y2={SHORE_Y - 2} stroke="#1c2733" strokeWidth="1.2" markerStart="none" />
            <path d={`M145 ${SHORE_Y - BAND + 6} L150 ${SHORE_Y - BAND} L155 ${SHORE_Y - BAND + 6} M145 ${SHORE_Y - 8} L150 ${SHORE_Y - 2} L155 ${SHORE_Y - 8}`} fill="none" stroke="#1c2733" strokeWidth="1.2" />
            <text x="158" y={SHORE_Y - BAND / 2 + 4} className="sz-label">
              {SHORE_M} m
            </text>
          </g>
          {!applies && (
            <text x={W / 2} y={SHORE_Y - BAND + 26} textAnchor="middle" className="sz-exempt">
              Shoreline rule doesn’t apply
            </text>
          )}
        </>
      )}
      {quiz && (
        <g className="sz-dim">
          <line x1={p.x - 34} x2={p.x - 34} y1={p.y} y2={SHORE_Y - 2} stroke="#1c2733" strokeWidth="1.2" />
          <path d={`M${p.x - 39} ${p.y + 6} L${p.x - 34} ${p.y} L${p.x - 29} ${p.y + 6} M${p.x - 39} ${SHORE_Y - 8} L${p.x - 34} ${SHORE_Y - 2} L${p.x - 29} ${SHORE_Y - 8}`} fill="none" stroke="#1c2733" strokeWidth="1.2" />
          <text x={p.x - 40} y={(p.y + SHORE_Y) / 2 + 4} textAnchor="end" className="sz-label">
            {quiz.dist} m
          </text>
        </g>
      )}
      <TopBoat x={p.x} y={p.y} heading={HEADING} scale={0.9} type="power" hull="#ffffff" />
      {kmh > 0 && (
        <g transform={`translate(${p.x > W - 130 ? p.x - 110 : p.x + 26} ${Math.max(p.y - 14, 22)})`}>
          <rect x="0" y="-15" width="84" height="26" rx="13" fill={!quiz && applies && kmh > SHORE_KMH && metresOff(p.y) <= SHORE_M ? '#d2232a' : '#0f3a5c'} />
          <text x="42" y="4" textAnchor="middle" className="sz-tag">
            {kmh} km/h
          </text>
        </g>
      )}
    </svg>
  )
}

/** The quiz picture: a boat `dist` metres off the shore at `kmh`. */
export function SpeedZoneQuizView({ dist, kmh }: { dist: number; kmh: number }) {
  const frame: Frame = { t: 0, kmh, rings: [], hitPaddler: false, hitDock: false, done: true }
  return <SpeedZoneScene water="lake" frame={frame} quiz={{ dist, kmh }} label={`A motorboat heading for a dock on an Ontario lake, ${dist} metres off the shore, at ${kmh} kilometres per hour.`} />
}

/** The lesson widget: pick the water and how the boat approaches, then run it in. */
export function SpeedZone() {
  const reduce = !!useReducedMotion()
  const [water, setWater] = useState<SpeedWater>('lake')
  const [slow, setSlow] = useState(true)
  const [clock, setClock] = useState(0)
  const [running, setRunning] = useState(false)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const frame = simulate(slow, clock)
  const stop = () => {
    cancelAnimationFrame(raf.current)
    setRunning(false)
  }
  const run = () => {
    stop()
    // reduced motion: jump straight to the moment the result shows, wake rings still on the water
    if (reduce) return setClock(resultClock(slow))
    setRunning(true)
    const t0 = performance.now()
    const loop = (now: number) => {
      const c = Math.min(RUN_SECONDS, (now - t0) / 1000)
      setClock(c)
      if (c < RUN_SECONDS) raf.current = requestAnimationFrame(loop)
      else setRunning(false)
    }
    raf.current = requestAnimationFrame(loop)
  }
  const reset = (f: () => void) => {
    stop()
    setClock(0)
    f()
  }
  const endKmh = slow ? SHORE_KMH : FAST
  const endM = metresOff(END.y)
  const legal = !WATERS[water].applies || endKmh <= SHORE_KMH
  const wake = frame.hitPaddler || frame.hitDock
  const label = `Top-down view of a shore with a dock and a paddler. ${WATERS[water].applies ? `The ${SHORE_M} metre band along the shore is shaded, with a ${SHORE_KMH} kilometre per hour control buoy.` : 'The shoreline band is greyed out: the rule does not apply here.'} A motorboat is ${metresOff(at(frame.t).y)} metres off the shore${frame.kmh ? ` at ${frame.kmh} kilometres per hour` : ', stopped'}.`
  return (
    <div className="widget speedzone">
      <p className="widget-sub">Choose the water and how the boat comes in, then run it. Watch where the wake goes.</p>
      <SpeedZoneScene water={water} frame={frame} label={label} rock={frame.hitPaddler && running ? Math.sin(clock * 11) * 7 : 0} />
      <div className="sz-controls">
        <div className="chips" role="group" aria-label="Water">
          {WATER_ORDER.map(w => (
            <button key={w} type="button" className={`chip${water === w ? ' on' : ''}`} aria-pressed={water === w} onClick={() => reset(() => setWater(w))}>
              {WATERS[w].label}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Approach">
          <button type="button" className={`chip${slow ? ' on' : ''}`} aria-pressed={slow} onClick={() => reset(() => setSlow(true))}>
            Slow to {SHORE_KMH} km/h before the band
          </button>
          <button type="button" className={`chip${!slow ? ' on' : ''}`} aria-pressed={!slow} onClick={() => reset(() => setSlow(false))}>
            Keep up {FAST} km/h
          </button>
        </div>
        <button type="button" className="btn" onClick={run} disabled={running}>
          {frame.done ? 'Run it again' : 'Run the boat in'}
        </button>
      </div>
      <div className={`ws-readout ${!frame.done ? 'ok' : legal && !wake ? 'ok' : legal ? 'warn' : 'bad'}`} aria-live="polite">
        <p className="ws-cat">{WATERS[water].label}</p>
        <p>{frame.done ? shoreVerdict(water, endM, endKmh) : WATERS[water].why}</p>
        {frame.done && <p>{wake ? `Your wake reached ${frame.hitPaddler && frame.hitDock ? 'the paddler and the dock' : frame.hitPaddler ? 'the paddler' : 'the dock'} while it was still big. You’re responsible for any damage or injury it causes.` : 'Slowing early meant the waves reaching the dock and the paddler were small.'}</p>}
      </div>
    </div>
  )
}
