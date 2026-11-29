import { useId } from 'react'
import { motion } from 'framer-motion'
import type { ChannelRoute, ChannelSpec } from './spec'
import { C } from './Buoy'

/** Route polylines, returning from sea (bottom) towards the harbour (top). */
export const ROUTE_PATHS: Record<ChannelRoute, [number, number][]> = {
  left: [[150, 306], [150, 268], [128, 214], [104, 160], [76, 108], [88, 40]],
  right: [[156, 306], [156, 268], [136, 214], [160, 160], [188, 108], [192, 38]],
  outside: [[108, 306], [104, 268], [68, 214], [96, 160], [66, 108], [62, 54]],
}

const ROUTE_COLOURS = ['#0f3a5c', '#b0157a', '#6b4fa0']

export const Can = ({ x, y }: { x: number; y: number }) => <rect x={x - 6} y={y - 7} width="12" height="14" fill={C.green} stroke={C.ink} strokeWidth="1" />
export const Nun = ({ x, y }: { x: number; y: number }) => <path d={`M${x - 6} ${y + 7} L${x - 6} ${y - 1} L${x} ${y - 9} L${x + 6} ${y - 1} L${x + 6} ${y + 7} Z`} fill={C.red} stroke={C.ink} strokeWidth="1" />
const DaySquare = ({ x, y }: { x: number; y: number }) => (
  <g>
    <line x1={x} y1={y + 2} x2={x} y2={y + 10} stroke={C.ink} strokeWidth="1.5" />
    <rect x={x - 7} y={y - 12} width="14" height="14" fill={C.white} stroke={C.green} strokeWidth="2.5" />
    <rect x={x - 3} y={y - 8} width="6" height="6" fill={C.ink} />
  </g>
)
const DayTriangle = ({ x, y }: { x: number; y: number }) => (
  <g>
    <line x1={x} y1={y + 2} x2={x} y2={y + 10} stroke={C.ink} strokeWidth="1.5" />
    <path d={`M${x - 8} ${y + 2} L${x} ${y - 13} L${x + 8} ${y + 2} Z`} fill={C.white} stroke={C.red} strokeWidth="2.2" strokeLinejoin="round" />
    <path d={`M${x - 3} ${y} L${x} ${y - 6} L${x + 3} ${y} Z`} fill={C.red} />
  </g>
)
/** Chart magenta, for light flares and the leading line. */
export const MAGENTA = '#b0157a'

/** A paper-chart light flare: a magenta teardrop from the aid's position. */
export const Flare = ({ x, y, angle = 35 }: { x: number; y: number; angle?: number }) => (
  <path d="M0 -1 Q-4.5 -9 -2.6 -14 A2.8 2.8 0 0 1 2.6 -14 Q4.5 -9 0 -1 Z" transform={`translate(${x} ${y}) rotate(${angle})`} fill={MAGENTA} />
)

type ChartShape = 'can' | 'nun' | 'pillar'
/**
 * A paper-chart buoy symbol (CHS Chart 1, as on slides 8–11): the buoy's outline leaning to the right, standing on a
 * small position circle. Fills are top band first.
 */
export const ChartBuoy = ({ x, y, shape, fills }: { x: number; y: number; shape: ChartShape; fills: string[] }) => {
  const outline = shape === 'can' ? 'M-5 0 V-10 H5 V0 Z' : shape === 'nun' ? 'M-5 0 V-7 L0 -14 L5 -7 V0 Z' : 'M-3.5 0 L-2.5 -16 H2.5 L3.5 0 Z'
  const top = shape === 'can' ? -10 : shape === 'nun' ? -14 : -16
  const h = -top / fills.length
  const id = `cb${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}>
        <path d={outline} transform="rotate(22)" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform="rotate(22)">
          {fills.map((f, i) => (
            <rect key={i} x="-6" y={top + i * h} width="12" height={h + 0.3} fill={f} />
          ))}
        </g>
      </g>
      <path d={outline} transform="rotate(22)" fill="none" stroke={C.ink} strokeWidth="0.9" />
      <line x1="-6" y1="0" x2="6" y2="0" stroke={C.ink} strokeWidth="0.9" />
      <circle r="1.5" fill="#fff" stroke={C.ink} strokeWidth="0.8" />
    </g>
  )
}

/** Range geometry on this chart: the leading line runs straight up the entrance to two marks on the island's tip. */
export const RANGE_X = 131
const RANGE_FRONT_Y = 98
const RANGE_REAR_Y = 58
/** the leading line is solid for the stretch you may follow (to just short of the bifurcation buoy), dashed beyond */
const RANGE_LEAVE_Y = 196
/** picture units per metre of sideways offset, for the boat marker */
export const RANGE_SCALE = 0.6

const Label = ({ x, y, t }: { x: number; y: number; t: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="9" fontWeight="700" fill={C.ink} fontFamily="IBM Plex Sans Condensed">
    {t}
  </text>
)

/** The handout’s practice-exam sketch, simplified: a fairway buoy, lateral marks and a bifurcation buoy, with candidate routes. */
export function ChannelChart({ spec, size = 300, label, revealed = false, reduce = false }: { spec: ChannelSpec; size?: number; label?: string; /** answered: highlight the keyed route, and settle the boat onto the range (#379) */ revealed?: boolean; reduce?: boolean }) {
  const [top, mid, bottom] = spec.bif === 'RGR' ? [C.red, C.green, C.red] : [C.green, C.red, C.green]
  const chart = spec.symbols === 'chart'
  const parts = [`a ${spec.bif} bifurcation buoy`]
  if (spec.range) parts.push(`a range leading up the entrance, with your boat ${spec.range.offset === 0 ? 'on the line' : `${Math.abs(spec.range.offset)} metres ${spec.range.offset < 0 ? 'left' : 'right'} of it`}`)
  if (spec.routes.length) parts.push(`${spec.routes.length} routes`)
  const keyedLetter = spec.answer ? String.fromCharCode(65 + spec.routes.indexOf(spec.answer)) : null
  const aria = label ?? `${chart ? 'Paper chart' : 'Chart'} of a channel entrance with ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]}${revealed && keyedLetter ? `. The preferred route, Route ${keyedLetter}, is highlighted` : ''}${revealed && spec.range ? `. The boat settles onto the leading line` : ''}`
  return (
    <svg viewBox="0 0 240 330" width={size * 0.73} height={size} className="channel-chart" role="img" aria-label={aria}>
      <rect width="240" height="330" fill="#eef5fa" />
      {/* land: left shore, right shore and the island between the two branches */}
      <path d="M0 0 H52 Q30 70 24 130 Q18 200 40 250 Q30 290 0 300 Z" fill="#f1e3b8" stroke="#a88f55" />
      <path d="M240 0 H212 Q232 70 226 130 Q220 200 206 250 Q222 290 240 300 Z" fill="#f1e3b8" stroke="#a88f55" />
      <path d="M118 0 H146 Q150 60 142 104 Q132 124 124 104 Q114 60 118 0 Z" fill="#f1e3b8" stroke="#a88f55" />
      <path d="M126 118 l6 0 m-3 -3 l0 6 M138 124 l6 0 m-3 -3 l0 6" stroke={C.ink} strokeWidth="1.2" />
      <text x="120" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill={C.ink}>
        ↑ N
      </text>
      {/* fairway buoy */}
      {chart ? (
        <g>
          <Flare x={129} y={274} angle={-60} />
          <ChartBuoy x={129} y={274} shape="pillar" fills={[C.red, C.white, C.red, C.white]} />
          <Label x={129} y={286} t="RW" />
        </g>
      ) : (
        <g>
          <rect x="124" y="258" width="10" height="16" fill={C.white} stroke={C.ink} strokeWidth="1" />
          <rect x="128" y="258" width="3" height="16" fill={C.red} />
          <circle cx="129" cy="253" r="3.5" fill={C.red} />
          <Label x={129} y={286} t="RW" />
        </g>
      )}
      {/* entrance pair (daybeacons) */}
      <DaySquare x={92} y={214} />
      <Label x={92} y={236} t="G" />
      <DayTriangle x={168} y={214} />
      <Label x={168} y={236} t="R" />
      {/* bifurcation buoy */}
      {/* red on top: a nun shape like a starboard hand buoy; green on top: a can like a port hand buoy */}
      {chart ? (
        <ChartBuoy x={130} y={168} shape={spec.bif === 'RGR' ? 'nun' : 'can'} fills={[top, mid, bottom]} />
      ) : spec.bif === 'RGR' ? (
        <g>
          <path d="M122 168 L122 160 L130 150 L138 160 L138 168 Z" fill={bottom} stroke={C.ink} strokeWidth="1" />
          <rect x="122" y="158" width="16" height="4" fill={mid} />
          <path d="M122 158 L130 150 L138 158 Z" fill={top} stroke={C.ink} strokeWidth="1" />
        </g>
      ) : (
        <g>
          <rect x="122" y="152" width="16" height="16" fill={bottom} stroke={C.ink} strokeWidth="1" />
          <rect x="122" y="152" width="16" height="6" fill={top} />
          <rect x="122" y="158" width="16" height="4" fill={mid} />
          <rect x="122" y="152" width="16" height="16" fill="none" stroke={C.ink} strokeWidth="1" />
        </g>
      )}
      <Label x={130} y={180} t={spec.bif} />
      {/* left branch */}
      {chart ? <ChartBuoy x={42} y={114} shape="can" fills={[C.green]} /> : <Can x={42} y={108} />}
      <Label x={42} y={126} t="G" />
      {chart ? <ChartBuoy x={104} y={102} shape="nun" fills={[C.red]} /> : <Nun x={104} y={96} />}
      <Label x={104} y={114} t="R" />
      {/* right branch */}
      {chart ? <ChartBuoy x={158} y={102} shape="can" fills={[C.green]} /> : <Can x={158} y={96} />}
      <Label x={158} y={114} t="G" />
      {chart ? <ChartBuoy x={214} y={114} shape="nun" fills={[C.red]} /> : <Nun x={214} y={108} />}
      <Label x={214} y={126} t="R" />
      {spec.range && <RangeOverlay offset={spec.range.offset} settle={revealed} reduce={reduce} />}
      {spec.routes.map((r, i) => {
        const pts = ROUTE_PATHS[r]
        const d = pts.map((p, j) => `${j ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')
        const [ex, ey] = pts[pts.length - 1]
        const keyed = revealed && spec.answer === r
        const dim = revealed && spec.answer !== undefined && !keyed
        return (
          <g key={r} opacity={dim ? 0.3 : 1}>
            {keyed && (
              <motion.path d={d} fill="none" stroke={ROUTE_COLOURS[i]} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity=".35" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 1.6, ease: 'easeInOut' }} />
            )}
            <path d={d} fill="none" stroke={ROUTE_COLOURS[i]} strokeWidth="2.2" strokeDasharray="6 4" strokeLinejoin="round" />
            <path d={`M${ex - 5} ${ey + 8} L${ex} ${ey} L${ex + 5} ${ey + 8}`} fill="none" stroke={ROUTE_COLOURS[i]} strokeWidth="2.2" />
            <circle cx={ex} cy={ey - 11} r="8" fill={ROUTE_COLOURS[i]} />
            <text x={ex} y={ey - 7.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
              {String.fromCharCode(65 + i)}
            </text>
          </g>
        )
      })}
      <text x="120" y="322" textAnchor="middle" fontSize="10" fill={C.ink}>
        Returning from the sea
      </text>
    </svg>
  )
}

/** The leading line, the two range marks (black dots with magenta flares, as on slide 17) and the boat. */
function RangeOverlay({ offset, settle, reduce }: { offset: number; settle: boolean; reduce: boolean }) {
  const bx = RANGE_X + (settle ? 0 : offset) * RANGE_SCALE
  return (
    <g className="channel-range">
      <line x1={RANGE_X} y1="318" x2={RANGE_X} y2={RANGE_LEAVE_Y} stroke={MAGENTA} strokeWidth="1.6" />
      <line x1={RANGE_X} y1={RANGE_LEAVE_Y} x2={RANGE_X} y2={RANGE_REAR_Y} stroke={MAGENTA} strokeWidth="1.2" strokeDasharray="3 3" />
      {[RANGE_FRONT_Y, RANGE_REAR_Y].map(y => (
        <g key={y}>
          <Flare x={RANGE_X} y={y} />
          <circle cx={RANGE_X} cy={y} r="2.6" fill={C.ink} />
        </g>
      ))}
      <text x={RANGE_X - 6} y={RANGE_REAR_Y + 4} textAnchor="end" fontSize="8" fontWeight="700" fill={MAGENTA} fontFamily="IBM Plex Sans Condensed">
        Ldg Lts
      </text>
      <motion.g initial={false} animate={{ x: bx, y: 304 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 18 }} className="channel-boat">
        <path d="M0 -9 Q5 -3 4 7 H-4 Q-5 -3 0 -9 Z" fill="#f4f1ea" stroke={C.ink} strokeWidth="1.2" />
      </motion.g>
    </g>
  )
}
