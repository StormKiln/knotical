import type { Side, Speaker, Winch } from './tackGybe'

/**
 * A cruising boat seen from above, drawn large enough to show what each person does in a tack or gybe: the tiller,
 * the boom and mainsheet, the jib with its loaded and lazy sheets, the two primary winches with their wraps,
 * and the helm (H), jib trimmer (J) and main trimmer (M). Bow points along `heading`; wind from the top.
 */
interface Props {
  heading: number
  tiller: number
  boom: number
  jib: number
  /** −1…1 flutter of luffing sails (0 when drawing) */
  flog: number
  luff: boolean
  winch: { port: Winch; stbd: Winch }
  crewSide: number
  jibAt: number
  speaking: Speaker[]
  /** highlight the boom (the gybe's safety step) */
  boomAlert?: boolean
  /** highlight the tiller (the frame where it goes over) */
  tillerAlert?: boolean
}

const HULL = 'M0 -98 C19 -80 31 -44 32 -4 C33 34 29 64 23 88 L-23 88 C-29 64 -33 34 -32 -4 C-31 -44 -19 -80 0 -98 Z'
const DECK = 'M0 -90 C16 -74 26 -42 27 -4 C28 32 25 60 20 82 L-20 82 C-25 60 -28 32 -27 -4 C-26 -42 -16 -74 0 -90 Z'
const MAST = { x: 0, y: -30 }
const TACKPT = { x: 0, y: -92 }
const BOOM = 98
const FOOT = 74
const WINCH_X = 24
const WINCH_Y = 36
const PIVOT = { x: 0, y: 86 }
const rad = (d: number) => (d * Math.PI) / 180

/** A sail seen from above: a crescent from luff to clew, bellied to `side`. */
function sailPath(a: { x: number; y: number }, ang: number, len: number, side: number, depth: number) {
  const b = { x: a.x + Math.sin(rad(ang)) * len, y: a.y + Math.cos(rad(ang)) * len }
  const n = { x: Math.cos(rad(ang)) * side, y: -Math.sin(rad(ang)) * side }
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const c1 = { x: m.x + n.x * len * depth, y: m.y + n.y * len * depth }
  const c2 = { x: m.x + n.x * len * depth * 0.45, y: m.y + n.y * len * depth * 0.45 }
  return { d: `M${a.x} ${a.y} Q${c1.x} ${c1.y} ${b.x} ${b.y} Q${c2.x} ${c2.y} ${a.x} ${a.y} Z`, end: b }
}

function WinchDrum({ side, w }: { side: Side; w: Winch }) {
  const x = side * WINCH_X
  return (
    <g className={`tgb-winch tgb-winch-${w.sheet}`}>
      {Array.from({ length: w.wraps }, (_, k) => (
        <circle key={k} cx={x} cy={WINCH_Y} r={7.6 + k * 2.3} fill="none" stroke="#0f3a5c" strokeWidth="1.3" opacity={0.9 - k * 0.18} />
      ))}
      <circle cx={x} cy={WINCH_Y} r="6" fill="#9aabb8" stroke="#1c2733" strokeWidth="1.2" />
      <circle cx={x} cy={WINCH_Y} r="2.2" fill="#1c2733" />
    </g>
  )
}

function Person({ x, y, letter, who, speaking, heading }: { x: number; y: number; letter: string; who: Speaker; speaking: boolean; heading: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`tgb-person tgb-${who}${speaking ? ' speaking' : ''}`}>
      {speaking && <circle r="15" className="tgb-ring" />}
      <circle r="10" />
      <text transform={`rotate(${-heading})`} textAnchor="middle" dy="4.2">
        {letter}
      </text>
    </g>
  )
}

export function TackGybeBoat({ heading, tiller, boom, jib, flog, luff, winch, crewSide, jibAt, speaking, boomAlert, tillerAlert }: Props) {
  const mainSide = Math.abs(boom) > 2 ? Math.sign(boom) : crewSide > 0 ? -1 : 1
  const jibSide = Math.abs(jib) > 2 ? Math.sign(jib) : mainSide
  const depth = luff ? 0.05 + flog * 0.06 : 0.2
  const main = sailPath(MAST, boom, BOOM, luff ? (flog >= 0 ? 1 : -1) : mainSide, Math.abs(depth))
  const jb = sailPath(TACKPT, jib, FOOT, luff ? (flog >= 0 ? -1 : 1) : jibSide, Math.abs(depth) * 0.9)
  const clew = jb.end
  const boomEnd = main.end
  const sheetOn = { x: MAST.x + Math.sin(rad(boom)) * BOOM * 0.48, y: MAST.y + Math.cos(rad(boom)) * BOOM * 0.48 }
  const tEnd = { x: PIVOT.x + Math.sin(rad(tiller)) * 40, y: PIVOT.y - Math.cos(rad(tiller)) * 40 }
  const blade = { x: PIVOT.x - Math.sin(rad(tiller)) * 20, y: PIVOT.y + Math.cos(rad(tiller)) * 20 }
  const sheet = (side: Side, w: Winch) => {
    const wx = side * WINCH_X
    const lead = { x: side * 22, y: -6 } // sheet lead block on the side deck
    if (w.sheet === 'loaded') return <path key={side} d={`M${clew.x} ${clew.y} L${lead.x} ${lead.y} L${wx} ${WINCH_Y - 7}`} className="tgb-sheet loaded" />
    const sag = w.sheet === 'free' ? 10 : 6
    const mx = (clew.x + lead.x) / 2 + side * sag
    const my = (clew.y + lead.y) / 2 + sag
    return <path key={side} d={`M${clew.x} ${clew.y} Q${mx} ${my} ${lead.x} ${lead.y} L${wx} ${WINCH_Y - 7}`} className={`tgb-sheet ${w.sheet}`} />
  }
  return (
    <g transform={`rotate(${heading}) scale(1.18)`}>
      {/* rudder blade under the water, behind the transom */}
      <line x1={PIVOT.x} y1={PIVOT.y} x2={blade.x} y2={blade.y} className="tgb-rudder" />
      <path d={HULL} className="tgb-hull" />
      <path d={DECK} className="tgb-deck" />
      <rect x="-17" y="-44" width="34" height="58" rx="11" className="tgb-cabin" />
      <rect x="-19" y="22" width="38" height="62" rx="7" className="tgb-cockpit" />
      <line x1={TACKPT.x} y1={TACKPT.y} x2={MAST.x} y2={MAST.y} className="tgb-stay" />
      <line x1="-27" y1="-26" x2={MAST.x} y2={MAST.y} className="tgb-stay" />
      <line x1="27" y1="-26" x2={MAST.x} y2={MAST.y} className="tgb-stay" />
      <line x1="-12" y1="18" x2="12" y2="18" className="tgb-traveller" />
      <WinchDrum side={-1} w={winch.port} />
      <WinchDrum side={1} w={winch.stbd} />
      {sheet(-1, winch.port)}
      {sheet(1, winch.stbd)}
      <path d={jb.d} className={`tgb-sail${luff ? ' luff' : ''}`} />
      <line x1={sheetOn.x} y1={sheetOn.y} x2="0" y2="18" className="tgb-mainsheet" />
      <g className={boomAlert ? 'tgb-alert' : undefined}>
        <path d={main.d} className={`tgb-sail main${luff ? ' luff' : ''}`} />
        <line x1={MAST.x} y1={MAST.y} x2={boomEnd.x} y2={boomEnd.y} className="tgb-boom" />
      </g>
      <circle cx={MAST.x} cy={MAST.y} r="4.5" className="tgb-mast" />
      <g className={tillerAlert ? 'tgb-alert' : undefined}>
        <line x1={PIVOT.x} y1={PIVOT.y} x2={tEnd.x} y2={tEnd.y} className="tgb-tiller" />
        <circle cx={PIVOT.x} cy={PIVOT.y} r="2.6" fill="#1c2733" />
      </g>
      <Person x={crewSide * 13 + Math.sin(rad(tiller)) * 8} y={70} letter="H" who="helm" speaking={speaking.includes('helm')} heading={heading} />
      <Person x={jibAt * 7} y={WINCH_Y + 14} letter="J" who="jib" speaking={speaking.includes('jib')} heading={heading} />
      <Person x={crewSide * 9} y={4} letter="M" who="main" speaking={speaking.includes('main')} heading={heading} />
    </g>
  )
}
