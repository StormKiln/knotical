import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Segmented } from '../ui'
import { useOnScreen } from '../../lib/motion'
import { TopBoat } from '../../visuals/TopBoat'
import { hits, hullWorld, propWalk, rudderTurn, step, toKnots, WASH, type BoatState, type Controls, type Gear, type Prop, type Rect } from '../../visuals/underPower'

const VB_W = 600
const VB_H = 440
const HEAD: Rect = { x: 0, y: 0, w: VB_W, h: 40 }
const FINGERS: Rect[] = [
  { x: 64, y: 40, w: 16, h: 150 },
  { x: 184, y: 40, w: 16, h: 150 },
  { x: 304, y: 40, w: 16, h: 150 },
  { x: 424, y: 40, w: 16, h: 150 },
]
const WALL: Rect = { x: 0, y: 402, w: VB_W, h: 40 }
/** neighbours, berthed bow-in: obstacles drawn as boats, tested as rectangles */
const NEIGHBOURS = [
  { x: 140, y: 112, type: 'power' as const },
  { x: 380, y: 108, type: 'sail' as const },
]
const NEIGHBOUR_RECTS: Rect[] = NEIGHBOURS.map(n => ({ x: n.x - 18, y: n.y - 46, w: 36, h: 90 }))
const LEFT_EDGE: Rect = { x: -40, y: 0, w: 40, h: VB_H }
const OBSTACLES = [HEAD, ...FINGERS, WALL, ...NEIGHBOUR_RECTS, LEFT_EDGE]
const START: BoatState = { x: 260, y: 112, h: 0, u: 0, r: 0 }

type Outcome = 'none' | 'bump' | 'out' | 'away'

const tillerText = (t: number) => (Math.abs(t) < 0.05 ? 'centred' : `${Math.round(Math.abs(t) * 100)}% to ${t < 0 ? 'port' : 'starboard'}`)

export function UnderPower() {
  const reduce = useReducedMotion() ?? false
  const [gear, setGear] = useState<Gear>(0)
  const [tiller, setTiller] = useState(0)
  const [prop, setProp] = useState<Prop>('rh')
  const [boat, setBoat] = useState<BoatState>(START)
  const [track, setTrack] = useState<[number, number][]>([])
  const [outcome, setOutcome] = useState<Outcome>('none')
  const [bumps, setBumps] = useState(0)
  const [announce, setAnnounce] = useState('')
  const ctl = useRef<Controls>({ gear, tiller, prop })
  const state = useRef(boat)
  const done = useRef(false)
  useEffect(() => {
    ctl.current = { gear, tiller, prop }
  }, [gear, tiller, prop])
  useEffect(() => {
    done.current = outcome === 'out'
  }, [outcome])

  // the simulation runs only while something is happening, then stops to save the battery
  const moving = gear !== 0 || Math.abs(boat.u) > 0.3 || Math.abs(boat.r) > 0.3
  const active = moving && outcome !== 'bump' && outcome !== 'away'
  // the boat pauses while scrolled out of view and carries on when it comes back
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  useEffect(() => {
    if (!active || !onScreen) return
    let raf = 0
    let last = performance.now()
    let trail = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const prev = state.current
      const next = step(prev, ctl.current, dt)
      const pts = hullWorld(next)
      if (hits(pts, OBSTACLES)) {
        const stopped = { ...prev, u: 0, r: 0 }
        state.current = stopped
        setBoat(stopped)
        setOutcome('bump')
        setBumps(b => b + 1)
        setGear(0)
        setAnnounce('Bump! You touched a dock or another boat. Shifted to neutral.')
        return
      }
      state.current = next
      setBoat(next)
      trail += dt
      if (trail > 0.2) {
        trail = 0
        setTrack(t => [...t.slice(-80), [next.x, next.y]])
      }
      if (pts.every(([x]) => x > VB_W + 4)) {
        setOutcome('away')
        setGear(0)
        setAnnounce('You motored out of the marina. Reset to try again.')
        return
      }
      const clearOfSlip = pts.every(([, y]) => y > 204)
      const h = ((next.h % 360) + 360) % 360
      if (clearOfSlip && h > 60 && h < 120 && !done.current) {
        done.current = true
        setOutcome('out')
        setAnnounce('Out of the slip and pointing down the fairway. Well done.')
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, onScreen])

  const reset = () => {
    state.current = START
    setBoat(START)
    setGear(0)
    setTiller(0)
    setTrack([])
    setOutcome('none')
    setAnnounce('Back in the slip, engine in neutral.')
  }
  const changeGear = (g: Gear) => {
    if (outcome === 'bump') setOutcome('none')
    setGear(g)
    setAnnounce(g === 1 ? 'Forward gear.' : g === -1 ? 'Reverse gear.' : 'Neutral.')
  }

  const c: Controls = { gear, tiller, prop }
  const walk = propWalk(boat.u, c)
  const rud = rudderTurn(boat.u, c)
  const kn = toKnots(boat.u)
  const sway = boat.u < -0.5 ? 'astern' : boat.u > 0.5 ? 'ahead' : 'stopped'
  const flowing = Math.abs(boat.u + (gear === 1 ? WASH : 0)) > 4
  const notes: string[] = []
  if (gear === -1 && Math.abs(boat.u) < 12) notes.push(`Prop walk is pulling the stern to ${prop === 'rh' ? 'port' : 'starboard'}. The rudder hardly bites until you have sternway.`)
  else if (gear === -1) notes.push(`Going astern the stern goes the way the rudder blade points: with this prop, tiller to ${prop === 'rh' ? 'starboard' : 'port'} helps the prop walk; the other way fights it.`)
  if (gear === 1 && Math.abs(boat.u) < 10) notes.push('Forward gear blows the prop wash over the rudder, so the boat turns before it really gets moving: a “kick ahead”.')
  if (gear === 0 && !flowing && Math.abs(tiller) > 0.2) notes.push('No water flowing past the rudder, so the tiller does nothing.')
  if (gear === 0 && flowing) notes.push('Coasting in neutral: you still steer while there’s way on, but there are no brakes. Stop with reverse.')

  const tillerDeg = tiller * 35
  return (
    <div className="widget underpower" ref={onScreenRef}>
      <p className="widget-sub">
        Challenge: back out of the slip without touching anything and end up pointing down the fairway to the east (→). Which way the stern walks depends on the propeller, so choose your boat’s.
      </p>
      <div className="up-stage">
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="up-svg" role="img" aria-label={`Marina seen from above. Your boat is ${sway === 'stopped' ? 'stopped' : `going ${sway} at ${kn.toFixed(1)} knots`}, heading ${Math.round(((boat.h % 360) + 360) % 360)} degrees, tiller ${tillerText(tiller)}.`}>
          <rect width={VB_W} height={VB_H} fill="#cfe6f3" />
          <Dock r={HEAD} horizontal />
          {FINGERS.map((f, i) => (
            <Dock key={i} r={f} />
          ))}
          <Dock r={WALL} horizontal />
          {NEIGHBOURS.map(n => (
            <TopBoat key={n.x} x={n.x} y={n.y} heading={0} scale={1.35} type={n.type} showSails={false} hull="#e8eef2" />
          ))}
          <text x={VB_W - 12} y="300" textAnchor="end" className="up-label">
            Fairway to the lake →
          </text>
          {track.length > 1 && <path d={track.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="#b0157a" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" opacity=".7" />}
          <g transform={`translate(${boat.x} ${boat.y}) rotate(${boat.h})`}>
            {/* prop wash: aft in forward gear, forward along the hull in reverse */}
            {gear !== 0 && (
              <g className={reduce ? undefined : 'up-wash'} opacity=".75">
                {(gear === 1 ? [[0, 52], [-5, 62], [5, 70], [0, 80]] : [[-10, 30], [10, 30], [-16, 12], [16, 12]]).map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={gear === 1 ? 4 - i * 0.5 : 3} fill="#fff" />
                ))}
              </g>
            )}
            <TopBoat heading={0} scale={1.4} showSails={false} hull="#ffffff" />
            {/* outboard on the transom, rudder blade and tiller */}
            <g>
              <line x1="0" y1="40" x2={Math.sin((-tillerDeg * Math.PI) / 180) * 14} y2={40 + Math.cos((tillerDeg * Math.PI) / 180) * 14} stroke="#0f3a5c" strokeWidth="5" strokeLinecap="round" />
              <line x1="0" y1="40" x2={Math.sin((tillerDeg * Math.PI) / 180) * 26} y2={40 - Math.cos((tillerDeg * Math.PI) / 180) * 26} stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" />
              <rect x="10" y="36" width="9" height="12" rx="2" fill="#1c2733" />
            </g>
            {gear === -1 && Math.abs(walk) > 3 && (
              <path d={walk > 0 ? 'M-6 54 Q-22 56 -30 44' : 'M6 54 Q22 56 30 44'} fill="none" stroke="#b0157a" strokeWidth="3" markerEnd="url(#up-arrow)" />
            )}
          </g>
          <defs>
            <marker id="up-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 Z" fill="#b0157a" />
            </marker>
          </defs>
          {outcome === 'bump' && (
            <text x={boat.x} y={boat.y - 60} textAnchor="middle" className="up-bump">
              Bump!
            </text>
          )}
        </svg>
        <div className="up-panel">
          <Segmented
            label="Gear"
            value={String(gear)}
            onChange={v => changeGear(Number(v) as Gear)}
            options={[
              { value: '-1', label: 'Reverse' },
              { value: '0', label: 'Neutral' },
              { value: '1', label: 'Forward' },
            ]}
          />
          <label className="range up-tiller">
            <span>
              Tiller: <strong>{tillerText(tiller)}</strong>
            </span>
            <input type="range" min={-100} max={100} step={5} value={Math.round(tiller * 100)} onChange={e => setTiller(+e.target.value / 100)} aria-valuetext={`Tiller ${tillerText(tiller)}`} />
            <span className="up-scale" aria-hidden>
              <span>← to port</span>
              <span>to starboard →</span>
            </span>
          </label>
          <Segmented
            label="Propeller"
            value={prop}
            onChange={setProp}
            options={[
              { value: 'rh', label: 'Right-hand prop' },
              { value: 'lh', label: 'Left-hand prop' },
            ]}
          />
          <p className="up-prop-note">{prop === 'rh' ? 'Right-hand (the usual): in reverse the stern walks to port.' : 'Left-hand: in reverse the stern walks to starboard.'}</p>
          <dl className="up-gauges">
            <div>
              <dt>Speed</dt>
              <dd>{sway === 'stopped' ? 'stopped' : `${kn.toFixed(1)} kn ${sway}`}</dd>
            </div>
            <div>
              <dt>Rudder</dt>
              <dd>{flowing ? (Math.abs(rud) > 2 ? 'steering' : 'centred') : 'no flow, no steering'}</dd>
            </div>
          </dl>
          <div className={`up-status ${outcome}`}>
            {outcome === 'out' && <p className="ok-text">Out and pointing down the fairway. {bumps === 0 ? 'Not a scratch.' : `${bumps} bump${bumps > 1 ? 's' : ''} on the way.`}</p>}
            {outcome === 'bump' && <p className="warn-text">Bump! Choose a gear to carry on, or reset.</p>}
            {outcome === 'away' && <p>You motored out of the marina.</p>}
            {notes.map(n => (
              <p key={n}>{n}</p>
            ))}
            {outcome === 'none' && notes.length === 0 && gear === 0 && Math.abs(boat.u) < 0.3 && <p>Engine in neutral. Choose Reverse to start backing out.</p>}
          </div>
          <button className="btn-ghost" onClick={reset}>
            Reset
          </button>
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>
      </div>
      <details className="up-hint">
        <summary>Stuck? How to do it with a right-hand prop</summary>
        <p>Reverse with the tiller centred: the stern walks to port, which is the way you want to go. Once you are clear of the finger docks, shift to forward with the tiller to port: the prop wash over the rudder kicks the bow round to starboard, towards the fairway exit. With a left-hand prop the walk is the wrong way for this turn, so back further out before you turn.</p>
      </details>
    </div>
  )
}

function Dock({ r, horizontal = false }: { r: Rect; horizontal?: boolean }) {
  const lines = []
  if (horizontal) for (let x = r.x + 24; x < r.x + r.w; x += 24) lines.push(<line key={x} x1={x} x2={x} y1={r.y} y2={r.y + r.h} stroke="#c8ad6c" />)
  else for (let y = r.y + 20; y < r.y + r.h; y += 20) lines.push(<line key={y} x1={r.x} x2={r.x + r.w} y1={y} y2={y} stroke="#c8ad6c" />)
  return (
    <g aria-hidden>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#e9d5a1" stroke="#b99a58" strokeWidth="1" />
      {lines}
    </g>
  )
}

export default UnderPower
