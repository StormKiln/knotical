import type { KeyboardEvent } from 'react'
import { OffScreen, useOffScreen, useOnScreen, useReducedMotion } from '../lib/motion'
import { motion } from 'framer-motion'
import type { BoatGas, BurnItem, FireSide } from './spec'
import { BLOWER_DEMO_SECONDS, CLASSES, GASES, LEGACY_REFUEL_SCENE, REFUEL_STEPS, SIDES, refuelState, type FireClass, type RefuelState } from '../components/widgets/fireFacts'

/* ---------- flame ---------- */

const FLAME = 'M0 0 C-38 0 -46 -34 -28 -62 C-20 -76 -22 -92 -10 -108 C-6 -84 8 -78 12 -66 C18 -78 16 -90 22 -96 C40 -70 46 -40 38 -20 C32 -6 18 0 0 0 Z'

/** A layered, flickering flame with its base at the origin. */
export function Flame({ size = 1, out = false, still = false }: { size?: number; out?: boolean; still?: boolean }) {
  const reduce = useReducedMotion()
  const offScreen = useOffScreen()
  const flicker = !reduce && !offScreen && !still && !out
  return (
    <g transform={`scale(${size})`}>
      <motion.g
        style={{ originX: '0px', originY: '0px' }}
        initial={false}
        animate={out ? { scale: 0.04, opacity: 0 } : flicker ? { scaleY: [1, 1.08, 0.94, 1.04, 1], skewX: [0, 3, -3, 2, 0], scale: 1, opacity: 1 } : { scale: 1, opacity: 1, scaleY: 1, skewX: 0 }}
        transition={out ? { duration: reduce ? 0 : 0.9, ease: 'easeIn' } : { duration: 1.1, repeat: flicker ? Infinity : 0, ease: 'easeInOut' }}
      >
        <path d={FLAME} fill="#e8452a" />
        <path d={FLAME} fill="#ff9f1c" transform="scale(.72)" />
        <path d={FLAME} fill="#ffd23f" transform="scale(.42)" />
      </motion.g>
    </g>
  )
}

function Smoke({ x, y, on }: { x: number; y: number; on: boolean }) {
  const offScreen = useOffScreen()
  const reduce = useReducedMotion() || offScreen
  if (!on) return null
  if (reduce)
    return (
      <g fill="#8a97a3" opacity=".55">
        <circle cx={x - 10} cy={y - 20} r="10" />
        <circle cx={x + 8} cy={y - 40} r="13" />
        <circle cx={x - 4} cy={y - 64} r="16" />
      </g>
    )
  return (
    <g fill="#8a97a3">
      {[0, 1, 2, 3].map(i => (
        <motion.circle key={i} cx={x} cy={y} r="8" initial={{ opacity: 0 }} animate={{ cy: [y, y - 90], cx: [x, x + (i % 2 ? 14 : -14)], r: [8, 22], opacity: [0.6, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }} />
      ))}
    </g>
  )
}

/* ---------- fire triangle (viewBox 0 0 360 310) ---------- */

const SIDE_GEOM: Record<FireSide, { a: [number, number]; b: [number, number]; color: string; push: [number, number]; rot: number }> = {
  fuel: { a: [180, 30], b: [38, 274], color: '#b34f0a', push: [-46, -26], rot: -60 },
  oxygen: { a: [180, 30], b: [322, 274], color: '#2f63c8', push: [46, -26], rot: 60 },
  heat: { a: [38, 274], b: [322, 274], color: '#d2232a', push: [0, 46], rot: 0 },
}

export function FireTriangle({ removed, blank, onPick }: { removed?: FireSide | null; blank?: FireSide; onPick?: (s: FireSide) => void }) {
  const reduce = useReducedMotion()
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const key = (s: FireSide) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPick?.(s)
    }
  }
  const out = !!removed
  const label = blank ? `The fire triangle with one side unlabelled. The other sides are ${(Object.keys(SIDES) as FireSide[]).filter(s => s !== blank).map(s => SIDES[s].name.toLowerCase()).join(' and ')}.` : removed ? `The fire triangle with ${SIDES[removed].name.toLowerCase()} taken away: the fire is out.` : 'The fire triangle: heat, fuel and oxygen around a burning flame.'
  return (
    <OffScreen.Provider value={!onScreen}>
    <svg ref={onScreenRef} viewBox="-24 -10 408 330" className="fire-tri" role={onPick ? 'group' : 'img'} aria-label={label}>
      <defs>
        <radialGradient id="ft-glow">
          <stop offset="0" stopColor="#ffd23f" stopOpacity=".75" />
          <stop offset=".5" stopColor="#f2542d" stopOpacity=".25" />
          <stop offset="1" stopColor="#f2542d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.ellipse cx="180" cy="210" rx="92" ry="74" fill="url(#ft-glow)" initial={false} animate={{ opacity: out ? 0 : 1, scale: out ? 0.6 : 1 }} transition={{ duration: reduce ? 0 : 0.9 }} />
      <Smoke x={180} y={240} on={out} />
      <g transform="translate(180 250)">
        <Flame out={out} still={!!blank} />
      </g>
      {(Object.keys(SIDE_GEOM) as FireSide[]).map(s => {
        const g = SIDE_GEOM[s]
        const gone = removed === s
        const isBlank = blank === s
        const mx = (g.a[0] + g.b[0]) / 2
        const my = (g.a[1] + g.b[1]) / 2
        return (
          <motion.g
            key={s}
            className={onPick ? 'fire-side' : undefined}
            role={onPick ? 'button' : undefined}
            tabIndex={onPick ? 0 : undefined}
            aria-label={onPick ? SIDES[s].action : undefined}
            aria-pressed={onPick ? gone : undefined}
            onClick={onPick ? () => onPick(s) : undefined}
            onKeyDown={onPick ? key(s) : undefined}
            initial={false}
            animate={gone ? { x: g.push[0], y: g.push[1], opacity: 0.22 } : { x: 0, y: 0, opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.5, ease: 'backOut' }}
          >
            <line x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} stroke="transparent" strokeWidth="44" strokeLinecap="round" />
            <line x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} stroke={isBlank ? '#c9d6df' : g.color} strokeWidth="26" strokeLinecap="round" strokeDasharray={isBlank ? '10 8' : undefined} />
            <text x={mx} y={my} transform={`rotate(${g.rot} ${mx} ${my})`} dy={isBlank ? 9 : 6} textAnchor="middle" fontFamily="IBM Plex Sans Condensed, sans-serif" fontWeight="700" fontSize={isBlank ? 26 : 17} letterSpacing={isBlank ? 0 : 2} fill={isBlank ? '#0f3a5c' : '#fff'}>
              {isBlank ? '?' : SIDES[s].name.toUpperCase()}
            </text>
          </motion.g>
        )
      })}
    </svg>
    </OffScreen.Provider>
  )
}

/* ---------- extinguisher class badges ---------- */

export function ClassBadge({ cls, size = 34 }: { cls: FireClass; size?: number }) {
  const c = CLASSES[cls]
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} aria-hidden className="class-badge">
      {c.shape === 'triangle' && <path d="M0 -18 L18 15 L-18 15 Z" fill={c.color} />}
      {c.shape === 'square' && <rect x="-16" y="-16" width="32" height="32" rx="3" fill={c.color} />}
      {c.shape === 'circle' && <circle r="17" fill={c.color} />}
      <text y={c.shape === 'triangle' ? 11 : 7} textAnchor="middle" fontFamily="IBM Plex Sans Condensed, sans-serif" fontWeight="700" fontSize="19" fill="#fff">
        {cls}
      </text>
    </svg>
  )
}

/* ---------- burning things (viewBox 0 0 200 140) ---------- */

function ItemArt({ item }: { item: BurnItem }) {
  const ink = '#1c2733'
  switch (item) {
    case 'cushions':
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="34" y="92" width="80" height="26" rx="10" fill="#2f63c8" />
          <rect x="46" y="72" width="76" height="24" rx="10" fill="#5a8fc9" />
          <path d="M128 118 L136 74 Q150 64 164 74 L172 118 Z" fill="#e9d5a1" />
        </g>
      )
    case 'charts':
      return (
        <g stroke={ink} strokeWidth="1.6">
          <rect x="40" y="86" width="96" height="34" fill="#f7fafb" transform="rotate(-4 88 103)" />
          <rect x="50" y="80" width="96" height="34" fill="#cfe6f3" />
          <path d="M60 92 q20 -8 40 2 t36 0 M60 104 h70" fill="none" stroke="#7fb3d5" />
          <rect x="130" y="88" width="34" height="30" fill="#b0157a" />
        </g>
      )
    case 'gasoline':
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="56" y="54" width="70" height="50" rx="6" fill="#4a5967" />
          <rect x="66" y="44" width="50" height="12" rx="3" fill="#34465a" />
          <ellipse cx="100" cy="120" rx="72" ry="10" fill="#c9a227" opacity=".8" />
        </g>
      )
    case 'propane':
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="30" y="70" width="80" height="50" rx="4" fill="#dfe8ee" />
          <circle cx="52" cy="80" r="0" />
          <path d="M40 70 h24 M76 70 h24" strokeWidth="4" />
          <circle cx="48" cy="104" r="5" fill="#4a5967" />
          <circle cx="68" cy="104" r="5" fill="#4a5967" />
          <path d="M110 100 C140 100 140 120 170 116" fill="none" stroke="#1c2733" strokeWidth="5" />
        </g>
      )
    case 'wiring':
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="40" y="40" width="90" height="78" rx="4" fill="#34465a" />
          {[0, 1, 2, 3].map(i => (
            <g key={i}>
              <rect x="52" y={50 + i * 16} width="16" height="9" rx="2" fill="#dfe8ee" />
              <circle cx="118" cy={54 + i * 16} r="3" fill={i === 1 ? '#d2232a' : '#1f8a4c'} stroke="none" />
            </g>
          ))}
          <path d="M130 60 C150 60 150 90 170 92 M130 80 C146 84 152 110 172 112" fill="none" stroke="#d2232a" strokeWidth="3" />
        </g>
      )
    case 'charger':
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="34" y="72" width="64" height="46" rx="5" fill="#4a5967" />
          <rect x="44" y="64" width="12" height="8" fill="#d2232a" />
          <rect x="76" y="64" width="12" height="8" fill="#1c2733" />
          <rect x="116" y="84" width="46" height="34" rx="5" fill="#dfe8ee" />
          <path d="M98 90 C106 90 108 100 116 100" fill="none" strokeWidth="3" />
          <path d="M100 60 l6 10 l-8 2 l8 12" fill="none" stroke="#f2c230" strokeWidth="3" />
        </g>
      )
  }
}

const FLAME_AT: Record<BurnItem, [number, number, number][]> = {
  cushions: [[80, 76, 0.42], [118, 72, 0.32]],
  charts: [[96, 82, 0.4], [140, 90, 0.26]],
  gasoline: [[70, 118, 0.36], [110, 120, 0.46], [148, 118, 0.3]],
  propane: [[150, 114, 0.42]],
  wiring: [[156, 96, 0.34]],
  charger: [[138, 86, 0.36]],
}

export function BurningItem({ item, label }: { item: BurnItem; label?: string }) {
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  return (
    <OffScreen.Provider value={!onScreen}>
    <svg ref={onScreenRef} viewBox="0 0 200 140" className="burning" role="img" aria-label={label ?? 'Something burning on board'}>
      <rect width="200" height="140" rx="12" fill="#fff1e6" />
      <ItemArt item={item} />
      {FLAME_AT[item].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <Flame size={s} />
        </g>
      ))}
    </svg>
    </OffScreen.Provider>
  )
}

/* ---------- gas cutaway (viewBox 0 0 640 300) ---------- */

const HULL = 'M24 72 L612 80 L608 118 Q600 176 520 212 Q420 248 320 250 Q190 248 112 200 Q52 150 24 72 Z'
export const GAS_COLOR: Record<BoatGas, string> = { gasoline: '#c9a227', propane: '#8a5cf6', hydrogen: '#22a6bf', methane: '#5f9e2f' }
const GAS_SOURCE: Record<BoatGas, [number, number]> = { gasoline: [536, 150], propane: [278, 166], hydrogen: [382, 172], methane: [172, 168] }

/** Propane leaking at the tank inside a sealed locker: down the drain and out over the side, never into the bilge. */
const LOCKER_DRAIN: [number, number][] = [
  [566, 92],
  [578, 100],
  [598, 106],
  [614, 108],
  [626, 132],
]

/**
 * `locker` (propane only): the tank sits in a sealed locker that drains overboard, with a solenoid on the supply
 * line, so a leak at the tank goes over the side.
 */
export function GasCutaway({ gas, cleared = false, locker = false, label }: { gas: BoatGas; cleared?: boolean; locker?: boolean; label?: string }) {
  const reduce = useReducedMotion()
  // the gas loops run only while the cutaway is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const still = reduce || !onScreen
  const g = GASES[gas]
  const col = GAS_COLOR[gas]
  const [sx, sy] = GAS_SOURCE[gas]
  const sealed = locker && gas === 'propane'
  const show = !cleared && !sealed
  const n = 12
  const txt = { fontFamily: 'IBM Plex Sans Condensed, sans-serif', fontSize: 15, fill: '#1c2733' }
  return (
    <svg
      ref={onScreenRef}
      viewBox="0 0 640 300"
      className="gas-cut"
      role="img"
      aria-label={label ?? (sealed ? 'Cutaway of a sailboat. The propane tank sits in a sealed locker; a leak at the tank runs down the locker drain and out over the side, and a solenoid shuts the supply line. The bilge stays clear.' : `Cutaway of a sailboat. ${g.name} from ${g.source.toLowerCase()} ${g.heavier ? 'sinks and pools in the bilge' : 'rises and gathers under the deckhead'}.`)}
    >
      <defs>
        <clipPath id="gc-in">
          <path d={HULL} />
          <path d="M176 80 L194 50 L428 50 L446 80 Z" />
        </clipPath>
      </defs>
      <rect width="640" height="300" rx="12" fill="#f7fafb" />
      <rect y="120" width="640" height="180" fill="#cfe6f3" />
      {/* keel and rudder */}
      <path d="M300 246 L314 292 L372 292 L388 242 Z" fill="#34465a" />
      <path d="M560 196 L572 252 L594 250 L590 186 Z" fill="#34465a" />
      {/* hull and cabin interior */}
      <path d={HULL} fill="#fff" stroke="#1c2733" strokeWidth="2.5" />
      <path d="M176 80 L194 50 L428 50 L446 80" fill="#fff" stroke="#1c2733" strokeWidth="2.5" />
      <g clipPath="url(#gc-in)">
        <rect x="0" y="202" width="640" height="100" fill="#e3ebf0" />
        <line x1="100" y1="202" x2="530" y2="202" stroke="#8a97a3" strokeWidth="3" />
        {/* light gas layer under the deckhead / heavy gas pool in the bilge */}
        <motion.rect
          x="0"
          width="640"
          fill={col}
          initial={false}
          animate={g.heavier ? { y: show ? 216 : 300, height: show ? 90 : 0, opacity: show ? 0.42 : 0 } : { y: 50, height: show ? 38 : 0, opacity: show ? 0.38 : 0 }}
          transition={{ duration: reduce ? 0 : 1.6, delay: reduce || !show ? 0 : 0.8 }}
        />
      </g>
      {/* fittings */}
      <g stroke="#1c2733" strokeWidth="2">
        <path d="M124 198 L124 176 Q124 168 136 168 L146 168 L146 198 Z" fill="#f7fafb" />
        <rect x="152" y="160" width="40" height="38" rx="4" fill="#cdbf9e" />
        <rect x="252" y="160" width="52" height="38" rx="3" fill="#dfe8ee" />
        <path d="M258 160 h16 M282 160 h16" strokeWidth="4" />
        <rect x="362" y="172" width="40" height="26" rx="3" fill="#4a5967" />
        <rect x="368" y="166" width="8" height="6" fill="#d2232a" />
        <rect x="388" y="166" width="8" height="6" fill="#1c2733" />
        <rect x="432" y="150" width="70" height="56" rx="6" fill="#8a97a3" />
        <rect x="514" y="130" width="46" height="40" rx="5" fill="#b34f0a" />
        {sealed ? (
          <>
            <rect x="546" y="74" width="44" height="28" rx="3" fill="#ece6fb" strokeWidth="2.5" />
            <rect x="546" y="72" width="44" height="5" rx="2" fill="#4a5967" />
            <rect x="556" y="79" width="20" height="21" rx="7" fill="#f2f6f8" />
            <path d="M578 100 L598 106 L612 108" fill="none" stroke="#8a5cf6" strokeWidth="3" />
          </>
        ) : (
          <>
            <rect x="548" y="84" width="40" height="34" rx="3" fill="#f7fafb" strokeDasharray="4 3" />
            <rect x="558" y="90" width="20" height="26" rx="8" fill="#f2f6f8" />
          </>
        )}
      </g>
      <path d="M548 112 C460 110 330 120 300 160" fill="none" stroke={sealed ? '#8a97a3' : '#8a5cf6'} strokeWidth="2" strokeDasharray="5 4" />
      {sealed && (
        <g>
          <rect x="516" y="102" width="20" height="14" rx="3" fill="#d2232a" stroke="#1c2733" strokeWidth="1.5" />
          <path d="M521 105 l10 8 M531 105 l-10 8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      <g {...txt}>
        <text x="112" y="152">Head &amp; holding tank</text>
        <text x="256" y="152">Stove</text>
        <text x="356" y="160">Battery</text>
        <text x="444" y="142">Engine</text>
        <text x="512" y="188">Fuel tank</text>
        {sealed ? (
          <>
            <text x="590" y="42" textAnchor="end">
              Sealed propane locker,
            </text>
            <text x="590" y="62" textAnchor="end">
              drains overboard
            </text>
            <text x="508" y="98" textAnchor="end">
              solenoid (shut)
            </text>
          </>
        ) : (
          <text x="524" y="72">Propane locker</text>
        )}
        <text x={g.heavier ? 216 : 214} y={g.heavier ? 238 : 70} fontWeight="700" fill="#1c2733" stroke="#fff" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke">
          {g.heavier ? 'bilge' : 'deckhead'}
        </text>
      </g>
      {/* the gas itself */}
      {show &&
        [...Array(n)].map((_, i) => {
          const tx = g.heavier ? 180 + ((i * 47) % 320) : 200 + ((i * 41) % 220)
          const ty = g.heavier ? 228 + ((i * 7) % 16) : 58 + ((i * 5) % 18)
          if (still) return <circle key={i} cx={tx} cy={ty} r="5" fill={col} opacity=".75" />
          return (
            <motion.circle
              key={`${gas}${i}`}
              r="5"
              fill={col}
              initial={{ cx: sx, cy: sy, opacity: 0 }}
              animate={{ cx: [sx, (sx + tx) / 2, tx], cy: [sy, g.heavier ? sy + 30 : sy - 50, ty], opacity: [0, 0.9, 0.7] }}
              transition={{ duration: 2.6, delay: i * 0.18, repeat: Infinity, repeatDelay: 0.6, ease: 'easeInOut' }}
            />
          )
        })}
      {sealed &&
        !cleared &&
        [...Array(6)].map((_, i) => {
          if (still) {
            const [x, y] = LOCKER_DRAIN[Math.min(i, LOCKER_DRAIN.length - 1)]
            return <circle key={i} cx={x + (i > 4 ? 6 : 0)} cy={y + (i > 4 ? 12 : 0)} r="4.5" fill={col} opacity=".75" />
          }
          return (
            <motion.circle
              key={`lk${i}`}
              r="4.5"
              fill={col}
              initial={{ cx: LOCKER_DRAIN[0][0], cy: LOCKER_DRAIN[0][1], opacity: 0 }}
              animate={{ cx: LOCKER_DRAIN.map(p => p[0]), cy: LOCKER_DRAIN.map(p => p[1]), opacity: [0, 0.9, 0.9, 0.8, 0] }}
              transition={{ duration: 2.4, delay: i * 0.4, repeat: Infinity, ease: 'linear' }}
            />
          )
        })}
      <circle cx={sealed ? 566 : sx} cy={sealed ? 90 : sy} r="9" fill="none" stroke={col} strokeWidth="3" />
    </svg>
  )
}

/* ---------- refuelling scene (viewBox 0 0 600 280) ---------- */

function Stick({ x, y, color = '#0f3a5c' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth="4" strokeLinecap="round" fill="none">
      <circle cx="0" cy="-34" r="7" fill={color} stroke="none" />
      <path d="M0 -26 L0 -10 M0 -10 L-7 0 M0 -10 L7 0 M0 -22 L-8 -14 M0 -22 L8 -14" />
    </g>
  )
}

/** Where each step's subject sits, for the focus ring. */
const FOCUS_AT: Record<NonNullable<RefuelState['focus']>, [number, number, number]> = {
  line: [180, 156, 28],
  engine: [574, 182, 22],
  people: [110, 128, 34],
  flame: [556, 122, 24],
  smoke: [60, 54, 22],
  battery: [258, 60, 25],
  hatches: [340, 132, 50],
  tank: [158, 140, 22],
  nozzle: [508, 146, 20],
  gauge: [544, 60, 50],
  rag: [18, 136, 22],
  blower: [478, 172, 20],
  vent: [470, 170, 26],
}

const LABEL = { fontFamily: 'IBM Plex Sans Condensed, sans-serif', fill: '#0f3a5c' } as const

/**
 * The fuel dock, one step of refuelling at a time. `step` indexes REFUEL_STEPS (the course deck's 13 steps plus
 * Transport Canada's "open up and air it out"). `legacy`: `step` is a quiz visual's number from the earlier
 * 8-scene sequence.
 */
export function RefuelScene({ step: at, legacy }: { step: number; legacy?: boolean }) {
  const reduce = useReducedMotion()
  // the exhaust and blower loops run only while the scene is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const still = reduce || !onScreen
  const step = legacy ? (LEGACY_REFUEL_SCENE[at] ?? at) : at
  const s = refuelState(step)
  const t = { duration: reduce ? 0 : 0.8, ease: 'easeInOut' as const }
  const info = REFUEL_STEPS[Math.min(step, REFUEL_STEPS.length - 1)]
  const focus = s.focus ? FOCUS_AT[s.focus] : null
  return (
    <svg ref={onScreenRef} viewBox="0 0 600 280" className="refuel-scene" role="img" aria-label={`Refuelling at the fuel dock: ${info.n ? `step ${info.n}` : 'extra step'}, ${info.title.toLowerCase()}`}>
      <rect width="600" height="280" rx="12" fill="#f7fafb" />
      <rect y="176" width="600" height="104" fill="#cfe6f3" />
      {/* dock and pump */}
      <rect x="0" y="150" width="178" height="18" fill="#e9d5a1" stroke="#c8ad6c" />
      {[20, 80, 140].map(x => (
        <rect key={x} x={x} y="168" width="10" height="70" fill="#a88a4f" />
      ))}
      <rect x="40" y="82" width="40" height="68" rx="5" fill="#d2232a" stroke="#1c2733" strokeWidth="2" />
      <rect x="47" y="90" width="26" height="16" rx="2" fill="#fff" />
      {/* a waste bin for fuel-soaked rags */}
      <g transform="translate(18 150)">
        <path d="M-10 -22 L10 -22 L8 0 L-8 0 Z" fill="#6b7a87" stroke="#1c2733" strokeWidth="2" />
        <rect x="-12" y="-26" width="24" height="5" rx="2" fill="#4a5967" stroke="#1c2733" strokeWidth="1.5" />
      </g>
      {/* no smoking */}
      <g transform="translate(60 56)" aria-hidden>
        <motion.g initial={false} animate={{ opacity: s.noSmoking ? 1 : 0, scale: s.noSmoking ? 1 : 0.6 }} transition={t}>
        <circle r="15" fill="#fff" stroke="#d2232a" strokeWidth="3" />
        <rect x="-9" y="-2" width="15" height="4" fill="#1c2733" />
        <rect x="6" y="-2" width="3" height="4" fill="#e8731a" />
        <path d="M8 -4 q2 -4 0 -8" fill="none" stroke="#8a97a3" strokeWidth="1.4" />
        <line x1="-10.5" y1="10.5" x2="10.5" y2="-10.5" stroke="#d2232a" strokeWidth="3" />
        </motion.g>
      </g>
      {/* mast, boom */}
      <line x1="340" y1="124" x2="340" y2="14" stroke="#1c2733" strokeWidth="3" />
      <line x1="340" y1="112" x2="452" y2="118" stroke="#1c2733" strokeWidth="3" />
      {/* hull and cabin */}
      <path d="M196 150 L566 150 L546 192 Q380 204 226 190 Z" fill="#fff" stroke="#1c2733" strokeWidth="2.5" />
      <path d="M270 150 L290 124 L440 124 L456 150 Z" fill="#f2f6f8" stroke="#1c2733" strokeWidth="2" />
      {[318, 352, 386].map((x, i) => (
        <motion.circle key={x} cx={x} cy="138" r="6.5" stroke="#1c2733" strokeWidth="2" initial={false} animate={{ fill: s.closed ? '#0f3a5c' : i === 1 && s.power ? '#f2c230' : '#ffffff' }} transition={t} />
      ))}
      {/* companionway door */}
      <motion.rect x="420" y="128" width="14" height="20" rx="2" stroke="#1c2733" strokeWidth="1.5" initial={false} animate={{ fill: s.closed ? '#0f3a5c' : '#2a3440', opacity: s.closed ? 1 : 0.85 }} transition={t} />
      {/* fore hatch */}
      <motion.rect x="296" y="119" width="30" height="5" rx="1" fill="#0f3a5c" style={{ originX: '296px', originY: '124px' }} initial={false} animate={{ rotate: s.closed ? 0 : -38 }} transition={t} />
      {/* stern-rail barbecue */}
      <g>
        <line x1="556" y1="150" x2="556" y2="132" stroke="#1c2733" strokeWidth="2" />
        <path d="M542 124 h28 q0 10 -14 10 q-14 0 -14 -10 Z" fill="#34465a" stroke="#1c2733" strokeWidth="1.5" />
        <motion.g initial={false} animate={{ opacity: s.flame ? 1 : 0, scale: s.flame ? 1 : 0.3 }} style={{ originX: '556px', originY: '124px' }} transition={t}>
          <path d="M556 124 c-7 0 -8 -6 -5 -11 c1 -3 1 -6 3 -8 c1 4 3 5 3 7 c1 -2 1 -4 2 -5 c4 5 4 10 3 13 c-1 3 -3 4 -6 4 Z" fill="#f28a2d" stroke="#b34f0a" strokeWidth="1" />
        </motion.g>
        {!s.flame && <path d="M556 120 q-3 -5 0 -10 q3 -5 0 -10" fill="none" stroke="#8a97a3" strokeWidth="1.6" opacity=".7" />}
      </g>
      {/* dock line */}
      <path d="M204 152 Q180 164 156 152" fill="none" stroke="#b0157a" strokeWidth="3" />
      <rect x="150" y="146" width="12" height="5" rx="2" fill="#1c2733" />
      {/* fuel fill on deck */}
      <circle cx="508" cy="148" r="6" fill="#d2232a" stroke="#1c2733" strokeWidth="2" />
      {/* exhaust while the engine runs */}
      {s.engine &&
        [0, 1, 2].map(i =>
          still ? (
            <circle key={i} cx={572 + i * 10} cy={182 - i * 10} r={5 + i * 2} fill="#8a97a3" opacity=".5" />
          ) : (
            <motion.circle key={i} cx={570} cy={184} r="5" fill="#8a97a3" initial={{ opacity: 0 }} animate={{ cx: [570, 600], cy: [184, 160], r: [4, 12], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.5 }} />
          ),
        )}
      {/* people: aboard, then ashore */}
      {[0, 1].map(i => (
        <motion.g key={i} initial={false} animate={s.aboard ? { x: 470 - i * 30, y: 150 } : { x: 92 + i * 26, y: 150 }} transition={{ duration: reduce ? 0 : 1.6, delay: i * 0.2, ease: 'easeInOut' }}>
          <Stick x={0} y={0} color={i ? '#1f8a4c' : '#2f63c8'} />
        </motion.g>
      ))}
      {/* the person fuelling stays aboard by the fill */}
      <Stick x={524} y={150} color="#7a3a08" />
      {/* portable tank */}
      <motion.g initial={false} animate={s.tankAshore ? { x: 160, y: 132 } : { x: 244, y: 132 }} transition={{ duration: reduce ? 0 : 1.2, ease: 'easeInOut' }}>
        <rect x="-11" y="-2" width="22" height="20" rx="3" fill="#d2232a" stroke="#1c2733" strokeWidth="2" />
        <rect x="-4" y="-7" width="8" height="5" fill="#1c2733" />
      </motion.g>
      {/* hose and nozzle on the fill, metal to metal */}
      {s.nozzle && (
        <g>
          <path d="M80 110 C180 60 400 70 502 140" fill="none" stroke="#1c2733" strokeWidth="5" />
          <path d="M496 134 l12 12" stroke="#4a5967" strokeWidth="7" strokeLinecap="round" />
          <circle cx="508" cy="146" r="11" fill="none" stroke="#1f8a4c" strokeWidth="2.5" />
        </g>
      )}
      {(s.filling || s.capacity) && (
        <g transform="translate(552 22)">
          <rect x="0" y="0" width="18" height="104" rx="4" fill="#fff" stroke="#1c2733" strokeWidth="2" />
          <motion.rect key={s.capacity ? 'cap' : 'fill'} x="2" width="14" rx="2" fill="#c9a227" initial={reduce ? false : { y: 100, height: 2 }} animate={s.capacity ? { y: 26, height: 76 } : { y: 46, height: 56 }} transition={{ duration: reduce ? 0 : 2.4 }} />
          <line x1="-4" y1="5" x2="22" y2="5" stroke="#1c2733" strokeWidth="1.5" />
          <text x="-8" y="10" textAnchor="end" fontSize="15" {...LABEL}>
            full
          </text>
          {s.capacity && (
            <>
              <line x1="-4" y1="24" x2="22" y2="24" stroke="#d2232a" strokeWidth="2.5" strokeDasharray="4 2" />
              <text x="-8" y="32" textAnchor="end" fontSize="15" fontWeight="700" {...LABEL} fill="#a51b20">
                stop here
              </text>
              <text x="-8" y="50" textAnchor="end" fontSize="13" {...LABEL}>
                room to expand
              </text>
            </>
          )}
        </g>
      )}
      {s.spill && (
        <g>
          <motion.ellipse cx="490" cy="151" rx="18" ry="3.5" fill="#c9a227" initial={reduce ? false : { opacity: 0.9 }} animate={{ opacity: 0.15 }} transition={{ duration: reduce ? 0 : 2, delay: 0.4 }} />
          {s.rag && (
            <motion.rect
              width="22"
              height="8"
              rx="3"
              fill="#2f63c8"
              initial={false}
              animate={reduce ? { x: 7, y: 118 } : { x: [470, 492, 470, 492, 240, 7], y: [142, 142, 142, 142, 40, 118] }}
              transition={{ duration: reduce ? 0 : 3.4, times: [0, 0.15, 0.3, 0.45, 0.75, 1], ease: 'easeInOut' }}
            />
          )}
        </g>
      )}
      {/* battery switch, turned to OFF */}
      {s.batterySwitch && (
        <g transform="translate(258 60)">
          <rect x="-62" y="-40" width="124" height="82" rx="8" fill="#fff" stroke="#1c2733" strokeWidth="2" />
          <circle r="22" fill="#d2232a" stroke="#1c2733" strokeWidth="2" />
          <motion.rect x="-4" y="-20" width="8" height="40" rx="3" fill="#1c2733" initial={reduce ? false : { rotate: 0 }} animate={{ rotate: 90 }} transition={{ duration: reduce ? 0 : 0.9, delay: 0.3 }} />
          <text x="-28" y="5" textAnchor="end" fontSize="14" fontWeight="700" {...LABEL}>
            OFF
          </text>
          <text x="0" y="-26" textAnchor="middle" fontSize="12" {...LABEL} fill="#4a5967">
            ON
          </text>
          <text x="0" y="37" textAnchor="middle" fontSize="13" {...LABEL}>
            battery switch
          </text>
        </g>
      )}
      {/* blower: vent with a spinning fan, and a 4 minute ring */}
      {s.blower && (
        <g>
          <g transform="translate(478 172)">
            <circle r="11" fill="#dfe8ee" stroke="#1c2733" strokeWidth="2" />
            <motion.g initial={false} animate={still ? { rotate: 0 } : { rotate: 360 }} transition={{ duration: 0.8, repeat: still ? 0 : Infinity, ease: 'linear' }}>
              <path d="M0 0 L0 -9 M0 0 L8 5 M0 0 L-8 5" stroke="#1c2733" strokeWidth="3" strokeLinecap="round" />
            </motion.g>
          </g>
          {[0, 1, 2].map(i =>
            still ? (
              <path key={i} d={`M${490 + i * 8} 176 q6 -4 12 0`} fill="none" stroke="#7fb3d5" strokeWidth="2.5" />
            ) : (
              <motion.path key={i} d={`M${490} ${168 + i * 8} q6 -4 12 0`} fill="none" stroke="#7fb3d5" strokeWidth="2.5" initial={{ opacity: 0, x: 0 }} animate={{ opacity: [0, 1, 0], x: 24 }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.4 }} />
            ),
          )}
          {s.timer && (
            <g transform="translate(548 66)">
              <circle r="30" fill="#fff" stroke="#c9d6df" strokeWidth="6" />
              <motion.circle r="30" fill="none" stroke="#b0157a" strokeWidth="6" strokeLinecap="round" transform="rotate(-90)" pathLength={1} strokeDasharray="1 1" initial={reduce ? false : { strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: reduce ? 0 : BLOWER_DEMO_SECONDS, ease: 'linear' }} />
              <text y="-2" textAnchor="middle" fontWeight="700" fontSize="18" {...LABEL}>
                4
              </text>
              <text y="15" textAnchor="middle" fontSize="12" {...LABEL} fill="#4a5967">
                min
              </text>
            </g>
          )}
        </g>
      )}
      {/* sniff at the blower outlet */}
      {s.sniff && (
        <g>
          <g transform="translate(506 172)">
            <path d="M14 -8 q-14 -2 -14 8 q0 8 10 8" fill="#efc6a1" stroke="#1c2733" strokeWidth="2" />
            <path d="M-4 -2 q-6 2 -12 0 M-4 6 q-6 2 -12 0" fill="none" stroke="#7fb3d5" strokeWidth="2" />
          </g>
          <g transform="translate(548 66)">
            <circle r="20" fill="#1f8a4c" />
            <path d="M-9 0 l6 7 l12 -14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          </g>
          <text x="548" y="106" textAnchor="middle" fontSize="12" {...LABEL}>
            no smell: start
          </text>
        </g>
      )}
      {focus &&
        (reduce ? (
          <circle cx={focus[0]} cy={focus[1]} r={focus[2]} fill="none" stroke="#b0157a" strokeWidth="2.5" strokeDasharray="6 4" aria-hidden />
        ) : (
          <motion.circle key={`${step}`} cx={focus[0]} cy={focus[1]} fill="none" stroke="#b0157a" strokeWidth="2.5" strokeDasharray="6 4" initial={{ r: focus[2] * 1.6, opacity: 0 }} animate={{ r: focus[2], opacity: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }} aria-hidden />
        ))}
    </svg>
  )
}
