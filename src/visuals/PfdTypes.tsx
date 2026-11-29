import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'

/**
 * PFD or lifejacket? Both count as the required "PFD or lifejacket", but they are built for different jobs.
 * Taught from Transport Canada's Safe Boating Guide, not the course deck.
 */

const INK = '#1c2733'

interface Kind {
  id: 'lifejacket' | 'pfd' | 'inflatable'
  name: string
  /** relative buoyancy for the meter, 0–1 (illustrative, not a rating) */
  float: number
  turns: string
  points: string[]
}

export const PFD_KINDS: Kind[] = [
  {
    id: 'lifejacket',
    name: 'Lifejacket',
    float: 0.95,
    turns: 'Turns most wearers face-up',
    points: ['More buoyancy, much of it at the front and behind the head', 'Keyhole (over the head) or vest style', 'Red, orange or yellow, to be seen'],
  },
  {
    id: 'pfd',
    name: 'PFD (personal flotation device)',
    float: 0.62,
    turns: 'Not designed to turn you over',
    points: ['Less buoyancy, cut for comfort and active sailing', 'Vest style, easy to wear all day', 'Many colours; bright ones are easier to spot'],
  },
  {
    id: 'inflatable',
    name: 'Inflatable PFD',
    float: 0.85,
    turns: 'Floats you only once inflated',
    points: ['Only for people 16 or older and over 36.3 kg', 'Some count as required gear only when worn: read the label', 'Check the gas cylinder and indicator; re-arm after it fires'],
  },
]

function Garment({ id }: { id: Kind['id'] }) {
  if (id === 'lifejacket')
    return (
      <g strokeLinejoin="round">
        <path d="M30 20 Q30 6 50 6 Q70 6 70 20 L70 34 Q60 30 50 40 Q40 30 30 34 Z" fill="#f26b1d" stroke={INK} strokeWidth="2" />
        <path d="M24 34 Q40 28 50 42 Q60 28 76 34 L80 92 Q50 104 20 92 Z" fill="#f26b1d" stroke={INK} strokeWidth="2" />
        <ellipse cx="50" cy="26" rx="10" ry="8" fill="#e6f1f8" stroke={INK} strokeWidth="1.6" />
        <path d="M28 62 H72" stroke={INK} strokeWidth="4" />
        <rect x="45" y="58" width="10" height="8" rx="2" fill="#f2c230" stroke={INK} strokeWidth="1.2" />
        <path d="M34 44 Q36 70 34 88 M66 44 Q64 70 66 88" fill="none" stroke="#c2510f" strokeWidth="1.6" />
        <rect x="56" y="72" width="12" height="8" rx="1.5" fill="#fff" stroke="#9aa9b5" />
      </g>
    )
  if (id === 'pfd')
    return (
      <g strokeLinejoin="round">
        <path d="M31 14 L42 10 Q50 22 58 10 L69 14 L79 34 L77 92 Q50 99 23 92 L21 34 Z" fill="#2f86c8" stroke={INK} strokeWidth="2" />
        <path d="M21 34 Q30 38 32 50 L32 90 M79 34 Q70 38 68 50 L68 90" fill="none" stroke="#1d5f93" strokeWidth="2" />
        <path d="M50 26 V95" stroke={INK} strokeWidth="2" strokeDasharray="2.5 2" />
        <rect x="22" y="62" width="56" height="4.5" fill={INK} />
        <rect x="45" y="60" width="10" height="8" rx="2" fill="#f2c230" stroke={INK} strokeWidth="1.2" />
        <rect x="56" y="74" width="12" height="8" rx="1.5" fill="#fff" stroke="#9aa9b5" />
        <path d="M30 40 L60 40" stroke="#f26b1d" strokeWidth="3" opacity=".9" />
      </g>
    )
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g className="pfd-inflate">
        <path d="M28 18 Q28 6 50 6 Q72 6 72 18 L74 62 Q74 74 60 74 L56 74 Q54 56 50 56 Q46 56 44 74 L40 74 Q26 74 26 62 Z" fill="#f2c230" stroke={INK} strokeWidth="2" />
        <ellipse cx="50" cy="22" rx="10" ry="8" fill="#e6f1f8" stroke={INK} strokeWidth="1.6" />
      </g>
      <path d="M30 26 Q28 60 36 82 L64 82 Q72 60 70 26" fill="none" stroke="#7d2a8a" strokeWidth="6" />
      <path d="M24 84 H76" stroke={INK} strokeWidth="4" />
      <rect x="44" y="80" width="12" height="9" rx="2" fill="#9aa9b5" stroke={INK} strokeWidth="1.2" />
      <path d="M66 86 L72 98" stroke={INK} strokeWidth="2" />
      <circle cx="73" cy="99" r="3" fill="#f2c230" stroke={INK} />
    </g>
  )
}

/** One garment on its round backdrop, for the label tiles. */
export function PfdIcon({ id, size = 88 }: { id: Kind['id']; size?: number }) {
  return (
    <svg viewBox="0 0 100 104" width={size} height={(size * 104) / 100} aria-hidden="true">
      <circle cx="50" cy="54" r="48" fill="#e6f1f8" />
      <Garment id={id} />
    </svg>
  )
}

/** Three garments side by side, each with a buoyancy meter and the points that set it apart. */
export function PfdTypes() {
  const reduce = useReducedMotion() ?? false
  return (
    <ul className={`pfd-types${reduce ? '' : ' live'}`} aria-label="Lifejacket, PFD and inflatable PFD compared">
      {PFD_KINDS.map((k, i) => (
        <motion.li key={k.id} className={`pfd-card pfd-${k.id}`} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.12 }}>
          <svg viewBox="0 0 100 104" aria-hidden="true">
            <circle cx="50" cy="54" r="48" fill="#e6f1f8" />
            <Garment id={k.id} />
          </svg>
          <p className="pfd-name">{k.name}</p>
          <div className="pfd-meter" role="img" aria-label={`Buoyancy: ${k.float > 0.9 ? 'most' : k.float > 0.7 ? 'high, once inflated' : 'less'}`}>
            <span>Buoyancy</span>
            <span className="pfd-bar">
              <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: k.float }} transition={{ delay: reduce ? 0 : 0.3 + i * 0.12, duration: 0.7, ease: 'easeOut' }} style={{ transformOrigin: 'left', scaleX: reduce ? k.float : undefined }} />
            </span>
          </div>
          <p className={`pfd-turns${k.id === 'lifejacket' ? ' yes' : ''}`}>{k.turns}</p>
          <ul className="pfd-points">
            {k.points.map(p => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </motion.li>
      ))}
    </ul>
  )
}

/** The lesson figure, with its source. */
export function PfdFigure() {
  return (
    <figure className="figure">
      <PfdTypes />
      <figcaption>Either a PFD or a lifejacket meets the requirement, if it is approved, the right size and in good condition. A lifejacket is built to turn you face-up; a PFD trades some of that for comfort, which is why it gets worn. Buoyancy bars compare, they are not ratings. Source: Transport Canada, Safe Boating Guide.</figcaption>
    </figure>
  )
}
