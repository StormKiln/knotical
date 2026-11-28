import { useRef, type ReactNode } from 'react'
import { DECK_PARTS } from '../content/parts'
import { Hotspots, type HotspotProps } from './Hotspots'

interface Props extends HotspotProps {
  /** drawn on top of the diagram, in its coordinates (the label-the-diagram pins) */
  children?: ReactNode
  /** replaces the default accessible name */
  label?: string
}

const INK = '#1c2733'
const RAIL = '#5f6f7d'

/** The port side of the sheer, bow to the right; the starboard side is its mirror image about y = 180. */
const SHEER = 'M86 96 C300 50 560 70 764 180'
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${x} ${360 - Number(y)}`)

/** Stanchion posts along each side: x, and the lifeline's y on the port side there. */
const POSTS: [number, number][] = [
  [210, 88.7],
  [314, 88.3],
  [423, 95.6],
  [526, 109.3],
  [616, 126.8],
]

/** Top view of the same small cruiser as the side view: deck areas, rails and fittings, with tappable hotspots. */
export function DeckPlan({ children, label, ...hot }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  return (
    <svg ref={svg} viewBox="0 0 840 360" className="boat-profile deck-plan" role="group" aria-label={label ?? (hot.anonymous ? 'Top view of a sailboat’s deck.' : 'Top view of a sailboat’s deck, bow to the right')}>
      <rect x="0" y="0" width="840" height="360" rx="14" fill="#cfe6f3" opacity=".55" />
      {/* hull and deck */}
      <path d="M86 96 C300 50 560 70 764 180 C560 290 300 310 86 264 Q78 180 86 96 Z" fill="#ffffff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      {/* transom: the flat aft face, seen edge-on from above */}
      <path d="M86 96 Q78 180 86 264 L94 262 Q86 180 94 98 Z" fill="#e3ebf0" stroke={INK} strokeWidth="1.2" />
      {/* toe rail, just inside the sheer on both sides */}
      {[SHEER, mirror(SHEER)].map(d => (
        <g key={d} transform={d === SHEER ? 'translate(0 6)' : 'translate(0 -6)'}>
          <path d={d} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d={d} fill="none" stroke="#b8c3cc" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}

      {/* cockpit: coaming, seats over the lazarettes, the sole between */}
      <rect x="128" y="106" width="186" height="148" rx="12" fill="#f2f6f8" stroke={INK} strokeWidth="1.6" />
      <rect x="140" y="114" width="164" height="30" rx="4" fill="#dfe8ee" stroke={INK} strokeWidth="1.2" />
      <rect x="140" y="216" width="164" height="30" rx="4" fill="#dfe8ee" stroke={INK} strokeWidth="1.2" />
      {[114, 216].map(y => (
        <g key={y} stroke={INK} strokeWidth="1">
          <line x1="196" y1={y} x2="196" y2={y + 30} />
          <line x1="250" y1={y} x2="250" y2={y + 30} />
          <rect x="216" y={y + 12} width="10" height="6" rx="2" fill="#8b98a5" />
        </g>
      ))}
      <rect x="140" y="150" width="164" height="60" rx="4" fill="#c8d4dc" stroke={INK} strokeWidth="1" />
      {/* cockpit drains in the sole */}
      <circle cx="292" cy="160" r="3" fill={INK} />
      <circle cx="292" cy="200" r="3" fill={INK} />
      {/* winches on the coamings */}
      <circle cx="300" cy="102" r="7" fill="#8b98a5" stroke={INK} />
      <circle cx="300" cy="258" r="7" fill="#8b98a5" stroke={INK} />

      {/* cabin top, with the sliding hatch over the companionway at its aft end */}
      <path d="M318 110 L520 116 Q560 120 570 150 L570 210 Q560 240 520 244 L318 250 Z" fill="#f2f6f8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      {[400, 450].map(x => (
        <g key={x}>
          <rect x={x} y="122" width="30" height="9" rx="3" fill="#0f3a5c" opacity=".8" />
          <rect x={x} y="229" width="30" height="9" rx="3" fill="#0f3a5c" opacity=".8" />
        </g>
      ))}
      <rect x="322" y="152" width="70" height="56" rx="4" fill="#dfe8ee" stroke={INK} strokeWidth="1.4" />
      {[164, 176, 188, 200].map(y => (
        <line key={y} x1="330" y1={y} x2="384" y2={y} stroke="#8b98a5" strokeWidth="1.2" />
      ))}
      <path d="M314 160 L322 160 L322 200 L314 200" fill="none" stroke={INK} strokeWidth="1.4" />

      {/* mast, shrouds to the chainplates at the deck edge */}
      <line x1="500" y1="180" x2="497" y2="96" stroke={INK} strokeWidth="1.6" />
      <line x1="500" y1="180" x2="497" y2="264" stroke={INK} strokeWidth="1.6" />
      <rect x="493" y="92" width="8" height="8" rx="1.5" fill="#5f6f7d" stroke={INK} />
      <rect x="493" y="260" width="8" height="8" rx="1.5" fill="#5f6f7d" stroke={INK} />
      <circle cx="500" cy="180" r="10" fill="#8b98a5" stroke={INK} strokeWidth="1.6" />

      {/* foredeck: forehatch, cleat, anchor locker lid and bow roller */}
      <rect x="590" y="162" width="36" height="36" rx="4" fill="#dfe8ee" stroke={INK} strokeWidth="1.2" />
      <rect x="682" y="170" width="28" height="20" rx="4" fill="#f2f6f8" stroke={INK} strokeWidth="1" />
      <rect x="752" y="176" width="16" height="8" rx="3" fill="#8b98a5" stroke={INK} />
      <path d="M664 150 v-6 M664 150 h0 M658 146 h12" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />

      {/* tiller from the rudder head at the transom */}
      <circle cx="92" cy="180" r="6" fill="#33475b" stroke={INK} />
      <line x1="92" y1="180" x2="206" y2="180" stroke="#9b6b3c" strokeWidth="6" strokeLinecap="round" />

      {/* pulpit round the bow, pushpit round the stern */}
      <path d="M690 146 Q720 160 750 180 Q720 200 690 214" fill="none" stroke={RAIL} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M140 94 L98 102 L96 258 L140 266" fill="none" stroke={RAIL} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      {/* lifelines on stanchions, pushpit to pulpit */}
      {[1, -1].map(s => {
        const y = (v: number) => (s === 1 ? v : 360 - v)
        return (
          <g key={s}>
            <path d={`M140 ${y(94)} C300 ${y(76)} 520 ${y(96)} 690 ${y(146)}`} fill="none" stroke={RAIL} strokeWidth="1.4" />
            {POSTS.map(([x, py]) => (
              <circle key={x} cx={x} cy={y(py)} r="4" fill={RAIL} stroke={INK} strokeWidth="1" />
            ))}
          </g>
        )
      })}

      <g className="deck-plan-tags" aria-hidden="true">
        <text x="796" y="186" textAnchor="middle">
          Bow
        </text>
        <text x="44" y="186" textAnchor="middle">
          Stern
        </text>
      </g>

      <Hotspots parts={DECK_PARTS} svg={svg} {...hot} />
      {children}
    </svg>
  )
}
