import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ratio, scopeRule } from '../../content/terms'

/**
 * Setting the anchor, step by step, in side view (the ScopeCalculator's drawing, animated), with a small chart
 * view for the anchor bearings. Follows the lesson's Steps and the handout: consult the chart and tide tables
 * first; if it drags, the first action is to increase scope.
 */

const W = 600
const SEA = 92
const BED = 236
const SPOT = 470
const BOW = 50 // bow fitting, ahead of the boat's origin
const DEPTH = 12
const BOWH = 3

interface Frame {
  title: string
  note: string
  boat: number
  anchor: { x: number; y: number; rot: number; aboard?: boolean }
  /** rode: 'none' | straight down | curved with a sag */
  rode: 'none' | 'down' | { sag: number }
  out?: number
  engine?: 'ahead' | 'astern' | 'off'
  bearings?: 'steady' | 'moving'
}

/** overnight at the course figure (SCOPE_RULES); when it drags, let out more: the high-wind figure */
const SCOPE = scopeRule('overnight').course
const RODE = (DEPTH + BOWH) * SCOPE
const MORE = scopeRule('rough').course

const STEPS: Frame[] = [
  {
    title: 'Before you go in',
    note: 'Check the chart and the tide tables: enough depth at low tide, the rode you need for high tide, good holding, shelter, room to swing, and no cables. That’s how you avoid grounding at anchor.',
    boat: 110,
    anchor: { x: 0, y: 0, rot: 0, aboard: true },
    rode: 'none',
    engine: 'ahead',
  },
  {
    title: 'Approach slowly into the wind',
    note: 'Head into the wind (or the current, if it’s stronger) and creep up to the spot you picked. Brief the foredeck crew on the signals.',
    boat: SPOT - BOW,
    anchor: { x: 0, y: 0, rot: 0, aboard: true },
    rode: 'none',
    engine: 'ahead',
  },
  {
    title: 'Stop, then lower the anchor',
    note: 'Stop the boat over the spot. Lower the anchor hand over hand until it touches the bottom. Don’t throw it: it lands in a tangle of its own rode.',
    boat: SPOT - BOW,
    anchor: { x: SPOT, y: BED - 4, rot: 0 },
    rode: 'down',
    out: DEPTH + BOWH,
    engine: 'off',
  },
  {
    title: 'Fall back, paying out rode',
    note: `Let the wind push you back (or reverse slowly) while the crew pays out rode to the scope you want: overnight ${ratio(SCOPE)} (course figure), so (${DEPTH} ft depth at high tide + ${BOWH} ft bow) × ${SCOPE} = ${RODE} ft.`,
    boat: 128,
    anchor: { x: SPOT, y: BED - 4, rot: 0 },
    rode: { sag: 70 },
    out: RODE,
    engine: 'off',
  },
  {
    title: 'Snub it and let it bite',
    note: 'Cleat the rode (snub it) and let the boat’s weight pull it tight. The flukes turn down and dig into the bottom.',
    boat: 112,
    anchor: { x: SPOT, y: BED + 2, rot: 18 },
    rode: { sag: 34 },
    out: RODE,
    engine: 'off',
  },
  {
    title: 'Set it under power',
    note: 'Back down gently, then build up to half throttle astern. The rode comes up straight and the anchor should hold, not drag.',
    boat: 100,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 14 },
    out: RODE,
    engine: 'astern',
  },
  {
    title: 'Take bearings',
    note: 'Take bearings on two fixed objects ashore, or note a transit, and recheck them. If they stay the same, you aren’t dragging.',
    boat: 112,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 30 },
    out: RODE,
    engine: 'off',
    bearings: 'steady',
  },
]

const DRAG: Frame = {
  title: 'It’s dragging!',
  note: 'The bearings are changing and the anchor is ploughing across the bottom. First action: increase scope, letting out more rode.',
  boat: 60,
  anchor: { x: 404, y: BED - 2, rot: 6 },
  rode: { sag: 12 },
  out: RODE,
  engine: 'off',
  bearings: 'moving',
}
const FIXED: Frame = {
  title: 'More scope: holding again',
  note: `Let out more rode: with ${ratio(MORE)} out (${(DEPTH + BOWH) * MORE} ft) the pull on the anchor is flatter and it bites again. If it still drags, re-set it or re-anchor using the engine.`,
  boat: 44,
  anchor: { x: 404, y: BED + 5, rot: 26 },
  rode: { sag: 30 },
  out: (DEPTH + BOWH) * MORE,
  engine: 'off',
  bearings: 'steady',
}

function rodePath(f: Frame) {
  const bx = f.boat + BOW
  const by = SEA - 18
  if (f.rode === 'none') return `M${bx} ${by} Q${bx} ${by} ${bx} ${by} L${bx} ${by}`
  const ax = f.anchor.x - 12
  const ay = f.anchor.y - 2
  if (f.rode === 'down') return `M${bx} ${by} Q${bx + 1} ${(by + ay) / 2} ${ax + 10} ${ay} L${f.anchor.x} ${ay}`
  return `M${bx} ${by} Q${(bx + ax) / 2} ${BED - f.rode.sag} ${ax} ${ay} L${f.anchor.x} ${ay}`
}

export function AnchorSequence() {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(0)
  const [drag, setDrag] = useState<'none' | 'dragging' | 'fixed'>('none')
  const f = drag === 'dragging' ? DRAG : drag === 'fixed' ? FIXED : STEPS[step]
  const t = { duration: reduce ? 0 : 1.1, ease: 'easeInOut' as const }
  const last = step === STEPS.length - 1
  const go = (n: number) => {
    setDrag('none')
    setStep(n)
  }
  return (
    <div className="widget anchorseq">
      <div className="as-stage">
        <svg viewBox={`0 0 ${W} 290`} className="as-svg" role="img" aria-label={`Side view, not to scale. ${f.title}. ${f.anchor.aboard ? 'The anchor is still on the bow.' : `Rode out: ${f.out} feet.`}`}>
          <defs>
            <linearGradient id="as-water" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#9fcbe6" />
              <stop offset="1" stopColor="#6fa8cf" />
            </linearGradient>
          </defs>
          <rect width={W} height={SEA} fill="#f7fafb" />
          <rect y={SEA} width={W} height={BED - SEA + 10} fill="url(#as-water)" opacity=".6" />
          <path d={`M0 ${BED} Q300 ${BED - 8} ${W} ${BED + 4} V290 H0 Z`} fill="#c9a96b" />
          <path d={`M0 ${BED + 14} Q300 ${BED + 8} ${W} ${BED + 18}`} fill="none" stroke="#b8955a" strokeDasharray="3 6" />
          {/* wind from the right */}
          <g transform="translate(560 26)" className="wind-arrow">
            <line x1="0" y1="0" x2="-54" y2="0" stroke="#0f3a5c" strokeWidth="3" />
            <path d="M-44 -8 L-56 0 L-44 8" fill="none" stroke="#0f3a5c" strokeWidth="3" strokeLinejoin="round" />
            <text x="-28" y="-8" textAnchor="middle" fontSize="13" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed" fontWeight="600">
              Wind
            </text>
          </g>
          {/* the spot you picked */}
          <g opacity={step === 0 && drag === 'none' ? 1 : 0.35}>
            <line x1={SPOT} x2={SPOT} y1={SEA + 6} y2={BED - 8} stroke="#b0157a" strokeDasharray="3 5" />
            <text x={SPOT + 6} y={SEA + 20} fontSize="12" fill="#b0157a" fontFamily="IBM Plex Sans Condensed">
              your spot
            </text>
          </g>
          {/* depth marker */}
          <line x1="584" x2="584" y1={SEA} y2={BED - 2} stroke="#0f3a5c" strokeWidth="1.5" />
          <text x="578" y={(SEA + BED) / 2} textAnchor="end" className="axis-label">
            {DEPTH} ft at high tide
          </text>
          {drag !== 'none' && <motion.path d={`M404 ${BED - 2} L${SPOT} ${BED - 3}`} stroke="#7a5a28" strokeWidth="3" strokeDasharray="2 4" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={t} />}
          <motion.path d={rodePath(f)} fill="none" stroke="#b0157a" strokeWidth="2.5" initial={false} animate={{ d: rodePath(f) }} transition={t} />
          <motion.g initial={false} animate={{ x: f.anchor.aboard ? f.boat + BOW - 6 : f.anchor.x, y: f.anchor.aboard ? SEA - 10 : f.anchor.y, rotate: f.anchor.rot, opacity: f.anchor.aboard ? 0 : 1 }} transition={t}>
            {/* a fluke anchor: ring and shank towards the boat, flukes at the crown */}
            <line x1="-20" y1="0" x2="4" y2="0" stroke="#1c2733" strokeWidth="3" strokeLinecap="round" />
            <circle cx="-22" cy="0" r="3" fill="none" stroke="#1c2733" strokeWidth="2" />
            <path d="M4 0 L-8 7 L-4 0 L-8 -7 Z" fill="#3a4754" stroke="#1c2733" strokeWidth="1.2" strokeLinejoin="round" />
            <line x1="4" y1="-9" x2="4" y2="9" stroke="#1c2733" strokeWidth="2.5" strokeLinecap="round" />
          </motion.g>
          <motion.g initial={false} animate={{ x: f.boat }} transition={t}>
            <g transform={`translate(0 ${SEA}) scale(1.3)`}>
              <path d="M-50 -16 L40 -16 L30 6 L-40 6 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.5" />
              <path d="M-30 -16 L-28 -26 L4 -26 L8 -16" fill="#e8eef2" stroke="#1c2733" strokeWidth="1.2" />
              <line x1="-6" y1="-26" x2="-6" y2="-64" stroke="#1c2733" strokeWidth="2" />
              {f.anchor.aboard && <path d="M34 -18 L42 -14 M34 -18 L40 -22" stroke="#1c2733" strokeWidth="2.5" strokeLinecap="round" />}
              <rect x="-52" y="-12" width="6" height="20" fill="#1c2733" />
              {f.engine === 'astern' && (
                <g className={reduce ? undefined : 'as-wash'} fill="#fff" opacity=".85">
                  <circle cx="-40" cy="12" r="4" />
                  <circle cx="-28" cy="14" r="3" />
                  <circle cx="-16" cy="12" r="3.5" />
                </g>
              )}
              {f.engine === 'ahead' && (
                <g className={reduce ? undefined : 'as-wash'} fill="#fff" opacity=".85">
                  <circle cx="-62" cy="10" r="4" />
                  <circle cx="-74" cy="12" r="3" />
                </g>
              )}
            </g>
          </motion.g>
          {f.out !== undefined && (
            <text x="16" y="276" className="axis-label">
              Rode out: {f.out} ft
            </text>
          )}
          <text x={W - 10} y="282" textAnchor="end" fontSize="11" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
            Not to scale
          </text>
        </svg>
        {f.bearings && <Bearings moving={f.bearings === 'moving'} reduce={!!reduce} />}
      </div>
      <div className="cob-steps">
        <AnimatePresence mode="wait">
          <motion.div key={`${step}-${drag}`} className={`cob-bubble as-bubble ${drag}`} initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="cob-n">{drag === 'none' ? `Step ${step + 1} of ${STEPS.length}` : 'What if it drags?'}</p>
            <p className="cob-cmd">{f.title}</p>
            <p>{f.note}</p>
          </motion.div>
        </AnimatePresence>
        <div className="cob-nav">
          <button className="btn-ghost" disabled={step === 0 && drag === 'none'} onClick={() => (drag !== 'none' ? setDrag('none') : go(step - 1))}>
            Back
          </button>
          {!last || drag === 'fixed' ? (
            <button className="btn" onClick={() => go(last ? 0 : step + 1)}>
              {last ? 'Start over' : 'Next step'}
            </button>
          ) : drag === 'none' ? (
            <button className="btn" onClick={() => setDrag('dragging')}>
              What if it drags?
            </button>
          ) : (
            <button className="btn" onClick={() => setDrag('fixed')}>
              Increase scope
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {f.title}. {f.note}
        </p>
      </div>
    </div>
  )
}

/** A little chart view: the boat and two bearing lines to landmarks ashore. */
function Bearings({ moving, reduce }: { moving: boolean; reduce: boolean }) {
  const boat = moving ? { x: 112, y: 106 } : { x: 80, y: 82 }
  const marks = [
    { x: 40, y: 18, label: 'Spire' },
    { x: 172, y: 42, label: 'Point' },
  ]
  const brg = (m: { x: number; y: number }) => Math.round((((Math.atan2(m.x - boat.x, -(m.y - boat.y)) * 180) / Math.PI + 360) % 360))
  return (
    <svg viewBox="0 0 200 130" className="as-bearings" role="img" aria-label={`Chart view: bearings to the spire ${brg(marks[0])} degrees and the point ${brg(marks[1])} degrees, ${moving ? 'changing: the boat is dragging' : 'steady'}.`}>
      <rect width="200" height="130" rx="10" fill="#eef5fa" />
      <path d="M0 0 H200 V30 Q150 50 120 36 Q80 20 50 34 Q20 46 0 40 Z" fill="#f1e3b8" stroke="#a88f55" />
      <path d="M150 0 H200 V60 Q180 70 168 54 Q150 30 150 0 Z" fill="#f1e3b8" stroke="#a88f55" />
      {marks.map(m => (
        <g key={m.label}>
          <motion.line initial={false} animate={{ x1: boat.x, y1: boat.y }} x2={m.x} y2={m.y} stroke={moving ? '#d2232a' : '#1f8a4c'} strokeWidth="1.5" strokeDasharray="4 3" transition={{ duration: reduce ? 0 : 1.1 }} />
          <circle cx={m.x} cy={m.y} r="3.5" fill="#1c2733" />
          <text x={m.x} y={m.y - 6} textAnchor="middle" fontSize="10" fill="#1c2733" fontFamily="IBM Plex Sans Condensed">
            {m.label} {brg(m)}°
          </text>
        </g>
      ))}
      <motion.g initial={false} animate={{ x: boat.x, y: boat.y }} transition={{ duration: reduce ? 0 : 1.1 }}>
        <path d="M0 -8 C3 -4 3 4 2 7 L-2 7 C-3 4 -3 -4 0 -8 Z" fill="#fff" stroke="#1c2733" transform="rotate(90)" />
      </motion.g>
      <text x="100" y="124" textAnchor="middle" fontSize="11" fontWeight="600" fill={moving ? '#a8161c' : '#176c3b'} fontFamily="IBM Plex Sans Condensed">
        {moving ? 'Bearings changing: dragging' : 'Bearings steady: holding'}
      </text>
    </svg>
  )
}

export default AnchorSequence
