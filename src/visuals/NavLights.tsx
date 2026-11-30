import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import type { ReactNode } from 'react'
import type { LightVessel } from './spec'
import type { LightSwitch } from './lightRules'
import { norm } from './sailing'

export interface Lamp {
  /** red/green/stern are the sidelight and sternlight sectors, on the hull or (tricolour) at the masthead; allred/allgreen the all-round red over green */
  id: 'red' | 'green' | 'stern' | 'masthead' | 'anchor' | 'torch' | 'allred' | 'allgreen'
  color: string
  px: number
  py: number
  h: number
}

export const RED = '#ff3b3b'
export const GREEN = '#35f08a'
export const WHITE = '#fff8e0'

/** height of the masthead (top of the mast) in the vessel frame */
export const MASTHEAD_H = 10

const HULL: Lamp[] = [
  { id: 'red', color: RED, px: -2.2, py: 3, h: 1.6 },
  { id: 'green', color: GREEN, px: 2.2, py: 3, h: 1.6 },
  { id: 'stern', color: WHITE, px: 0, py: -4.5, h: 1.4 },
]

/** Lights a vessel shows, in its own frame (x to starboard, y forward, h height). */
export function lampsFor(v: LightVessel): Lamp[] {
  switch (v) {
    case 'anchor':
      return [{ id: 'anchor', color: WHITE, px: 0, py: 0, h: MASTHEAD_H }]
    case 'small':
      return [{ id: 'torch', color: WHITE, px: 0, py: 0, h: 2.5 }]
    case 'tricolour':
      // one lantern at the top of the mast, nothing on the hull (Rule 25(b))
      return [
        { id: 'red', color: RED, px: -0.15, py: 0.1, h: MASTHEAD_H - 0.2 },
        { id: 'green', color: GREEN, px: 0.15, py: 0.1, h: MASTHEAD_H - 0.2 },
        { id: 'stern', color: WHITE, px: 0, py: -0.1, h: MASTHEAD_H - 0.2 },
      ]
    case 'redgreen':
      // two all-round lights at the masthead, red over green, as well as the hull lights (Rule 25(c))
      return [...HULL, { id: 'allred', color: RED, px: 0, py: 0, h: MASTHEAD_H - 0.1 }, { id: 'allgreen', color: GREEN, px: 0, py: 0, h: MASTHEAD_H - 1.2 }]
    case 'power':
      return [...HULL, { id: 'masthead', color: WHITE, px: 0, py: 1, h: 6 }]
    default:
      return HULL
  }
}

/**
 * The arc each sectored lamp shines over, as relative bearings clockwise from the bow, `from` → `to` (Rule 21;
 * the lesson's Legend): sidelights 112.5° each, from dead ahead to 22.5° abaft the beam; sternlight 135° aft;
 * masthead light 225° forward. A tricolour has the same three arcs in one lantern. Lamps not listed shine all round.
 */
export const ARCS = {
  green: { from: 0, to: 112.5 },
  red: { from: 247.5, to: 360 },
  stern: { from: 112.5, to: 247.5 },
  masthead: { from: 247.5, to: 112.5 },
} as const satisfies Partial<Record<Lamp['id'], { from: number; to: number }>>

export type SectorLamp = keyof typeof ARCS

/** The degrees an arc spans. */
export const arcSpan = (a: { from: number; to: number }) => norm(a.to - a.from) || 360

/** Is a lamp visible from relative bearing b (deg clockwise from the bow)? Both edges of an arc count. */
export function visible(id: Lamp['id'], b: number) {
  const a = (ARCS as Partial<Record<Lamp['id'], { from: number; to: number }>>)[id]
  return !a || norm(b - a.from) <= arcSpan(a)
}

/** The lamps of `v` an observer at relative bearing `aspect` can see. */
export const seenFrom = (v: LightVessel, aspect: number) => lampsFor(v).filter(l => visible(l.id, aspect))

interface ViewProps {
  vessel: LightVessel
  aspect: number
  silhouette?: boolean
  height?: number
  label?: string
}

/** What an observer sees at night looking at the vessel from relative bearing `aspect`. */
export function NightView({ vessel, aspect, silhouette = false, height = 200, label = 'Lights seen at night' }: ViewProps) {
  const reduce = useReducedMotion()
  const b = (aspect * Math.PI) / 180
  const rx = -Math.cos(b)
  const ry = Math.sin(b)
  const proj = (l: { px: number; py: number }) => l.px * rx + l.py * ry
  const lamps = seenFrom(vessel, aspect)
  const W = 320
  const H = 200
  const cx = W / 2
  const groundY = 150
  const s = 14
  const sv = 13
  const ends = [proj({ px: 0, py: 5 }), proj({ px: 0, py: -5 })]
  const lo = cx + Math.min(...ends) * s
  const hi = cx + Math.max(...ends) * s
  const fade = (delay: number) => (reduce ? { duration: 0 } : { duration: 0.45, delay })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} height={height} className="night-view" role="img" aria-label={label}>
      <defs>
        <radialGradient id="nightsky" cx="50%" cy="20%" r="80%">
          <stop offset="0" stopColor="#14304a" />
          <stop offset="1" stopColor="#050d16" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#nightsky)" rx="10" />
      {[...Array(18)].map((_, i) => (
        <circle key={i} cx={(i * 73) % W} cy={((i * 37) % 90) + 6} r={i % 3 ? 0.7 : 1.1} fill="#fff" opacity={0.35} />
      ))}
      <path d={`M0 ${groundY} Q80 ${groundY - 3} 160 ${groundY} T320 ${groundY} V200 H0Z`} fill="#071a2b" />
      {[...Array(6)].map((_, i) => (
        <path key={i} d={`M${i * 60 - 20} ${groundY + 14 + (i % 2) * 14} q15 -4 30 0`} stroke="#28506e" strokeWidth="1.2" fill="none" className="glint" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      {silhouette && vessel !== 'small' && (
        <g opacity=".35" stroke="#7fb3d5" fill="none">
          <line x1={cx} y1={groundY - MASTHEAD_H * sv} x2={cx} y2={groundY - 4} strokeWidth="1.5" />
          <path d={`M${lo - 6} ${groundY - 6} L${hi + 6} ${groundY - 6} L${hi} ${groundY + 2} L${lo} ${groundY + 2} Z`} strokeWidth="1.5" />
        </g>
      )}
      <AnimatePresence initial={false}>
        {lamps.map(l => {
          const x = cx + proj(l) * s
          const y = groundY - l.h * sv
          return (
            // keyed by height too: the hull sidelight and the tricolour's red sector are different lamps
            <motion.g key={`${l.id}@${l.h}`} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: fade(0.35) }} exit={{ opacity: 0, transition: fade(0) }}>
              <circle cx={x} cy={y} r="16" fill={l.color} opacity=".18" />
              <circle cx={x} cy={y} r="5.5" fill={l.color} className="lamp" style={{ filter: `drop-shadow(0 0 8px ${l.color})` }} />
              <line x1={x} y1={y + 8} x2={x} y2={groundY + 30} stroke={l.color} strokeWidth="2" opacity=".18" />
            </motion.g>
          )
        })}
      </AnimatePresence>
    </svg>
  )
}

/** SVG path of a wedge from bearing `from` clockwise to `to`, radius r, centred on the vessel. */
export function wedge(from: number, to: number, r: number) {
  const p = (a: number) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r]
  const [x1, y1] = p(from)
  const [x2, y2] = p(to)
  const large = norm(to - from) > 180 ? 1 : 0
  return `M0 0 L${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`
}

/** the switches that are on for a vessel, as ArcView draws them */
export const SWITCHES_FOR: Record<LightVessel, LightSwitch[]> = {
  sail: ['sidelights', 'stern'],
  tricolour: ['tricolour'],
  redgreen: ['sidelights', 'stern', 'redgreen'],
  power: ['sidelights', 'stern', 'masthead'],
  anchor: ['allround'],
  small: ['torch'],
}

const SPECIAL_LABEL: Partial<Record<LightSwitch, string>> = {
  tricolour: 'tricolour, at the masthead',
  redgreen: 'red over green, 360°',
  allround: 'all-round white 360°',
  torch: 'white light, ready to show',
}

/** Top-down diagram of light arcs around a vessel. */
export function ArcDiagram({ vessel, observer }: { vessel: LightVessel; observer?: number }) {
  return <ArcView on={SWITCHES_FOR[vessel]} observer={observer} />
}

/** Top-down arcs for any combination of switches (also used by the set-your-lights drill). */
export function ArcView({ on, observer, label = 'Arcs of visibility for navigation lights' }: { on: readonly LightSwitch[]; observer?: number; label?: string }) {
  const reduce = useReducedMotion()
  const R = 110
  const has = (s: LightSwitch) => on.includes(s)
  const side = has('sidelights') || has('tricolour')
  const stern = has('stern') || has('tricolour')
  const t = reduce ? { duration: 0 } : { duration: 0.5 }
  const fadeProps = (o: number) => ({ initial: { opacity: 0 }, animate: { opacity: o, transition: t }, exit: { opacity: 0, transition: t } })
  const specials = SWITCH_ORDER.filter(s => has(s) && SPECIAL_LABEL[s])
  return (
    <svg viewBox="-150 -150 300 300" className="arc-diagram" role="img" aria-label={label}>
      <circle r="140" fill="#0b1c2c" />
      <AnimatePresence initial={false}>
        {has('allround') && <motion.circle key="round" r={R} fill={WHITE} {...fadeProps(0.25)} />}
        {has('torch') && <motion.circle key="torch" r={R * 0.6} fill={WHITE} {...fadeProps(0.2)} />}
        {has('masthead') && <motion.path key="masthead" d={wedge(ARCS.masthead.from, ARCS.masthead.to, R + 22)} fill={WHITE} {...fadeProps(0.16)} />}
        {side && <motion.path key="green" d={wedge(ARCS.green.from, ARCS.green.to, R)} fill={GREEN} {...fadeProps(0.42)} />}
        {side && <motion.path key="red" d={wedge(ARCS.red.from, ARCS.red.to, R)} fill={RED} {...fadeProps(0.42)} />}
        {stern && <motion.path key="stern" d={wedge(ARCS.stern.from, ARCS.stern.to, R)} fill={WHITE} {...fadeProps(0.35)} />}
        {has('redgreen') && <motion.circle key="allred" r={R + 21} fill="none" stroke={RED} strokeWidth="5" {...fadeProps(0.9)} />}
        {has('redgreen') && <motion.circle key="allgreen" r={R + 13} fill="none" stroke={GREEN} strokeWidth="5" {...fadeProps(0.9)} />}
        {has('tricolour') && <motion.circle key="tri-ring" r={R} fill="none" stroke="#cfe6f3" strokeWidth="1.5" strokeDasharray="2 5" {...fadeProps(0.8)} />}
      </AnimatePresence>
      <g fill="#fff" fontSize="10" fontFamily="IBM Plex Sans Condensed" textAnchor="middle" stroke="#0b1c2c" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke">
        {side && <text x="58" y="-30">112.5°</text>}
        {side && <text x="-58" y="-30">112.5°</text>}
        {stern && <text x="0" y="78">135°</text>}
        {has('masthead') && <text x="0" y="-118">masthead 225°</text>}
        {specials.map((s, i) => (
          <text key={s} x="0" y={96 + i * 12} fontWeight={600}>
            {SPECIAL_LABEL[s]}
          </text>
        ))}
      </g>
      <path d="M0 -26 C8 -16 9 6 6 22 Q0 25 -6 22 C-9 6 -8 -16 0 -26 Z" fill="#f7fafb" />
      {/* the mast, where the tricolour, red over green and anchor light sit */}
      {!has('torch') && <circle cy="-6" r="2.6" fill={has('tricolour') || has('redgreen') ? '#ffd76a' : '#9fb7c6'} />}
      {observer !== undefined && (
        <g transform={`rotate(${observer})`}>
          <circle cy={-132} r="7" fill="#b0157a" stroke="#fff" strokeWidth="2" />
          <line y1={-124} y2={-34} stroke="#b0157a" strokeDasharray="3 4" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  )
}

const SWITCH_ORDER: LightSwitch[] = ['tricolour', 'redgreen', 'allround', 'torch']

/** A power-driven vessel's four arcs from above, unlabelled, with room for numbered pins (the children). */
export function LightsLabelFigure({ label, children }: { label: string; children?: ReactNode }) {
  const R = 122
  return (
    <svg viewBox="-200 -200 400 400" className="arc-diagram lights-label" role="img" aria-label={label}>
      <circle r="160" fill="#0b1c2c" />
      <path d={wedge(ARCS.masthead.from, ARCS.masthead.to, 158)} fill={WHITE} opacity=".2" />
      <path d={wedge(ARCS.green.from, ARCS.green.to, R)} fill={GREEN} opacity=".5" />
      <path d={wedge(ARCS.red.from, ARCS.red.to, R)} fill={RED} opacity=".5" />
      <path d={wedge(ARCS.stern.from, ARCS.stern.to, R)} fill={WHITE} opacity=".38" />
      <path d="M0 -30 C9 -18 10 7 7 25 Q0 29 -7 25 C-10 7 -9 -18 0 -30 Z" fill="#f7fafb" />
      <circle cx="-8" cy="-6" r="2.4" fill={RED} />
      <circle cx="8" cy="-6" r="2.4" fill={GREEN} />
      <circle cy="26" r="2.4" fill={WHITE} stroke="#9fb7c6" strokeWidth=".8" />
      <circle cy="-12" r="2.4" fill="#9fb7c6" />
      {children}
    </svg>
  )
}
