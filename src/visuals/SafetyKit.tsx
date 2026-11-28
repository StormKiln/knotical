import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Segmented } from '../components/ui'

/**
 * The required safety kit, drawn as the course draws it (Section II deck, slide 6): ten numbered pictures of the
 * Transport Canada equipment for a 6–9 m sailboat. Original drawings, not the deck's clip-art. The same icons draw
 * the 6–9 m vs 9–12 m comparison and the label-the-diagram question (`label:kit`).
 */

export type KitId = 'pfd' | 'heaving' | 'reboard' | 'anchor' | 'bailer' | 'extinguisher' | 'flashlight' | 'flares' | 'sound' | 'navlights' | 'compass' | 'radar'

export interface KitItem {
  id: KitId
  /** the name shown under the picture and first in the word bank */
  name: string
  /** other names the exam accepts */
  aka: string[]
  /** the 6–9 m rule (handout checklist and deck slide 7), in a line */
  small: string
  /** the 9–12 m rule */
  large: string
  /** what changes over 9 m, if anything */
  change?: string
}

/** The deck's ten numbered pictures, in the deck's order, then the two list items the slide doesn't draw. */
export const KIT: KitItem[] = [
  { id: 'pfd', name: 'PFD or lifejacket', aka: ['PFD', 'PFDs', 'lifejacket', 'lifejackets', 'life jacket', 'personal flotation device', 'personal flotation devices', 'PFD lifejacket'], small: 'One of the right size for each person aboard', large: 'One of the right size for each person aboard' },
  { id: 'heaving', name: 'Heaving line or lifebuoy', aka: ['heaving line', 'buoyant heaving line', 'throw line', 'throwing line', 'lifebuoy', 'life buoy', 'life ring', 'lifering', 'ring buoy', 'heaving line and lifebuoy'], small: '15 m buoyant heaving line, or a lifebuoy on a 15 m buoyant line', large: 'Both: a 15 m heaving line and a lifebuoy on a 15 m line', change: 'or becomes and' },
  { id: 'reboard', name: 'Reboarding device', aka: ['re-boarding device', 'reboarding ladder', 'boarding ladder', 'ladder', 'swim ladder', 'boarding device'], small: 'If the freeboard is over 0.5 m', large: 'If the freeboard is over 0.5 m' },
  { id: 'anchor', name: 'Anchor or paddle', aka: ['anchor', 'anchor and rode', 'anchor with rode', 'manual propelling device', 'paddle', 'paddles', 'oar', 'oars', 'anchor and paddle'], small: 'A paddle (manual propelling device), or an anchor with 15 m of rode', large: 'An anchor with 30 m of rode; a paddle no longer counts', change: '30 m of rode' },
  { id: 'bailer', name: 'Bailer or bilge pump', aka: ['bailer', 'bailing bucket', 'bucket', 'manual bilge pump', 'bilge pump', 'hand pump', 'manual bailing device', 'bailer or manual bilge pump'], small: 'A bailer or manual bilge pump', large: 'A manual bilge pump (or bilge-pumping arrangements)', change: 'a pump, not a bucket' },
  { id: 'extinguisher', name: 'Fire extinguisher', aka: ['extinguisher', 'fire extinguishers', '5BC fire extinguisher', '5BC extinguisher', '5 BC extinguisher'], small: '5BC if it has a motor, plus another for a stove, heater or fridge', large: '10BC if it has a motor, plus another for a stove, heater or fridge', change: '5BC becomes 10BC' },
  { id: 'flashlight', name: 'Watertight flashlight', aka: ['flashlight', 'waterproof flashlight', 'torch', 'watertight torch'], small: 'One', large: 'One' },
  { id: 'flares', name: 'Flares', aka: ['flare', 'distress flares', 'pyrotechnic distress signals', 'pyrotechnics', 'six flares'], small: '6 approved flares (no more than 2 smoke), within 4 years of manufacture', large: '12 approved flares (no more than 6 smoke), within 4 years of manufacture', change: '6 becomes 12' },
  { id: 'sound', name: 'Sound-signalling device', aka: ['sound signalling device', 'sound signaling device', 'sound-signaling device', 'sound signalling appliance', 'horn', 'air horn', 'whistle', 'sound signal'], small: 'A whistle or horn', large: 'A whistle or horn' },
  { id: 'navlights', name: 'Navigation lights', aka: ['nav lights', 'navigation light', 'running lights', 'sidelights and sternlight'], small: 'Only if out after sunset, before sunrise or in reduced visibility', large: 'Required', change: 'no exceptions' },
  { id: 'compass', name: 'Magnetic compass', aka: ['compass'], small: 'Not needed at 8 m or less within sight of navigation marks (the handout says lights)', large: 'Required', change: 'no exceptions' },
  { id: 'radar', name: 'Radar reflector', aka: ['radar reflector'], small: 'Unless too small to fit, away from radar, or light traffic by day in good conditions', large: 'Same exceptions' },
]

/** The ten the deck numbers on slide 6. */
export const NUMBERED_KIT = KIT.slice(0, 10)

const INK = '#1c2733'
const NAVY = '#0f3a5c'
const ORANGE = '#f26b1d'
const RED = '#d2232a'
const ROPE = '#c79a52'

/** One piece of required gear, drawn in a 100 × 100 box. `live` adds its small idle animation (beam, glow, sound). */
export function KitIcon({ id, size = 88, live = false, title }: { id: KitId; size?: number; live?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`kit-icon kit-${id}${live ? ' kit-live' : ''}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle cx="50" cy="52" r="44" fill="#e6f1f8" />
      {ICONS[id]}
    </svg>
  )
}

const ICONS: Record<KitId, ReactNode> = {
  pfd: (
    <g strokeLinejoin="round">
      <path d="M31 17 L42 13 Q50 27 58 13 L69 17 L79 36 L77 86 Q50 93 23 86 L21 36 Z" fill={ORANGE} stroke={INK} strokeWidth="2.2" />
      <path d="M21 36 Q30 40 32 52 L32 84 M79 36 Q70 40 68 52 L68 84" fill="none" stroke="#c2510f" strokeWidth="2" />
      <path d="M50 30 V89" stroke={INK} strokeWidth="2" strokeDasharray="2.5 2" />
      <rect x="22" y="56" width="56" height="5" fill={INK} />
      <rect x="22" y="70" width="56" height="5" fill={INK} />
      <rect x="45" y="54" width="10" height="9" rx="2" fill="#f2c230" stroke={INK} strokeWidth="1.4" />
      <rect x="45" y="68" width="10" height="9" rx="2" fill="#f2c230" stroke={INK} strokeWidth="1.4" />
      <path d="M35 22 L40 40 M65 22 L60 40" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
    </g>
  ),
  heaving: (
    <g>
      <g className="kit-coil" fill="none" stroke={ROPE} strokeWidth="3">
        <ellipse cx="73" cy="70" rx="17" ry="9" />
        <ellipse cx="73" cy="66" rx="17" ry="9" />
        <ellipse cx="73" cy="62" rx="17" ry="9" />
      </g>
      <path d="M56 64 Q50 78 40 74" fill="none" stroke={ROPE} strokeWidth="3" />
      <circle cx="38" cy="45" r="24" fill="none" stroke="#fff" strokeWidth="13" />
      <circle cx="38" cy="45" r="24" fill="none" stroke={RED} strokeWidth="13" strokeDasharray="18.85 18.85" strokeDashoffset="9.4" />
      <circle cx="38" cy="45" r="30.5" fill="none" stroke={INK} strokeWidth="1.6" />
      <circle cx="38" cy="45" r="17.5" fill="none" stroke={INK} strokeWidth="1.6" />
      <path d="M12 45 Q20 20 44 16 Q66 20 66 42" fill="none" stroke={ROPE} strokeWidth="2" strokeDasharray="3 3" />
    </g>
  ),
  reboard: (
    <g stroke={INK} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M34 92 V26 Q34 12 22 12 Q14 12 14 20" strokeWidth="5" stroke="#9aa9b5" />
      <path d="M66 92 V26 Q66 12 78 12 Q86 12 86 20" strokeWidth="5" stroke="#9aa9b5" />
      <path d="M34 92 V26 Q34 12 22 12 Q14 12 14 20 M66 92 V26 Q66 12 78 12 Q86 12 86 20" strokeWidth="1.4" />
      {[38, 54, 70, 86].map(y => (
        <rect key={y} x="30" y={y - 3} width="40" height="6" rx="3" fill="#f7fafb" strokeWidth="1.6" />
      ))}
    </g>
  ),
  anchor: (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(38 50 52)">
        <rect x="47" y="6" width="6" height="66" rx="3" fill="#b77b3f" stroke={INK} strokeWidth="1.6" />
        <path d="M50 66 C38 70 38 96 50 98 C62 96 62 70 50 66 Z" fill="#d49a5c" stroke={INK} strokeWidth="1.6" />
        <rect x="44" y="6" width="12" height="6" rx="3" fill={INK} />
      </g>
      <circle cx="50" cy="16" r="6" fill="none" stroke={NAVY} strokeWidth="3.5" />
      <path d="M50 22 V82" stroke={NAVY} strokeWidth="6" />
      <path d="M36 34 H64" stroke={NAVY} strokeWidth="5" />
      <path d="M22 62 Q28 84 50 84 Q72 84 78 62" fill="none" stroke={NAVY} strokeWidth="5.5" />
      <path d="M16 66 L22 54 L30 64 Z M84 66 L78 54 L70 64 Z" fill={NAVY} />
      <path d="M50 16 Q20 10 12 30" fill="none" stroke={ROPE} strokeWidth="2.5" strokeDasharray="4 2" />
    </g>
  ),
  bailer: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 44 L52 44 L46 88 L18 88 Z" fill="#2f86c8" stroke={INK} strokeWidth="2" />
      <ellipse cx="32" cy="44" rx="20" ry="5" fill="#9fd0ee" stroke={INK} strokeWidth="2" />
      <path d="M14 44 Q32 18 50 44" fill="none" stroke={INK} strokeWidth="2.4" />
      <path className="kit-drip" d="M28 60 Q31 55 34 60 Q34 64 31 64 Q28 64 28 60 Z" fill="#e6f1f8" opacity=".85" />
      <rect x="64" y="30" width="12" height="58" rx="4" fill="#f2c230" stroke={INK} strokeWidth="2" />
      <path d="M70 30 V14 M60 14 H80" stroke={INK} strokeWidth="4" />
      <path d="M76 80 Q92 80 90 60 Q88 46 80 40" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d="M58 88 H82" stroke={INK} strokeWidth="3" />
    </g>
  ),
  extinguisher: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <rect x="34" y="30" width="32" height="62" rx="12" fill={RED} stroke={INK} strokeWidth="2" />
      <rect x="40" y="52" width="20" height="22" rx="2" fill="#fff" stroke={INK} strokeWidth="1.2" />
      <text x="50" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Sans Condensed, Arial Narrow, sans-serif" fill={INK}>
        BC
      </text>
      <path d="M42 22 H58 V30 H42 Z" fill="#4a5967" stroke={INK} strokeWidth="1.6" />
      <path d="M44 20 L28 12 M56 22 L70 14" stroke={INK} strokeWidth="3.5" />
      <path d="M58 26 Q80 26 80 48 Q80 70 72 80" fill="none" stroke={INK} strokeWidth="3.5" />
      <circle cx="50" cy="40" r="5.5" fill="#fff" stroke={INK} strokeWidth="1.4" />
      <path className="kit-needle" d="M50 40 L53 36.5" stroke="#1f8a4c" strokeWidth="2" />
    </g>
  ),
  flashlight: (
    <g strokeLinejoin="round">
      <path className="kit-beam" d="M58 34 L98 10 L98 74 L58 52 Z" fill="#f2c230" opacity=".45" />
      <g transform="rotate(-8 40 46)">
        <rect x="10" y="36" width="40" height="18" rx="5" fill="#2f86c8" stroke={INK} strokeWidth="2" />
        <path d="M50 32 L62 30 L62 60 L50 58 Z" fill="#4a5967" stroke={INK} strokeWidth="2" />
        <rect x="22" y="31" width="10" height="5" rx="2" fill={INK} />
        <path d="M14 40 V50 M18 40 V50" stroke="#9fd0ee" strokeWidth="1.6" />
      </g>
      <path d="M12 56 Q6 74 22 80" fill="none" stroke={INK} strokeWidth="2" />
    </g>
  ),
  flares: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g className="kit-sparks" fill="#ffd23f">
        <circle cx="34" cy="14" r="3" />
        <circle cx="22" cy="20" r="2.2" />
        <circle cx="44" cy="22" r="2.4" />
        <circle cx="70" cy="10" r="2.6" />
      </g>
      <path d="M33 32 C24 30 24 18 32 12 C34 20 40 20 38 26 C42 24 42 18 42 16 C48 24 44 32 33 32 Z" fill="#ff7a1c" />
      <g transform="rotate(-14 34 60)">
        <rect x="26" y="32" width="16" height="56" rx="3" fill={RED} stroke={INK} strokeWidth="2" />
        <rect x="26" y="66" width="16" height="22" rx="3" fill="#4a5967" stroke={INK} strokeWidth="2" />
        <text x="34" y="54" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Sans Condensed, Arial Narrow, sans-serif" fill="#fff">
          C
        </text>
      </g>
      <g transform="rotate(12 70 62)">
        <rect x="62" y="30" width="16" height="58" rx="3" fill={RED} stroke={INK} strokeWidth="2" />
        <path d="M62 30 L70 18 L78 30 Z" fill="#ffd23f" stroke={INK} strokeWidth="2" />
        <text x="70" y="56" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Sans Condensed, Arial Narrow, sans-serif" fill="#fff">
          A
        </text>
      </g>
    </g>
  ),
  sound: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g className="kit-waves" fill="none" stroke={NAVY} strokeWidth="2.6">
        <path d="M66 18 Q74 26 66 34" />
        <path d="M74 12 Q86 26 74 40" />
      </g>
      <rect x="18" y="42" width="26" height="46" rx="5" fill="#f7fafb" stroke={INK} strokeWidth="2" />
      <rect x="18" y="56" width="26" height="12" fill="#2f86c8" />
      <path d="M26 42 V34 H36 V42" fill="#4a5967" stroke={INK} strokeWidth="1.8" />
      <path d="M36 30 L60 14 L62 40 L36 34 Z" fill={RED} stroke={INK} strokeWidth="2" />
      <path d="M56 70 Q56 60 68 60 L84 60 Q90 60 90 66 L90 72 Q90 78 84 78 L72 78 Q70 88 62 86 Q54 84 56 70 Z" fill={ORANGE} stroke={INK} strokeWidth="2" />
      <circle cx="64" cy="72" r="4" fill={INK} />
    </g>
  ),
  navlights: (
    <g strokeLinejoin="round">
      <path className="kit-glow kit-glow-r" d="M30 44 L4 30 A30 30 0 0 0 6 62 Z" fill={RED} opacity=".3" />
      <path className="kit-glow kit-glow-g" d="M70 44 L96 30 A30 30 0 0 1 94 62 Z" fill="#1f8a4c" opacity=".3" />
      <path className="kit-glow kit-glow-w" d="M50 90 L34 100 H66 Z" fill="#f2c230" opacity=".5" />
      <path d="M50 8 Q74 30 70 88 H30 Q26 30 50 8 Z" fill="#f7fafb" stroke={INK} strokeWidth="2" />
      <path d="M50 26 V70" stroke="#9aa9b5" strokeWidth="2" />
      <rect x="26" y="38" width="8" height="12" rx="2" fill={RED} stroke={INK} strokeWidth="1.4" />
      <rect x="66" y="38" width="8" height="12" rx="2" fill="#1f8a4c" stroke={INK} strokeWidth="1.4" />
      <rect x="45" y="84" width="10" height="7" rx="2" fill="#fff" stroke={INK} strokeWidth="1.4" />
    </g>
  ),
  compass: (
    <g>
      <circle cx="50" cy="52" r="34" fill={NAVY} />
      <circle cx="50" cy="52" r="27" fill="#f7fafb" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 27 V32" stroke={INK} strokeWidth="1.6" transform={`rotate(${i * 30} 50 52)`} />
      ))}
      <g className="kit-card">
        <path d="M50 30 L56 52 L50 50 L44 52 Z" fill={RED} />
        <path d="M50 74 L56 52 L50 54 L44 52 Z" fill={INK} />
      </g>
      <circle cx="50" cy="52" r="3" fill="#f2c230" stroke={INK} />
      <text x="50" y="44" textAnchor="middle" fontSize="8" fontWeight="700" fontFamily="IBM Plex Sans Condensed, Arial Narrow, sans-serif" fill="#fff">
        N
      </text>
    </g>
  ),
  radar: (
    <g strokeLinejoin="round" stroke={INK} strokeWidth="1.8">
      <path d="M50 4 V14" />
      <path d="M50 14 L78 52 L50 92 L22 52 Z" fill="#c9d6df" />
      <path d="M50 14 L50 92 M22 52 L78 52" />
      <path d="M50 14 L36 52 L50 92 L64 52 Z" fill="#eef3f6" />
      <path d="M36 52 L50 52 L50 14 Z" fill="#fff" opacity=".7" />
    </g>
  ),
}

/** The tile for one item: number, picture, name and (unless hidden) its 6–9 m rule. */
function Tile({ item, n, i, reduce }: { item: KitItem; n?: number; i: number; reduce: boolean }) {
  return (
    <motion.li className={`skit-tile${n ? '' : ' extra'}`} initial={reduce ? false : { opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: reduce ? 0 : i * 0.05, type: 'spring', stiffness: 260, damping: 22 }}>
      {n && (
        <span className="skit-n" aria-hidden>
          {n}
        </span>
      )}
      <KitIcon id={item.id} live={!reduce} />
      <p className="skit-name">
        {n && <span className="sr-only">{n}. </span>}
        {item.name}
      </p>
      <p className="skit-rule">{item.small}</p>
    </motion.li>
  )
}

/** Side by side: what the 6–9 m list asks for and what changes over 9 m. */
function Compare({ reduce }: { reduce: boolean }) {
  const changes = KIT.filter(k => k.change).length
  return (
    <div className="skit-compare">
      <p className="skit-sum">
        <strong>{changes} things change</strong> once the boat is over 9 m. They are highlighted.
      </p>
      <table className="skit-table">
        <caption className="sr-only">Required equipment for a 6–9 m and a 9–12 m sailboat</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">6–9 m</th>
            <th scope="col">9–12 m</th>
          </tr>
        </thead>
        <tbody>
          {KIT.map((k, i) => (
            <motion.tr key={k.id} className={k.change ? 'diff' : undefined} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : i * 0.04 }}>
              <th scope="row">
                <KitIcon id={k.id} size={40} />
                <span>{k.name}</span>
              </th>
              <td>{k.small}</td>
              <td>
                {k.change && (
                  <motion.span className="skit-chip" initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: reduce ? 0 : 0.5 + i * 0.05, type: 'spring', stiffness: 400, damping: 18 }}>
                    {k.change}
                  </motion.span>
                )}
                {k.large}
                {k.change && <span className="sr-only"> (changed)</span>}
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type View = 'kit' | 'compare'

/** The lesson figure: the numbered 6–9 m kit, or the two lengths compared. */
export function SafetyKit({ initial = 'kit' }: { initial?: View }) {
  const reduce = useReducedMotion() ?? false
  const [view, setView] = useState<View>(initial)
  return (
    <div className="widget skit">
      <Segmented<View>
        label="Show"
        value={view}
        onChange={setView}
        options={[
          { value: 'kit', label: 'The kit, numbered' },
          { value: 'compare', label: '6–9 m vs 9–12 m' },
        ]}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.2 }}>
          {view === 'kit' ? (
            <>
              <ol className="skit-grid" aria-label="Required equipment for a 6–9 m sailboat, numbered as in the course">
                {NUMBERED_KIT.map((k, i) => (
                  <Tile key={k.id} item={k} n={i + 1} i={i} reduce={reduce} />
                ))}
              </ol>
              <p className="skit-also">Also on the regulations list, though the course picture leaves them out:</p>
              <ul className="skit-grid skit-extras" aria-label="Also required">
                {KIT.slice(10).map((k, i) => (
                  <Tile key={k.id} item={k} i={10 + i} reduce={reduce} />
                ))}
              </ul>
            </>
          ) : (
            <Compare reduce={reduce} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ---------- the four flare types (deck slide 14) ---------- */

const FLARE_DRAW: { type: string; name: string; art: ReactNode }[] = [
  {
    type: 'A',
    name: 'Rocket parachute',
    art: (
      <g>
        <path className="fl-trail" d="M40 118 Q36 80 44 40" fill="none" stroke="#9aa9b5" strokeWidth="2.5" strokeDasharray="3 4" />
        <g className="fl-rise">
          <path d="M30 26 Q44 8 58 26 Z" fill="#f7fafb" stroke={INK} strokeWidth="1.6" />
          <path d="M31 26 L44 40 L57 26" fill="none" stroke={INK} strokeWidth="1" />
          <circle cx="44" cy="44" r="5.5" fill={RED} />
          <circle cx="44" cy="44" r="10" fill={RED} opacity=".25" />
        </g>
      </g>
    ),
  },
  {
    type: 'B',
    name: 'Multi-star',
    art: (
      <g>
        <path d="M44 118 Q40 70 26 34 M44 118 Q50 70 64 28" fill="none" stroke="#9aa9b5" strokeWidth="2.5" strokeDasharray="3 4" />
        <g className="fl-pop">
          <circle cx="26" cy="32" r="6" fill={RED} />
          <circle cx="64" cy="26" r="6" fill={RED} />
          <circle cx="26" cy="32" r="11" fill={RED} opacity=".22" />
          <circle cx="64" cy="26" r="11" fill={RED} opacity=".22" />
        </g>
      </g>
    ),
  },
  {
    type: 'C',
    name: 'Hand-held',
    art: (
      <g>
        <g className="fl-flick">
          <path d="M44 62 C32 58 32 40 42 30 C44 42 52 42 50 50 C56 46 56 38 56 34 C64 46 58 62 44 62 Z" fill="#ff7a1c" />
          <path d="M44 62 C38 58 38 50 44 44 C46 52 50 52 50 56 C50 60 48 62 44 62 Z" fill="#ffd23f" />
        </g>
        <rect x="38" y="62" width="12" height="40" rx="2" fill={RED} stroke={INK} strokeWidth="1.6" />
        <path d="M30 96 Q30 84 40 84 H54 Q58 84 58 90 V104 Q58 112 48 112 H38 Q30 112 30 104 Z" fill="#e8b48a" stroke={INK} strokeWidth="1.4" />
      </g>
    ),
  },
  {
    type: 'D',
    name: 'Smoke (by day)',
    art: (
      <g>
        <g className="fl-smoke" fill="#ff8a1c">
          <circle cx="40" cy="62" r="10" opacity=".85" />
          <circle cx="50" cy="46" r="13" opacity=".7" />
          <circle cx="38" cy="30" r="15" opacity=".55" />
          <circle cx="56" cy="20" r="14" opacity=".4" />
        </g>
        <path d="M14 104 Q30 98 44 104 T74 104" fill="none" stroke="#7fb3d5" strokeWidth="3" />
        <rect x="34" y="70" width="16" height="30" rx="3" fill="#f26b1d" stroke={INK} strokeWidth="1.6" />
      </g>
    ),
  },
]

/** Four small drawings of the approved flare types, A to D. */
export function FlareTypes() {
  const reduce = useReducedMotion() ?? false
  return (
    <ul className={`flare-types${reduce ? '' : ' live'}`} aria-label="The four types of approved flares">
      {FLARE_DRAW.map((f, i) => (
        <motion.li key={f.type} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.12 }}>
          <svg viewBox="0 0 88 120" aria-hidden="true">
            <rect width="88" height="120" rx="10" fill={f.type === 'D' ? '#e6f1f8' : '#163a57'} />
            {f.type !== 'D' &&
              [12, 70, 22, 60].map((x, j) => (
                <circle key={j} cx={x} cy={12 + j * 9} r="1" fill="#fff" opacity=".6" />
              ))}
            {f.art}
          </svg>
          <p>
            <strong>Type {f.type}</strong> {f.name}
          </p>
        </motion.li>
      ))}
    </ul>
  )
}

/** The flare figure for the distress lesson. */
export function FlareTypesFigure() {
  return (
    <figure className="figure">
      <FlareTypes />
      <figcaption>Types A, B and C are red and work day or night; Type D is orange smoke, for daytime only.</figcaption>
    </figure>
  )
}
