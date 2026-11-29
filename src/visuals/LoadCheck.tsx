import { useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { checkLoad, FUEL_KG_PER_L, grossSum, PLATE, type Limit, type Load } from './capacity'
import type { PlateField } from './CapacityPlate'

/**
 * "Can this boat take this load?" (#200): load the plate figure's boat with people, gear, fuel and an engine and watch
 * the three limits fill. The plate field for whatever you change lights up on the drawing (via `onField`).
 */

const MAX_PEOPLE = 9

interface Preset {
  name: string
  load: Load
}

export const LOAD_PRESETS: Preset[] = [
  { name: 'Four aboard, 60 hp', load: { people: [75, 75, 75, 75], gear: 40, fuel: 40, engine: { kg: 120, hp: 60 } } },
  { name: 'Seven light friends', load: { people: [60, 60, 60, 60, 60, 60, 60], gear: 20, fuel: 20, engine: { kg: 40, hp: 15 } } },
  { name: 'Five adults, full tank, 90 hp', load: { people: [80, 80, 80, 80, 80], gear: 80, fuel: 60, engine: { kg: 170, hp: 90 } } },
  { name: 'A 115 hp engine', load: { people: [75, 75, 75], gear: 40, fuel: 40, engine: { kg: 190, hp: 115 } } },
]

const sameLoad = (a: Load, b: Load) => JSON.stringify(a) === JSON.stringify(b)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** A number with labelled − and + buttons and a field to type it. */
function Step({ label, unit, value, step, min, max, onChange, note }: { label: string; unit: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void; note?: ReactNode }) {
  const id = useId()
  const set = (v: number) => onChange(clamp(Math.round(v), min, max))
  return (
    <div className="load-field">
      <label htmlFor={id} className="opt-label">
        {label}
      </label>
      <div className="load-step">
        <button type="button" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => set(value - step)}>
          −
        </button>
        <input id={id} type="number" inputMode="numeric" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value) || 0)} />
        <span className="load-unit">{unit}</span>
        <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + step)}>
          +
        </button>
      </div>
      {note && <p className="load-note">{note}</p>}
    </div>
  )
}

/** A bar against a limit: the limit sits at 80% of the track, so going over shows. */
function Bar({ name, limit, text, children }: { name: string; limit: Limit; text: string; children?: ReactNode }) {
  const reduce = useReducedMotion() ?? false
  const share = Math.min(limit.value / limit.limit, 1.25) / 1.25
  return (
    <div className={`load-bar${limit.over ? ' over' : ''}`}>
      <div className="load-bar-head">
        <span>{name}</span>
        <span className="load-bar-val">{text}</span>
      </div>
      <div className="load-track" aria-hidden="true">
        {children ?? <motion.div className="load-fill" initial={false} animate={{ width: `${share * 100}%` }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 28 }} />}
        <span className="load-limit" />
      </div>
    </div>
  )
}

const kg = (n: number) => Math.round(n)

export function LoadCheck({ onField }: { onField: (f: PlateField) => void }) {
  const reduce = useReducedMotion() ?? false
  const [load, setLoad] = useState<Load>(LOAD_PRESETS[0].load)
  const c = checkLoad(PLATE, load)
  const change = (f: PlateField, next: Partial<Load>) => {
    setLoad(l => ({ ...l, ...next }))
    onField(f)
  }
  const setPerson = (i: number, w: number) => change('persons', { people: load.people.map((x, j) => (j === i ? w : x)) })
  const scale = PLATE.gross * 1.25
  const parts: [string, number][] = [
    ['people', c.gross.people],
    ['gear', c.gross.gear],
    ['fuel', c.gross.fuel],
    ['engine', c.gross.engine],
  ]
  return (
    <div className="load">
      <p className="opt-label">Try a load</p>
      <div className="chips">
        {LOAD_PRESETS.map(p => (
          <button
            key={p.name}
            type="button"
            className={`chip${sameLoad(p.load, load) ? ' on' : ''}`}
            aria-pressed={sameLoad(p.load, load)}
            onClick={() => {
              setLoad(p.load)
              onField('plate')
            }}
          >
            {p.name}
          </button>
        ))}
      </div>

      <fieldset className="load-crew">
        <legend className="opt-label">
          People aboard: {load.people.length} ({kg(c.personWeight.value)} kg)
        </legend>
        <ul>
          <AnimatePresence initial={false}>
            {load.people.map((w, i) => (
              <motion.li key={i} layout={!reduce} initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0, scale: 0.8 }}>
                <svg viewBox="0 0 16 22" aria-hidden="true">
                  <circle cx="8" cy="5" r="4.2" />
                  <path d="M1 22 Q1 10 8 10 Q15 10 15 22 Z" />
                </svg>
                <span className="load-pw">{w} kg</span>
                <span className="load-pbtn">
                  <button type="button" aria-label={`Person ${i + 1}: 5 kg lighter`} disabled={w <= 20} onClick={() => setPerson(i, w - 5)}>
                    −
                  </button>
                  <button type="button" aria-label={`Person ${i + 1}: 5 kg heavier`} disabled={w >= 150} onClick={() => setPerson(i, w + 5)}>
                    +
                  </button>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <div className="load-pctl">
          <button type="button" className="btn-ghost" disabled={load.people.length >= MAX_PEOPLE} onClick={() => change('persons', { people: [...load.people, 75] })}>
            Add a person (75 kg)
          </button>
          <button type="button" className="btn-ghost" disabled={load.people.length <= 1} onClick={() => change('persons', { people: load.people.slice(0, -1) })}>
            Remove one
          </button>
        </div>
      </fieldset>

      <div className="load-form">
        <Step label="Gear and supplies" unit="kg" value={load.gear} step={10} min={0} max={400} onChange={gear => change('load', { gear })} />
        <Step label="Gasoline" unit="L" value={load.fuel} step={10} min={0} max={300} onChange={fuel => change('load', { fuel })} note={`= ${kg(c.gross.fuel)} kg at ${FUEL_KG_PER_L} kg per litre`} />
        <Step label="Engine weight" unit="kg" value={load.engine.kg} step={5} min={0} max={400} onChange={w => change('load', { engine: { ...load.engine, kg: w } })} />
        <Step label="Engine power" unit="hp" value={load.engine.hp} step={5} min={0} max={300} onChange={hp => change('power', { engine: { ...load.engine, hp } })} />
      </div>

      <div className="load-bars">
        <Bar name="Persons" limit={c.persons} text={`${c.persons.value} of ${PLATE.persons}`} />
        <Bar name="Their weight" limit={c.personWeight} text={`${kg(c.personWeight.value)} of ${PLATE.personWeight} kg`} />
        <Bar name="Gross load: people, gear, fuel and engine" limit={c.gross} text={`${kg(c.gross.value)} of ${PLATE.gross} kg`}>
          {parts.map(([k, v]) => (
            <motion.div key={k} className={`load-fill load-${k}`} initial={false} animate={{ width: `${(Math.min(v, scale) / scale) * 100}%` }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 28 }} />
          ))}
        </Bar>
        <ul className="load-key" aria-hidden="true">
          {parts.map(([k]) => (
            <li key={k}>
              <span className={`load-sw load-${k}`} />
              {k}
            </li>
          ))}
        </ul>
        <Bar name="Engine power" limit={c.power} text={`${c.power.value} of ${PLATE.hp} hp`} />
      </div>

      <div className={`load-verdict${c.ok ? ' ok' : ' over'}`} aria-live="polite" aria-atomic="true">
        <p className="load-head">{c.ok ? 'Within all three limits' : c.reasons.length === 1 ? 'Over a limit' : `Over ${c.reasons.length} limits`}</p>
        {c.ok ? <p>Gross load: {grossSum(c)}, under {PLATE.gross} kg.</p> : c.reasons.map(r => <p key={r}>{r}</p>)}
      </div>
      <p className="hint">These are the builder’s recommended safe limits. The gross load counts everything aboard: people, gear, supplies, fuel and the engine itself.</p>
    </div>
  )
}
