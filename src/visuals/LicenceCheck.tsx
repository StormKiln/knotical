import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { Segmented } from '../components/ui'
import { checkLicence, KW_PER_HP, powerText, VERDICT_TEXT, type Boat, type BoatType, type PowerUnit, type Verdict } from './licence'

/**
 * "Licence, registration or neither?" (#201): set the boat up, or pick a preset, and see the answer under current law,
 * the rule that decided it, where the number goes, and the course deck's answer beside it where that differs.
 */

/** Today's date decides which side of the 2027 sailboat rule the helper opens on. */
const RULE_2027 = new Date(2027, 11, 31)

interface Preset {
  id: string
  name: string
  boat: Boat
}

const base: Omit<Boat, 'type' | 'length' | 'power'> = { unit: 'hp', big: false, registered: false, from2027: false }

export const PRESETS: Preset[] = [
  { id: 'club', name: 'Club 8 m sailboat, 15 hp outboard', boat: { ...base, type: 'sail', length: 8, power: 15 } },
  { id: 'tender6', name: 'Its inflatable, 6 hp outboard', boat: { ...base, type: 'tender', length: 3, power: 6 } },
  { id: 'tender10', name: 'Its inflatable, 10 hp outboard', boat: { ...base, type: 'tender', length: 3, power: 10 } },
  { id: 'sail-now', name: '7 m sailboat, no engine, until 2027', boat: { ...base, type: 'sail', length: 7, power: 0 } },
  { id: 'sail-2027', name: 'The same boat from 31 Dec 2027', boat: { ...base, type: 'sail', length: 7, power: 0, from2027: true } },
  { id: 'cruiser', name: '16-ton registered cruiser', boat: { ...base, type: 'power', length: 14, power: 400, big: true, registered: true } },
]

const TYPES: { value: BoatType; label: string }[] = [
  { value: 'sail', label: 'Sailboat' },
  { value: 'power', label: 'Powerboat' },
  { value: 'paddle', label: 'Canoe or kayak' },
  { value: 'tender', label: 'Dinghy or tender' },
]

const same = (a: Boat, b: Boat) => (Object.keys(a) as (keyof Boat)[]).every(k => a[k] === b[k])
const round = (n: number, step: number) => Math.round(n / step) * step

const VERDICT_ICON: Record<Verdict, string> = {
  licence: 'M-7 0 L-2 5 L8 -6',
  none: 'M-6 -6 L6 6 M6 -6 L-6 6',
  registered: 'M-6 -7 V7 M-6 -7 H2 Q7 -7 7 -2 Q7 3 2 3 H-6 M1 3 L7 7',
}

/** A side view of the bow, showing what goes on it. */
function Bow({ verdict }: { verdict: Verdict }) {
  const reduce = useReducedMotion() ?? false
  return (
    <svg className="lic-bow" viewBox="0 0 300 120" aria-hidden="true">
      <defs>
        <linearGradient id="lic-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdfdfd" />
          <stop offset="1" stopColor="#dfe7ed" />
        </linearGradient>
      </defs>
      <path d="M0 96 Q75 90 150 96 T300 96 V120 H0 Z" fill="#cfe6f3" />
      {/* hull: the bow on the right */}
      <path d="M4 34 H226 Q262 36 292 22 Q282 70 252 92 H14 Q6 70 4 34 Z" fill="url(#lic-hull)" stroke="#8d9aa5" strokeWidth="1.5" />
      <path d="M12 82 H254" stroke="#0f3a5c" strokeWidth="3" />
      <path d="M0 98 Q75 92 150 98 T300 98" fill="none" stroke="#7fb3d5" strokeWidth="2" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.g key={verdict} initial={reduce ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.3 }}>
          {verdict === 'licence' && (
            <g>
              <text x="182" y="66" textAnchor="middle" className="lic-number">
                00A 0000
              </text>
              <path d="M112 46 V68 M108 46 H116 M108 68 H116" stroke="#b0157a" strokeWidth="1.5" />
              <text x="104" y="61" textAnchor="end" className="lic-dim">
                ≥ 7.5 cm
              </text>
            </g>
          )}
          {verdict === 'registered' && (
            <text x="170" y="64" textAnchor="middle" className="lic-name">
              Sample Star
            </text>
          )}
          {verdict === 'none' && <rect x="120" y="44" width="124" height="26" rx="4" fill="none" stroke="#9aa9b5" strokeDasharray="4 4" />}
        </motion.g>
      </AnimatePresence>
    </svg>
  )
}

/** A number with − and + buttons, and a field to type it. */
function Stepper({ label, unit, value, step, min, max, onChange }: { label: string; unit: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId()
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 10) / 10)))
  return (
    <div className="lic-field">
      <label htmlFor={id} className="opt-label">
        {label}
      </label>
      <div className="lic-stepper">
        <button type="button" aria-label={`Less ${label.toLowerCase()}`} disabled={value <= min} onClick={() => set(value - step)}>
          −
        </button>
        <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value) || 0)} />
        <span className="lic-unit">{unit}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => set(value + step)}>
          +
        </button>
      </div>
    </div>
  )
}

export function LicenceCheck() {
  const reduce = useReducedMotion() ?? false
  const [boat, setBoat] = useState<Boat>(() => ({ ...PRESETS[0].boat, from2027: new Date() >= RULE_2027 }))
  const set = (o: Partial<Boat>) => setBoat(b => ({ ...b, ...o }))
  const r = checkLicence(boat)
  const setUnit = (unit: PowerUnit) => {
    if (unit === boat.unit) return
    const power = unit === 'kW' ? round(boat.power * KW_PER_HP, 0.5) : round(boat.power / KW_PER_HP, 1)
    set({ unit, power })
  }
  return (
    <div className="widget lic">
      <p className="opt-label">Try a boat</p>
      <div className="chips lic-presets">
        {PRESETS.map(p => (
          <button key={p.id} type="button" className={`chip${same(p.boat, boat) ? ' on' : ''}`} aria-pressed={same(p.boat, boat)} onClick={() => setBoat(p.boat)}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="lic-form">
        <div className="lic-field lic-wide">
          <p className="opt-label">Boat</p>
          <Segmented label="Type of boat" value={boat.type} options={TYPES} onChange={type => set({ type })} />
        </div>
        <Stepper label="Length" unit="m" value={boat.length} step={0.5} min={1} max={30} onChange={length => set({ length })} />
        <div className="lic-field">
          <Stepper label="Engine power, all engines" unit={boat.unit} value={boat.power} step={boat.unit === 'hp' ? 1 : 0.5} min={0} max={boat.unit === 'hp' ? 1000 : 750} onChange={power => set({ power })} />
          <Segmented label="Power units" value={boat.unit} options={[{ value: 'hp', label: 'hp' }, { value: 'kW', label: 'kW' }]} onChange={setUnit} />
        </div>
        <div className="lic-field">
          <p className="opt-label">Size</p>
          <Segmented label="Gross tonnage" value={boat.big ? 'big' : 'small'} options={[{ value: 'small', label: 'Under 15 gross tons' }, { value: 'big', label: '15 gross tons or more' }]} onChange={v => set({ big: v === 'big' })} />
        </div>
        <div className="lic-field">
          <p className="opt-label">When</p>
          <Segmented label="Which rules" value={boat.from2027 ? 'later' : 'now'} options={[{ value: 'now', label: 'Before 31 Dec 2027' }, { value: 'later', label: 'From 31 Dec 2027' }]} onChange={v => set({ from2027: v === 'later' })} />
        </div>
        <label className="toggle lic-field">
          <input type="checkbox" checked={boat.registered} onChange={e => set({ registered: e.target.checked })} />
          In the Canadian Register of Vessels
        </label>
      </div>
      <div className={`lic-result lic-${r.verdict}`} aria-live="polite" aria-atomic="true">
        <Bow verdict={r.verdict} />
        <div className="lic-answer">
          <p className="lic-tag">Current law</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={r.verdict} className="lic-verdict" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <svg viewBox="-12 -12 24 24" aria-hidden="true">
                <circle r="11" />
                <path d={VERDICT_ICON[r.verdict]} />
              </svg>
              {VERDICT_TEXT[r.verdict]}
            </motion.p>
          </AnimatePresence>
          <p className="lic-rule">{r.rule}</p>
          <p className="lic-mark">{r.marking}</p>
          {r.course && (
            <motion.div className="lic-course" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
              <p className="lic-tag">Course answer (2014 deck)</p>
              <p>
                <strong>{VERDICT_TEXT[r.course.verdict]}.</strong> {r.course.rule}
              </p>
            </motion.div>
          )}
        </div>
      </div>
      <p className="hint lic-sum" aria-hidden="true">
        {TYPES.find(t => t.value === boat.type)!.label}, {boat.length} m, {powerText(boat)}
        {boat.big ? ', 15 gross tons or more' : ''}
        {boat.registered ? ', registered' : ''}.
      </p>
    </div>
  )
}

/** The lesson figure, with its sources. */
export function LicenceCheckFigure() {
  return (
    <figure className="figure">
      <LicenceCheck />
      <figcaption>Current law: Small Vessel Regulations ss. 100–105, including the sailboat rule from 31 December 2027 (SOR/2025-272), and the Canada Shipping Act, 2001 ss. 46–47 (registration is optional for a pleasure craft). The course answer is from your Section IV deck (2014), which predates both changes. Where they differ, give the course answer on the course exam unless your instructor says otherwise.</figcaption>
    </figure>
  )
}
