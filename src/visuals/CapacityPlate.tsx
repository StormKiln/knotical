import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/**
 * A generic capacity plate with its compliance notice, and the hull serial number stamped on the transom below.
 * Laid out like the Canadian labels (bilingual, three limits with pictograms, the builder's declaration under them),
 * but every name and number is made up: no real builder, model or serial. viewBox 0 0 640 560.
 */

export type PlateField = 'plate' | 'persons' | 'load' | 'power' | 'notice' | 'hin'

export interface PlatePart {
  id: PlateField
  name: string
  aka: string[]
  def: string
  /** where a pin's tip or a call-out touches it */
  x: number
  y: number
  dir: 1 | -1
  /** the box highlighted when it is picked */
  box: [x: number, y: number, w: number, h: number]
  /** where its numbered call-out sits in the lesson figure, clear of the text */
  call: [x: number, y: number]
}

export const PLATE_PARTS: PlatePart[] = [
  { id: 'plate', name: 'Capacity plate', aka: ['capacity label', 'capacity plates', 'maximum capacity plate'], def: 'The label itself: the builder’s recommended safe limits for the boat. Required on boats up to 6 m designed for a motor; most builders fit one on bigger boats too.', x: 62, y: 84, dir: -1, box: [40, 60, 560, 370], call: [620, 74] },
  { id: 'persons', name: 'Maximum number of persons', aka: ['number of persons', 'maximum persons', 'max persons', 'maximum number of people', 'number of people', 'person capacity', 'persons'], def: 'How many people the boat should carry, and the weight they add up to.', x: 432, y: 160, dir: -1, box: [52, 130, 536, 56], call: [620, 158] },
  { id: 'load', name: 'Recommended gross load capacity', aka: ['gross load capacity', 'gross load', 'recommended gross load', 'maximum gross load', 'maximum load', 'recommended maximum load', 'maximum weight', 'load capacity'], def: 'The most weight the boat should carry all together: people, engine, fuel and gear.', x: 88, y: 208, dir: -1, box: [52, 192, 536, 56], call: [620, 220] },
  { id: 'power', name: 'Recommended safe limit of engine power', aka: ['safe limit of engine power', 'maximum engine power', 'max engine power', 'engine power', 'maximum horsepower', 'maximum power', 'recommended maximum engine power', 'engine power limit'], def: 'The most powerful engine the boat is designed to take safely.', x: 432, y: 284, dir: 1, box: [52, 254, 536, 56], call: [620, 282] },
  { id: 'notice', name: 'Compliance notice', aka: ['conformity label', 'compliance label', 'conformity notice', 'compliance statement', 'notice of compliance', 'builder’s compliance statement', 'statement of compliance'], def: 'The builder’s (or importer’s) declaration that the boat met Canada’s construction standards when it was built. The 2014 deck calls it a conformity label.', x: 112, y: 356, dir: -1, box: [52, 318, 536, 100], call: [620, 368] },
  { id: 'hin', name: 'Hull serial number', aka: ['hull identification number', 'HIN', 'hull serial', 'hull number', 'serial number', 'hull ID number'], def: 'The boat’s own 12-character identity, moulded or stamped into the transom (starboard side, near the top), apart from the plate.', x: 160, y: 497, dir: 1, box: [140, 456, 360, 64], call: [574, 494] },
]

const INK = '#1c2733'
const NAVY = '#0f3a5c'
const UI = 'IBM Plex Sans Condensed, Arial Narrow, sans-serif'

const Rivet = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="6" fill="#aab6c0" stroke="#7d8a95" />
    <circle cx={x - 1.5} cy={y - 1.5} r="2" fill="#fff" opacity=".8" />
  </g>
)

/** Three heads: the persons pictogram. */
const People = () => (
  <g fill={NAVY}>
    {[0, 16, 32].map(dx => (
      <g key={dx} transform={`translate(${dx} 0)`}>
        <circle cx="8" cy="8" r="6" />
        <path d="M0 32 Q0 16 8 16 Q16 16 16 32 Z" />
      </g>
    ))}
  </g>
)
/** People plus a box and a fuel can: everything aboard. */
const Load = () => (
  <g>
    <g fill={NAVY}>
      <circle cx="8" cy="8" r="6" />
      <path d="M0 32 Q0 16 8 16 Q16 16 16 32 Z" />
    </g>
    <rect x="20" y="14" width="14" height="18" rx="2" fill="#c79a52" stroke={NAVY} strokeWidth="1.5" />
    <path d="M38 32 V16 L44 12 H50 V32 Z" fill="#d2232a" stroke={NAVY} strokeWidth="1.5" />
  </g>
)
/** An outboard: the engine pictogram. */
const Outboard = () => (
  <g fill={NAVY}>
    <rect x="4" y="0" width="26" height="14" rx="5" />
    <path d="M12 14 H22 L20 34 H14 Z" />
    <path d="M8 34 H28 V38 H8 Z" />
  </g>
)

interface Props {
  label: string
  /** a field to highlight */
  focus?: PlateField | null
  /** numbered call-outs on each field (the lesson figure); off for the label question, whose pins come as children */
  callouts?: boolean
  onPick?: (f: PlateField) => void
  children?: ReactNode
}

/** The plate drawing. Pins or call-outs go on top in the same units. */
export function CapacityPlate({ label, focus, callouts = false, onPick, children }: Props) {
  const reduce = useReducedMotion() ?? false
  const hi = PLATE_PARTS.find(p => p.id === focus)
  const row = (y: number, icon: ReactNode, en: string, fr: string, value: string, sub: string) => (
    <g transform={`translate(0 ${y})`}>
      <rect x="52" y="0" width="536" height="56" rx="8" fill="#fff" stroke="#c9d6df" />
      <g transform="translate(66 12)">{icon}</g>
      <text x="132" y="24" fontFamily={UI} fontWeight="700" fontSize="15" fill={INK}>
        {en}
      </text>
      <text x="132" y="44" fontFamily={UI} fontSize="13" fill="#4a5967">
        {fr}
      </text>
      <text x="574" y="28" textAnchor="end" fontFamily={UI} fontWeight="700" fontSize="22" fill={NAVY}>
        {value}
      </text>
      <text x="574" y="46" textAnchor="end" fontFamily={UI} fontSize="12" fill="#4a5967">
        {sub}
      </text>
    </g>
  )
  return (
    <svg viewBox={callouts ? '0 48 640 500' : '0 0 640 560'} className="cap-plate" role="img" aria-label={label}>
      <defs>
        <linearGradient id="cp-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f7f9" />
          <stop offset=".55" stopColor="#dfe6eb" />
          <stop offset="1" stopColor="#cfd8df" />
        </linearGradient>
        <linearGradient id="cp-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdfdfd" />
          <stop offset="1" stopColor="#e3e9ee" />
        </linearGradient>
      </defs>
      {/* the plate */}
      <rect x="40" y="60" width="560" height="370" rx="18" fill="url(#cp-metal)" stroke="#8d9aa5" strokeWidth="2" />
      <rect x="40" y="60" width="560" height="62" rx="18" fill={NAVY} />
      <rect x="40" y="100" width="560" height="22" fill={NAVY} />
      <text x="320" y="88" textAnchor="middle" fontFamily={UI} fontWeight="700" fontSize="18" letterSpacing="1.5" fill="#fff">
        MAXIMUM RECOMMENDED SAFE LIMITS
      </text>
      <text x="320" y="110" textAnchor="middle" fontFamily={UI} fontSize="13" letterSpacing="1" fill="#cfe6f3">
        LIMITES MAXIMALES DE SÉCURITÉ RECOMMANDÉES
      </text>
      {row(130, <People />, '6 PERSONS', '6 PERSONNES', '450 kg', '(992 lb)')}
      {row(192, <Load />, 'PERSONS, ENGINE, FUEL AND GEAR', 'PERSONNES, MOTEUR, CARBURANT ET ÉQUIPEMENT', '680 kg', '(1500 lb)')}
      {row(254, <Outboard />, 'MAXIMUM ENGINE POWER', 'PUISSANCE MAXIMALE DU MOTEUR', '67 kW', '(90 hp)')}
      {/* the builder's declaration */}
      <rect x="52" y="318" width="536" height="100" rx="8" fill="#f7fafb" stroke="#c9d6df" />
      <text x="66" y="340" fontFamily={UI} fontWeight="700" fontSize="13" letterSpacing=".8" fill={NAVY}>
        COMPLIANCE NOTICE · AVIS DE CONFORMITÉ
      </text>
      <text fontFamily={UI} fontSize="12.5" fill={INK}>
        <tspan x="66" y="360">The builder declares that this boat met the construction</tspan>
        <tspan x="66" y="376">requirements of the Small Vessel Regulations when it was built.</tspan>
        <tspan x="66" y="392" fill="#4a5967">
          Le constructeur déclare que ce bâtiment était conforme aux normes de construction.
        </tspan>
      </text>
      <text x="66" y="410" fontFamily={UI} fontSize="11.5" fill="#4a5967">
        Builder: Example Boatworks · Model: Sample 18 · Built: 06/2024
      </text>
      <Rivet x={58} y={78} />
      <Rivet x={582} y={78} />
      <Rivet x={58} y={412} />
      <Rivet x={582} y={412} />
      {/* the transom, with the hull serial number moulded in */}
      <path d="M100 448 H540 Q548 448 546 458 L536 540 H104 L94 458 Q92 448 100 448 Z" fill="url(#cp-hull)" stroke="#8d9aa5" strokeWidth="1.5" />
      <text x="120" y="472" fontFamily={UI} fontSize="11" letterSpacing="1" fill="#4a5967">
        ON THE TRANSOM, STARBOARD SIDE
      </text>
      <rect x="150" y="480" width="340" height="34" rx="4" fill="none" stroke="#9aa9b5" strokeDasharray="3 3" />
      <text x="320" y="504" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="700" fontSize="20" letterSpacing="2" fill="#5b6b78">
        CA-XYZ12345K424
      </text>
      {hi && (
        <motion.rect
          key={hi.id}
          className="cp-focus"
          x={hi.box[0] - 4}
          y={hi.box[1] - 4}
          width={hi.box[2] + 8}
          height={hi.box[3] + 8}
          rx="12"
          initial={reduce ? false : { opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      )}
      {callouts &&
        PLATE_PARTS.map((p, i) => (
          <g key={p.id} className={`cp-call${focus === p.id ? ' on' : ''}`} transform={`translate(${p.call[0]} ${p.call[1]})`} onClick={() => onPick?.(p.id)} aria-hidden="true">
            <path className="cp-lead" d={`M-16 0 H${p.id === 'hin' ? -26 : -20}`} />
            <circle className="cp-ring" r="16" />
            <circle r="13" />
            <text dy="0.36em" textAnchor="middle">
              {i + 1}
            </text>
          </g>
        ))}
      {children}
    </svg>
  )
}

/** The lesson figure: pick a field from the list to see it on the plate and what it means. */
export function CapacityPlateExplorer() {
  const reduce = useReducedMotion() ?? false
  const [focus, setFocus] = useState<PlateField>('plate')
  const part = PLATE_PARTS.find(p => p.id === focus)!
  return (
    <div className="widget cap-x">
      <CapacityPlate label={`A generic capacity plate and compliance notice, with the hull serial number on the transom. Showing: ${part.name}.`} focus={focus} callouts onPick={setFocus} />
      <ol className="cap-list" aria-label="What each part of the label is">
        {PLATE_PARTS.map((p, i) => (
          <li key={p.id}>
            <button type="button" aria-pressed={focus === p.id} className={focus === p.id ? 'on' : ''} onClick={() => setFocus(p.id)}>
              <span className="cap-n" aria-hidden>
                {i + 1}
              </span>
              {p.name}
            </button>
          </li>
        ))}
      </ol>
      <motion.p key={focus} className="cap-def" aria-live="polite" initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
        <strong>{part.name}.</strong> {part.def}
      </motion.p>
    </div>
  )
}

/** The lesson figure, with its source. */
export function CapacityPlateFigure() {
  return (
    <figure className="figure">
      <CapacityPlateExplorer />
      <figcaption>A made-up builder’s label, laid out like the Canadian ones. The course’s 2014 deck calls the compliance notice a “conformity label”. The hull serial number is not on the plate: it is moulded into the transom. Source: Transport Canada, Construction Standards for Small Vessels (TP 1332) and Safe Boating Guide.</figcaption>
    </figure>
  )
}
