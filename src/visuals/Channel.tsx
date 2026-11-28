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
const Label = ({ x, y, t }: { x: number; y: number; t: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="9" fontWeight="700" fill={C.ink} fontFamily="IBM Plex Sans Condensed">
    {t}
  </text>
)

/** The handout’s practice-exam sketch, simplified: a fairway buoy, lateral marks and a bifurcation buoy, with candidate routes. */
export function ChannelChart({ spec, size = 300 }: { spec: ChannelSpec; size?: number }) {
  const [top, mid, bottom] = spec.bif === 'RGR' ? [C.red, C.green, C.red] : [C.green, C.red, C.green]
  return (
    <svg viewBox="0 0 240 330" width={size * 0.73} height={size} className="channel-chart" role="img" aria-label={`Chart of a channel entrance with a ${spec.bif} bifurcation buoy and ${spec.routes.length} routes`}>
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
      <g>
        <rect x="124" y="258" width="10" height="16" fill={C.white} stroke={C.ink} strokeWidth="1" />
        <rect x="128" y="258" width="3" height="16" fill={C.red} />
        <circle cx="129" cy="253" r="3.5" fill={C.red} />
        <Label x={129} y={286} t="RW" />
      </g>
      {/* entrance pair (daybeacons) */}
      <DaySquare x={92} y={214} />
      <Label x={92} y={236} t="G" />
      <DayTriangle x={168} y={214} />
      <Label x={168} y={236} t="R" />
      {/* bifurcation buoy */}
      {/* red on top: a nun shape like a starboard hand buoy; green on top: a can like a port hand buoy */}
      {spec.bif === 'RGR' ? (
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
      <Can x={42} y={108} />
      <Label x={42} y={126} t="G" />
      <Nun x={104} y={96} />
      <Label x={104} y={114} t="R" />
      {/* right branch */}
      <Can x={158} y={96} />
      <Label x={158} y={114} t="G" />
      <Nun x={214} y={108} />
      <Label x={214} y={126} t="R" />
      {spec.routes.map((r, i) => {
        const pts = ROUTE_PATHS[r]
        const d = pts.map((p, j) => `${j ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')
        const [ex, ey] = pts[pts.length - 1]
        return (
          <g key={r}>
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
