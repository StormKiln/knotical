/**
 * Boat secured bow-in to a dock, following the course handout's
 * "Securing your boat to a dock" diagram: head dock across the bow, finger dock to port.
 */
export const DOCK_LINES = [
  {
    id: 'primarybow',
    name: 'Primary bow line',
    note: 'Bring it with you',
    def: 'Runs from the bow, through the bow chocks, to a cleat on the dock ahead on the finger side. It holds the bow in position.',
    d: 'M168 64 C150 50 122 34 100 26',
    color: '#1f8a4c',
  },
  {
    id: 'secondarybow',
    name: 'Secondary bow line',
    note: 'Stays on the dock',
    def: 'Runs from the bow, through the bow chocks, to a cleat on the dock ahead on the other side, so the bow is held from both sides. It stays on the dock when you leave.',
    d: 'M172 64 C196 50 228 34 250 26',
    color: '#1f8a4c',
  },
  {
    id: 'spring',
    name: 'Spring line',
    note: 'Bring it with you',
    def: 'Runs from a cleat near the shrouds, aft along the finger dock to a cleat near the stern. It stops the boat surging forward into the dock.',
    d: 'M128 182 C116 250 102 320 90 358',
    color: '#d2232a',
  },
  {
    id: 'travelling',
    name: 'Travelling stern line',
    note: 'Bring it with you',
    def: 'A stern line kept coiled in the cockpit that travels with the boat, so a line is ready wherever you tie up. The handout shows it coiled aboard rather than made fast.',
    d: 'M162 312 a9 15 0 1 0 18 0 a9 15 0 1 0 -18 0 M165 312 a6 11 0 1 0 12 0 a6 11 0 1 0 -12 0',
    color: '#0f8a7a',
  },
  {
    id: 'stern',
    name: 'Stern line',
    note: 'Bring it with you',
    def: 'Runs from the stern cleat to the cleat at the aft end of the finger dock, holding the stern in against the dock.',
    d: 'M140 366 C124 372 104 368 90 362',
    color: '#0f3a5c',
  },
] as const

export function DockLines({ highlight, onPick }: { highlight?: string; onPick?: (id: string) => void }) {
  return (
    <svg viewBox="0 0 300 400" className="dock-lines" role="group" aria-label="Boat secured bow-in to a dock">
      <rect width="300" height="400" rx="12" fill="#cfe6f3" />
      {/* head dock across the bow, finger dock to port */}
      <rect x="0" y="0" width="300" height="34" fill="#e9d5a1" />
      <rect x="20" y="34" width="72" height="366" fill="#e9d5a1" />
      {[...Array(10)].map((_, i) => (
        <line key={`h${i}`} x1={i * 30} x2={i * 30} y1="0" y2="34" stroke="#c8ad6c" />
      ))}
      {[...Array(13)].map((_, i) => (
        <line key={`f${i}`} x1="20" x2="92" y1={34 + i * 30} y2={34 + i * 30} stroke="#c8ad6c" />
      ))}
      {[
        [100, 26],
        [250, 26],
        [86, 360],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x - 6} y={y - 4} width="12" height="8" rx="2" fill="#1c2733" />
      ))}
      {/* boat, bow up */}
      <path d="M180 60 C212 102 222 182 216 292 C214 342 204 372 196 378 L142 378 C134 372 126 342 124 292 C118 182 128 102 160 60 Q170 52 180 60 Z" fill="#fff" stroke="#1c2733" strokeWidth="2" />
      <path d="M150 252 h40 v86 h-40 z" fill="#dfe8ee" stroke="#1c2733" />
      <path d="M146 162 L194 162 L190 242 L150 242 Z" fill="#f2f6f8" stroke="#1c2733" />
      <circle cx="170" cy="154" r="5" fill="#1c2733" />
      {/* fenders on the finger side */}
      {[170, 240, 320].map(y => (
        <rect key={y} x="112" y={y} width="12" height="28" rx="6" fill="#2f63c8" />
      ))}
      {DOCK_LINES.map(l => (
        <g key={l.id} className={`dockline${highlight === l.id ? ' on' : ''}`} onClick={() => onPick?.(l.id)} role="button" tabIndex={onPick ? 0 : -1} aria-label={l.name} onKeyDown={e => e.key === 'Enter' && onPick?.(l.id)}>
          <path d={l.d} fill="none" stroke="transparent" strokeWidth="16" />
          <path d={l.d} fill="none" stroke={l.color} strokeWidth={highlight === l.id ? 5 : 3} strokeLinecap="round" />
        </g>
      ))}
      <text x="56" y="392" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Sans Condensed" fill="#5b4a22">
        Finger dock
      </text>
    </svg>
  )
}
