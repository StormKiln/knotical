import { norm, trim } from './sailing'

interface Props {
  x?: number
  y?: number
  heading: number
  /** which side of the picture the wind blows from (0 top, 90 right, ...): the sails are set for it (#372) */
  wind?: number
  scale?: number
  type?: 'sail' | 'power'
  hull?: string
  label?: string
  /** override boom: degrees off centre and side */
  sailOverride?: { angle: number; side: number; luffing?: boolean }
  showSails?: boolean
  /** on a run: set the jib on the opposite side from the main (wing on wing) */
  wingOnWing?: boolean
}

const HULL = 'M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z'

/** A sailboat (or motorboat) seen from above, bow pointing along `heading`. */
export function TopBoat({ x = 0, y = 0, heading, scale = 1, type = 'sail', hull = '#ffffff', label, sailOverride, showSails = true, wingOnWing = false, wind = 0 }: Props) {
  const t = sailOverride ?? trim(norm(heading - wind))
  const boomRot = t.side * t.angle // positive = rotate clockwise (towards starboard) as seen from above, boom pointing aft
  const jibSide = wingOnWing ? -t.side : t.side
  const jibRot = wingOnWing ? jibSide * t.angle * 0.95 : boomRot * 0.75
  return (
    <g transform={`translate(${x} ${y}) rotate(${heading}) scale(${scale})`}>
      <path d={HULL} fill={hull} stroke="#1c2733" strokeWidth={1.6 / scale} />
      {type === 'power' ? (
        <g>
          <rect x="-6" y="-6" width="12" height="14" rx="2" fill="#cfe6f3" stroke="#1c2733" strokeWidth="1" />
          <path d="M-5 -10 L0 -16 L5 -10" fill="none" stroke="#1c2733" strokeWidth="1" />
        </g>
      ) : (
        showSails && (
          <g>
            {/* mainsail + boom: pivot at mast (0,-6), boom points aft (+y) */}
            <g transform={`translate(0 -6) rotate(${-boomRot})`}>
              <path d={`M0 0 Q${t.luffing ? 4 : t.side * 16} 13 0 32 Z`} fill="#ffffff" stroke="#1c2733" strokeWidth="1" strokeLinejoin="round" className={t.luffing ? 'luffing' : undefined} />
              <line x1="0" y1="0" x2="0" y2="33" stroke="#1c2733" strokeWidth="2.4" strokeLinecap="round" />
            </g>
            {/* jib: tack at bow, clew swings to the same side (or the opposite one, wing on wing) */}
            <g transform={`translate(0 -30) rotate(${-jibRot})`}>
              <path d={`M0 0 Q${t.luffing ? 3 : jibSide * 12} 10 0 22 Z`} fill="#ffffff" stroke="#1c2733" strokeWidth="1" strokeLinejoin="round" className={t.luffing ? 'luffing' : undefined} />
            </g>
            <circle cx="0" cy="-6" r="2" fill="#1c2733" />
          </g>
        )
      )}
      {label && (
        <g transform={`rotate(${-heading})`}>
          <circle r="9" cx="0" cy="0" fill="#0f3a5c" />
          <text textAnchor="middle" dy="4" fontSize="12" fontWeight="700" fill="#fff" fontFamily="IBM Plex Sans Condensed">
            {label}
          </text>
        </g>
      )}
    </g>
  )
}

export function WindArrow({ x, y, len = 60, upright = 0 }: { x: number; y: number; len?: number; /** degrees the arrow's group is turned by: the label is turned back so it stays readable */ upright?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="wind-arrow">
      <line x1="0" y1="0" x2="0" y2={len} stroke="#0f3a5c" strokeWidth="3" />
      <path d={`M-8 ${len - 10} L0 ${len + 2} L8 ${len - 10}`} fill="none" stroke="#0f3a5c" strokeWidth="3" strokeLinejoin="round" />
      <text x="12" y={len / 2} transform={upright ? `rotate(${-upright} 12 ${len / 2})` : undefined} fontSize="13" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed" fontWeight="600">
        Wind
      </text>
    </g>
  )
}
