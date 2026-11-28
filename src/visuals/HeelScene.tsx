import { useId } from 'react'
import { TopBoat } from './TopBoat'
import { EXCESSIVE_HEEL, plan, type SailPlanId } from './heel'

const INK = '#1c2733'

interface Props {
  kn: number
  sail: SailPlanId
  heel: number
  helm: number
  leeway: number
  /** seconds, for the waves; 0 for a still picture */
  phase?: number
  label: string
}

export const heelTone = (heel: number) => (heel > EXCESSIVE_HEEL ? '#d2232a' : heel > 18 ? '#c77700' : '#1f8a4c')

/**
 * Two views of the same boat close-hauled on starboard tack, wind from the right: from astern (heel, crew on the
 * rail, keel under water) and from above (tiller held to windward against weather helm, track sliding to leeward).
 */
export function HeelScene({ kn, sail, heel, helm, leeway, phase = 0, label }: Props) {
  const arrowId = `heel-arrow-${useId().replace(/:/g, '')}`
  const p = plan(sail)
  const amp = 1.5 + Math.min(kn, 30) * 0.22
  const bob = Math.sin(phase * 1.4) * amp * 0.35
  const roll = Math.sin(phase * 1.1) * Math.min(kn, 30) * 0.05
  const wave = (offset: number, yBase: number, k: number) => {
    let d = `M0 ${yBase}`
    for (let x = 0; x <= 400; x += 8) d += ` L${x} ${(yBase + Math.sin(x / (22 + kn) + phase * (1 + kn / 18) * k + offset) * amp).toFixed(1)}`
    return d + ' L400 340 L0 340 Z'
  }
  const head = -250 + p.mainDrop * 188
  const jibTop = -232 + (1 - p.jib) * 120
  const tone = heelTone(heel)
  const sky = kn >= 20 ? '#9fb4c3' : kn >= 12 ? '#c4d8e5' : '#dcebf4'
  // heel arc: from vertical to the mast, radius 150 around the pivot
  const r = 150
  const ax = -Math.sin((heel * Math.PI) / 180) * r
  const ay = -Math.cos((heel * Math.PI) / 180) * r
  // top view geometry
  const bx = 545
  const by = 176
  const stern = by + 28 * 2.4
  const bow = by - 32 * 2.4
  const h = (helm * Math.PI) / 180
  const lw = (leeway * Math.PI) / 180
  const streaks = Math.min(9, 2 + Math.floor(kn / 3))
  return (
    <div className="heel-views" role="img" aria-label={label}>
      <svg viewBox="0 0 400 340" className="heel-svg" aria-hidden="true">
        <defs>
          <linearGradient id="heel-deep" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#7fb3d5" />
            <stop offset="1" stopColor="#0f3a5c" />
          </linearGradient>
          <clipPath id="heel-left">
            <rect x="0" y="0" width="400" height="340" rx="14" />
          </clipPath>
        </defs>

        {/* ---- from astern ---- */}
        <g clipPath="url(#heel-left)">
          <rect width="400" height="340" fill={sky} />
          <path d={wave(1.7, 228, 0.7)} fill="url(#heel-deep)" opacity=".55" />
          {/* wind streaks blowing from the right */}
          <g className="heel-wind" aria-hidden="true">
            {Array.from({ length: streaks }, (_, i) => {
              const y = 30 + i * 21
              const len = 26 + kn * 1.6
              const x = 400 - ((i * 97 + phase * (40 + kn * 6)) % 460)
              return <path key={i} d={`M${x} ${y} h${-len}`} stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity={0.75} />
            })}
          </g>
          <g transform={`translate(200 ${232 + bob}) rotate(${-(heel + roll)}) scale(.82)`}>
            {/* keel and bulb, under water */}
            <path d="M-7 26 L7 26 L9 116 L-9 116 Z" fill="#33475b" stroke={INK} strokeWidth="1.6" />
            <ellipse cx="0" cy="118" rx="17" ry="8" fill="#33475b" stroke={INK} strokeWidth="1.6" />
            {/* headsail behind the mast */}
            <path d={`M2 ${jibTop} Q${-26 - 34 * p.jib} ${(jibTop - 44) / 2} ${-30 - 40 * p.jib} -44 L2 -40 Z`} fill="#eef3f6" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
            {/* mast */}
            <rect x="-3.5" y="-252" width="7" height="222" fill="#8b98a5" stroke={INK} strokeWidth="1.2" />
            {/* shrouds */}
            <path d="M0 -240 L-66 -32 M0 -240 L66 -32" stroke={INK} strokeWidth="1.1" fill="none" />
            {/* mainsail, boom out to leeward */}
            <path d={`M0 ${head} Q-52 ${(head - 62) / 2} -96 -62 L0 -64 Z`} fill="#ffffff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            {p.mainDrop > 0 && <path d="M0 -66 Q-48 -70 -94 -64" stroke="#c9d6df" strokeWidth={4 + p.mainDrop * 14} strokeLinecap="round" fill="none" />}
            <line x1="0" y1="-62" x2="-98" y2="-58" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            {/* hull from astern: transom */}
            <path d="M-72 -30 L72 -30 Q71 0 53 17 Q30 28 0 30 Q-30 28 -53 17 Q-71 0 -72 -30 Z" fill="#ffffff" stroke={INK} strokeWidth="2" />
            <path d="M-70 -12 Q0 -8 70 -12" stroke="#0f3a5c" strokeWidth="4" fill="none" opacity=".85" />
            {/* stanchions and lifeline */}
            <path d="M-66 -30 V-54 M66 -30 V-54 M-66 -54 H66" stroke="#5f6f7d" strokeWidth="2" fill="none" />
            {/* crew on the windward rail */}
            {[56, 34].map(x => (
              <g key={x}>
                <path d={`M${x} -32 q4 -14 2 -22`} stroke="#0f3a5c" strokeWidth="9" strokeLinecap="round" fill="none" />
                <circle cx={x + 3} cy={-62} r="7" fill="#f2c9a0" stroke={INK} strokeWidth="1.2" />
                <path d={`M${x - 3} -66 a7 7 0 0 1 12 0`} fill="#d2232a" />
              </g>
            ))}
          </g>
          <path d={wave(0, 236, 1)} fill="#7fb3d5" opacity=".62" />
          <path d={wave(2.2, 252, 1.2)} fill="#0f3a5c" opacity=".3" />
          {/* heel angle */}
          <g transform="translate(200 232)" aria-hidden="true">
            <line x1="0" y1="0" x2="0" y2={-r - 18} stroke={INK} strokeWidth="1.2" strokeDasharray="5 5" opacity=".6" />
            {heel > 0.5 && <path d={`M0 ${-r} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`} fill="none" stroke={tone} strokeWidth="4" strokeLinecap="round" />}
            <text x={ax - 8} y={ay - 10} textAnchor="end" className="heel-deg" fill={tone}>
              {Math.round(heel)}°
            </text>
          </g>
          <text x="14" y="326" className="heel-cap">
            From astern
          </text>
        </g>
      </svg>
      <svg viewBox="410 0 280 340" className="heel-svg heel-top" aria-hidden="true">
        <defs>
          <marker id={arrowId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill={tone} />
          </marker>
        </defs>
        {/* ---- from above ---- */}
        <g>
          <rect x="410" y="0" width="280" height="340" rx="14" fill="#cfe6f3" />
          <circle cx={bx} cy={by} r="128" fill="none" stroke="#7fb3d5" strokeDasharray="2 6" />
          {/* wind from the starboard bow */}
          <g aria-hidden="true">
            <line x1="672" y1="22" x2="628" y2="66" stroke="#0f3a5c" strokeWidth="3" />
            <path d="M626 52 L626 68 L642 68" fill="none" stroke="#0f3a5c" strokeWidth="3" strokeLinejoin="round" />
            <text x="640" y="40" className="heel-label" textAnchor="end">
              Wind
            </text>
          </g>
          {/* heading vs track: the wedge between is leeway */}
          <path d={`M${bx} ${bow} L${bx} ${bow - 70} L${bx - Math.tan(lw) * 70} ${bow - 70} Z`} fill="#b0157a" opacity=".16" />
          <line x1={bx} y1={bow} x2={bx} y2={bow - 72} stroke={INK} strokeWidth="1.6" strokeDasharray="5 4" />
          <line x1={bx} y1={bow} x2={bx - Math.sin(lw) * 74} y2={bow - Math.cos(lw) * 74} stroke="#b0157a" strokeWidth="2.4" />
          <text x={bx + 6} y={bow - 60} className="heel-label">
            Heading
          </text>
          <text x={bx - 12} y={bow - 76} className="heel-label mag" textAnchor="end">
            Track
          </text>
          <TopBoat x={bx} y={by} heading={0} scale={2.4} sailOverride={{ angle: 13, side: -1 }} />
          {/* rudder and tiller: tiller to windward (right), blade to leeward */}
          <line x1={bx} y1={stern} x2={bx - Math.sin(h) * 22} y2={stern + Math.cos(h) * 22} stroke="#33475b" strokeWidth="5" strokeLinecap="round" />
          <line x1={bx} y1={stern} x2={bx + Math.sin(h) * 52} y2={stern - Math.cos(h) * 52} stroke="#9b6b3c" strokeWidth="5" strokeLinecap="round" />
          <circle cx={bx} cy={stern} r="3" fill={INK} />
          <line x1={bx} y1={stern} x2={bx} y2={stern - 56} stroke={INK} strokeWidth="1" strokeDasharray="3 3" opacity=".5" />
          {/* the boat's urge to round up into the wind */}
          {helm > 3 && <path d={`M${bx + 10} ${bow - 8} q${14 + helm} -4 ${20 + helm * 1.6} ${10 + helm * 0.4}`} fill="none" stroke={tone} strokeWidth="2.6" strokeLinecap="round" markerEnd={`url(#${arrowId})`} opacity={Math.min(1, 0.35 + helm / 16)} />}
          <text x="424" y="300" className="heel-label">
            Tiller to windward {Math.round(helm)}°
          </text>
          <text x="424" y="318" className="heel-label mag">
            Leeway {Math.round(leeway)}°
          </text>
          <text x="676" y="326" className="heel-cap" textAnchor="end">
            From above
          </text>
        </g>
      </svg>
    </div>
  )
}
