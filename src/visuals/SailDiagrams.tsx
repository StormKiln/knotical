import { useRef, type MouseEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { nearestPart } from '../content/parts'
import { HEADSAILS, type HeadsailId, type MainSet } from '../content/sails'
import { CLEW_OUT, FOIL, HEAD_INSET, HEAD_T, MAIN, leechAt, REEF, SAIL_DIAGRAMS, SHEET, SWIVEL_T, MAST_X as M, pointOnFoil, reefRows, sailPlan, type Pt, type Rig, type SailDiagramId } from './sailGeometry'

const INK = '#1c2733'
const SAIL_FILL: Record<HeadsailId, string> = { g1: '#f6f9fb', g2: '#eef3f6', j3: '#dfe8ee', s4: '#c3d1db' }

const pt = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

/** What a drawing can be asked to show; each diagram reads only its own fields. */
export interface DiagramState {
  /** sail plan: which rig, and which headsails (all nested, as in the course's picture, by default) */
  rig?: Rig
  sails?: readonly HeadsailId[]
  /** sail plan: the mainsail full (default), with one jiffy reef in, or down and stowed on the boom (#216) */
  main?: MainSet
  /** roller furler: 0 all out, 1 rolled away */
  furl?: number
  /** jiffy reef: how far the luff and leech reef cringles are down (0 to 1), whether the reef points are tied, and tied too tight */
  luff?: number
  leech?: number
  tied?: boolean
  tight?: boolean
  /** the halyard is eased (drawn slack) */
  slack?: boolean
  /** animate changes (off for reduced motion and in quiz pictures) */
  animate?: boolean
}

/* ---------- 1. headsails on the foretriangle ---------- */

/** The sail plan's mainsail: a quadratic leech from the head to the clew at the boom. */
const MAIN_HEAD = { x: M - 4, y: 50 }
const MAIN_CTRL = { x: M - 74, y: 210 }
const MAIN_CLEW = { x: 122, y: 390 }
/** How far one reef brings the head down the mast: about a fifth of the sail's area. */
export const PLAN_REEF_DEPTH = 56
const qAt = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y })

/**
 * The mainsail's head, leech control point and clew, full or with one reef: the part above the reef row (cut from
 * the full leech by de Casteljau) slides down the mast until the reef row sits on the boom.
 */
export function mainShape(main: MainSet = 'full'): { head: Pt; ctrl: Pt; clew: Pt } {
  if (main !== 'reefed') return { head: MAIN_HEAD, ctrl: MAIN_CTRL, clew: MAIN_CLEW }
  const target = MAIN_CLEW.y - PLAN_REEF_DEPTH
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (qAt(MAIN_HEAD, MAIN_CTRL, MAIN_CLEW, mid).y < target) lo = mid
    else hi = mid
  }
  const t = (lo + hi) / 2
  const end = qAt(MAIN_HEAD, MAIN_CTRL, MAIN_CLEW, t)
  const ctrl = { x: MAIN_HEAD.x + (MAIN_CTRL.x - MAIN_HEAD.x) * t, y: MAIN_HEAD.y + (MAIN_CTRL.y - MAIN_HEAD.y) * t }
  const d = PLAN_REEF_DEPTH
  return { head: { x: MAIN_HEAD.x, y: MAIN_HEAD.y + d }, ctrl: { x: ctrl.x, y: ctrl.y + d }, clew: { x: end.x, y: end.y + d } }
}

function SailPlanArt({ rig = 'fractional', sails = ['g1', 'j3', 's4'], main = 'full', active, animate }: DiagramState & { active?: string | null }) {
  const g = sailPlan(rig)
  const ms = mainShape(main)
  const on = (id: string) => (active === id ? ' sd-on' : '')
  const idOf: Record<HeadsailId, string> = { g1: 'genoa', g2: 'genoa', j3: 'jib', s4: 'stormjib' }
  const t = animate ? { duration: 0.5, ease: 'easeInOut' as const } : { duration: 0 }
  const outer = HEADSAILS.find(h => sails.includes(h.id))
  const hankTop = outer ? g.sails[outer.id].head : g.hounds
  const hanks = Array.from({ length: 9 }, (_, i) => i / 8).map(f => ({ x: g.bow.x - 8 + (hankTop.x - g.bow.x + 8) * f, y: 428 + (hankTop.y - 428) * f }))
  return (
    <>
      <rect x="40" y="478" width="580" height="122" fill="url(#sd-sea)" opacity=".7" />
      {/* backstay from the masthead, forestay to the hounds */}
      <line x1={M} y1="42" x2="94" y2="430" stroke={INK} strokeWidth="1.4" />
      {/* foretriangle, outlined in yellow like the course's picture */}
      <motion.path className={`sd-area${on('foretriangle')}`} initial={false} animate={{ d: `M${pt(g.hounds)} L${pt(g.bow)} L${pt(g.mastBase)} Z` }} transition={t} fill="#f2c230" fillOpacity=".16" stroke="#d9a400" strokeWidth="2.4" strokeDasharray="7 5" />
      {/* mainsail and boom: full, reefed (the head comes down the mast, the reefed-in sail bundled on the boom) or stowed */}
      <motion.path
        className={`sd-sail${on('mainsail')}`}
        initial={false}
        animate={{ d: `M${pt(ms.head)} Q${pt(ms.ctrl)} ${pt(ms.clew)} L${M - 4} 390 Z`, opacity: main === 'none' ? 0 : 1 }}
        transition={t}
        fill="url(#sd-sailfill)"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {[0.28, 0.52, 0.74].map(f => {
        const b = qAt(ms.head, ms.ctrl, ms.clew, f)
        return <motion.line key={f} initial={false} animate={{ x1: b.x, y1: b.y, x2: b.x + 30, y2: b.y, opacity: main === 'none' ? 0 : 1 }} transition={t} stroke="#8b98a5" strokeWidth="2.6" strokeLinecap="round" />
      })}
      <motion.g initial={false} animate={{ opacity: main === 'full' ? 0 : 1 }} transition={t} aria-hidden="true">
        <path d={`M${M - 6} 386 C${M - 60} ${main === 'none' ? 368 : 378} 170 ${main === 'none' ? 370 : 380} 120 388 C116 396 130 400 150 399 L${M - 6} 397 Z`} fill="#e6edf2" stroke={INK} strokeWidth="1.3" />
        {[0.2, 0.42, 0.64, 0.86].map(f => {
          const x = M - 6 - (M - 6 - 124) * f
          return <path key={f} d={`M${x} ${main === 'none' ? 376 : 383} c-5 6 -5 14 0 18`} fill="none" stroke={main === 'none' ? '#0f3a5c' : INK} strokeWidth="1.5" />
        })}
      </motion.g>
      <line x1={M} y1="392" x2="112" y2="397" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {/* hull */}
      <path d="M84 428 L548 436 C540 468 520 490 494 497 L152 497 C114 489 92 464 84 428 Z" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <path d="M90 444 L540 450" stroke="#0f3a5c" strokeWidth="3" opacity=".5" />
      <path d={`M${M - 120} 433 L${M - 98} 413 L${M + 30} 413 L${M + 50} 434`} fill="#f2f5f7" stroke={INK} strokeWidth="1.5" />
      <path d={`M${M - 30} 497 L${M - 46} 584 L${M + 10} 584 L${M + 20} 497`} fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d="M134 494 L126 554 L152 554 L158 494" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d="M92 428 L104 412 M128 429 L128 412 M92 412 L150 412" stroke={INK} strokeWidth="1.2" fill="none" />
      {/* headsails, biggest first so the smaller ones lie on top */}
      {HEADSAILS.filter(h => sails.includes(h.id)).map(h => {
        const s = g.sails[h.id]
        const footMid = { x: (s.tack.x + s.clew.x) / 2, y: Math.max(s.tack.y, s.clew.y) + 10 }
        return (
          <motion.path
            key={h.id}
            className={`sd-sail${on(idOf[h.id])}`}
            initial={animate ? { opacity: 0 } : false}
            animate={{ opacity: 1, d: `M${pt(s.tack)} L${pt(s.head)} L${pt(s.clew)} Q${pt(footMid)} ${pt(s.tack)} Z` }}
            exit={{ opacity: 0 }}
            transition={t}
            fill={SAIL_FILL[h.id]}
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )
      })}
      {/* the foretriangle's outline again, over the sails, so each sail can be compared with it */}
      <motion.path initial={false} animate={{ d: `M${pt(g.hounds)} L${pt(g.bow)} L${pt(g.mastBase)} Z` }} transition={t} fill="none" stroke="#d9a400" strokeWidth="2" strokeDasharray="7 5" opacity=".9" />
      {/* forestay, mast, hanks */}
      <motion.line initial={false} animate={{ x2: g.hounds.x, y2: g.hounds.y }} transition={t} x1={g.bow.x} y1={g.bow.y} stroke={INK} strokeWidth="1.8" />
      <rect x={M - 4} y="40" width="8" height="396" rx="2" fill="#6b7885" stroke={INK} strokeWidth="1" />
      {hanks.map((h, i) => (
        <circle key={i} cx={h.x} cy={h.y} r="3.4" fill="#fff" stroke={INK} strokeWidth="1.6" />
      ))}
    </>
  )
}

/* ---------- 2. roller furler ---------- */

function FurlerArt({ furl = 0, animate }: DiagramState) {
  const head = pointOnFoil(HEAD_T + 0.03)
  const tack = pointOnFoil(0.94)
  const f = Math.max(0, Math.min(1, furl))
  // furling pulls the clew in towards the foil, and the rolled sail thickens it
  const wrapTo = pointOnFoil(0.74)
  const clew = { x: CLEW_OUT.x + (wrapTo.x - CLEW_OUT.x) * f, y: CLEW_OUT.y + (wrapTo.y - CLEW_OUT.y) * f }
  // the leech bows out (roach), less as the sail rolls in
  const chord = { x: clew.x - head.x, y: clew.y - head.y }
  const len = Math.hypot(chord.x, chord.y) || 1
  const bow = 46 * (1 - f)
  const leechCtl = { x: (head.x + clew.x) / 2 - (chord.y / len) * bow, y: (head.y + clew.y) / 2 + (chord.x / len) * bow }
  const footCtl = { x: (tack.x + clew.x) / 2, y: Math.max(tack.y, clew.y) + 26 * (1 - f) }
  const roll = 3 + 8 * f
  const swivel = pointOnFoil(SWIVEL_T)
  const shackle = pointOnFoil(HEAD_T - 0.03)
  const t = animate ? { type: 'spring' as const, stiffness: 90, damping: 18 } : { duration: 0 }
  const ang = (Math.atan2(FOIL.bottom.y - FOIL.top.y, FOIL.bottom.x - FOIL.top.x) * 180) / Math.PI - 90
  return (
    <>
      {/* deck and bow */}
      <path d="M0 612 L0 594 L360 552 L470 540 L478 556 L380 572 L0 612 Z" fill="#f2f5f7" stroke={INK} strokeWidth="1.6" />
      <path d="M470 540 Q500 470 520 440" fill="none" stroke="#8b98a5" strokeWidth="3" />
      {/* forestay wire above the foil, and the halyard down from the mast */}
      <line x1="226" y1="20" x2={FOIL.top.x} y2={FOIL.top.y} stroke={INK} strokeWidth="1.6" />
      <path d={`M120 16 Q 190 60 ${pt(swivel)}`} fill="none" stroke="#b0157a" strokeWidth="2.4" />
      {/* the sail */}
      <motion.path
        initial={false}
        animate={{ d: `M${pt(head)} L${pt(tack)} Q${pt(footCtl)} ${pt(clew)} Q${pt(leechCtl)} ${pt(head)} Z`, opacity: f > 0.97 ? 0 : 1 }}
        transition={t}
        fill="url(#sd-sailfill)"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* boltrope along the luff */}
      <line x1={head.x} y1={head.y} x2={tack.x} y2={tack.y} stroke="#8b6b3d" strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round" />
      {/* foil, fattening as the sail rolls onto it */}
      <line x1={FOIL.top.x} y1={FOIL.top.y} x2={FOIL.bottom.x} y2={FOIL.bottom.y} stroke="#9aa7b3" strokeWidth="9" strokeLinecap="round" />
      <motion.line initial={false} animate={{ strokeWidth: roll * 2 }} transition={t} x1={head.x} y1={head.y} x2={tack.x} y2={tack.y} stroke="#dfe8ee" strokeLinecap="round" opacity={f > 0.02 ? 1 : 0} />
      <motion.line initial={false} animate={{ strokeWidth: roll * 2 }} transition={t} x1={head.x} y1={head.y} x2={tack.x} y2={tack.y} stroke="#8b98a5" strokeLinecap="butt" strokeDasharray="1.5 6" opacity={f > 0.02 ? 0.6 : 0} />
      {/* swivel and head shackle */}
      <g transform={`translate(${pt(swivel)}) rotate(${ang})`}>
        <rect x="-11" y="-16" width="22" height="32" rx="4" fill="#c9d3db" stroke={INK} strokeWidth="1.6" />
        <line x1="-11" y1="-5" x2="11" y2="-5" stroke={INK} />
        <line x1="-11" y1="5" x2="11" y2="5" stroke={INK} />
      </g>
      <line x1={swivel.x} y1={swivel.y} x2={shackle.x} y2={shackle.y} stroke={INK} strokeWidth="1.6" />
      <g transform={`translate(${pt(shackle)}) rotate(${ang})`}>
        <path d="M-6 -2 L-6 8 A6 6 0 0 0 6 8 L6 -2" fill="none" stroke={INK} strokeWidth="2.4" />
        <line x1="-9" y1="-2" x2="9" y2="-2" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* drum, the tack shackle on top of it, and the furling line led aft */}
      <path d={`M${pt(tack)} L${FOIL.bottom.x + 4} ${FOIL.bottom.y + 6}`} stroke={INK} strokeWidth="2.4" />
      <circle cx={tack.x} cy={tack.y} r="5" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <g transform={`translate(${FOIL.bottom.x + 12} ${FOIL.bottom.y + 22})`}>
        <path d="M-32 -8 L-32 20 A32 9 0 0 0 32 20 L32 -8" fill="#dfe8ee" stroke={INK} strokeWidth="1.6" />
        <ellipse cx="0" cy="-8" rx="32" ry="9" fill="#eef3f6" stroke={INK} strokeWidth="1.6" />
        <motion.g initial={false} animate={{ x: animate ? -8 * f : 0 }} transition={t}>
          {[0, 7, 14].map(y => (
            <path key={y} d={`M-31 ${y - 2} Q0 ${y + 8} 31 ${y - 2}`} fill="none" stroke="#b0157a" strokeWidth="2" opacity=".9" />
          ))}
        </motion.g>
        <line x1="0" y1="29" x2="0" y2="42" stroke={INK} strokeWidth="3" />
      </g>
      <path d={`M${FOIL.bottom.x - 18} ${FOIL.bottom.y + 34} L130 592 L40 606`} fill="none" stroke="#b0157a" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(130 590)">
        <rect x="-9" y="-9" width="18" height="18" rx="5" fill="#fff" stroke={INK} strokeWidth="1.5" />
        <circle r="3" fill={INK} />
      </g>
      {/* a slice through the foil: the boltrope in its groove */}
      <path d="M318 300 L428 252" stroke="#8b98a5" strokeWidth="1.2" strokeDasharray="4 4" />
      <circle cx="500" cy="250" r="74" fill="#fff" stroke="#8b98a5" strokeWidth="1.4" />
      <g transform="translate(470 250)">
        <path d="M0 -36 C24 -36 36 -18 34 -9 L18 -9 A13 13 0 1 0 18 9 L34 9 C36 18 24 36 0 36 C-22 36 -36 20 -36 0 C-36 -20 -22 -36 0 -36 Z" fill="#c9d3db" stroke={INK} strokeWidth="1.6" />
        <circle cx="-4" cy="0" r="9" fill="#9aa7b3" stroke={INK} strokeWidth="1.2" />
        <circle cx="27" cy="0" r="9.5" fill="#d8b98a" stroke={INK} strokeWidth="1.6" />
        <path d="M34 -2 L96 -10 M34 2 L96 6" stroke={INK} strokeWidth="1.4" />
      </g>
    </>
  )
}

/* ---------- 3. jib sheet lead ---------- */

function SheetLeadArt() {
  const { clew, fairlead, winch, cleat, deckY } = SHEET
  return (
    <>
      <rect x="0" y={deckY} width="680" height="64" fill="#f2f5f7" />
      <line x1="0" y1={deckY} x2="680" y2={deckY} stroke={INK} strokeWidth="1.6" />
      {/* the jib's clew corner, with the sail's curve dotted beyond it */}
      <path d={`M96 0 L${pt(clew)} Q90 252 0 258 L0 0 Z`} fill="url(#sd-sailfill)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M0 120 Q60 150 100 200 M0 60 Q46 70 84 110" fill="none" stroke="#8b98a5" strokeDasharray="3 5" />
      <circle cx={clew.x - 4} cy={clew.y - 6} r="6" fill="none" stroke={INK} strokeWidth="2" />
      {/* shackle on the clew */}
      <g transform={`translate(${clew.x + 6} ${clew.y + 10}) rotate(-28)`}>
        <path d="M-7 -6 L-7 6 A7 7 0 0 0 7 6 L7 -6" fill="none" stroke={INK} strokeWidth="3" />
        <line x1="-11" y1="-6" x2="11" y2="-6" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* track and fairlead car with its block */}
      <rect x="282" y={deckY - 5} width="190" height="7" rx="2" fill="#9aa7b3" stroke={INK} strokeWidth="1.2" />
      {Array.from({ length: 10 }, (_, i) => (
        <circle key={i} cx={290 + i * 19.5} cy={deckY - 1.5} r="1.6" fill={INK} />
      ))}
      <rect x={fairlead.x - 18} y={deckY - 14} width="36" height="10" rx="3" fill="#c9d3db" stroke={INK} strokeWidth="1.4" />
      <path d={`M${fairlead.x - 6} ${deckY - 14} L${fairlead.x - 10} ${fairlead.y + 6} M${fairlead.x + 6} ${deckY - 14} L${fairlead.x + 10} ${fairlead.y + 6}`} stroke={INK} strokeWidth="2" />
      <ellipse cx={fairlead.x} cy={fairlead.y} rx="15" ry="18" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <circle cx={fairlead.x} cy={fairlead.y} r="3" fill={INK} />
      {/* winch */}
      <path d={`M${winch.x - 40} ${deckY} L${winch.x - 34} ${deckY - 14} L${winch.x + 34} ${deckY - 14} L${winch.x + 40} ${deckY} Z`} fill="#c9d3db" stroke={INK} strokeWidth="1.5" />
      <path d={`M${winch.x - 28} ${deckY - 14} L${winch.x - 24} ${winch.y - 16} L${winch.x + 24} ${winch.y - 16} L${winch.x + 28} ${deckY - 14} Z`} fill="#dfe8ee" stroke={INK} strokeWidth="1.5" />
      <ellipse cx={winch.x} cy={winch.y - 16} rx="24" ry="6" fill="#eef3f6" stroke={INK} strokeWidth="1.5" />
      <circle cx={winch.x} cy={winch.y - 16} r="4" fill={INK} />
      {/* the sheet: clew, through the block, three turns clockwise round the winch, made fast on the cleat */}
      <path d={`M${clew.x + 10} ${clew.y + 18} L${fairlead.x - 14} ${fairlead.y + 6} Q${fairlead.x} ${fairlead.y + 22} ${fairlead.x + 16} ${fairlead.y + 4} L${winch.x - 26} ${deckY - 18}`} fill="none" stroke="#b0157a" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      {[0, 1, 2].map(i => (
        <path key={i} d={`M${winch.x - 26} ${deckY - 18 - i * 12} L${winch.x + 26} ${deckY - 26 - i * 12}`} stroke="#b0157a" strokeWidth="3.2" strokeLinecap="round" />
      ))}
      <path d={`M${winch.x + 24} ${winch.y - 12} Q${winch.x + 64} ${winch.y - 20} ${cleat.x - 14} ${cleat.y - 6} L${cleat.x + 14} ${cleat.y - 2} L${cleat.x - 12} ${cleat.y + 2} L${cleat.x + 18} ${cleat.y - 6} Q${cleat.x + 34} ${cleat.y - 4} ${cleat.x + 40} ${cleat.y + 10}`} fill="none" stroke="#b0157a" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      {/* cleat */}
      <path d={`M${cleat.x - 26} ${cleat.y - 4} Q${cleat.x} ${cleat.y - 12} ${cleat.x + 26} ${cleat.y - 4} Q${cleat.x + 30} ${cleat.y} ${cleat.x + 22} ${cleat.y + 2} L${cleat.x - 22} ${cleat.y + 2} Q${cleat.x - 30} ${cleat.y} ${cleat.x - 26} ${cleat.y - 4} Z M${cleat.x - 12} ${cleat.y + 2} L${cleat.x - 9} ${deckY} M${cleat.x + 12} ${cleat.y + 2} L${cleat.x + 9} ${deckY}`} fill="#c9d3db" stroke={INK} strokeWidth="1.6" />
      <text x="660" y="388" textAnchor="end" className="sd-note">
        aft →
      </text>
    </>
  )
}

/* ---------- 4. jiffy reef ---------- */

function ReefArt({ luff = 1, leech = 1, tied = true, tight = false, slack = false, animate }: DiagramState) {
  const { mastX, boomY, boomEnd, leechX } = REEF
  const r = reefRows(luff, leech)
  const bunt = Math.min(luff, leech)
  const t = animate ? { duration: 0.7, ease: 'easeInOut' as const } : { duration: 0 }
  const L1 = { x: mastX + 20, y: r.luff1 }
  const R1 = { x: leechX(r.leech1), y: r.leech1 }
  const clew = { x: leechX(boomY - 4), y: boomY - 4 }
  const pointsX = [196, 276, 356, 436, 506]
  const along = (x: number, a: Pt, b: Pt) => a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y)
  return (
    <>
      <defs>
        <linearGradient id="sd-fadeup" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".16" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#eef3f6" />
        </linearGradient>
      </defs>
      {/* the part of the sail below the reef row: it folds away as the cringles come down */}
      <motion.path initial={false} animate={{ d: `M${pt(L1)} L${pt(R1)} L${pt(clew)} L${mastX + 4} ${boomY - 4} Z`, opacity: 1 - bunt }} transition={t} fill="#f3f6f8" stroke={INK} strokeWidth="1.3" />
      {/* the sail above the reef row, fading out at the top (it carries on up the mast) */}
      <motion.path initial={false} animate={{ d: `M${mastX + 2} 0 L${leechX(0)} 0 L${pt(R1)} Q${(L1.x + R1.x) / 2} ${(L1.y + R1.y) / 2 + 8} ${pt(L1)} L${mastX + 2} ${L1.y - 14} Z` }} transition={t} fill="url(#sd-fadeup)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      {/* a slack halyard shows as a wrinkled luff */}
      <motion.path initial={false} animate={{ opacity: slack ? 1 : 0 }} transition={t} d={`M${mastX + 8} 60 q24 30 0 60 q24 30 0 60 q24 30 0 60`} fill="none" stroke="#8b98a5" strokeWidth="1.4" />
      {/* second reef row, waiting */}
      <motion.path initial={false} animate={{ d: `M${mastX + 6} ${r.luff2} Q330 ${(r.luff2 + r.leech2) / 2 + 12} ${leechX(r.leech2)} ${r.leech2}` }} transition={t} fill="none" stroke="#8b98a5" strokeWidth="1.4" strokeDasharray="6 5" />
      <motion.circle initial={false} animate={{ cy: r.luff2 }} transition={t} cx={mastX + 9} r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <motion.circle initial={false} animate={{ cx: leechX(r.leech2) - 7, cy: r.leech2 }} transition={t} r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      {pointsX.map(x => (
        <motion.g key={x} initial={false} animate={{ y: along(x, { x: mastX, y: r.luff2 }, { x: leechX(r.leech2), y: r.leech2 }) + 6 }} transition={t}>
          <circle cx={x} cy={0} r="2.6" fill={INK} />
          <path d={`M${x} 0 q-4 12 2 24`} fill="none" stroke={INK} strokeWidth="1.4" />
        </motion.g>
      ))}
      {/* first reef row: reef points hang loose until tied */}
      {!tied &&
        pointsX.map(x => (
          <motion.g key={x} initial={false} animate={{ y: along(x, L1, R1) + 4 }} transition={t}>
            <circle cx={x} cy={0} r="2.6" fill={INK} />
            <path d={`M${x} 0 q-5 14 2 28`} fill="none" stroke={INK} strokeWidth="1.4" />
          </motion.g>
        ))}
      {/* mast and boom */}
      <rect x={mastX - 16} y="0" width="16" height="500" fill="#6b7885" stroke={INK} strokeWidth="1.2" />
      <rect x={mastX} y={boomY} width={boomEnd - mastX} height="14" rx="3" fill="#8b98a5" stroke={INK} strokeWidth="1.4" />
      {/* the gathered sail (the bunt) rolled along the boom */}
      <motion.path initial={false} animate={{ opacity: bunt }} transition={t} d={`M${mastX + 20} ${boomY - 6} C200 ${boomY - 18} 440 ${boomY - 18} ${clew.x - 4} ${boomY - 6} C${clew.x + 8} ${boomY + 26} 420 ${boomY + 36} 300 ${boomY + 32} C200 ${boomY + 30} ${mastX + 20} ${boomY + 26} ${mastX + 20} ${boomY - 6} Z`} fill="#e6edf2" stroke={INK} strokeWidth="1.3" />
      <motion.g initial={false} animate={{ opacity: tied ? 1 : 0 }} transition={t}>
        {pointsX.map(x =>
          tight ? (
            <g key={x}>
              <path d={`M${x} ${boomY - 8} L${x - 3} ${boomY + 30} L${x + 3} ${boomY + 30} Z`} fill="#d2232a" opacity=".85" />
              <path d={`M${x - 12} ${boomY - 16} L${x} ${boomY - 6} L${x + 12} ${boomY - 16}`} fill="none" stroke="#d2232a" strokeWidth="1.8" />
            </g>
          ) : (
            <g key={x}>
              <path d={`M${x} ${boomY - 8} c-16 10 -16 34 -2 40 c14 -4 16 -30 2 -40`} fill="none" stroke={INK} strokeWidth="1.6" />
              <path d={`M${x - 2} ${boomY + 32} l-6 9 M${x - 2} ${boomY + 32} l6 9`} stroke={INK} strokeWidth="1.4" />
            </g>
          ),
        )}
      </motion.g>
      {/* first-reef cringles */}
      <motion.circle initial={false} animate={{ cy: L1.y }} transition={t} cx={L1.x} r="6.5" fill="#fff" stroke={INK} strokeWidth="2.2" />
      <motion.circle initial={false} animate={{ cx: R1.x, cy: R1.y }} transition={t} r="6.5" fill="#fff" stroke={INK} strokeWidth="2.2" />
      {/* reef hook at the gooseneck, holding the luff cringle once it is down */}
      <path d={`M${mastX + 4} ${boomY} L${mastX + 14} ${boomY - 14}`} stroke={INK} strokeWidth="2.6" opacity={luff > 0.95 ? 1 : 0.35} />
      {/* reefing line: boom end, up through the leech cringle, down and forward along the boom */}
      <motion.path initial={false} animate={{ d: `M${boomEnd - 34} ${boomY} L${pt(R1)} L${R1.x + 14} ${boomY + 8} L${R1.x + 14} ${boomY + 22} L${mastX + 30} ${boomY + 22}` }} transition={t} fill="none" stroke="#b0157a" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x={mastX - 6} y={boomY - 2} width="16" height="18" rx="3" fill="#c9d3db" stroke={INK} strokeWidth="1.6" />
      <circle cx={mastX + 2} cy={boomY + 7} r="3" fill={INK} />
    </>
  )
}

/* ---------- 5. parts of sails ---------- */

function SailPartsArt() {
  const { mastX, head, tack, clew, roach, reefY, deckY } = MAIN
  const ink = { stroke: INK, strokeWidth: 1.6 }
  const reefL = { x: mastX + 8, y: reefY }
  const reefR = leechAt(reefY)
  return (
    <>
      <defs>
        <linearGradient id="sd-kite" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fbeaf3" />
          <stop offset="1" stopColor="#f3d3e5" />
        </linearGradient>
        <clipPath id="sd-kite-clip">
          <path d="M338 46 C560 40 690 230 626 428 Q500 470 386 432 C404 300 372 150 338 46 Z" />
        </clipPath>
      </defs>
      {/* deck and a hint of the hull */}
      <path d={`M40 ${deckY} L664 ${deckY - 8} Q650 560 600 568 L90 570 Q52 560 40 ${deckY} Z`} fill="#fff" {...ink} />
      {/* spinnaker, flown ahead on its pole, with its sheet and guy */}
      <line x1={mastX} y1="36" x2="338" y2="46" {...ink} strokeWidth={1.2} />
      <line x1={mastX + 4} y1="404" x2="626" y2="426" stroke="#6b7885" strokeWidth="5" strokeLinecap="round" />
      <path d="M338 46 C560 40 690 230 626 428 Q500 470 386 432 C404 300 372 150 338 46 Z" fill="url(#sd-kite)" {...ink} />
      <g clipPath="url(#sd-kite-clip)" stroke="#c98fb0" strokeWidth="1.2" fill="none">
        {[110, 180, 250, 320, 390].map(y => (
          <path key={y} d={`M330 ${y} Q520 ${y + 26} 700 ${y - 8}`} />
        ))}
      </g>
      <path d="M386 432 L250 520" stroke="#b0157a" strokeWidth="2" fill="none" />
      <path d="M626 428 L640 520" stroke="#b0157a" strokeWidth="2" fill="none" />
      {/* mast and boom */}
      <rect x={mastX - 5} y="30" width="10" height={deckY - 30} rx="2" fill="#6b7885" stroke={INK} strokeWidth="1" />
      <line x1={mastX} y1={tack.y + 8} x2={clew.x - 14} y2={clew.y + 8} stroke={INK} strokeWidth="7" strokeLinecap="round" />
      {/* mainsail */}
      <path d={`M${pt(head)} Q${pt(roach)} ${pt(clew)} L${pt(tack)} Z`} fill="url(#sd-sailfill)" {...ink} strokeLinejoin="round" />
      {/* partial battens along the leech */}
      {[150, 230, 310].map(y => {
        const l = leechAt(y)
        return <line key={y} x1={l.x + 2} y1={y} x2={l.x + 46} y2={y} stroke="#8b98a5" strokeWidth="3" strokeLinecap="round" />
      })}
      {/* slides on the luff */}
      {Array.from({ length: 11 }, (_, i) => 70 + i * 36).map(y => (
        <rect key={y} x={mastX + 2} y={y - 4} width="7" height="8" rx="1.5" fill="#c9d3db" stroke={INK} strokeWidth="1" />
      ))}
      {/* first reef: cringles at luff and leech, reef points between */}
      <path d={`M${pt(reefL)} L${pt(reefR)}`} stroke="#8b98a5" strokeDasharray="5 5" />
      {Array.from({ length: 6 }, (_, i) => reefR.x + 22 + i * ((reefL.x - reefR.x - 40) / 5)).map(x => (
        <g key={x}>
          <circle cx={x} cy={reefY} r="2.4" fill={INK} />
          <path d={`M${x} ${reefY} q-3 10 1 18`} fill="none" stroke={INK} strokeWidth="1.2" />
        </g>
      ))}
      <circle cx={reefL.x} cy={reefY} r="5" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx={reefR.x + 4} cy={reefY} r="5" fill="#fff" stroke={INK} strokeWidth="2" />
      {/* cunningham cringle just above the tack */}
      <circle cx={mastX + 10} cy="428" r="4.5" fill="#fff" stroke={INK} strokeWidth="2" />
      {/* mainsheet: blocks on the boom and the deck */}
      <g>
        <circle cx="128" cy="478" r="6" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <circle cx="128" cy="516" r="6" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <path d={`M124 478 L124 516 M132 478 L132 516 M128 522 L128 ${deckY}`} stroke="#b0157a" strokeWidth="2" />
      </g>
      {/* the head, magnified */}
      <path d={`M${HEAD_INSET.x + HEAD_INSET.r * 0.7} ${HEAD_INSET.y - HEAD_INSET.r * 0.3} L${head.x - 6} ${head.y + 4}`} stroke="#8b98a5" strokeDasharray="4 4" />
      <circle cx={HEAD_INSET.x} cy={HEAD_INSET.y} r={HEAD_INSET.r} fill="#fff" stroke="#8b98a5" strokeWidth="1.4" />
      <g transform={`translate(${HEAD_INSET.x} ${HEAD_INSET.y})`}>
        <path d="M30 -18 L-30 58 L30 58 Z" fill="url(#sd-sailfill)" stroke={INK} strokeWidth="1.6" />
        <rect x="30" y="-64" width="10" height="128" fill="#6b7885" />
        <circle cx="18" cy="4" r="9" fill="none" stroke={INK} strokeWidth="3" />
        <path d="M12 -6 L12 -22 A6 6 0 0 1 24 -22 L24 -6" fill="none" stroke={INK} strokeWidth="2.6" />
        <path d="M18 -28 L18 -62" stroke="#b0157a" strokeWidth="2.4" />
      </g>
    </>
  )
}

/* ---------- the shared frame ---------- */

interface Props extends DiagramState {
  id: SailDiagramId
  active?: string | null
  onPick?: (id: string) => void
  /** draw the hotspots (explorers); quiz pictures and label questions leave them off */
  hotspots?: boolean
  /** drawn on top of the diagram, in its coordinates (the label-the-diagram pins) */
  children?: ReactNode
  label?: string
}

/** One of the sail close-ups, with optional tappable hotspots on its parts. */
export function SailDiagram({ id, active, onPick, hotspots, children, label, ...state }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const info = SAIL_DIAGRAMS[id]
  const parts = hotspots ? info.parts : []
  const pickAt = (e: MouseEvent, own: string) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    if (!el || !m || e.detail === 0) return onPick?.(own)
    const p = el.createSVGPoint()
    p.x = e.clientX
    p.y = e.clientY
    const u = p.matrixTransform(m.inverse())
    onPick?.((nearestPart(parts, u.x, u.y) ?? { id: own }).id)
  }
  return (
    <svg ref={svg} viewBox={info.viewBox.join(' ')} className={`sail-diagram sd-${id}`} role={hotspots ? 'group' : 'img'} aria-label={label ?? `Diagram of ${info.title}`}>
      <defs>
        <linearGradient id="sd-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#cfe6f3" />
          <stop offset="1" stopColor="#7fb3d5" />
        </linearGradient>
        <linearGradient id="sd-sailfill" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef3f6" />
        </linearGradient>
      </defs>
      {id === 'sailplan' && <SailPlanArt {...state} active={active} />}
      {id === 'furler' && <FurlerArt {...state} />}
      {id === 'sheetlead' && <SheetLeadArt />}
      {id === 'reef' && <ReefArt {...state} />}
      {id === 'sailparts' && <SailPartsArt />}
      {parts.map(p => (
        <g
          key={p.id}
          className={`hotspot${active === p.id ? ' active' : ''}`}
          transform={`translate(${p.x} ${p.y})`}
          role="button"
          tabIndex={onPick ? 0 : -1}
          aria-label={p.name}
          aria-pressed={active === p.id}
          onClick={e => pickAt(e, p.id)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onPick?.(p.id)
            }
          }}
        >
          <circle r="32" className="hs-hit" />
          <circle r="8" className="hs-dot" />
          <circle r="19" className="hs-focus" />
          {active === p.id && <circle r="13" className="hs-ring" />}
        </g>
      ))}
      {children}
    </svg>
  )
}
