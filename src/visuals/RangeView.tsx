import '../ranges.css'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { RANGE, rangeView, type RangeMarks } from './range'

/** Horizontal scale of the helm's-eye view, picture units per degree of bearing. */
const PX = 40
/** Vertical scale: exaggerated so the two boards stand clear of each other, as they do to the eye through binoculars. */
const VX = 90
const W = 320
const H = 220
const SHORE = 170
const BOARD_W = 26
const BOARD_H = 34

const describe = (gap: number, steer: string) =>
  steer === 'hold' ? 'the rear mark is directly above the front mark' : `the rear mark appears to the ${gap < 0 ? 'left' : 'right'} of the front mark`

/**
 * What you see from the helm looking up a range (slides 16–17): two boards, the rear one higher and farther away,
 * placed by the geometry in range.ts. By day the boards are red with a white vertical stripe; at night two lights.
 * The view is centred between the two marks so both stay in frame.
 */
export function RangeView({ offset, night = false, marks = RANGE, size = 320, label }: { offset: number; night?: boolean; marks?: RangeMarks; size?: number; label?: string }) {
  const v = rangeView(offset, marks)
  const reduce = useReducedMotion()
  const mid = (v.frontBearing + v.rearBearing) / 2
  const xOf = (b: number) => W / 2 + (b - mid) * PX
  const fx = xOf(v.frontBearing)
  const rx = xOf(v.rearBearing)
  const fTop = SHORE - v.frontElev * VX
  const rTop = SHORE - v.rearElev * VX
  const t = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 220, damping: 26 }
  const sky = night ? '#0d1b2a' : '#dcecf6'
  const sea = night ? '#10273b' : '#7fb3d5'
  const land = night ? '#1d2a2f' : '#f1e3b8'
  const aria = label ?? `Looking up a range from the helm${night ? ' at night' : ''}: ${describe(v.gap, v.steer)}.`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={size} height={(size * H) / W} className={`range-view${night ? ' night' : ''}`} role="img" aria-label={aria}>
      <rect width={W} height={H} fill={sky} />
      {night && [[30, 30], [90, 18], [200, 40], [270, 22], [300, 60], [140, 12]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="#fff" opacity=".7" />)}
      <path d={`M0 ${SHORE - 4} Q80 ${SHORE - 10} 160 ${SHORE - 6} T${W} ${SHORE - 5} V${SHORE + 12} H0 Z`} fill={land} stroke={night ? '#33444c' : '#a88f55'} />
      <rect y={SHORE + 10} width={W} height={H - SHORE - 10} fill={sea} />
      <path d={`M10 ${SHORE + 26} q15 -4 30 0 t30 0 M120 ${SHORE + 38} q15 -4 30 0 t30 0 M230 ${SHORE + 22} q15 -4 30 0 t30 0`} fill="none" stroke="#fff" strokeOpacity={night ? 0.12 : 0.5} strokeWidth="1.5" />
      {/* rear mark first, so the front one is drawn over it when they line up */}
      <motion.g initial={false} animate={{ x: rx }} transition={t}>
        <Mark top={rTop} base={SHORE - 6} night={night} which="rear" />
      </motion.g>
      <motion.g initial={false} animate={{ x: fx }} transition={t}>
        <Mark top={fTop} base={SHORE + 4} night={night} which="front" />
      </motion.g>
    </svg>
  )
}

function Mark({ top, base, night, which }: { top: number; base: number; night: boolean; which: 'front' | 'rear' }) {
  const cy = top + BOARD_H / 2
  if (night)
    return (
      <g className={`range-light range-${which}`}>
        <circle cy={cy} r="10" fill="#fff7d6" opacity=".18" />
        <circle cy={cy} r="4.5" fill="#fff7d6" style={{ filter: 'drop-shadow(0 0 5px #fff7d6)' }} />
      </g>
    )
  return (
    <g className={`range-board range-${which}`}>
      <rect x="-2.5" y={top + BOARD_H} width="5" height={base - top - BOARD_H} fill="#7a8590" stroke="#1c2733" strokeWidth=".8" />
      <rect x={-BOARD_W / 2} y={top} width={BOARD_W} height={BOARD_H} fill="#e8431a" stroke="#1c2733" strokeWidth="1" />
      <rect x={-BOARD_W / 6} y={top} width={BOARD_W / 3} height={BOARD_H} fill="#fff" />
      <rect x={-BOARD_W / 2} y={top} width={BOARD_W} height={BOARD_H} fill="none" stroke="#1c2733" strokeWidth="1" />
    </g>
  )
}
