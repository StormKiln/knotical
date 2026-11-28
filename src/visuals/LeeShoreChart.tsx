import { useRef, type PointerEvent } from 'react'
import { TopBoat } from './TopBoat'
import { CENTRE, ISLAND, LAKE, NM, SHORES, SIDE_LABEL_AT, SIDE_LETTER, VIEW, inWater, norm, shoreKind, type Pt } from './leeShore'

const path = (pts: Pt[]) => `M${pts.map(p => `${p.x} ${p.y}`).join(' L')} Z`
const LAKE_D = path(LAKE)
const ISLAND_D = path(ISLAND)

export const KIND_COLOUR = { lee: '#d2232a', weather: '#1f8a4c', along: '#b89a52' } as const

interface Props {
  wind: number
  boat: Pt
  /** colour the shores lee / weather (off for quiz pictures, where that is the question) */
  showKinds?: boolean
  /** A–D on the four sides, for quiz pictures */
  letters?: boolean
  /** where the boat is now, if drifting; the track runs from `boat` to here */
  driftTo?: Pt | null
  aground?: boolean
  phase?: number
  label: string
  onPick?: (p: Pt) => void
}

/** A chart of a bay seen from above, with wind streaks over the water and the shores coloured by how the wind meets them. */
export function LeeShoreChart({ wind, boat, showKinds = true, letters = false, driftTo, aground, phase = 0, label, onPick }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const pos = driftTo ?? boat
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    if (!onPick || !el || !m) return
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    if (inWater(u)) onPick({ x: Math.round(u.x), y: Math.round(u.y) })
  }
  const streakLen = 34
  return (
    <svg ref={svg} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className={`lee-svg${onPick ? ' pickable' : ''}`} role="img" aria-label={label} onPointerDown={onPick ? pick : undefined}>
      <defs>
        <radialGradient id="lee-water" cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#a9cfe6" />
          <stop offset="1" stopColor="#d9ecf6" />
        </radialGradient>
        <clipPath id="lee-lake">
          <path d={LAKE_D} />
        </clipPath>
        <pattern id="lee-landdots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1" fill="#c9b27a" />
        </pattern>
      </defs>
      <rect width={VIEW.w} height={VIEW.h} fill="#ebd9a6" />
      <rect width={VIEW.w} height={VIEW.h} fill="url(#lee-landdots)" />
      <path d={LAKE_D} fill="url(#lee-water)" />
      <g clipPath="url(#lee-lake)">
        {/* shallow band and a 5 m contour along the shore */}
        <path d={LAKE_D} fill="none" stroke="#cfe6f3" strokeWidth="30" />
        <path d={LAKE_D} fill="none" stroke="#7fb3d5" strokeWidth="46" strokeOpacity=".35" strokeDasharray="1 7" />
        <path d={ISLAND_D} fill="#cfe6f3" stroke="#cfe6f3" strokeWidth="30" />
        <path d={ISLAND_D} fill="none" stroke="#7fb3d5" strokeWidth="46" strokeOpacity=".35" strokeDasharray="1 7" />
        {/* wind streaks moving downwind */}
        <g transform={`rotate(${norm(wind)} ${CENTRE.x} ${CENTRE.y})`} aria-hidden="true">
          {Array.from({ length: 42 }, (_, i) => {
            const col = i % 7
            const row = Math.floor(i / 7)
            const x = CENTRE.x - 330 + col * 110 + (row % 2) * 55
            const y0 = CENTRE.y - 340 + row * 115
            const y = y0 + ((phase * 46 + (col * 37) % 115) % 115)
            return <path key={i} d={`M${x} ${y} v${streakLen}`} stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
          })}
        </g>
      </g>
      <path d={LAKE_D} fill="none" stroke="#1c2733" strokeWidth="1.4" />
      <path d={ISLAND_D} fill="#ebd9a6" stroke="#1c2733" strokeWidth="1.4" />
      <path d="M418 148 l8 -14 l8 14 M436 156 l7 -12 l7 12" fill="none" stroke="#5f8a4c" strokeWidth="2" aria-hidden="true" />

      {showKinds &&
        SHORES.map((s, i) => {
          const k = shoreKind(s, wind)
          const surf = k === 'lee'
          return (
            <g key={i} aria-hidden="true">
              <line x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={KIND_COLOUR[k]} strokeWidth={k === 'along' ? 3 : 6} strokeLinecap="round" opacity={k === 'along' ? 0.5 : 0.9} />
              {surf && (
                <line
                  x1={s.a.x + s.n.x * 9}
                  y1={s.a.y + s.n.y * 9}
                  x2={s.b.x + s.n.x * 9}
                  y2={s.b.y + s.n.y * 9}
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="6 7"
                  strokeDashoffset={-phase * 14}
                  opacity={0.55 + 0.35 * Math.sin(phase * 3 + i)}
                />
              )}
            </g>
          )
        })}

      {letters &&
        (Object.keys(SIDE_LABEL_AT) as (keyof typeof SIDE_LABEL_AT)[]).map(side => {
          const p = SIDE_LABEL_AT[side]
          const v = { x: p.x - CENTRE.x, y: p.y - CENTRE.y }
          const l = Math.hypot(v.x, v.y)
          const x = p.x + (v.x / l) * 20
          const y = p.y + (v.y / l) * 20
          return (
            <g key={side}>
              <circle cx={x} cy={y} r="15" fill="#0f3a5c" stroke="#fff" strokeWidth="2" />
              <text x={x} y={y + 5.5} textAnchor="middle" className="lee-letter">
                {SIDE_LETTER[side]}
              </text>
            </g>
          )
        })}

      {driftTo && <line x1={boat.x} y1={boat.y} x2={pos.x} y2={pos.y} stroke="#b0157a" strokeWidth="2.4" strokeDasharray="6 5" />}
      {aground && (
        <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden="true">
          <path d="M0 -22 L5 -7 L21 -9 L9 2 L15 17 L0 8 L-15 17 L-9 2 L-21 -9 L-5 -7 Z" fill="#d2232a" opacity=".85" />
        </g>
      )}
      <TopBoat x={pos.x} y={pos.y} heading={norm(wind + 90 + (aground ? 25 : 0))} scale={0.8} showSails={false} hull={aground ? '#ffe3e1' : '#ffffff'} />

      {/* wind arrow and north */}
      <g transform="translate(58 58)" aria-hidden="true">
        <circle r="40" fill="#ffffff" opacity=".9" stroke="#7fb3d5" />
        <text y="-28" textAnchor="middle" className="lee-north">
          N
        </text>
        <g transform={`rotate(${norm(wind)})`}>
          <line x1="0" y1="-26" x2="0" y2="20" stroke="#0f3a5c" strokeWidth="4" strokeLinecap="round" />
          <path d="M-9 10 L0 24 L9 10" fill="none" stroke="#0f3a5c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
        <text y="56" textAnchor="middle" className="lee-wind">
          Wind
        </text>
      </g>
      {/* scale bar */}
      <g transform={`translate(${VIEW.w - 30 - NM / 2} ${VIEW.h - 22})`} aria-hidden="true">
        <rect width={NM / 4} height="6" fill="#1c2733" />
        <rect x={NM / 4} width={NM / 4} height="6" fill="#ffffff" stroke="#1c2733" />
        <text x={NM / 4} y="-6" textAnchor="middle" className="lee-scale">
          ½ NM
        </text>
      </g>
    </svg>
  )
}
