import { useRef, type MouseEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { nearestPart } from '../content/parts'
import { HEADSAILS, type HeadsailId } from '../content/sails'
import { CLEW_OUT, FOIL, HEAD_T, REEF, SAIL_DIAGRAMS, SHEET, SWIVEL_T, MAST_X as M, pointOnFoil, sailPlan, type Pt, type Rig, type SailDiagramId } from './sailGeometry'

const INK = '#1c2733'
const SAIL_FILL: Record<HeadsailId, string> = { g1: '#f6f9fb', g2: '#eef3f6', j3: '#dfe8ee', s4: '#c3d1db' }

const pt = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

/** What a drawing can be asked to show; each diagram reads only its own fields. */
export interface DiagramState {
  /** sail plan: which rig, and which headsails (all nested, as in the course's picture, by default) */
  rig?: Rig
  sails?: readonly HeadsailId[]
  /** roller furler: 0 all out, 1 rolled away */
  furl?: number
  /** jiffy reef: 0 full sail, 1 reef tied in; `tight` draws the reef points strained */
  reef?: number
  tight?: boolean
  /** animate changes (off for reduced motion and in quiz pictures) */
  animate?: boolean
}

/* ---------- 1. headsails on the foretriangle ---------- */

function SailPlanArt({ rig = 'fractional', sails = ['g1', 'j3', 's4'], active, animate }: DiagramState & { active?: string | null }) {
  const g = sailPlan(rig)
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
      {/* mainsail and boom */}
      <path className={`sd-sail${on('mainsail')}`} d={`M${M - 4} 50 Q${M - 74} 210 122 390 L${M - 4} 390 Z`} fill="url(#sd-sailfill)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {[0.28, 0.52, 0.74].map(f => {
        const x = (1 - f) ** 2 * (M - 4) + 2 * (1 - f) * f * (M - 74) + f * f * 122
        const y = (1 - f) ** 2 * 50 + 2 * (1 - f) * f * 210 + f * f * 390
        return <line key={f} x1={x} y1={y} x2={x + 30} y2={y} stroke="#8b98a5" strokeWidth="2.6" strokeLinecap="round" />
      })}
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
  const roll = 3 + 15 * f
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
      <motion.line initial={false} animate={{ strokeWidth: roll * 2 }} transition={t} x1={head.x} y1={head.y} x2={tack.x} y2={tack.y} stroke={INK} strokeLinecap="round" strokeDasharray="2 9" opacity={f > 0.02 ? 0.5 : 0} />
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

function ReefArt({ reef = 1, tight = false, animate }: DiagramState) {
  const { mastX, boomY, boomEnd, row1, row2, leechX } = REEF
  const r = Math.max(0, Math.min(1, reef))
  // the tack and clew of the sail come down from the first reef row to the boom as the reef is taken in
  const footY = row1 + (boomY - 6 - row1) * (1 - r)
  const t = animate ? { duration: 0.6, ease: 'easeInOut' as const } : { duration: 0 }
  const pointsX = [196, 276, 356, 436, 508]
  return (
    <>
      <defs>
        <linearGradient id="sd-fadeup" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".16" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#eef3f6" />
        </linearGradient>
      </defs>
      {/* the gathered sail (the bunt) along the boom, only once the reef is in */}
      <motion.path initial={false} animate={{ opacity: r }} transition={t} d={`M${mastX + 22} ${row1 + 2} C200 ${row1 + 30} 260 ${boomY - 2} 330 ${row1 + 26} S470 ${row1 + 34} ${leechX(row1) + 6} ${row1 + 4} L${leechX(row1) + 18} ${boomY} L${mastX + 6} ${boomY} Z`} fill="#e6edf2" stroke={INK} strokeWidth="1.3" />
      {/* the sail above, fading out at the top (it carries on up the mast) */}
      <motion.path
        initial={false}
        animate={{ d: `M${mastX + 2} 0 L${leechX(0)} 0 L${leechX(footY)} ${footY} Q${(mastX + leechX(footY)) / 2} ${footY + 8} ${mastX + 20} ${footY} L${mastX + 2} ${footY - 16} Z` }}
        transition={t}
        fill="url(#sd-fadeup)"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* second reef row, waiting */}
      <path d={`M${mastX + 6} ${row2} Q330 ${row2 + 12} ${leechX(row2)} ${row2}`} fill="none" stroke="#8b98a5" strokeWidth="1.4" strokeDasharray="6 5" />
      <circle cx={mastX + 8} cy={row2} r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx={leechX(row2) - 8} cy={row2} r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      {pointsX.map(x => (
        <g key={x}>
          <circle cx={x} cy={row2 + 8} r="2.6" fill={INK} />
          <path d={`M${x} ${row2 + 8} q-4 12 2 24`} fill="none" stroke={INK} strokeWidth="1.4" />
        </g>
      ))}
      {/* first reef row: cringles at luff and leech, reef points round the bunt */}
      <motion.g initial={false} animate={{ y: footY - row1 }} transition={t}>
        <circle cx={mastX + 20} cy={row1} r="6.5" fill="#fff" stroke={INK} strokeWidth="2.2" />
        <circle cx={leechX(row1)} cy={row1} r="6.5" fill="#fff" stroke={INK} strokeWidth="2.2" />
      </motion.g>
      <motion.g initial={false} animate={{ opacity: r }} transition={t}>
        {pointsX.map(x =>
          tight ? (
            <g key={x}>
              <path d={`M${x} ${row1 + 4} L${x - 3} ${boomY - 4} L${x + 3} ${boomY - 4} Z`} fill="#d2232a" opacity=".85" />
              <path d={`M${x - 10} ${row1 - 2} L${x} ${row1 + 6} L${x + 10} ${row1 - 2}`} fill="none" stroke="#d2232a" strokeWidth="1.6" />
            </g>
          ) : (
            <g key={x}>
              <path d={`M${x} ${row1 + 3} c-14 8 -16 30 -2 36 c14 -2 16 -26 2 -36`} fill="none" stroke={INK} strokeWidth="1.6" />
              <path d={`M${x - 2} ${row1 + 39} l-6 9 M${x - 2} ${row1 + 39} l6 9`} stroke={INK} strokeWidth="1.4" />
            </g>
          ),
        )}
        {/* reef hook at the gooseneck holding the luff cringle */}
        <path d={`M${mastX + 4} ${boomY} L${mastX + 16} ${row1 + 8}`} stroke={INK} strokeWidth="2.4" fill="none" />
        {/* reefing line: boom, up through the leech cringle, down and forward under the boom */}
        <path d={`M${boomEnd - 18} ${boomY} L${leechX(row1)} ${row1} L${leechX(row1) + 12} ${boomY + 8} L${leechX(row1) + 12} ${boomY + 21} L${mastX + 30} ${boomY + 21}`} fill="none" stroke="#b0157a" strokeWidth="2.6" strokeLinejoin="round" />
      </motion.g>
      {/* mast, boom and gooseneck */}
      <rect x={mastX - 16} y="0" width="16" height="500" fill="#6b7885" stroke={INK} strokeWidth="1.2" />
      <rect x={mastX} y={boomY} width={boomEnd - mastX} height="14" rx="3" fill="#8b98a5" stroke={INK} strokeWidth="1.4" />
      <rect x={mastX - 6} y={boomY - 2} width="16" height="18" rx="3" fill="#c9d3db" stroke={INK} strokeWidth="1.6" />
      <circle cx={mastX + 2} cy={boomY + 7} r="3" fill={INK} />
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
          {active === p.id && <circle r="13" className="hs-ring" />}
        </g>
      ))}
      {children}
    </svg>
  )
}
