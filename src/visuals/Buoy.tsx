import type { BuoyKind } from './spec'
import { blinkFor } from './buoyBlink'

export const C = {
  green: '#1f8a4c',
  /** --port-text: the plate behind a white numeral, so it reaches 4.5:1 (#300) */
  greenText: '#176c3b',
  red: '#d2232a',
  yellow: '#f2c230',
  black: '#1c2733',
  white: '#ffffff',
  orange: '#e8731a',
  ink: '#1c2733',
}

/** Light per buoy. The lamp blinks the rhythm in `label` (buoyBlink.ts, #242); `anim` is no longer used for that. */
export const LIGHT: Partial<Record<BuoyKind, { color: string; anim: string; label: string }>> = {
  port: { color: '#3ee07a', anim: 'fl4', label: 'Fl G 4s (or Q G)' },
  starboard: { color: '#ff4d4d', anim: 'fl4', label: 'Fl R 4s (or Q R)' },
  'port-bif': { color: '#3ee07a', anim: 'fl2-1', label: 'Fl(2+1) G 6s or 10s' },
  'starboard-bif': { color: '#ff4d4d', anim: 'fl2-1', label: 'Fl(2+1) R 6s or 10s' },
  fairway: { color: '#fff7d6', anim: 'moa', label: 'Mo(A) W 6s (or LFl W 10s)' },
  isolated: { color: '#fff7d6', anim: 'fl2', label: 'Fl(2) W 5s or 10s' },
  N: { color: '#fff7d6', anim: 'q', label: 'Q W (or VQ W)' },
  E: { color: '#fff7d6', anim: 'q3', label: 'Q(3) W 10s (or VQ(3) W 5s)' },
  S: { color: '#fff7d6', anim: 'q6', label: 'Q(6)+LFl W 15s (or VQ(6)+LFl W 10s)' },
  W: { color: '#fff7d6', anim: 'q9', label: 'Q(9) W 15s (or VQ(9) W 10s)' },
  cautionary: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
  anchorage: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
  control: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
  hazard: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
  information: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
  keepout: { color: '#ffd84a', anim: 'fl4', label: 'Fl Y 4s' },
}

/**
 * What each aid looks like, in words: the accessible name of the picture (#250). It describes only what a sighted
 * student sees (shape, colours, topmark), never the aid's name, so a picture question doesn't read out its answer.
 * Typed as a string map so aids added on other branches only need an entry here (a test checks every kind has one).
 */
export const BUOY_LOOKS: Record<string, string> = {
  port: 'A green buoy with a flat top',
  starboard: 'A red buoy with a pointed, cone-shaped top',
  'port-bif': 'A green buoy with a flat top and one broad red band around the middle',
  'starboard-bif': 'A red buoy with a pointed top and one broad green band around the middle',
  'port-day': 'A square sign on a post: white, with a green border and a black square in the centre',
  'starboard-day': 'A triangular sign on a post: white, with a red border and a red triangle in the centre',
  'port-junction-day': 'A diamond-shaped sign on a post: white, with a red border and a green square in the centre',
  'starboard-junction-day': 'A diamond-shaped sign on a post: white, with a red border and a red triangle in the centre',
  fairway: 'A buoy with red and white vertical stripes and a single red ball on top',
  isolated: 'A black buoy with one broad red band and two black balls on top',
  N: 'A buoy, black over yellow, with two black cones on top, both pointing up',
  E: 'A black buoy with a broad yellow band in the middle and two black cones on top, pointing away from each other',
  S: 'A buoy, yellow over black, with two black cones on top, both pointing down',
  W: 'A yellow buoy with a broad black band in the middle and two black cones on top, pointing towards each other',
  cautionary: 'A plain yellow buoy with a yellow X on top',
  anchorage: 'A yellow buoy with a black anchor symbol on it',
  swimming: 'A plain, slender white buoy',
  mooring: 'A low, round white buoy with its top third orange and a ring on top',
  hazard: 'A white buoy with two orange bands and an orange diamond between them',
  keepout: 'A white buoy with two orange bands and, between them, an orange diamond with a cross inside it',
  control: 'A white buoy with two orange bands and an orange circle between them',
  information: 'A white buoy with two orange bands and an orange square between them',
  diving: 'A small white buoy flying a red flag with a white diagonal stripe',
  odas: 'A large yellow buoy carrying instruments on a mast, with a yellow X on top and the letters ODAS on it',
}

/** The picture's accessible name: what it looks like, plus its number if it carries one. */
export const buoyLook = (kind: BuoyKind, num?: number) => `${BUOY_LOOKS[kind] ?? 'A navigation aid'}${num !== undefined ? `, numbered ${num}` : ''}`

interface Props {
  kind: BuoyKind
  num?: number
  size?: number
  lit?: boolean
  className?: string
  /** accessible name; defaults to the neutral description in BUOY_LOOKS */
  label?: string
}

const Cone = ({ x, y, up, fill = C.black }: { x: number; y: number; up: boolean; fill?: string }) =>
  up ? <path d={`M${x - 8} ${y + 7} L${x} ${y - 7} L${x + 8} ${y + 7} Z`} fill={fill} /> : <path d={`M${x - 8} ${y - 7} L${x} ${y + 7} L${x + 8} ${y - 7} Z`} fill={fill} />

export function Buoy({ kind, num, size = 120, lit = true, className, label }: Props) {
  const light = LIGHT[kind]
  const id = `b${kind}${num ?? ''}`.replace(/[^a-z0-9]/gi, '')
  return (
    <svg viewBox="0 0 100 170" width={size * 0.6} height={size} className={className} role="img" aria-label={label ?? buoyLook(kind, num)}>
      <defs>
        <clipPath id={`${id}clip`}>
          <rect x="0" y="0" width="100" height="137" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}clip)`}>{body(kind, num)}</g>
      {/* water */}
      <ellipse cx="50" cy="141" rx="46" ry="9" fill="#7fb3d5" opacity=".6" className="buoy-water" />
      <path d="M14 141 Q24 136 34 141 T54 141 T74 141 T88 141" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".85" />
      {/* can and nun shapes are the unlit buoys; lit lateral buoys are pillars or spars, so no light here */}
      {lit && light && !UNLIT_SHAPES.includes(kind) && <Lamp color={light.color} label={light.label} />}
    </svg>
  )
}

function Lamp({ color, label }: { color: string; label: string }) {
  const b = blinkFor(label)
  return (
    <>
      <style>{b.css}</style>
      <circle cx="50" cy="36" r="9" fill={color} className="buoy-light" style={{ filter: `drop-shadow(0 0 6px ${color})`, animationName: b.name, animationDuration: `${b.seconds}s`, animationIterationCount: 'infinite', animationTimingFunction: 'linear' }} />
    </>
  )
}

const UNLIT_SHAPES: BuoyKind[] = ['port', 'starboard', 'port-bif', 'starboard-bif']


function body(kind: BuoyKind, num?: number) {
  switch (kind) {
    case 'port':
    case 'port-bif':
      return (
        <g>
          <rect x="28" y="58" width="44" height="82" rx="2" fill={C.green} stroke={C.ink} strokeWidth="1.5" />
          {kind === 'port-bif' && <rect x="28" y="84" width="44" height="18" fill={C.red} />}
          <rect x="28" y="58" width="44" height="6" fill="#00000022" />
          {num !== undefined && kind === 'port' && <rect x="31" y="85" width="38" height="25" rx="3" fill={C.greenText} />}
          {num !== undefined && kind === 'port' && (
            <text x="50" y="104" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="IBM Plex Sans Condensed">
              {num}
            </text>
          )}
        </g>
      )
    case 'starboard':
    case 'starboard-bif':
      return (
        <g>
          <path d="M28 140 V82 L50 46 L72 82 V140 Z" fill={C.red} stroke={C.ink} strokeWidth="1.5" strokeLinejoin="round" />
          {kind === 'starboard-bif' && <rect x="28" y="92" width="44" height="18" fill={C.green} />}
          {num !== undefined && kind === 'starboard' && (
            <text x="50" y="112" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="IBM Plex Sans Condensed">
              {num}
            </text>
          )}
        </g>
      )
    case 'port-day':
      return (
        <g>
          <rect x="47" y="70" width="6" height="72" fill="#8a6a43" stroke={C.ink} strokeWidth="1" />
          <rect x="24" y="22" width="52" height="52" fill={C.white} stroke={C.green} strokeWidth="7" />
          <rect x="24" y="22" width="52" height="52" fill="none" stroke={C.ink} strokeWidth="1" />
          <rect x="39" y="37" width="22" height="22" fill={C.black} />
        </g>
      )
    case 'starboard-day':
      return (
        <g>
          <rect x="47" y="70" width="6" height="72" fill="#8a6a43" stroke={C.ink} strokeWidth="1" />
          <path d="M18 74 L50 16 L82 74 Z" fill={C.white} stroke={C.red} strokeWidth="7" strokeLinejoin="round" />
          <path d="M37 64 L50 40 L63 64 Z" fill={C.red} />
        </g>
      )
    case 'port-junction-day':
    case 'starboard-junction-day':
      return (
        <g>
          <rect x="47" y="72" width="6" height="70" fill="#8a6a43" stroke={C.ink} strokeWidth="1" />
          <path d="M50 12 L84 46 L50 80 L16 46 Z" fill={C.white} stroke={C.red} strokeWidth="7" strokeLinejoin="round" />
          {kind === 'port-junction-day' ? <rect x="40" y="36" width="20" height="20" fill={C.green} /> : <path d="M38 56 L50 34 L62 56 Z" fill={C.red} />}
        </g>
      )
    case 'fairway':
      return (
        <g>
          <Pillar fills={[C.white]} />
          {[0, 1, 2].map(i => (
            <rect key={i} x={33 + i * 12} y="66" width="6" height="74" fill={C.red} />
          ))}
          <circle cx="50" cy="20" r="9" fill={C.red} />
          <line x1="50" y1="29" x2="50" y2="42" stroke={C.ink} strokeWidth="2" />
        </g>
      )
    case 'isolated':
      return (
        <g>
          <Pillar fills={[C.black, C.red, C.black]} />
          <circle cx="50" cy="8" r="6" fill={C.black} />
          <circle cx="50" cy="22" r="6" fill={C.black} />
          <line x1="50" y1="28" x2="50" y2="42" stroke={C.ink} strokeWidth="2" />
        </g>
      )
    case 'N':
    case 'S':
    case 'E':
    case 'W': {
      const fills = { N: [C.black, C.yellow], S: [C.yellow, C.black], E: [C.black, C.yellow, C.black], W: [C.yellow, C.black, C.yellow] }[kind]
      const cones = { N: [true, true], S: [false, false], E: [true, false], W: [false, true] }[kind]
      return (
        <g>
          <Pillar fills={fills} />
          <Cone x={50} y={9} up={cones[0]} />
          <Cone x={50} y={25} up={cones[1]} />
          <line x1="50" y1="32" x2="50" y2="42" stroke={C.ink} strokeWidth="2" />
        </g>
      )
    }
    case 'cautionary':
    case 'anchorage':
      return (
        <g>
          <Pillar fills={[C.yellow]} />
          {kind === 'anchorage' && <Anchor x={50} y={100} />}
          {kind === 'cautionary' && (
            <g stroke={C.yellow} strokeWidth="5" strokeLinecap="round">
              <line x1="42" y1="10" x2="58" y2="26" />
              <line x1="58" y1="10" x2="42" y2="26" />
            </g>
          )}
        </g>
      )
    case 'swimming':
      return <rect x="40" y="40" width="20" height="100" rx="3" fill={C.white} stroke={C.ink} strokeWidth="1.5" />
    case 'mooring':
      return (
        <g>
          <path d="M20 140 Q20 112 50 108 Q80 112 80 140 Z" fill={C.white} stroke={C.ink} strokeWidth="1.5" />
          <path d="M28 118 Q50 104 72 118 L70 112 Q50 98 30 112 Z" fill={C.orange} />
          <circle cx="50" cy="100" r="5" fill="none" stroke={C.ink} strokeWidth="2" />
        </g>
      )
    case 'diving':
      return (
        <g>
          <line x1="50" y1="106" x2="50" y2="26" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />
          <g className="buoy-flag">
            <path d="M51 27 H83 V51 H51 Z" fill={C.red} stroke={C.ink} strokeWidth="1" />
            <path d="M51 27 L57 27 L83 46 L83 51 L77 51 L51 32 Z" fill={C.white} />
          </g>
          <path d="M32 140 V110 Q32 104 50 104 Q68 104 68 110 V140 Z" fill={C.white} stroke={C.ink} strokeWidth="1.5" />
          <ellipse cx="50" cy="110" rx="18" ry="4" fill="none" stroke={C.ink} strokeWidth="1" opacity=".5" />
        </g>
      )
    case 'odas':
      return (
        <g>
          <path d="M12 140 Q12 120 28 117 H72 Q88 120 88 140 Z" fill={C.yellow} stroke={C.ink} strokeWidth="1.5" />
          <path d="M36 117 L41 80 H59 L64 117 Z" fill={C.yellow} stroke={C.ink} strokeWidth="1.5" strokeLinejoin="round" />
          <text x="50" y="134" textAnchor="middle" fontSize="11" fontWeight="700" fill={C.ink} fontFamily="IBM Plex Sans Condensed">
            ODAS
          </text>
          <line x1="50" y1="80" x2="50" y2="34" stroke={C.ink} strokeWidth="2" />
          <line x1="34" y1="54" x2="66" y2="54" stroke={C.ink} strokeWidth="1.5" />
          {/* anemometer cups and wind vane: the instruments that report wind and weather */}
          <g className="buoy-anemo" style={{ transformOrigin: '34px 48px' }}>
            <line x1="28" y1="48" x2="40" y2="48" stroke={C.ink} strokeWidth="1.2" />
            <circle cx="28" cy="48" r="2.6" fill={C.ink} />
            <circle cx="40" cy="48" r="2.6" fill={C.ink} />
          </g>
          <line x1="34" y1="54" x2="34" y2="48" stroke={C.ink} strokeWidth="1.2" />
          <path d="M66 54 V46 M60 46 H72 L70 42 Z" fill={C.ink} stroke={C.ink} strokeWidth="1.2" strokeLinejoin="round" />
          <g stroke={C.ink} strokeWidth="7" strokeLinecap="round">
            <line x1="42" y1="12" x2="58" y2="28" />
            <line x1="58" y1="12" x2="42" y2="28" />
          </g>
          <g stroke={C.yellow} strokeWidth="4.5" strokeLinecap="round">
            <line x1="42" y1="12" x2="58" y2="28" />
            <line x1="58" y1="12" x2="42" y2="28" />
          </g>
        </g>
      )
    case 'hazard':
    case 'keepout':
    case 'control':
    case 'information':
      return (
        <g>
          <Pillar fills={[C.white]} />
          <rect x="30" y="66" width="40" height="7" fill={C.orange} />
          <rect x="30" y="128" width="40" height="7" fill={C.orange} />
          <g transform="translate(50 100)" stroke={C.orange} strokeWidth="4" fill="none">
            {kind === 'information' && <rect x="-11" y="-11" width="22" height="22" />}
            {kind === 'control' && <circle r="12" />}
            {kind === 'hazard' && <path d="M0 -15 L15 0 L0 15 L-15 0 Z" />}
            {kind === 'keepout' && (
              <>
                <path d="M0 -15 L15 0 L0 15 L-15 0 Z" />
                <path d="M-7 0 H7 M0 -7 V7" strokeWidth="4" />
              </>
            )}
          </g>
        </g>
      )
  }
}

function Pillar({ fills }: { fills: string[] }) {
  const top = 62
  const h = 78 / fills.length
  return (
    <g>
      <rect x="42" y="30" width="16" height="34" fill="#9aa7b3" stroke={C.ink} strokeWidth="1.2" />
      <line x1="42" y1="38" x2="58" y2="52" stroke={C.ink} strokeWidth="1" />
      <line x1="58" y1="38" x2="42" y2="52" stroke={C.ink} strokeWidth="1" />
      {fills.map((f, i) => (
        <rect key={i} x="30" y={top + i * h} width="40" height={h + 0.5} fill={f} />
      ))}
      <rect x="30" y={top} width="40" height="78" fill="none" stroke={C.ink} strokeWidth="1.5" />
      <path d="M22 140 L30 128 H70 L78 140 Z" fill={fills[fills.length - 1]} stroke={C.ink} strokeWidth="1.5" />
    </g>
  )
}

function Anchor({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={C.ink} strokeWidth="3" fill="none" strokeLinecap="round">
      <circle cy="-16" r="4" />
      <line y1="-12" y2="14" />
      <line x1="-8" y1="-6" x2="8" y2="-6" />
      <path d="M-12 4 Q-10 16 0 16 Q10 16 12 4" />
    </g>
  )
}
