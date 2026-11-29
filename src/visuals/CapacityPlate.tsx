import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Segmented } from '../components/ui'
import { LoadCheck } from './LoadCheck'
import { FigScroll } from '../components/FigScroll'

/**
 * Two builder's labels, each with the hull serial number stamped on the transom below:
 * - `capacity`: a capacity plate with its compliance notice under the limits (boats up to 6 m designed for a motor);
 * - `notice`: a stand-alone compliance notice, the course deck's "conformity label", on a larger sailboat.
 * Laid out like the Canadian labels (bilingual, the builder's declaration), but every name and number is made up: no
 * real builder, model, manufacturer's code or serial. The made-up builder's code XYZ is the same on the label and in
 * the hull serial number. viewBox 0 0 640 560.
 */

export type PlateKind = 'capacity' | 'notice'
export type PlateField = 'plate' | 'persons' | 'load' | 'power' | 'notice' | 'hin' | 'builder' | 'mic' | 'model' | 'number' | 'statement'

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
  { id: 'hin', name: 'Hull serial number', aka: ['hull identification number', 'HIN', 'hull serial', 'hull number', 'serial number', 'hull ID number'], def: 'The boat’s own 12-character identity, moulded or stamped into the transom (starboard side, near the top), apart from the plate. The three characters after CA- are the builder’s code (MIC), the same as on the compliance notice.', x: 160, y: 497, dir: 1, box: [140, 456, 360, 64], call: [574, 494] },
]

/**
 * The five items of the stand-alone label, in the deck's order (Section IV Part A, slide 15). Today's Small Vessel
 * Regulations (s. 802) call it a compliance notice and no longer ask for a label number.
 */
export const NOTICE_PARTS: PlatePart[] = [
  { id: 'builder', name: 'Manufacturer’s name', aka: ['name of manufacturer', 'name of the manufacturer', 'manufacturer name', 'manufacturer', 'builder’s name', 'builder name', 'name of builder', 'name of the builder', 'builder', 'builder’s or importer’s name', 'importer’s name', 'manufacturer’s or importer’s name'], def: 'Who built the boat (or, for an imported boat, who imported it).', x: 380, y: 170, dir: -1, box: [52, 130, 360, 74], call: [20, 167] },
  { id: 'mic', name: 'Manufacturer’s identification code (MIC)', aka: ['manufacturer’s identification code', 'manufacturers identification code', 'manufacturer identification code', 'MIC', 'MIC code', 'manufacturer’s code', 'manufacturer code', 'builder’s code', 'builder code', 'manufacturer’s ID code', 'manufacturer ID code'], def: 'The three-character code assigned to each builder or importer of boats sold in Canada. It is also the start of every hull serial number they issue, after the CA-.', x: 210, y: 252, dir: -1, box: [52, 212, 200, 62], call: [20, 243] },
  { id: 'model', name: 'Model', aka: ['model type', 'model number', 'model name', 'model type or number', 'model type and number', 'model type or number or both', 'model and type', 'boat model'], def: 'The model type or number, or both: which of the builder’s designs this boat is.', x: 572, y: 160, dir: -1, box: [420, 130, 168, 74], call: [620, 167] },
  { id: 'number', name: 'Label number', aka: ['label no', 'label no.', 'label #', 'number of the label', 'notice number', 'compliance notice number', 'conformity label number', 'compliance label number'], def: 'The label’s own number. Your course’s 2014 deck lists it; today’s regulations no longer ask for one.', x: 520, y: 252, dir: -1, box: [260, 212, 328, 62], call: [620, 243] },
  { id: 'statement', name: 'Statement of compliance', aka: ['compliance statement', 'statement of conformity', 'conformity statement', 'declaration of compliance', 'compliance declaration', 'builder’s declaration', 'manufacturer’s declaration', 'manufacturer’s statement of compliance', 'builder’s statement of compliance', 'certification of compliance'], def: 'The builder’s declaration that the boat met Canada’s construction standards (TP 1332, under the Small Vessel Regulations) when it was built.', x: 560, y: 350, dir: -1, box: [52, 282, 536, 108], call: [20, 336] },
]

const HIN_PART = PLATE_PARTS.find(p => p.id === 'hin')!

/** What the explorer lists for each label: its own fields, then the hull serial number on the transom. */
export const FIGURE_PARTS: Record<PlateKind, PlatePart[]> = { capacity: PLATE_PARTS, notice: [...NOTICE_PARTS, HIN_PART] }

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
  /** which label: a capacity plate with its notice (default), or the compliance notice on its own */
  kind?: PlateKind
  /** a field to highlight */
  focus?: PlateField | null
  /** numbered call-outs on each field (the lesson figure); off for the label question, whose pins come as children */
  callouts?: boolean
  /** leave the printed field names off the stand-alone notice, so a label question doesn't give its answers away */
  blank?: boolean
  onPick?: (f: PlateField) => void
  children?: ReactNode
}

/** Where the builder's code sits in the hull serial number, drawn in three runs so it can be picked out. */
const HIN_RUNS = [
  { text: 'CA-', x: 216, len: 39 },
  { text: 'XYZ', x: 261, len: 39 },
  { text: '12345K424', x: 306, len: 117 },
]
/** The leader from the label's code to the same code in the hull serial number. */
const MIC_LINK: Record<PlateKind, string> = {
  capacity: 'M561 415 V528 H280 V513',
  notice: 'M52 243 H46 V528 H280 V513',
}
/** The box round the builder's code on each label, and round it in the hull serial number. */
const MIC_BOX: Record<PlateKind, [number, number, number, number]> = { capacity: [544, 398, 34, 17], notice: [61, 233, 64, 33] }
const HIN_MIC_BOX: [number, number, number, number] = [257, 485, 47, 25]

/** The plate drawing. Pins or call-outs go on top in the same units. */
export function CapacityPlate({ label, kind = 'capacity', focus, callouts = false, blank = false, onPick, children }: Props) {
  const reduce = useReducedMotion() ?? false
  const parts = FIGURE_PARTS[kind]
  const hi = parts.find(p => p.id === focus)
  const micOn = focus === 'mic' || focus === 'hin'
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
  /** A field of the stand-alone notice: a white cell with its printed name at the top. */
  const cell = (x: number, y: number, w: number, h: number, name: string) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill="#fff" stroke="#c9d6df" />
      {!blank && (
        <text x={x + 14} y={y + 19} fontFamily={UI} fontWeight="700" fontSize="11.5" letterSpacing=".8" fill={NAVY}>
          {name}
        </text>
      )}
    </g>
  )
  const box = (b: [number, number, number, number], key: string) => (
    <motion.rect key={key} className="cp-mic" x={b[0]} y={b[1]} width={b[2]} height={b[3]} rx="5" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.25 }} />
  )
  const header = (en: string, fr: string) => (
    <>
      <rect x="40" y="60" width="560" height="62" rx="18" fill={NAVY} />
      <rect x="40" y="100" width="560" height="22" fill={NAVY} />
      <text x="320" y="88" textAnchor="middle" fontFamily={UI} fontWeight="700" fontSize="18" letterSpacing="1.5" fill="#fff">
        {en}
      </text>
      <text x="320" y="110" textAnchor="middle" fontFamily={UI} fontSize="13" letterSpacing="1" fill="#cfe6f3">
        {fr}
      </text>
    </>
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
      {kind === 'capacity' ? (
        <g>
          {/* the plate */}
          <rect x="40" y="60" width="560" height="370" rx="18" fill="url(#cp-metal)" stroke="#8d9aa5" strokeWidth="2" />
          {header('MAXIMUM RECOMMENDED SAFE LIMITS', 'LIMITES MAXIMALES DE SÉCURITÉ RECOMMANDÉES')}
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
          <text x="541" y="410" textAnchor="end" fontFamily={UI} fontSize="11.5" fill="#4a5967">
            MIC
          </text>
          <text x="548" y="411" textLength="26" className={`cp-code${micOn ? ' on' : ''}`} fontSize="13">
            XYZ
          </text>
          <Rivet x={58} y={78} />
          <Rivet x={582} y={78} />
          <Rivet x={58} y={412} />
          <Rivet x={582} y={412} />
        </g>
      ) : (
        <g>
          {/* the compliance notice on its own: the course deck's "conformity label" */}
          <rect x="40" y="60" width="560" height="344" rx="18" fill="url(#cp-metal)" stroke="#8d9aa5" strokeWidth="2" />
          {header('COMPLIANCE NOTICE · AVIS DE CONFORMITÉ', 'PLEASURE CRAFT · EMBARCATION DE PLAISANCE')}
          {cell(52, 130, 360, 74, 'BUILDER · CONSTRUCTEUR')}
          <text x="66" y="182" fontFamily={UI} fontWeight="700" fontSize="21" letterSpacing=".5" fill={INK}>
            EXAMPLE BOATWORKS LTD.
          </text>
          {cell(420, 130, 168, 74, 'MODEL · MODÈLE')}
          <text x="434" y="176" fontFamily={UI} fontWeight="700" fontSize="21" fill={INK}>
            SAMPLE 30
          </text>
          <text x="434" y="194" fontFamily={UI} fontSize="12" fill="#4a5967">
            9,1 m · voilier / sailboat
          </text>
          {cell(52, 212, 200, 62, 'MIC · CIF')}
          <text x="66" y="259" textLength="54" className={`cp-code${micOn ? ' on' : ''}`} fontSize="26">
            XYZ
          </text>
          {!blank && (
            <text fontFamily={UI} fontSize="10.5" fill="#4a5967">
              <tspan x="136" y="250">manufacturer’s</tspan>
              <tspan x="136" y="263">identification code</tspan>
            </text>
          )}
          {cell(260, 212, 328, 62, 'LABEL NO. · N° D’ÉTIQUETTE')}
          <text x="274" y="259" fontFamily="ui-monospace, Menlo, monospace" fontWeight="700" fontSize="21" letterSpacing="1" fill={INK}>
            {blank ? '' : 'NO. '}24-0417
          </text>
          {cell(52, 282, 536, 108, 'STATEMENT OF COMPLIANCE · DÉCLARATION DE CONFORMITÉ')}
          <text fontFamily={UI} fontSize="12.5" fill={INK}>
            <tspan x="66" y="325">The builder certifies that this boat met the construction requirements</tspan>
            <tspan x="66" y="341">of the Small Vessel Regulations (TP 1332) when it was built.</tspan>
            <tspan x="66" y="362" fill="#4a5967">
              Le constructeur certifie que ce bâtiment était conforme aux exigences
            </tspan>
            <tspan x="66" y="378" fill="#4a5967">
              de construction du Règlement sur les petits bâtiments (TP 1332).
            </tspan>
          </text>
          <Rivet x={58} y={78} />
          <Rivet x={582} y={78} />
          <Rivet x={58} y={396} />
          <Rivet x={582} y={396} />
        </g>
      )}
      {/* the transom, with the hull serial number moulded in */}
      <path d="M100 448 H540 Q548 448 546 458 L536 540 H104 L94 458 Q92 448 100 448 Z" fill="url(#cp-hull)" stroke="#8d9aa5" strokeWidth="1.5" />
      <text x="120" y="472" fontFamily={UI} fontSize="11" letterSpacing="1" fill="#4a5967">
        ON THE TRANSOM, STARBOARD SIDE
      </text>
      <rect x="150" y="480" width="340" height="34" rx="4" fill="none" stroke="#9aa9b5" strokeDasharray="3 3" />
      {HIN_RUNS.map(r => (
        <text key={r.text} x={r.x} y="504" textLength={r.len} className={`cp-hin${r.text === 'XYZ' && micOn ? ' on' : ''}`}>
          {r.text}
        </text>
      ))}
      <AnimatePresence>
        {micOn && (
          <motion.g key={`link-${kind}`} className="cp-link" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }}>
            {box(MIC_BOX[kind], 'label')}
            {box(HIN_MIC_BOX, 'hin')}
            <motion.path d={MIC_LINK[kind]} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: 'easeInOut' }} />
            <circle cx="280" cy="513" r="3" />
          </motion.g>
        )}
      </AnimatePresence>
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
        parts.map((p, i) => {
          const left = p.call[0] < 320
          return (
            <g key={p.id} className={`cp-call${focus === p.id ? ' on' : ''}`} transform={`translate(${p.call[0]} ${p.call[1]})`} onClick={() => onPick?.(p.id)} aria-hidden="true">
              <path className="cp-lead" d={left ? 'M16 0 H32' : `M-16 0 H${p.id === 'hin' ? -26 : -20}`} />
              <circle className="cp-ring" r="16" />
              <circle r="13" />
              <text dy="0.36em" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          )
        })}
      {children}
    </svg>
  )
}

const TABS: { value: PlateKind; label: string }[] = [
  { value: 'capacity', label: 'Boat up to 6 m' },
  { value: 'notice', label: 'Larger boat' },
]

const INTRO: Record<PlateKind, string> = {
  capacity: 'A boat up to 6 m designed for a motor carries a capacity plate: three limits, with the compliance notice under them.',
  notice: 'A bigger boat, like the course’s 9 m keelboat, usually carries the compliance notice on its own, with no limits. Your course calls it a conformity label.',
}

const PICTURE: Record<PlateKind, string> = {
  capacity: 'A generic capacity plate and compliance notice, with the hull serial number on the transom.',
  notice: 'A generic stand-alone compliance notice (conformity label) for a 9 m sailboat, with the hull serial number on the transom.',
}

/** The lesson figure: pick a label, then a field from the list to see it on the label and what it means. */
export function CapacityPlateExplorer() {
  const reduce = useReducedMotion() ?? false
  const [kind, setKind] = useState<PlateKind>('capacity')
  const [focusOf, setFocusOf] = useState<Record<PlateKind, PlateField>>({ capacity: 'plate', notice: 'builder' })
  const [loading, setLoading] = useState(false)
  const parts = FIGURE_PARTS[kind]
  const focus = focusOf[kind]
  const setFocus = (f: PlateField) => setFocusOf(o => ({ ...o, [kind]: f }))
  const part = parts.find(p => p.id === focus)!
  const fade = reduce ? {} : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.22 } }
  return (
    <div className="widget cap-x">
      <div className="cap-tabs">
        <Segmented label="Which label" value={kind} options={TABS} onChange={setKind} />
        <p className="cap-intro">{INTRO[kind]}</p>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={kind} {...fade}>
          <FigScroll min={460} label="Capacity label">
            <CapacityPlate kind={kind} label={`${PICTURE[kind]} Showing: ${part.name}.`} focus={focus} callouts onPick={setFocus} />
          </FigScroll>
          <ol className="cap-list" aria-label={kind === 'capacity' ? 'What each part of the label is' : 'What each item on the compliance notice is'}>
            {parts.map((p, i) => (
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
        </motion.div>
      </AnimatePresence>
      <motion.p key={`${kind}-${focus}`} className="cap-def" aria-live="polite" initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
        <strong>{part.name}.</strong> {part.def}
      </motion.p>
      {kind === 'capacity' && (
        <div className="load-wrap">
          <button type="button" className={`btn load-toggle${loading ? ' on' : ''}`} aria-expanded={loading} onClick={() => setLoading(o => !o)}>
            {loading ? 'Hide the load check' : 'Load it: can this boat take this load?'}
          </button>
          <AnimatePresence initial={false}>
            {loading && (
              <motion.div key="load" className="load-open" initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={reduce ? undefined : { opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
                <LoadCheck onField={f => setFocusOf(o => ({ ...o, capacity: f }))} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

/** The lesson figure, with its source. */
export function CapacityPlateFigure() {
  return (
    <figure className="figure">
      <CapacityPlateExplorer />
      <figcaption>
        Made-up builder’s labels, laid out like the Canadian ones. The builder’s code (MIC, here XYZ) on the label is the same code that starts the hull serial number moulded into the transom. Your course’s 2014 deck calls the compliance notice a “conformity label” and lists five items on it, including a label number; today’s regulations (Small Vessel Regulations, s. 802) call it a compliance notice, add the boat’s design limitations, and no longer require a label number. Source: Transport Canada, Construction Standards for Small Vessels (TP 1332); Small Vessel Regulations, s. 802; Safe Boating Guide.
      </figcaption>
    </figure>
  )
}
