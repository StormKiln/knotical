import { useRef, type ReactNode } from 'react'
import { RIG_FRONT_PARTS } from '../content/parts'
import { Hotspots, type HotspotProps } from './Hotspots'

interface Props extends HotspotProps {
  /** drawn on top of the diagram, in its coordinates (the label-the-diagram pins) */
  children?: ReactNode
  /** replaces the default accessible name */
  label?: string
}

const INK = '#1c2733'

/**
 * The rig seen from ahead, looking at the bow: the shrouds on each side, held out by the spreaders, from the tangs
 * on the mast down to turnbuckles and chainplates at the deck edge. The boat's starboard side is on the viewer's
 * left, so the starboard (green) shroud telltale is on the left. Inset: a turnbuckle on its chainplate.
 */
export function RigFront({ children, label, ...hot }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  return (
    <svg ref={svg} viewBox="0 0 520 640" className="boat-profile rig-front" role="group" aria-label={label ?? (hot.anonymous ? 'The rig of a sailboat seen from ahead.' : 'The rig of a sailboat seen from ahead, looking at the bow')}>
      <defs>
        <linearGradient id="rf-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#cfe6f3" />
          <stop offset="1" stopColor="#7fb3d5" />
        </linearGradient>
      </defs>
      <rect x="0" y="526" width="520" height="114" fill="url(#rf-sea)" opacity=".7" />

      {/* hull seen bow-on, keel below */}
      <path d="M246 566 L274 566 L270 632 L250 632 Z" fill="#33475b" stroke={INK} strokeWidth="1.6" />
      <path d="M136 470 L384 470 Q382 522 352 548 Q312 572 260 574 Q208 572 168 548 Q138 522 136 470 Z" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <path d="M150 526 Q260 540 370 526" fill="none" stroke="#0f3a5c" strokeWidth="5" opacity=".85" />
      <line x1="260" y1="470" x2="260" y2="574" stroke={INK} strokeWidth="1" opacity=".5" />
      {/* cabin top and pulpit */}
      <path d="M196 470 L210 440 L310 440 L324 470" fill="#f2f6f8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M176 470 L182 432 L338 432 L344 470" fill="none" stroke="#5f6f7d" strokeWidth="2.4" strokeLinejoin="round" />

      {/* mast */}
      <rect x="255" y="36" width="10" height="404" fill="#8b98a5" stroke={INK} strokeWidth="1.2" />
      {/* spreaders */}
      <line x1="256" y1="206" x2="168" y2="198" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <line x1="264" y1="206" x2="352" y2="198" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {/* tangs: at the masthead for the uppers, under the spreaders for the lowers */}
      <rect x="252" y="46" width="16" height="9" rx="2" fill="#5f6f7d" stroke={INK} />
      <rect x="252" y="212" width="16" height="10" rx="2" fill="#5f6f7d" stroke={INK} />
      {/* upper shrouds over the spreader tips; lower shrouds from under the spreaders */}
      <polyline points="254,52 168,198 150,446" fill="none" stroke={INK} strokeWidth="1.8" />
      <polyline points="266,52 352,198 370,446" fill="none" stroke={INK} strokeWidth="1.8" />
      <line x1="254" y1="220" x2="176" y2="446" stroke={INK} strokeWidth="1.6" />
      <line x1="266" y1="220" x2="344" y2="446" stroke={INK} strokeWidth="1.6" />
      {/* turnbuckles and chainplates at the deck edge */}
      {[150, 176, 344, 370].map(x => (
        <g key={x}>
          <rect x={x - 3.5} y="444" width="7" height="18" rx="2" fill="#8b98a5" stroke={INK} strokeWidth="1" />
          <rect x={x - 3} y="462" width="6" height="20" rx="1.5" fill="#5f6f7d" stroke={INK} strokeWidth="1" />
        </g>
      ))}
      {/* shroud telltales: starboard (green) on the viewer's left, port (red) on the right, streaming in the breeze */}
      <path d="M157 336 q6 -4 11 0 t11 0" fill="none" stroke="#1f8a4c" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M362 336 q6 -4 11 0 t11 0" fill="none" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round" />

      {/* inset: a turnbuckle on its chainplate; turn the body to tighten or ease the shroud */}
      <g aria-hidden="true">
        <circle cx="86" cy="120" r="66" fill="#f4f8fa" stroke="#5f6f7d" strokeWidth="1.2" />
        <line x1="86" y1="56" x2="86" y2="82" stroke={INK} strokeWidth="2" />
        <rect x="80" y="80" width="12" height="10" rx="2" fill="#8b98a5" stroke={INK} />
        <line x1="86" y1="90" x2="86" y2="104" stroke={INK} strokeWidth="3" />
        <rect x="76" y="100" width="20" height="40" rx="6" fill="none" stroke={INK} strokeWidth="2.6" />
        <line x1="86" y1="134" x2="86" y2="150" stroke={INK} strokeWidth="3" />
        <path d="M70 120 a16 7 0 1 0 32 0" fill="none" stroke="#b0157a" strokeWidth="1.6" strokeDasharray="3 3" />
        <path d="M100 118 l3 4 l3 -5" fill="none" stroke="#b0157a" strokeWidth="1.6" />
        <rect x="80" y="148" width="12" height="22" rx="2" fill="#5f6f7d" stroke={INK} />
        <rect x="56" y="168" width="60" height="6" fill="#dfe8ee" stroke={INK} />
      </g>
      <line x1="134" y1="160" x2="148" y2="440" stroke="#5f6f7d" strokeWidth="1" strokeDasharray="3 4" aria-hidden="true" />

      <Hotspots parts={RIG_FRONT_PARTS} svg={svg} {...hot} />
      {children}
    </svg>
  )
}
