import { motion } from 'framer-motion'
import { KNOCKDOWN, SQUALL_STAGES, type SquallChoice } from './squall'
import '../squall.css'

/**
 * Side view across the water looking north: the storm builds in the west (left) and runs east towards your boat
 * (right). The boat is drawn from astern so its heel reads as a roll to leeward (away from the storm).
 * Stateless: the explainer drives it through the stages, and quiz pictures draw one stage still.
 */

const W = 640
const H = 320
const SEA = 200
const BOAT_X = 520
const BOAT_Y = 236
const INK = '#1c2733'

interface Props {
  /** index into SQUALL_STAGES */
  step: number
  rig: SquallChoice
  heel: number
  /** seconds, for the waves and wind streaks; 0 for a still picture */
  phase?: number
  /** no transitions or flicker (reduced motion, quiz pictures) */
  still?: boolean
  label: string
}
// the caller tweens `heel` (useTween) so the boat swings rather than jumps

/** Cumulus puffs: grow upwards with the stage, then spread east as the anvil forms. */
function puffs(cloud: number) {
  const n = 7
  return Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1)
    const x = 20 + f * (90 + cloud * 230)
    const tower = Math.sin(Math.PI * Math.min(1, f * 1.1)) // tallest in the middle of the cell
    const r = 26 + cloud * 30 * (0.6 + tower * 0.6)
    const y = 118 - tower * cloud * 64
    return { x, y, r }
  })
}

function anvilPath(cloud: number) {
  // same commands at every stage so the shape can morph
  const right = 120 + cloud * 500
  const top = 18 + (1 - cloud) * 40
  const thick = 10 + cloud * 26
  return `M40 ${top + thick} C120 ${top - 6} ${right * 0.6} ${top - 4} ${right} ${top + 4} C${right + 10} ${top + thick * 0.6} ${right - 20} ${top + thick} ${right - 40} ${top + thick} L40 ${top + thick} Z`
}

/** The rain curtain: hangs from the cloud base and slants forward where it meets the water. */
function rainPath(base: number, x: number) {
  return `M0 ${base + 16} L${x} ${base + 16} Q${x + 10} ${base + 80} ${Math.max(0, x - 30)} ${H} L0 ${H} Z`
}

export function SquallScene({ step, rig, heel, phase = 0, still = false, label }: Props) {
  const s = SQUALL_STAGES[step]
  const t = { duration: still ? 0 : 1.2, ease: 'easeInOut' as const }
  const cloud = s.cloud
  const base = 128 + (1 - cloud) * 10
  const sky = ['#dcebf4', '#c7d6e0', '#a9b7c2', '#8794a0', '#7a8692', '#cfdde8'][step]
  const water = ['#7fb3d5', '#6f9fbf', '#5f8aa6', '#4e7590', '#4a6c84', '#76a8c8'][step]
  const fog = s.visibility === 'poor' ? 0.5 : s.visibility === 'fair' ? 0.14 : 0
  const lineX = s.darkLine === undefined ? 40 : 40 + s.darkLine * (BOAT_X - 40)
  const rainX = 40 + s.rain * (W - 40)
  const bob = Math.sin(phase * 1.6) * (1.5 + s.gust * 0.05)
  const streaks = Math.round(Math.min(s.gust, 40) / 5)
  const fromLeft = s.from.includes('west')
  const knock = heel >= KNOCKDOWN
  const head = rig === 'reef' ? -150 : -190
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sq-svg" role="img" aria-label={label}>
      <defs>
        <linearGradient id="sq-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={water} />
          <stop offset="1" stopColor="#2f4f66" />
        </linearGradient>
        <radialGradient id="sq-puff" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".7" stopColor="#e6ebef" />
          <stop offset="1" stopColor="#b9c4cd" />
        </radialGradient>
        <linearGradient id="sq-rain" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5d6b78" stopOpacity=".85" />
          <stop offset="1" stopColor="#5d6b78" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <motion.rect width={W} height={SEA} initial={false} animate={{ fill: sky }} transition={t} />
      {/* sun, east: out before the storm and again after */}
      <motion.circle cx="590" cy="48" r="20" fill="#f2c230" initial={false} animate={{ opacity: s.id === 'towers' || s.id === 'passed' ? 1 : 0 }} transition={t} />

      {/* the anvil, spreading east overhead */}
      <motion.path d={anvilPath(cloud)} fill="#e9eef2" stroke="#9aa8b4" strokeWidth="1" initial={false} animate={{ d: anvilPath(cloud), opacity: cloud > 0.4 ? 0.95 : 0 }} transition={t} />
      {/* the towering cell */}
      <g>
        {puffs(cloud).map((p, i) => (
          <motion.circle key={i} initial={false} animate={{ cx: p.x, cy: p.y, r: p.r }} transition={t} fill="url(#sq-puff)" />
        ))}
        <motion.ellipse initial={false} animate={{ cx: 30 + cloud * 150, rx: 70 + cloud * 170, cy: base + 4 }} ry="20" transition={t} fill="#5b6873" />
      </g>
      {/* roll (shelf) cloud on the leading edge */}
      <motion.path d={`M60 ${base + 12} Q${lineX - 40} ${base + 2} ${lineX + 10} ${base + 30} Q${lineX - 30} ${base + 44} 60 ${base + 40} Z`} fill="#3f4a55" initial={false} animate={{ opacity: s.darkLine !== undefined ? 0.95 : 0 }} transition={t} />

      {/* lightning under the cloud */}
      {s.lightning && (
        <g className={still ? 'sq-bolt still' : 'sq-bolt'} aria-hidden="true">
          <path d={`M${120 + cloud * 60} ${base + 30} l-14 34 h12 l-16 40 l30 -48 h-13 l12 -26 Z`} fill="#fff6c7" stroke="#f2c230" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      )}

      {/* water */}
      <rect y={SEA} width={W} height={H - SEA} fill="url(#sq-water)" />
      {Array.from({ length: 4 }, (_, i) => {
        const y = SEA + 18 + i * 26
        const off = (phase * (12 + s.gust)) % 60
        return <path key={i} d={`M${-60 + off} ${y} q15 -${3 + s.gust * 0.12} 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.5" />
      })}

      {/* the dark line of water and whitecaps racing in */}
      <motion.g initial={false} animate={{ opacity: s.darkLine !== undefined ? 1 : 0 }} transition={t}>
        <motion.rect x="0" y={SEA} height={H - SEA} initial={false} animate={{ width: lineX }} transition={t} fill="#1f3445" opacity=".55" />
        {[0, 1, 2, 3, 4, 5].map(i => (
          <motion.path key={i} d="M0 0 l8 -5 l8 5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" initial={false} animate={{ x: Math.max(10, lineX - 18 - (i % 3) * 30), y: SEA + 16 + i * 17 }} transition={t} />
        ))}
      </motion.g>

      {/* gust front: cold outflow spreading along the surface ahead of the rain */}
      {s.id === 'gustfront' && (
        <g className={still ? 'sq-outflow still' : 'sq-outflow'} aria-hidden="true">
          {[0, 1, 2].map(i => (
            <path key={i} d={`M${200 + i * 20} ${SEA - 50 + i * 22} q120 30 ${250 - i * 20} ${18 - i * 4}`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          ))}
          {[0, 1, 2].map(i => (
            <path key={`h${i}`} d={`M${452 - i * 2} ${SEA - 32 + i * 26} l-12 -7 m12 7 l-12 7`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          ))}
          <text x="330" y={SEA - 58} textAnchor="middle" className="sq-tag">
            gust front
          </text>
        </g>
      )}

      {/* rain curtain */}
      <motion.path initial={false} animate={{ d: rainPath(base, s.rain > 0 ? rainX : 0), opacity: s.rain > 0 ? 1 : 0 }} transition={t} fill="url(#sq-rain)" />
      {s.rain > 0 && (
        <g className={still ? 'sq-drops still' : 'sq-drops'} aria-hidden="true">
          {Array.from({ length: Math.round(12 + s.rain * 30) }, (_, i) => {
            const x = 20 + ((i * 47) % Math.max(40, rainX - 20))
            const y = base + 30 + ((i * 61) % (H - base - 40))
            return <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 16} stroke="#e8eef2" strokeWidth="1.3" strokeOpacity=".8" />
          })}
        </g>
      )}

      {/* wind streaks at the boat */}
      <g aria-hidden="true">
        {s.gust > 5 &&
          Array.from({ length: streaks }, (_, i) => {
            const y = 150 + i * 12
            const len = 14 + s.gust
            const x = fromLeft ? 340 + ((i * 53 + phase * (30 + s.gust * 5)) % 300) : 620 - ((i * 53 + phase * (30 + s.gust * 5)) % 300)
            return <path key={i} d={`M${x} ${y} h${fromLeft ? len : -len}`} stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
          })}
      </g>

      {/* your boat, from astern, heeling to leeward (east) */}
      <g transform={`translate(${BOAT_X} ${BOAT_Y + bob}) rotate(${heel}) scale(.42)`}>
          <path d="M-7 26 L7 26 L9 110 L-9 110 Z" fill="#33475b" stroke={INK} strokeWidth="2" />
          <rect x="-3.5" y="-232" width="7" height="202" fill="#8b98a5" stroke={INK} strokeWidth="1.5" />
          <path d="M0 -224 L-64 -32 M0 -224 L64 -32" stroke={INK} strokeWidth="1.5" fill="none" />
          {rig !== 'down' && (
            <>
              <path d={`M0 ${head} Q46 ${(head - 62) / 2} 92 -62 L0 -64 Z`} fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              <path d={`M-2 ${rig === 'reef' ? -170 : -214} Q${rig === 'reef' ? 34 : 50} -130 ${rig === 'reef' ? 40 : 62} -40 L-2 -40 Z`} fill="#eef3f6" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            </>
          )}
          {rig === 'down' && <path d="M0 -66 Q46 -70 94 -64" stroke="#e8eef2" strokeWidth="12" strokeLinecap="round" fill="none" />}
          <line x1="0" y1="-62" x2="96" y2="-58" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M-72 -30 L72 -30 Q71 0 53 17 Q30 28 0 30 Q-30 28 -53 17 Q-71 0 -72 -30 Z" fill="#fff" stroke={INK} strokeWidth="2.4" />
          <path d="M-70 -12 Q0 -8 70 -12" stroke="#0f3a5c" strokeWidth="5" fill="none" />
          {rig === 'down' && <path d="M-30 30 l-8 22 m8 -22 l8 22" stroke="#e8eef2" strokeWidth="5" opacity=".8" />}
      </g>
      <rect y={BOAT_Y + 8} width={W} height={H - BOAT_Y - 8} fill="url(#sq-water)" opacity=".55" />
      <text x={BOAT_X} y={H - 12} textAnchor="middle" className="sq-tag">
        {knock ? 'Knocked down!' : 'Your boat'}
      </text>

      {/* AM radio static */}
      <g transform="translate(18 260)" opacity={s.static ? 1 : 0.35} aria-hidden="true">
        <rect width="58" height="34" rx="6" fill="#f7fafb" stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="17" r="9" fill="none" stroke={INK} strokeWidth="1.5" />
        <text x="40" y="22" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Sans Condensed" fontWeight="600" fill={INK}>
          AM
        </text>
        {s.static && <path className={still ? 'sq-static still' : 'sq-static'} d="M62 6 l6 6 l-4 4 l6 6 l-4 4 l6 6" fill="none" stroke="#b0157a" strokeWidth="2" strokeLinejoin="round" />}
      </g>

      {/* visibility */}
      <motion.rect width={W} height={H} fill="#c3ccd3" initial={false} animate={{ opacity: fog }} transition={t} pointerEvents="none" />

      <text x="12" y={SEA - 8} className="sq-dir">
        West
      </text>
      <text x={W - 12} y={SEA - 8} textAnchor="end" className="sq-dir">
        East
      </text>
    </svg>
  )
}
