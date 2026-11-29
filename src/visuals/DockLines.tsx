import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { MotionValue } from 'framer-motion'

export type DockLayout = 'bowin' | 'alongside'

/** The four ways a boat lying alongside can move if the lines that hold it are cast off. */
export type DockMove = 'away' | 'bowout' | 'sternout' | 'forward' | 'back'

export interface DockLine {
  id: string
  name: string
  note: string
  def: string
  /** the picture it belongs to */
  layout: DockLayout
  /** the path, in that picture's own units */
  d: string
  color: string
  /** where it runs in the picture, in words, without naming it: the quiz picture's accessible description (#250) */
  look: string
  /** the movements this line is what stops (alongside layout) */
  stops?: readonly DockMove[]
}

/**
 * Every dock line the app draws, from both pictures. The bow-in finger-dock lines follow the course handout's
 * "Securing your boat to a dock" diagram (head dock across the bow, finger dock to port); the alongside lines
 * follow the Part B deck's "Docking terms" slide: breast lines roughly square to the boat, crossed spring lines.
 */
export const DOCK_LINES: readonly DockLine[] = [
  {
    id: 'primarybow',
    look: 'from the bow, forward and to the left, to the head dock on the finger-dock side',
    name: 'Primary bow line',
    note: 'Bring it with you',
    def: 'Runs from the bow, through the bow chocks, to a cleat on the dock ahead on the finger side. It holds the bow in position.',
    d: 'M168 64 C150 50 122 34 100 26',
    color: '#1f8a4c',
    layout: 'bowin',
  },
  {
    id: 'secondarybow',
    look: 'from the bow, forward and to the right, to the far side of the head dock',
    name: 'Secondary bow line',
    note: 'Stays on the dock',
    def: 'Runs from the bow, through the bow chocks, to a cleat on the dock ahead on the other side, so the bow is held from both sides. It stays on the dock when you leave.',
    d: 'M172 64 C196 50 228 34 250 26',
    color: '#1f8a4c',
    layout: 'bowin',
  },
  {
    id: 'spring',
    look: 'from a cleat near the middle of the boat, back along the finger dock to its far end',
    name: 'Spring line',
    note: 'Bring it with you',
    def: 'Runs from a cleat near the shrouds, aft along the finger dock to a cleat near the stern. It stops the boat surging forward into the dock.',
    d: 'M128 182 C116 250 102 320 90 358',
    color: '#d2232a',
    layout: 'bowin',
  },
  {
    id: 'travelling',
    look: 'a line lying coiled in the cockpit, not tied to the dock',
    name: 'Travelling stern line',
    note: 'Bring it with you',
    def: 'A stern line kept coiled in the cockpit that travels with the boat, so a line is ready wherever you tie up. The handout shows it coiled aboard rather than made fast.',
    d: 'M162 312 a9 15 0 1 0 18 0 a9 15 0 1 0 -18 0 M165 312 a6 11 0 1 0 12 0 a6 11 0 1 0 -12 0',
    color: '#0f8a7a',
    layout: 'bowin',
  },
  {
    id: 'stern',
    look: 'from the stern, a short way across to the end of the finger dock',
    name: 'Stern line',
    note: 'Bring it with you',
    def: 'Runs from the stern cleat to the cleat at the aft end of the finger dock, holding the stern in against the dock.',
    d: 'M140 366 C124 372 104 368 90 362',
    color: '#0f3a5c',
    layout: 'bowin',
  },
  {
    id: 'breastbow',
    look: 'from the bow, straight across to the dock, square to the boat',
    name: 'Bow breast line',
    note: 'Holds the bow in',
    def: 'A breast line runs roughly square to the boat (about 90° to the centreline) from a bow cleat straight across to the dock. It holds the bow in against the dock and stops it swinging away.',
    layout: 'alongside',
    d: 'M80 88 L80 40',
    color: '#1f8a4c',
    stops: ['bowout', 'away'],
  },
  {
    id: 'breaststern',
    look: 'from the stern, straight across to the dock, square to the boat',
    name: 'Stern breast line',
    note: 'Holds the stern in',
    def: 'The other breast line, from a stern cleat straight across to the dock (about 90° to the centreline). It holds the stern in against the dock and stops it swinging away.',
    layout: 'alongside',
    d: 'M338 72 L338 40',
    color: '#1f8a4c',
    stops: ['sternout', 'away'],
  },
  {
    id: 'forwardspring',
    look: 'from a cleat behind the middle of the boat, at an angle forward to the dock',
    name: 'Forward spring line',
    note: 'Leads forward; stops backing',
    def: 'A spring line leads at an angle along the dock rather than across it. This one runs from a cleat aft of amidships forward to the dock, and stops the boat moving backwards along the dock.',
    layout: 'alongside',
    d: 'M262 72 L150 40',
    color: '#d2232a',
    stops: ['back'],
  },
  {
    id: 'aftspring',
    look: 'from a cleat ahead of the middle of the boat, at an angle back to the dock',
    name: 'Aft spring line',
    note: 'Leads aft; stops surging',
    def: 'A spring line at an angle along the dock. This one runs from a cleat forward of amidships aft to the dock, crossing the first, and stops the boat moving forward along the dock.',
    layout: 'alongside',
    d: 'M140 74 L252 40',
    color: '#d2232a',
    stops: ['forward'],
  },
]

export const lineById = (id: string): DockLine | undefined => DOCK_LINES.find(l => l.id === id)
export const linesOf = (layout: DockLayout) => DOCK_LINES.filter(l => l.layout === layout)

/** Fenders on the alongside picture: where each hangs, between the hull and the dock. */
export const FENDERS = [
  { id: 'fender1', x: 120 },
  { id: 'fender2', x: 205 },
  { id: 'fender3', x: 296 },
] as const

export const FENDER_DEF = 'Fenders are inflated rubber cushions hung over the side between the hull and the dock to protect the hull. Hang them where the hull will touch, around the widest part of the boat, just clear of the water.'

interface Props {
  layout?: DockLayout
  highlight?: string
  onPick?: (id: string) => void
  /** alongside only: lines that have been cast off, drawn as faint dashed ghosts, and fenders taken in */
  removed?: ReadonlySet<string>
  /** alongside only: an SVG transform for the boat (and its fenders), to show it drifting. A motion value is
   * written straight to the element each frame, without re-rendering the diagram (#297). */
  boatTransform?: string | MotionValue<string | undefined>
  /** alongside only: fenders whose place is now hull against dock, flashed red */
  scrapes?: readonly string[]
  /** alongside only: the arrow showing the push on the boat */
  push?: DockMove | null
  /** label-the-diagram pins go here */
  children?: ReactNode
  label?: string
}

const onKey = (fn?: () => void) => (e: KeyboardEvent<SVGGElement>) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn?.()
  }
}

/** The arrow a gust or current makes on the boat: which way it is being pushed. */
export const PUSH_ARROW: Record<DockMove, { d: string; x: number; y: number }> = {
  away: { d: 'M200 172 L200 184 M190 176 L200 186 L210 176', x: 200, y: 168 },
  bowout: { d: 'M60 172 L60 184 M50 176 L60 186 L70 176', x: 60, y: 168 },
  sternout: { d: 'M340 172 L340 184 M330 176 L340 186 L350 176', x: 340, y: 168 },
  forward: { d: 'M214 119 L168 119 M180 109 L168 119 L180 129', x: 191, y: 150 },
  back: { d: 'M186 119 L232 119 M220 109 L232 119 L220 129', x: 209, y: 150 },
}

/** A group whose transform is a fixed string, or a motion value applied directly to the DOM as it changes. */
function MovingG({ transform, children }: { transform?: string | MotionValue<string | undefined>; children: ReactNode }) {
  const ref = useRef<SVGGElement>(null)
  const live = typeof transform === 'object' ? transform : undefined
  useEffect(() => {
    if (!live) return
    const apply = (v: string | undefined) => {
      if (v) ref.current?.setAttribute('transform', v)
      else ref.current?.removeAttribute('transform')
    }
    apply(live.get())
    return live.on('change', apply)
  }, [live])
  return (
    <g ref={ref} transform={live ? undefined : (transform as string | undefined)}>
      {children}
    </g>
  )
}

function Alongside({ highlight, onPick, removed, boatTransform, scrapes = [], push, children }: Props) {
  const gone = removed ?? new Set<string>()
  const lines = linesOf('alongside')
  return (
    <>
      <rect x="0" y="-26" width="400" height="66" fill="#e9d5a1" />
      {[...Array(14)].map((_, i) => (
        <line key={i} x1={i * 30} x2={i * 30} y1="-26" y2="36" stroke="#c8ad6c" />
      ))}
      <rect x="0" y="36" width="400" height="4" fill="#b99a55" />
      <text x="392" y="-8" textAnchor="end" fontSize="12" fontFamily="IBM Plex Sans Condensed" fill="#5b4a22">
        Dock
      </text>
      {[80, 150, 252, 338].map(x => (
        <rect key={x} x={x - 6} y="32" width="12" height="8" rx="2" fill="#1c2733" />
      ))}
      <MovingG transform={boatTransform}>
        <path d="M22 119 C54 87 130 72 210 72 L344 72 C364 72 374 84 374 100 L374 138 C374 154 364 166 344 166 L210 166 C130 166 54 151 22 119 Z" fill="#fff" stroke="#1c2733" strokeWidth="2" />
        <path d="M120 100 L282 100 L292 119 L282 138 L120 138 L110 119 Z" fill="#f2f6f8" stroke="#1c2733" />
        <path d="M296 94 h56 v50 h-56 z" fill="#dfe8ee" stroke="#1c2733" />
        <circle cx="94" cy="119" r="5" fill="#1c2733" />
        {FENDERS.filter(f => !gone.has(f.id)).map(f => (
          <rect key={f.id} x={f.x - 7} y="43" width="14" height="30" rx="7" fill="#2f63c8" stroke="#1c3f8a" />
        ))}
        {/* the cleats the lines are made fast to */}
        {[[80, 88], [338, 72], [262, 72], [140, 74]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="3.4" fill="#1c2733" />
        ))}
      </MovingG>
      {scrapes.map(id => {
        const f = FENDERS.find(x => x.id === id)!
        return (
          <g key={id} className="dock-scrape" aria-hidden="true">
            <circle cx={f.x} cy="44" r="13" fill="#d2232a" opacity=".28" />
            <path d={`M${f.x - 8} 38 l16 12 M${f.x + 8} 38 l-16 12`} stroke="#d2232a" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )
      })}
      {lines.map(l => {
        const off = gone.has(l.id)
        const on = highlight === l.id
        return (
          <g key={l.id} className={`dockline${on ? ' on' : ''}${off ? ' off' : ''}`} onClick={() => onPick?.(l.id)} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : -1} aria-label={onPick ? `${l.name}${off ? ', cast off' : ''}` : undefined} aria-pressed={onPick && removed ? off : undefined} onKeyDown={onKey(() => onPick?.(l.id))}>
            <path d={l.d} fill="none" stroke="transparent" strokeWidth="26" />
            <path d={l.d} fill="none" stroke={l.color} strokeWidth={on ? 5 : 3.5} strokeLinecap="round" strokeDasharray={off ? '2 7' : undefined} opacity={off ? 0.35 : 1} />
          </g>
        )
      })}
      {FENDERS.map((f, i) => {
        const on = highlight === 'fender' || highlight === f.id
        return (
          <g key={`hit${f.id}`} className={`dockline dock-fender-hit${on ? ' on' : ''}`} onClick={() => onPick?.(f.id)} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : -1} aria-label={onPick ? `Fender ${i + 1}${gone.has(f.id) ? ', taken in' : ''}` : undefined} aria-pressed={onPick && removed ? gone.has(f.id) : undefined} onKeyDown={onKey(() => onPick?.(f.id))}>
            {/* invisible hit area: about 36×41px at phone width (#287) */}
            <rect x={f.x - 22} y="32" width="44" height="50" fill="transparent" />
            <rect x={f.x - 14} y="38" width="28" height="38" rx="6" fill={on ? 'rgba(176,21,122,.16)' : 'transparent'} stroke={on ? '#b0157a' : 'none'} strokeWidth="2" />
          </g>
        )
      })}
      {push && (
        <g className="dock-push" aria-hidden="true">
          <path d={PUSH_ARROW[push].d} fill="none" stroke="#b0157a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <text x={PUSH_ARROW[push].x} y={PUSH_ARROW[push].y} textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans Condensed" fill="#b0157a">
            gust or current
          </text>
        </g>
      )}
      {children}
    </>
  )
}

/** For a picture with no picking: say which line (or the fenders) is highlighted, by where it runs. */
const highlightText = (highlight?: string) => {
  if (!highlight) return ''
  if (highlight.startsWith('fender')) return '. Highlighted: the cushions hanging between the hull and the dock'
  const l = lineById(highlight)
  return l ? `. Highlighted: the line running ${l.look}` : ''
}

export function DockLines({ layout = 'bowin', highlight, onPick, label, ...rest }: Props) {
  const hl = onPick ? '' : highlightText(highlight)
  if (layout === 'alongside') {
    return (
      <svg viewBox="0 -26 400 216" className="dock-lines dock-alongside" role="group" aria-label={label ?? `Boat lying alongside a dock, seen from above, bow to the left${hl}`}>
        <rect y="-26" width="400" height="216" rx="12" fill="#cfe6f3" />
        <Alongside highlight={highlight} onPick={onPick} {...rest} />
      </svg>
    )
  }
  const lines = linesOf('bowin')
  return (
    <svg viewBox="0 0 300 400" className="dock-lines" role="group" aria-label={`Boat secured bow-in to a dock, seen from above: head dock across the bow, finger dock on the left${hl}`}>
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
      {lines.map(l => (
        <g key={l.id} className={`dockline${highlight === l.id ? ' on' : ''}`} onClick={() => onPick?.(l.id)} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : -1} aria-label={onPick ? l.name : undefined} onKeyDown={onKey(() => onPick?.(l.id))}>
          <path d={l.d} fill="none" stroke="transparent" strokeWidth="32" />
          <path d={l.d} fill="none" stroke={l.color} strokeWidth={highlight === l.id ? 5 : 3} strokeLinecap="round" />
        </g>
      ))}
      <text x="56" y="392" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Sans Condensed" fill="#5b4a22">
        Finger dock
      </text>
    </svg>
  )
}
