export const DOCK_LINES = [
  { id: 'primarybow', name: 'Primary bow line', note: 'Bring it with you', def: 'Runs forward from the bow to the dock. It keeps the bow in and stops the boat drifting back.', d: 'M186 58 C150 40 120 30 92 30', color: '#1f8a4c' },
  { id: 'secondarybow', name: 'Secondary bow line', note: 'Stays on the dock', def: 'A second bow line led through the bow chocks to a dock cleat abeam. It is left on the dock, ready for your return.', d: 'M180 62 C150 80 120 96 92 100', color: '#1f8a4c' },
  { id: 'spring', name: 'Spring line', note: 'Bring it with you', def: 'Runs diagonally from a midships cleat aft to the dock. It stops the boat surging forward and lets you pivot off the dock.', d: 'M150 168 C130 215 112 262 92 290', color: '#d2232a' },
  { id: 'travelling', name: 'Travelling stern line', note: 'Bring it with you', def: 'A stern line carried ashore by the crew member stepping off, used to take control of the stern as you come alongside.', d: 'M152 300 C130 280 112 264 92 254', color: '#d2232a' },
  { id: 'stern', name: 'Stern line', note: 'Bring it with you', def: 'Runs aft from the stern to the dock. It keeps the stern in and stops the boat moving forward.', d: 'M172 318 C150 340 120 352 92 356', color: '#0f3a5c' },
] as const

export function DockLines({ highlight, onPick }: { highlight?: string; onPick?: (id: string) => void }) {
  return (
    <svg viewBox="0 0 300 380" className="dock-lines" role="group" aria-label="Boat secured alongside a dock">
      <rect width="300" height="380" rx="12" fill="#cfe6f3" />
      <rect x="20" y="0" width="72" height="380" fill="#e9d5a1" />
      {[...Array(13)].map((_, i) => (
        <line key={i} x1="20" x2="92" y1={i * 30} y2={i * 30} stroke="#c8ad6c" />
      ))}
      {[30, 100, 254, 290, 356].map(y => (
        <rect key={y} x="84" y={y - 5} width="7" height="10" rx="2" fill="#1c2733" />
      ))}
      {/* boat, bow up */}
      <path d="M180 18 C212 60 222 140 216 250 C214 300 204 330 196 336 L142 336 C134 330 126 300 124 250 C118 140 128 60 160 18 Q170 10 180 18 Z" fill="#fff" stroke="#1c2733" strokeWidth="2" transform="translate(0 0)" />
      <path d="M150 210 h40 v80 h-40 z" fill="#dfe8ee" stroke="#1c2733" />
      <path d="M146 120 L194 120 L190 200 L150 200 Z" fill="#f2f6f8" stroke="#1c2733" />
      <circle cx="170" cy="112" r="5" fill="#1c2733" />
      {/* fenders */}
      {[130, 190, 250].map(y => (
        <rect key={y} x="114" y={y} width="12" height="30" rx="6" fill="#0f3a5c" />
      ))}
      {DOCK_LINES.map(l => (
        <g key={l.id} className={`dockline${highlight === l.id ? ' on' : ''}`} onClick={() => onPick?.(l.id)} role="button" tabIndex={onPick ? 0 : -1} aria-label={l.name} onKeyDown={e => e.key === 'Enter' && onPick?.(l.id)}>
          <path d={l.d} fill="none" stroke="transparent" strokeWidth="16" />
          <path d={l.d} fill="none" stroke={l.color} strokeWidth={highlight === l.id ? 5 : 3} strokeLinecap="round" />
        </g>
      ))}
      <text x="56" y="372" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Sans Condensed" fill="#5b4a22">
        Dock
      </text>
    </svg>
  )
}
