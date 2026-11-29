import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { ratio, scopeRule } from '../../content/terms'
import '../../tackGybe.css'
import '../../anchorSeq.css'
import { useFocusRescue } from '../../lib/useFocusRescue'

/**
 * Setting the anchor, step by step, in side view (the ScopeCalculator's drawing, animated), with a small chart
 * view for the anchor bearings. Follows the lesson's Steps and the handout: consult the chart and tide tables
 * first; if it drags, the first action is to increase scope. The helm and crew calls and the weighing phase
 * follow the Section IX deck (slides 8–14; #265).
 */

const W = 600
const SEA = 92
const BED = 236
const SPOT = 470
const BOW = 50 // bow fitting, ahead of the boat's origin
const DEPTH = 12
const BOWH = 3

type Who = 'helm' | 'crew'
const WHO: Record<Who, string> = { helm: 'Helm', crew: 'Crew' }

interface Frame {
  title: string
  note: string
  /** who says what at this step, in order */
  calls?: { who: Who; text: string }[]
  /** mainsail hoisted with the sheet fully eased (weighing) */
  main?: boolean
  /** how much rode is flaked on the foredeck, 0–4 (weighing) */
  flaked?: number
  boat: number
  anchor: { x: number; y: number; rot: number; aboard?: boolean }
  /** rode: 'none' | straight down | curved with a sag */
  rode: 'none' | 'down' | { sag: number }
  out?: number
  engine?: 'ahead' | 'astern' | 'off' | 'idle'
  bearings?: 'steady' | 'moving'
}

/** overnight at the course figure (SCOPE_RULES); when it drags, let out more: the high-wind figure */
const SCOPE = scopeRule('overnight').course
const RODE = (DEPTH + BOWH) * SCOPE
const MORE = scopeRule('rough').course

const STEPS: Frame[] = [
  {
    title: 'Before you go in',
    note: 'Get a forecast, and check the chart and the tide tables: enough depth at low tide, the rode you need for high tide, good holding, shelter, room to swing, and no cables. That’s how you avoid grounding at anchor. Get the headsail down and bagged to clear the foredeck.',
    boat: 110,
    anchor: { x: 0, y: 0, rot: 0, aboard: true },
    rode: 'none',
    engine: 'ahead',
  },
  {
    title: 'Approach slowly into the wind',
    note: 'With the engine and depth sounder on, head into the wind (or the current, if it’s stronger) and creep up to the spot you picked. The crew goes forward, checks the bitter end is made fast and the rode will run free, and answers.',
    calls: [
      { who: 'helm', text: 'Ready to lower the anchor' },
      { who: 'crew', text: 'Ready' },
    ],
    boat: SPOT - BOW,
    anchor: { x: 0, y: 0, rot: 0, aboard: true },
    rode: 'none',
    engine: 'ahead',
  },
  {
    title: 'Stop, then lower the anchor',
    note: 'Stop head to wind over the spot and tell the crew the depth. The crew lowers the anchor hand over hand until it touches the bottom, then says so. Don’t throw it: it lands in a tangle of its own rode.',
    calls: [
      { who: 'helm', text: 'Lower the anchor' },
      { who: 'crew', text: 'It’s on the bottom' },
    ],
    boat: SPOT - BOW,
    anchor: { x: SPOT, y: BED - 4, rot: 0 },
    rode: 'down',
    out: DEPTH + BOWH,
    engine: 'off',
  },
  {
    title: 'Fall back, paying out rode',
    note: `The helm motors slowly astern (or lets the wind push the boat back) while the crew pays out rode to the scope you want: overnight ${ratio(SCOPE)} (course figure), so (${DEPTH} ft depth at high tide + ${BOWH} ft bow) × ${SCOPE} = ${RODE} ft.`,
    boat: 128,
    anchor: { x: SPOT, y: BED - 4, rot: 0 },
    rode: { sag: 70 },
    out: RODE,
    engine: 'astern',
  },
  {
    title: 'Snub it and let it bite',
    note: 'The crew cleats the rode to a large bow cleat (snubs it) and tells the helm it’s all out. The boat’s weight pulls it tight; the flukes turn down and dig into the bottom.',
    boat: 112,
    anchor: { x: SPOT, y: BED + 2, rot: 18 },
    rode: { sag: 34 },
    out: RODE,
    engine: 'off',
  },
  {
    title: 'Set it under power',
    note: 'With the rode taut, half throttle astern for about 30 seconds, watching abeam to see the boat stop; the tiller often jerks as it bites. The crew feels the rode lift out of the water and go taut. Still bumping along the bottom after 30 seconds? Re-anchor.',
    boat: 100,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 14 },
    out: RODE,
    engine: 'astern',
  },
  {
    title: 'Take bearings',
    note: 'Engine off, main down and furled. Take bearings on two fixed objects ashore, or note a transit, and recheck them: if they stay the same, you aren’t dragging. Staying the night? Show the all-round white anchor light.',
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

/** Weighing anchor (Section IX slides 13–14), starting from the boat lying to her anchor. */
const WEIGH: Frame[] = [
  {
    title: 'Get ready to weigh',
    note: 'Hoist the main if you want it, but keep the mainsheet fully eased until the anchor is up, or she’ll sail over her anchor. Start the engine. The crew takes the half hitch and figure-eight off the cleat but keeps a full turn on it.',
    calls: [
      { who: 'helm', text: 'Ready to weigh anchor' },
      { who: 'crew', text: 'Ready' },
    ],
    main: true,
    boat: 112,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 30 },
    out: RODE,
    engine: 'idle',
  },
  {
    title: 'Raise the anchor',
    note: 'The crew hauls the rode in hand over hand, flaking it neatly on the foredeck so it’s ready to run next time. The boat creeps up towards the anchor.',
    calls: [{ who: 'helm', text: 'Raise the anchor' }],
    main: true,
    flaked: 2,
    boat: 250,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 22 },
    out: Math.round(RODE * 0.6),
    engine: 'idle',
  },
  {
    title: 'Windy? Motor up gently',
    note: 'If the wind is strong or the crew needs a hand, the helm motors gently towards the anchor, steered by the crew pointing to where the rode leads, to take the strain off it. The crew keeps hauling in.',
    main: true,
    flaked: 3,
    boat: 360,
    anchor: { x: SPOT, y: BED + 5, rot: 26 },
    rode: { sag: 12 },
    out: Math.round(RODE * 0.35),
    engine: 'ahead',
  },
  {
    title: 'Straight up and down: stop',
    note: 'Once the rode runs vertically down to the anchor, stop the boat. The anchor now breaks out of the bottom as the crew hauls.',
    main: true,
    flaked: 4,
    boat: SPOT - BOW,
    anchor: { x: SPOT, y: BED + 2, rot: 10 },
    rode: 'down',
    out: DEPTH + BOWH,
    engine: 'idle',
  },
  {
    title: 'It’s off the bottom',
    note: 'The moment it breaks free, the crew tells the helm: the boat is now drifting, and the helm steers clear of other boats and shallow water.',
    calls: [{ who: 'crew', text: 'Anchor’s off the bottom!' }],
    main: true,
    flaked: 4,
    boat: SPOT - BOW,
    anchor: { x: SPOT, y: SEA + 70, rot: 0 },
    rode: 'down',
    out: 8,
    engine: 'idle',
  },
  {
    title: 'Wash it, stow it, away',
    note: 'Finish raising it. Wash off any mud or clay before you stow it, then secure the anchor on the bow. Trim the main and get underway.',
    main: true,
    flaked: 4,
    boat: 380,
    anchor: { x: 0, y: 0, rot: 0, aboard: true },
    rode: 'none',
    engine: 'ahead',
  },
]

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
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root, '.cob-nav .btn')
  const [drag, setDrag] = useState<'none' | 'dragging' | 'fixed'>('none')
  /** the weighing step, or null while setting */
  const [weigh, setWeigh] = useState<number | null>(null)
  const f = weigh !== null ? WEIGH[weigh] : drag === 'dragging' ? DRAG : drag === 'fixed' ? FIXED : STEPS[step]
  const t = { duration: reduce ? 0 : 1.1, ease: 'easeInOut' as const }
  const last = step === STEPS.length - 1
  const go = (n: number) => {
    setDrag('none')
    setWeigh(null)
    setStep(n)
  }
  const back = () => {
    if (weigh !== null) setWeigh(weigh === 0 ? null : weigh - 1)
    else if (drag !== 'none') setDrag('none')
    else go(step - 1)
  }
  const mode = weigh !== null ? 'weigh' : drag
  const counter = weigh !== null ? `Weighing anchor: step ${weigh + 1} of ${WEIGH.length}` : drag === 'none' ? `Setting: step ${step + 1} of ${STEPS.length}` : 'What if it drags?'
  const said = (f.calls ?? []).map(c => `${WHO[c.who]}: “${c.text}”`).join(' ')
  return (
    <div ref={root} className="widget anchorseq">
      <div className="as-stage">
        <svg viewBox={`0 0 ${W} 290`} className="as-svg" role="img" aria-label={`Side view, not to scale. ${f.title}. ${f.anchor.aboard ? (weigh !== null ? 'The anchor is stowed on the bow.' : 'The anchor is still on the bow.') : `Rode out: ${f.out} feet.`}${f.main ? ' Mainsail up, sheet eased.' : ''}`}>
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
          <g opacity={step === 0 && mode === 'none' ? 1 : 0.35}>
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
          {mode !== 'none' && mode !== 'weigh' && <motion.path d={`M404 ${BED - 2} L${SPOT} ${BED - 3}`} stroke="#7a5a28" strokeWidth="3" strokeDasharray="2 4" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={t} />}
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
              {/* boom */}
              <line x1="-6" y1="-30" x2="-46" y2="-30" stroke="#1c2733" strokeWidth="2" strokeLinecap="round" />
              <AnimatePresence>
                {f.main && (
                  <motion.path key="main" className={reduce ? undefined : 'as-luff'} d="M-7 -62 C-14 -52 -26 -40 -44 -32 L-7 -32 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.2" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.6 }} />
                )}
              </AnimatePresence>
              {/* rode flaked on the foredeck as it comes in */}
              {Array.from({ length: f.flaked ?? 0 }, (_, i) => (
                <motion.ellipse key={i} cx={24 - i * 1.5} cy={-18 - i * 2.2} rx={9 - i} ry="2.2" fill="none" stroke="#b0157a" strokeWidth="1.4" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.5 + i * 0.25 }} />
              ))}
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
          <text x={W - 10} y="282" textAnchor="end" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
            Not to scale
          </text>
        </svg>
        {f.bearings && <Bearings moving={f.bearings === 'moving'} reduce={!!reduce} />}
      </div>
      <div className="cob-steps">
        <AnimatePresence mode="wait">
          <motion.div key={`${step}-${drag}-${weigh}`} className={`cob-bubble as-bubble ${mode}`} initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="cob-n">{counter}</p>
            <p className="cob-cmd">{f.title}</p>
            {f.calls && (
              <div className="tg-calls as-calls">
                {f.calls.map((c, i) => (
                  <motion.p key={i} className={`tg-call as-${c.who}`} initial={reduce ? false : { opacity: 0, y: 8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: reduce ? 0 : 0.15 + i * 0.5, type: 'spring', stiffness: 260, damping: 20 }}>
                    <span className="tg-who">{WHO[c.who]}</span> “{c.text}”
                  </motion.p>
                ))}
              </div>
            )}
            <p>{f.note}</p>
          </motion.div>
        </AnimatePresence>
        <div className="cob-nav">
          <button className="btn-ghost" disabled={step === 0 && mode === 'none'} onClick={back}>
            Back
          </button>
          {weigh !== null ? (
            weigh < WEIGH.length - 1 ? (
              <button className="btn" onClick={() => setWeigh(weigh + 1)}>
                Next step
              </button>
            ) : (
              <button className="btn" onClick={() => go(0)}>
                Start over
              </button>
            )
          ) : !last ? (
            <button className="btn" onClick={() => go(step + 1)}>
              Next step
            </button>
          ) : drag === 'dragging' ? (
            <button className="btn" onClick={() => setDrag('fixed')}>
              Increase scope
            </button>
          ) : (
            <>
              {drag === 'none' && (
                <button className="btn-ghost" onClick={() => setDrag('dragging')}>
                  What if it drags?
                </button>
              )}
              <button
                className="btn"
                onClick={() => {
                  setDrag('none')
                  setWeigh(0)
                }}
              >
                Weigh anchor
              </button>
            </>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {f.title}. {said} {f.note}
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
