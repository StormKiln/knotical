import { motion } from 'framer-motion'
import { useOnScreen } from '../lib/motion'
import type { TelltaleState } from './telltales'

/**
 * A slice through the jib near its luff, seen from above: wind arrives from the top left, the sail curves away to
 * leeward (right). One telltale on each side streams aft along the cloth or lifts and flutters.
 */

// the sail: a quadratic from the luff (top) to the clew
const L = { x: 150, y: 84 }
const C = { x: 190, y: 176 }
const E = { x: 168, y: 274 }
const at = (t: number) => ({
  x: (1 - t) ** 2 * L.x + 2 * t * (1 - t) * C.x + t * t * E.x,
  y: (1 - t) ** 2 * L.y + 2 * t * (1 - t) * C.y + t * t * E.y,
})
const tangent = (t: number) => {
  const dx = 2 * (1 - t) * (C.x - L.x) + 2 * t * (E.x - C.x)
  const dy = 2 * (1 - t) * (C.y - L.y) + 2 * t * (E.y - C.y)
  const n = Math.hypot(dx, dy)
  return { x: dx / n, y: dy / n }
}
const T = 0.22
const P = at(T)
const D = tangent(T)
/** normal pointing to windward (left) */
const N = { x: -D.y, y: D.x }
const WW = { x: P.x + N.x * 3, y: P.y + N.y * 3 }
const LW = { x: P.x - N.x * 4, y: P.y - N.y * 4 }

const rot = (v: { x: number; y: number }, deg: number) => {
  const r = (deg * Math.PI) / 180
  return { x: v.x * Math.cos(r) - v.y * Math.sin(r), y: v.x * Math.sin(r) + v.y * Math.cos(r) }
}

/** A yarn from `a`, `len` long, turned `lift` degrees off the cloth, with a sideways wave of `amp`. */
function yarn(a: { x: number; y: number }, lift: number, amp: number, len = 44) {
  const d = rot(D, lift)
  const s = { x: -d.y, y: d.x }
  const p = (f: number, w: number) => `${(a.x + d.x * len * f + s.x * w).toFixed(1)} ${(a.y + d.y * len * f + s.y * w).toFixed(1)}`
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${p(0.33, amp)} ${p(0.66, -amp)} ${p(1, amp * 0.6)}`
}

function Yarn({ a, colour, flutter, lift, still }: { a: { x: number; y: number }; colour: string; flutter: boolean; lift: number; still: boolean }) {
  const calm = yarn(a, 0, 1.2)
  if (!flutter) return <path d={calm} fill="none" stroke={colour} strokeWidth="3.2" strokeLinecap="round" />
  const frames = [yarn(a, lift, 7), yarn(a, lift * 1.4, -6, 38), yarn(a, lift * 0.8, 8, 41), yarn(a, lift, 7)]
  if (still) return <path d={frames[1]} fill="none" stroke={colour} strokeWidth="3.2" strokeLinecap="round" />
  return <motion.path d={frames[0]} fill="none" stroke={colour} strokeWidth="3.2" strokeLinecap="round" animate={{ d: frames }} transition={{ duration: 0.45, repeat: Infinity, ease: 'linear' }} />
}

export function LuffSection({ state, attack = 15, still: stillProp = false, size = 260 }: { state: TelltaleState; attack?: number; still?: boolean; size?: number }) {
  // the telltales flutter only while the picture is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const still = stillProp || !onScreen
  const ww = state === 'windward' || state === 'irons'
  const lw = state === 'leeward' || state === 'irons'
  // incoming wind, `attack` degrees off the line of the cloth at the luff, from the windward side
  const w = rot(tangent(0), -attack)
  const streams = [-46, -26, -8, 10].map(off => {
    const o = { x: L.x + N.x * off * -1 + w.x * -6, y: L.y + N.y * off * -1 + w.y * -6 }
    return { x1: o.x - w.x * 70, y1: o.y - w.y * 70, x2: o.x, y2: o.y }
  })
  const label = state === 'both' ? 'both telltales streaming aft' : state === 'windward' ? 'the windward (inside) telltale lifting and fluttering, the leeward one streaming' : state === 'leeward' ? 'the leeward (outside) telltale fluttering, the windward one streaming' : 'the whole luff shaking and both telltales fluttering'
  return (
    <svg ref={onScreenRef} viewBox="0 0 260 300" width={size} height={(size * 300) / 260} className="luff-section" role="img" aria-label={`Close-up of the jib near the luff, seen from above, with ${label}`}>
      <rect width="260" height="300" rx="12" fill="#eef5fa" />
      <defs>
        <marker id="tt-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="#7fb3d5" />
        </marker>
      </defs>
      {streams.map((s, i) => (
        <line key={i} {...s} stroke="#7fb3d5" strokeWidth="2" markerEnd="url(#tt-arrow)" />
      ))}
      {/* the cloth */}
      <path d={`M${L.x} ${L.y} Q${C.x} ${C.y} ${E.x} ${E.y}`} fill="none" stroke="#1c2733" strokeWidth="6" strokeLinecap="round" className={state === 'irons' ? 'luffing' : undefined} />
      <path d={`M${L.x} ${L.y} Q${C.x} ${C.y} ${E.x} ${E.y}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx={L.x} cy={L.y} r="4" fill="#1c2733" />
      <Yarn a={WW} colour="#c2410c" flutter={ww} lift={55} still={still} />
      <Yarn a={LW} colour="#0f3a5c" flutter={lw} lift={-60} still={still} />
      <text x="14" y="190" fontSize="13" fontWeight="600" fill="#c2410c" fontFamily="IBM Plex Sans Condensed">
        Windward
      </text>
      <text x="14" y="206" fontSize="12" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        (inside)
      </text>
      <text x="246" y="190" textAnchor="end" fontSize="13" fontWeight="600" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        Leeward
      </text>
      <text x="246" y="206" textAnchor="end" fontSize="12" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        (outside)
      </text>
      <text x={L.x + 8} y={L.y - 8} textAnchor="start" fontSize="12" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        Luff (forestay)
      </text>
      <text x="246" y="292" textAnchor="end" fontSize="12" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        aft, towards the clew ↓
      </text>
    </svg>
  )
}
