import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'

/**
 * Side views for the tide and scope `set` questions (#384): the boat over the seabed at a moment on the tide, and the
 * anchor rode paid out. Both draw lengths to scale so each term of the sum is a visible length.
 */

/** The boat floating over the seabed: water depth is the charted depth plus the height of the tide. */
export function TideSection({ charted, tide, maxTide = 16 }: { charted: number; tide: number; maxTide?: number }) {
  const depth = charted + tide
  // one scale for the whole question, so the picture does not rescale while the cursor moves
  const scale = Math.min(9, 150 / (charted + maxTide))
  const keel = 5.5
  const top = 200 - depth * scale
  return (
    <svg viewBox="0 0 320 240" className="tide-section-fig" role="img" aria-label={`Cross-section: charted depth ${charted} feet, tide ${tide.toFixed(1)} feet above chart datum, so ${depth.toFixed(1)} feet of water`}>
      <rect width="320" height="240" fill="#f7fafb" />
      <rect x="0" y={top} width="320" height={depth * scale + 40} fill="#7fb3d5" opacity=".6" />
      <line x1="0" x2="320" y1={200 - charted * scale} y2={200 - charted * scale} stroke="#1c2733" strokeDasharray="5 4" />
      <text x="6" y={200 - charted * scale - 5} className="axis-label" style={{ fill: 'var(--ink)' }}>
        chart datum
      </text>
      <path d="M0 200 Q160 196 320 204 V240 H0 Z" fill="#c9a96b" />
      <g transform={`translate(160 ${top})`}>
        <path d="M-50 -14 L50 -14 L40 6 L-42 6 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.5" />
        <path d={`M-8 6 L8 6 L6 ${keel * scale - 6} L-6 ${keel * scale - 6} Z`} fill="#33475b" />
        <line x1="0" y1="-14" x2="0" y2="-62" stroke="#1c2733" strokeWidth="2" />
      </g>
      <line x1="290" x2="290" y1={top} y2="200" stroke="#0f3a5c" strokeWidth="2" />
      <text x="284" y={200 - (depth * scale) / 2 + 4} textAnchor="end" className="pt-label">
        {depth.toFixed(1)} ft
      </text>
    </svg>
  )
}

interface RodeProps {
  /** charted depth, tide (water-level) rise and the bow chock's height above the water, in feet */
  charted: number
  rise: number
  bow: number
  /** rode paid out */
  rode: number
  /** the longest rode the control offers: the horizontal scale is fixed to it */
  longest: number
  /** the student's own answer, drawn dashed next to the keyed one once answered */
  ghost?: number | null
  /** the keyed ratio: draws the sum and the ratio line once answered */
  ratio?: number
}

/** The rode from the bow chock down to the anchor, to scale horizontally; the vertical is exaggerated so shallow water stays readable. */
export function RodeFigure({ charted, rise, bow, rode, longest, ghost, ratio }: RodeProps) {
  const reduce = useReducedMotion()
  const W = 600
  const height = charted + rise + bow
  const water = charted + rise
  const bowX = 188
  const hs = (W - 40 - bowX) / Math.sqrt(Math.max(longest * longest - height * height, 1))
  const vs = 150 / Math.max(water + bow, 10)
  const seaY = 40 + bow * vs
  const bedY = seaY + water * vs
  const chockY = seaY - bow * vs
  const H = 40 + (Math.max(water, 10) + bow) * vs + 70
  const reach = (r: number) => bowX + Math.sqrt(Math.max(r * r - height * height, 1)) * hs
  const path = (r: number) => {
    const ax = reach(r)
    const slack = Math.max(0, r - height) / Math.max(r, 1)
    const sag = Math.min(bedY - chockY - 8, slack * 90)
    return { ax, d: `M${bowX} ${chockY} Q${(bowX + ax) / 2} ${bedY - sag} ${ax - 12} ${bedY - 4} L${ax} ${bedY - 4}` }
  }
  const t = { duration: reduce ? 0 : 0.35 }
  const main = path(rode)
  const g = ghost != null ? path(ghost) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rode-fig" role="img" aria-label={`Side view, vertical scale exaggerated: ${charted} feet charted${rise ? `, plus ${rise} feet of tide` : ''}, plus ${bow} feet from the water to the bow chock. ${Math.round(rode)} feet of rode paid out.`}>
      <rect width={W} height={seaY} fill="#f7fafb" />
      <rect y={seaY} width={W} height={bedY - seaY} fill="#7fb3d5" opacity=".5" />
      <path d={`M0 ${bedY} Q300 ${bedY - 8} ${W} ${bedY + 4} V${H} H0 Z`} fill="#c9a96b" />
      <g transform={`translate(${bowX - 38} ${seaY})`}>
        <path d="M-50 -16 L40 -16 L30 6 L-40 6 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.5" />
        <line x1="-6" y1="-16" x2="-6" y2={-16 - Math.min(bow * vs, 14) - 18} stroke="#1c2733" strokeWidth="2" />
      </g>
      {g && <path d={g.d} fill="none" stroke="#b0157a" strokeWidth="2" strokeDasharray="6 5" opacity=".8" />}
      <motion.path d={main.d} fill="none" stroke={ratio ? '#1f8a4c' : '#b0157a'} strokeWidth="3" initial={false} animate={{ d: main.d }} transition={t} />
      <motion.g initial={false} animate={{ x: main.ax, y: bedY - 6 }} transition={t}>
        <path d="M0 0 L14 -6 M0 0 L14 6 M0 0 L-6 0" stroke="#1c2733" strokeWidth="3" strokeLinecap="round" />
      </motion.g>
      {/* the height, as lengths: bow above the water, then the water */}
      <g>
        <line x1="14" x2="14" y1={chockY} y2={bedY} stroke="#0f3a5c" strokeWidth="1.5" />
        {[chockY, seaY, bedY].map(y => (
          <line key={y} x1="9" x2="19" y1={y} y2={y} stroke="#0f3a5c" strokeWidth="1.5" />
        ))}
        <text x="24" y={(seaY + bedY) / 2 + 4} className="axis-label">
          {water} ft of water{rise ? ` (${charted} + ${rise})` : ''}
        </text>
        <text x="24" y={Math.max(14, (chockY + seaY) / 2 + 4)} className="axis-label">
          {bow} ft bow
        </text>
      </g>
      {ratio && (
        <text x={W - 10} y={H - 14} textAnchor="end" className="rode-sum">
          {charted}{rise ? ` + ${rise}` : ''} + {bow} = {height} ft × {ratio} = {height * ratio} ft
        </text>
      )}
    </svg>
  )
}
