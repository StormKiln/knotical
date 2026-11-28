import type { KeyboardEvent, Ref } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import type { BodyRegion, Posture } from './spec'
import { REGION_CENTRES, REGIONS, region } from '../components/widgets/hypothermiaFacts'

/** Hit areas are stacked limbs first, so the small core areas win where they overlap. */
const HIT_ORDER: BodyRegion[] = ['arms', 'legs', 'head', 'chest', 'armpits', 'groin']

/* ---------- the body figure (front view, viewBox 0 0 240 420) ---------- */

const ARM_L = 'M82 110 L64 186 L54 258'
const ARM_R = 'M158 110 L176 186 L186 258'
const LEG_L = 'M104 236 L99 326 L97 394'
const LEG_R = 'M136 236 L141 326 L143 394'
const TORSO = 'M88 98 Q120 90 152 98 Q166 102 164 120 L158 172 Q154 198 156 222 Q158 242 148 250 L92 250 Q82 242 84 222 Q86 198 82 172 L76 120 Q74 102 88 98 Z'

export interface Palette {
  skin: string
  /** hands and feet; turn pale or blue when numb */
  extremity: string
  top: string
  legs: string
  outline: string
}

export const DRESSED: Palette = { skin: '#efc6a1', extremity: '#efc6a1', top: '#2f63c8', legs: '#34465a', outline: '#1c2733' }
const THERMAL: Palette = { skin: '#24307a', extremity: '#1d2766', top: '#24307a', legs: '#1d2766', outline: '#0b1440' }

/** Hit areas for each region: generous, so a finger or a dropped heat pack finds them. */
function Zone({ id, ...rest }: { id: BodyRegion } & React.SVGProps<SVGPathElement & SVGEllipseElement>) {
  switch (id) {
    case 'head':
      return <ellipse cx="120" cy="56" rx="30" ry="42" {...rest} />
    case 'chest':
      return <ellipse cx="120" cy="134" rx="22" ry="28" {...rest} />
    case 'armpits':
      return (
        <path
          d="M80 106 Q92 104 98 116 L100 164 Q90 168 84 160 Z M160 106 Q148 104 142 116 L140 164 Q150 168 156 160 Z"
          {...rest}
        />
      )
    case 'groin':
      return <ellipse cx="120" cy="240" rx="26" ry="16" {...rest} />
    case 'arms':
      return <path d={`${ARM_L} ${ARM_R}`} fill="none" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" {...rest} />
    case 'legs':
      return <path d="M103 262 L99 326 L97 394 M137 262 L141 326 L143 394" fill="none" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" {...rest} />
  }
}

function Silhouette({ p, face }: { p: Palette; face: 'ok' | 'cold' | 'drowsy' | 'none' }) {
  const o = p.outline
  return (
    <g>
      {/* limbs: an outline stroke under a fill stroke */}
      <path d={`${LEG_L} ${LEG_R}`} fill="none" stroke={o} strokeWidth="31" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`${LEG_L} ${LEG_R}`} fill="none" stroke={p.legs} strokeWidth="27" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="92" cy="404" rx="16" ry="9" fill={p.extremity} stroke={o} strokeWidth="2" />
      <ellipse cx="148" cy="404" rx="16" ry="9" fill={p.extremity} stroke={o} strokeWidth="2" />
      <path d={`${ARM_L} ${ARM_R}`} fill="none" stroke={o} strokeWidth="23" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`${ARM_L} ${ARM_R}`} fill="none" stroke={p.top} strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="52" cy="272" r="11" fill={p.extremity} stroke={o} strokeWidth="2" />
      <circle cx="188" cy="272" r="11" fill={p.extremity} stroke={o} strokeWidth="2" />
      <path d={TORSO} fill={p.top} stroke={o} strokeWidth="2" />
      {/* waistband */}
      <path d="M86 226 Q120 232 154 226" fill="none" stroke={o} strokeWidth="1.5" opacity=".5" />
      <rect x="109" y="72" width="22" height="28" rx="6" fill={p.skin} stroke={o} strokeWidth="2" />
      <ellipse cx="120" cy="50" rx="25" ry="29" fill={p.skin} stroke={o} strokeWidth="2" />
      {face !== 'none' && <Face kind={face} />}
    </g>
  )
}

function Face({ kind }: { kind: 'ok' | 'cold' | 'drowsy' }) {
  const ink = '#1c2733'
  return (
    <g stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none">
      {kind === 'drowsy' ? (
        <>
          <path d="M106 48 q5 3 10 0" />
          <path d="M124 48 q5 3 10 0" />
        </>
      ) : (
        <>
          <circle cx="111" cy="47" r="2.4" fill={ink} stroke="none" />
          <circle cx="129" cy="47" r="2.4" fill={ink} stroke="none" />
        </>
      )}
      {kind === 'ok' && <path d="M110 62 q10 8 20 0" />}
      {kind === 'cold' && <path d="M109 64 l4 -3 l4 3 l4 -3 l4 3 l4 -3" />}
      {kind === 'drowsy' && <path d="M112 65 q8 -3 16 1" />}
    </g>
  )
}

/** A heat pack: an orange pouch with heat wavelines. */
export function HeatPack({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-13" y="-9" width="26" height="18" rx="5" fill="#e8731a" stroke="#7a3a08" strokeWidth="1.5" />
      <path d="M-6 -4 q2 2 0 4 q-2 2 0 4 M0 -4 q2 2 0 4 q-2 2 0 4 M6 -4 q2 2 0 4 q-2 2 0 4" fill="none" stroke="#fff3df" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  )
}

const THERMAL_GLOW: Record<'main' | 'also' | 'core' | 'limb', { id: string; r: number; o: number }> = {
  main: { id: 'tg-hot', r: 1, o: 1 },
  also: { id: 'tg-warm', r: 0.9, o: 0.95 },
  core: { id: 'tg-mid', r: 0.75, o: 0.7 },
  limb: { id: 'tg-cool', r: 0.8, o: 0.55 },
}

export interface BodyFigureProps {
  thermal?: boolean
  palette?: Palette
  face?: 'ok' | 'cold' | 'drowsy' | 'none'
  /** region drawn as selected */
  selected?: BodyRegion | null
  marks?: { label: string; region: BodyRegion }[]
  packs?: BodyRegion[]
  /** a pack placed on a limb: draw it with cold blood flowing back to the core */
  wrongPack?: BodyRegion | null
  /** 0 to 1 */
  shiver?: number
  onPick?: (r: BodyRegion) => void
  svgRef?: Ref<SVGSVGElement>
  label?: string
  className?: string
}

export function BodyFigure({ thermal, palette = DRESSED, face = 'ok', selected, marks, packs = [], wrongPack, shiver = 0, onPick, svgRef, label, className = '' }: BodyFigureProps) {
  const reduce = useReducedMotion()
  const p = thermal ? THERMAL : palette
  const shake = !reduce && shiver > 0.05 ? 1.2 + shiver * 2.6 : 0
  const key = (r: BodyRegion) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPick?.(r)
    }
  }
  return (
    <svg ref={svgRef} viewBox="0 0 240 420" className={`body-fig ${className}`} role={onPick ? 'group' : 'img'} aria-label={label ?? 'Front view of a person'}>
      <defs>
        <radialGradient id="tg-hot">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset=".35" stopColor="#ffd23f" />
          <stop offset=".7" stopColor="#f2542d" stopOpacity=".85" />
          <stop offset="1" stopColor="#f2542d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tg-warm">
          <stop offset="0" stopColor="#ffd23f" />
          <stop offset=".6" stopColor="#f28a2d" stopOpacity=".8" />
          <stop offset="1" stopColor="#f28a2d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tg-mid">
          <stop offset="0" stopColor="#f28a2d" />
          <stop offset=".6" stopColor="#c2357a" stopOpacity=".6" />
          <stop offset="1" stopColor="#c2357a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tg-cool">
          <stop offset="0" stopColor="#5b6fd6" />
          <stop offset="1" stopColor="#3a4fc0" stopOpacity="0" />
        </radialGradient>
        <filter id="tg-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <motion.g
        initial={false}
        animate={shake ? { x: [0, -shake, shake, -shake * 0.6, 0] } : { x: 0 }}
        transition={shake ? { duration: 0.28, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
      >
        <Silhouette p={p} face={thermal ? 'none' : face} />
        {thermal && (
          <g filter="url(#tg-blur)" pointerEvents="none">
            {REGIONS.map(r => {
              const g = THERMAL_GLOW[r.loss]
              return REGION_CENTRES[r.id].map(([cx, cy], i) => (
                <motion.ellipse
                  key={`${r.id}${i}`}
                  cx={cx}
                  cy={cy}
                  rx={(r.id === 'head' ? 30 : r.id === 'groin' ? 30 : r.id === 'armpits' ? 18 : 24) * g.r}
                  ry={(r.id === 'head' ? 36 : r.id === 'armpits' ? 34 : 26) * g.r}
                  fill={`url(#${g.id})`}
                  initial={false}
                  animate={reduce || r.loss === 'limb' ? { opacity: g.o } : { opacity: [g.o, g.o * 0.7, g.o] }}
                  transition={{ duration: 2.4, repeat: reduce ? 0 : Infinity, delay: i * 0.3 }}
                />
              ))
            })}
          </g>
        )}
        {shiver > 0.05 && (
          <g stroke="#0f3a5c" strokeWidth="2" fill="none" strokeLinecap="round" opacity={0.35 + shiver * 0.65} aria-hidden>
            <path d="M58 104 q-6 6 0 12 q6 6 0 12" />
            <path d="M182 104 q6 6 0 12 q6 6 0 12" />
            <path d="M84 30 q-6 6 0 12" />
            <path d="M156 30 q6 6 0 12" />
          </g>
        )}
        {packs.flatMap(r => (r === 'armpits' ? REGION_CENTRES.armpits : [REGION_CENTRES[r][r === 'arms' || r === 'legs' ? 1 : 0]]).map(([x, y], i) => <HeatPack key={`${r}${i}`} x={x} y={y} />))}
        {wrongPack && <ColdFlow region={wrongPack} />}
        {selected && (
          <Zone id={selected} fill={selected === 'arms' || selected === 'legs' ? 'none' : 'rgba(176,21,122,0.14)'} stroke="#b0157a" strokeOpacity={selected === 'arms' || selected === 'legs' ? 0.35 : 1} strokeWidth={selected === 'arms' || selected === 'legs' ? 34 : 3} pointerEvents="none" />
        )}
      </motion.g>
      {marks?.map(m => {
        const [x, y] = REGION_CENTRES[m.region][m.region === 'arms' || m.region === 'legs' ? 1 : 0]
        return (
          <g key={m.label} aria-hidden>
            <Zone id={m.region} fill={m.region === 'arms' || m.region === 'legs' ? 'none' : 'rgba(176,21,122,0.16)'} stroke="#b0157a" strokeWidth={m.region === 'arms' || m.region === 'legs' ? 30 : 2.5} strokeOpacity={m.region === 'arms' || m.region === 'legs' ? 0.3 : 1} strokeDasharray={m.region === 'arms' || m.region === 'legs' ? undefined : '5 4'} />
            <circle cx={x} cy={y} r="13" fill="#b0157a" stroke="#fff" strokeWidth="2.5" />
            <text x={x} y={y + 5} textAnchor="middle" fontFamily="IBM Plex Sans Condensed, sans-serif" fontWeight="700" fontSize="15" fill="#fff">
              {m.label}
            </text>
          </g>
        )
      })}
      {onPick &&
        HIT_ORDER.map(r => region(r)).map(r => (
          <g key={r.id} className="body-zone" role="button" tabIndex={0} aria-label={r.name} aria-pressed={selected === r.id} onClick={() => onPick(r.id)} onKeyDown={key(r.id)}>
            <Zone id={r.id} fill={r.id === 'arms' || r.id === 'legs' ? 'none' : 'transparent'} stroke="transparent" />
          </g>
        ))}
    </svg>
  )
}

/** Blue dots running from a warmed limb back towards the heart: why you never warm the arms and legs. */
function ColdFlow({ region }: { region: BodyRegion }) {
  const reduce = useReducedMotion()
  const route = region === 'legs' ? 'M97 380 L99 326 L104 246 L114 200 L120 150' : 'M54 258 L64 186 L82 112 L100 124 L118 134'
  const pts = region === 'legs' ? [[97, 380], [99, 326], [104, 246], [114, 200], [120, 150]] : [[54, 258], [64, 186], [82, 112], [100, 124], [118, 134]]
  const [px, py] = region === 'legs' ? REGION_CENTRES.legs[1] : REGION_CENTRES.arms[1]
  return (
    <g pointerEvents="none">
      <HeatPack x={px} y={py} />
      <path d={route} fill="none" stroke="#7fd0ff" strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" />
      <path d="M0 0 l-8 -5 l0 10 z" fill="#7fd0ff" transform={`translate(${pts[4][0]} ${pts[4][1]}) rotate(${region === 'legs' ? -80 : 25})`} />
      {!reduce &&
        [0, 1, 2, 3].map(i => (
          <motion.circle
            key={i}
            r="4.5"
            fill="#3aa0e8"
            stroke="#fff"
            strokeWidth="1.2"
            initial={{ cx: pts[0][0], cy: pts[0][1], opacity: 0 }}
            animate={{ cx: pts.map(p => p[0]), cy: pts.map(p => p[1]), opacity: [0, 1, 1, 1, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.55, ease: 'linear' }}
          />
        ))}
    </g>
  )
}

/** Static figure for quiz questions. */
export function BodyView({ marks, pack }: { marks?: { label: string; region: BodyRegion }[]; pack?: BodyRegion }) {
  const text = [marks?.length ? `Areas marked ${marks.map(m => m.label).join(', ')}` : '', pack ? `A heat pack is placed on the ${pack === 'arms' ? 'forearm' : pack === 'legs' ? 'shin' : pack}` : ''].filter(Boolean).join('. ')
  return <BodyFigure face="none" marks={marks} packs={pack ? [pack] : []} className="body-view" label={`Front view of a person. ${text}.`} />
}

/* ---------- people in the water ---------- */

const SKIN = '#efc6a1'
const PFD = '#e8731a'
const PFD_DARK = '#9a4a10'

function Person({ posture, clothes, armPhase }: { posture: Exclude<Posture, 'huddle'>; clothes: boolean; armPhase?: boolean }) {
  const limb = clothes ? '#34465a' : SKIN
  const sleeve = clothes ? '#2f63c8' : SKIN
  if (posture === 'help') {
    return (
      <g>
        {/* shins and thighs drawn up to the chest */}
        <path d="M2 20 L22 4 L14 32" fill="none" stroke="#1c2733" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 20 L22 4 L14 32" fill="none" stroke={limb} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-16" y="-16" width="30" height="36" rx="10" fill={PFD} stroke={PFD_DARK} strokeWidth="2" />
        <path d="M-10 -6 h20 M-10 4 h20" stroke={PFD_DARK} strokeWidth="1.5" opacity=".6" />
        {/* arms crossed over the chest */}
        <path d="M-12 -8 L12 2 M-12 2 L10 -8" stroke="#1c2733" strokeWidth="9" strokeLinecap="round" />
        <path d="M-12 -8 L12 2 M-12 2 L10 -8" stroke={sleeve} strokeWidth="6" strokeLinecap="round" />
        <circle cx="0" cy="-29" r="13" fill={SKIN} stroke="#1c2733" strokeWidth="2" />
        <path d="M-12 -32 q12 -14 24 0" fill="#7a4a2a" />
        <circle cx="7" cy="-28" r="1.6" fill="#1c2733" />
        <path d="M6 -21 q3 1 5 -1" fill="none" stroke="#1c2733" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    )
  }
  return (
    <g>
      <motion.path d="M-14 8 L-40 12 L-62 6" fill="none" stroke={limb} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" animate={armPhase ? { d: ['M-14 8 L-40 12 L-62 6', 'M-14 8 L-40 6 L-62 16', 'M-14 8 L-40 12 L-62 6'] } : undefined} transition={{ duration: 0.7, repeat: Infinity }} />
      <motion.path d="M-14 12 L-38 18 L-60 22" fill="none" stroke={limb} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" animate={armPhase ? { d: ['M-14 12 L-38 18 L-60 22', 'M-14 12 L-38 22 L-60 12', 'M-14 12 L-38 18 L-60 22'] } : undefined} transition={{ duration: 0.7, repeat: Infinity }} />
      <rect x="-20" y="-6" width="40" height="24" rx="10" fill={PFD} stroke={PFD_DARK} strokeWidth="2" transform="rotate(-6)" />
      <motion.g style={{ originX: '14px', originY: '0px' }} animate={armPhase ? { rotate: [0, 360] } : undefined} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}>
        <path d="M14 0 L34 -16 L50 -12" fill="none" stroke={sleeve} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      <circle cx="30" cy="-8" r="12" fill={SKIN} stroke="#1c2733" strokeWidth="2" />
      <path d="M20 -14 q10 -10 22 -2" fill="#7a4a2a" />
      <circle cx="36" cy="-8" r="1.6" fill="#1c2733" />
      <path d="M34 -1 q3 -2 6 0" fill="none" stroke="#1c2733" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  )
}

function Huddle({ clothes }: { clothes: boolean }) {
  const sleeve = clothes ? '#2f63c8' : SKIN
  return (
    <g>
      {[-30, 30, 0].map(x => (
        <g key={x} transform={`translate(${x} ${x === 0 ? -3 : 0})`}>
          <rect x="-15" y="-14" width="30" height="34" rx="10" fill={PFD} stroke={PFD_DARK} strokeWidth="2" />
          <circle cx="0" cy="-27" r="12" fill={SKIN} stroke="#1c2733" strokeWidth="2" />
          <path d="M-11 -30 q11 -13 22 0" fill={x === 0 ? '#2b2b2b' : x < 0 ? '#7a4a2a' : '#c9963d'} />
          <circle cx="-4" cy="-26" r="1.5" fill="#1c2733" />
          <circle cx="4" cy="-26" r="1.5" fill="#1c2733" />
          <path d="M-3 -20 q3 2 6 0" fill="none" stroke="#1c2733" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      {/* arms around each other */}
      <path d="M-42 -4 Q0 -16 42 -4" fill="none" stroke="#1c2733" strokeWidth="8" strokeLinecap="round" />
      <path d="M-42 -4 Q0 -16 42 -4" fill="none" stroke={sleeve} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

const WISP_SOURCES: Record<Posture, [number, number][]> = {
  swim: [[-50, 10], [-30, 14], [-10, 12], [10, 10], [40, -10], [-60, 20]],
  help: [[-14, 6], [10, 18]],
  huddle: [[-46, 4], [46, 4]],
}

/** Cold water with a person (or a group) in a PFD; orange wisps show heat escaping. */
export function PostureScene({ posture, clothes = true, wisps = 3, animate = true, label }: { posture: Posture; clothes?: boolean; wisps?: number; animate?: boolean; label?: string }) {
  const reduce = useReducedMotion()
  const move = animate && !reduce
  const src = WISP_SOURCES[posture]
  const names: Record<Posture, string> = { swim: 'A person in a PFD swimming', help: 'A person in a PFD, still, with knees drawn up to the chest, legs together, arms crossed over the chest', huddle: 'Three people in PFDs huddled together, chests touching, arms around each other' }
  return (
    <svg viewBox="0 0 360 180" className="posture-scene" role="img" aria-label={label ?? names[posture]}>
      <defs>
        <linearGradient id="ps-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7fafb" />
          <stop offset="1" stopColor="#cfe6f3" />
        </linearGradient>
        <linearGradient id="ps-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f8fbd" />
          <stop offset="1" stopColor="#0f3a5c" />
        </linearGradient>
      </defs>
      <rect width="360" height="180" rx="12" fill="url(#ps-sky)" />
      <rect y="80" width="360" height="100" fill="url(#ps-sea)" />
      <motion.g initial={false} animate={move ? { y: [0, 3, 0] } : { y: 0 }} transition={{ duration: 3, repeat: move ? Infinity : 0, ease: 'easeInOut' }}>
        <g transform="translate(180 84) scale(1.7)">
          {posture === 'huddle' ? <Huddle clothes={clothes} /> : <Person posture={posture} clothes={clothes} armPhase={move && posture === 'swim'} />}
        </g>
      </motion.g>
      {/* a translucent sheet of water over everything below the surface */}
      <rect y="84" width="360" height="96" fill="#0f3a5c" opacity=".3" pointerEvents="none" />
      {/* heat escaping into the water, drawn over the water so it reads */}
      <motion.g initial={false} animate={move ? { y: [0, 3, 0] } : { y: 0 }} transition={{ duration: 3, repeat: move ? Infinity : 0, ease: 'easeInOut' }} aria-hidden>
        <g transform="translate(180 84) scale(1.7)">
          {[...Array(wisps)].map((_, i) => {
            const [x, y] = src[i % src.length]
            const dx = (i % 3) * 6 - 6
            return move ? (
              <motion.circle key={i} r="3" fill="#ffa04d" stroke="#fff3df" strokeWidth=".8" initial={{ cx: x, cy: y, opacity: 0 }} animate={{ cx: [x, x + dx, x + dx * 2], cy: [y, y + 26, y + 52], opacity: [0, 0.95, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: (i * 2.2) / Math.max(wisps, 1), ease: 'easeOut' }} />
            ) : (
              <path key={i} d={`M${x + dx} ${y + 20} q4 6 0 12 q-4 6 0 12`} fill="none" stroke="#ffa04d" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
            )
          })}
        </g>
      </motion.g>
      <motion.path
        d="M0 84 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V88 H0 Z"
        fill="#cfe6f3"
        opacity=".7"
        initial={false}
        animate={move ? { x: [0, -60] } : { x: 0 }}
        transition={{ duration: 4, repeat: move ? Infinity : 0, ease: 'linear' }}
      />
    </svg>
  )
}
