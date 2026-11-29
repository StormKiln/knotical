import { useId, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { DEFAULT_BOAT, isLarge, matchKit, requiredKit, type Boat, type KitLine, type Status } from '../../content/kit'

/**
 * Build your boat's kit (#156): describe a boat and its trip, and the required list tailors itself, line by line,
 * with the reason for each. "Test me" is the deck's slide 23 exercise: list it from memory, then check.
 */

const STATUS_WORD: Record<Status, string> = { required: 'Required', not: 'Not needed', reduced: 'Reduced' }

type Flag = Exclude<keyof Boat, 'length' | 'people'>
const FLAGS: { key: Flag; label: string; hint?: string }[] = [
  { key: 'engine', label: 'Has an engine' },
  { key: 'stove', label: 'Fuel-burning stove, heater or fridge' },
  { key: 'highFreeboard', label: 'Freeboard over 0.5 m' },
  { key: 'night', label: 'Out after sunset or in poor visibility' },
  { key: 'inSightOfMarks', label: 'Within sight of navigation marks', hint: '8 m or less only' },
  { key: 'nearShore', label: 'River, canal or lake, never over 1 nm from shore' },
  { key: 'sealed', label: 'Sealed watertight compartments (can’t swamp)' },
  { key: 'radio', label: 'Two-way radio, EPIRB or worn PLB' },
  { key: 'radarExempt', label: 'Light traffic, daylight, good weather only (or too small for a reflector)' },
]

/** The boat and its trip, drawn from the choices: hull length, freeboard, engine, stove, night, the shore. */
function BoatScene({ b, reduce }: { b: Boat; reduce: boolean }) {
  const len = 34 * b.length
  const x0 = 360 - len / 2
  const x1 = 360 + len / 2
  const fb = b.highFreeboard ? 30 : 16
  const wl = 128
  const t = { duration: reduce ? 0 : 0.6, ease: 'easeInOut' } as const
  const mastX = x0 + len * 0.42
  const mastH = 30 + b.length * 8
  return (
    <svg viewBox="0 0 640 170" className="kb-scene" role="img" aria-label={`A ${b.length} m sailboat${b.engine ? ' with an engine' : ''}${b.night ? ', at night' : ', by day'}${b.nearShore ? ', close to shore on sheltered water' : ', on open water'}.`}>
      <motion.rect width="640" height="170" initial={false} animate={{ fill: b.night ? '#12263a' : '#cfe6f3' }} transition={t} />
      <AnimatePresence>
        {b.night && (
          <motion.g key="stars" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t}>
            {[
              [60, 24],
              [140, 46],
              [210, 18],
              [300, 34],
              [430, 20],
              [520, 44],
              [600, 22],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="1.6" fill="#fff" opacity=".8" />
            ))}
            <path d="M574 30 a14 14 0 1 0 12 22 a11 11 0 1 1 -12 -22 Z" fill="#f2e7b0" />
          </motion.g>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {b.nearShore && (
          <motion.g key="shore" initial={reduce ? false : { x: -120 }} animate={{ x: 0 }} exit={reduce ? undefined : { x: -120 }} transition={t}>
            <path d="M0 96 Q40 80 70 92 Q96 100 110 128 L0 128 Z" fill={b.night ? '#3d4a3a' : '#b9d3a0'} />
            <path d="M28 88 l6 -18 l6 18 Z M52 86 l5 -14 l5 14 Z" fill={b.night ? '#2c3a2c' : '#6e9a5b'} />
            <path d="M112 116 H200" stroke={b.night ? '#cfe6f3' : '#0f3a5c'} strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="156" y="110" textAnchor="middle" className="kb-tag" fill={b.night ? '#cfe6f3' : '#0f3a5c'}>
              ≤ 1 nm
            </text>
          </motion.g>
        )}
      </AnimatePresence>
      <g>
        {/* sails */}
        <motion.path initial={false} animate={{ d: `M${mastX + 3} ${wl - fb - 4} L${mastX + 3} ${wl - fb - mastH} L${x1 - len * 0.12} ${wl - fb - 4} Z` }} transition={t} fill="#f7fafb" stroke="#1c2733" strokeWidth="1.4" />
        <motion.path initial={false} animate={{ d: `M${mastX - 3} ${wl - fb - mastH + 6} L${x0 + len * 0.12} ${wl - fb - 6} L${mastX - 3} ${wl - fb - 6} Z` }} transition={t} fill="#f7fafb" stroke="#1c2733" strokeWidth="1.4" />
        <motion.line initial={false} animate={{ x1: mastX, x2: mastX, y1: wl - fb, y2: wl - fb - mastH - 4 }} transition={t} stroke="#1c2733" strokeWidth="3" />
        {/* hull */}
        <motion.path initial={false} animate={{ d: `M${x0} ${wl - fb} L${x1} ${wl - fb} Q${x1 - 14} ${wl + 6} ${x1 - 40} ${wl + 8} L${x0 + 14} ${wl + 8} Q${x0 + 2} ${wl} ${x0} ${wl - fb} Z` }} transition={t} fill="#fff" stroke="#1c2733" strokeWidth="2" />
        <motion.path initial={false} animate={{ d: `M${x0 + 4} ${wl - 4} H${x1 - 16}` }} transition={t} stroke="#0f3a5c" strokeWidth="3" />
        {/* reboarding ladder on the transom (left) */}
        <AnimatePresence>
          {b.highFreeboard && (
            <motion.g key="ladder" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t}>
              <path d={`M${360 - len / 2 + 2} ${wl - fb} V${wl + 14} M${360 - len / 2 + 10} ${wl - fb} V${wl + 14}`} stroke="#7d8a95" strokeWidth="2" />
              {[0, 1, 2].map(i => (
                <path key={i} d={`M${360 - len / 2 + 2} ${wl - fb + 10 + i * 10} H${360 - len / 2 + 10}`} stroke="#7d8a95" strokeWidth="2" />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
        {/* engine */}
        <AnimatePresence>
          {b.engine && (
            <motion.g key="engine" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t}>
              <motion.g initial={false} animate={{ x: x0 + 30, y: wl - fb }} transition={t}>
                <rect x="-8" y="-16" width="16" height="12" rx="4" fill="#1c2733" />
                <path d="M-3 -4 H3 L2 22 H-2 Z" fill="#1c2733" />
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>
        {/* stove chimney */}
        <AnimatePresence>
          {b.stove && (
            <motion.g key="stove" initial={{ opacity: 0 }} animate={{ opacity: 1, x: mastX + 26 - 360, y: wl - fb - 128 }} exit={{ opacity: 0 }} transition={t}>
              <rect x="356" y="116" width="6" height="12" fill="#4a5967" />
              <g className={reduce ? undefined : 'kb-smoke'} fill="#9aa9b5">
                <circle cx="359" cy="110" r="4" opacity=".7" />
                <circle cx="364" cy="101" r="5" opacity=".5" />
                <circle cx="358" cy="91" r="6" opacity=".3" />
              </g>
            </motion.g>
          )}
        </AnimatePresence>
        {/* radio antenna */}
        <AnimatePresence>
          {b.radio && (
            <motion.g key="radio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t}>
              <motion.g initial={false} animate={{ x: x1 - 30, y: wl - fb }} transition={t}>
                <path d="M0 0 V-34" stroke="#1c2733" strokeWidth="2" />
                <path className={reduce ? undefined : 'kb-waves'} d="M6 -34 q5 5 0 10 M11 -38 q9 9 0 18" fill="none" stroke={b.night ? '#cfe6f3' : '#0f3a5c'} strokeWidth="1.6" />
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>
        {/* navigation lights */}
        <AnimatePresence>
          {b.night && (
            <motion.g key="lights" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t}>
              <motion.circle initial={false} animate={{ cx: x1 - 18, cy: wl - fb - 3 }} transition={t} r="9" fill="#2bd36b" opacity=".35" className={reduce ? undefined : 'kb-glow'} />
              <motion.circle initial={false} animate={{ cx: x1 - 18, cy: wl - fb - 3 }} transition={t} r="3.5" fill="#2bd36b" />
              <motion.circle initial={false} animate={{ cx: x0 + 4, cy: wl - fb - 3 }} transition={t} r="9" fill="#fff" opacity=".35" className={reduce ? undefined : 'kb-glow'} />
              <motion.circle initial={false} animate={{ cx: x0 + 4, cy: wl - fb - 3 }} transition={t} r="3.5" fill="#fff" />
            </motion.g>
          )}
        </AnimatePresence>
      </g>
      <path d="M0 128 H640 V170 H0 Z" fill={b.night ? '#0d2f4a' : '#7fb3d5'} opacity=".9" />
      <path className={reduce ? undefined : 'kb-swell'} d="M-40 134 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
      <text x="626" y="160" textAnchor="end" className="kb-tag" fill={b.night ? '#fff' : '#0f3a5c'}>
        {b.length} m · {isLarge(b) ? '9–12 m list' : '6–9 m list'}
      </text>
    </svg>
  )
}

function Row({ l, reduce, got, missed }: { l: KitLine; reduce: boolean; got?: boolean; missed?: boolean }) {
  return (
    <motion.li layout={reduce ? false : 'position'} className={`kb-row kb-${l.status}${got ? ' got' : ''}${missed ? ' missed' : ''}`} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, height: 0 }} transition={{ duration: 0.25 }}>
      <span className="kb-chip">
        {STATUS_WORD[l.status]}
        {got ? ' · ✓ you named it' : missed ? ' · missed' : ''}
      </span>
      <span className="kb-item">{l.item}</span>
      <span className="kb-why">{l.reason}</span>
    </motion.li>
  )
}

export function KitBuilder() {
  const reduce = useReducedMotion() ?? false
  const uid = useId()
  const [b, setB] = useState<Boat>(DEFAULT_BOAT)
  const [test, setTest] = useState(false)
  const [got, setGot] = useState<Set<string>>(new Set())
  const [typed, setTyped] = useState('')
  const [said, setSaid] = useState('')
  const [checked, setChecked] = useState(false)
  const lines = useMemo(() => requiredKit(b), [b])
  const needed = lines.filter(l => l.status !== 'not')
  const set = <K extends keyof Boat>(k: K, v: Boat[K]) => {
    setB(old => ({ ...old, [k]: v }))
    setGot(new Set())
    setChecked(false)
    setSaid('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const hit = matchKit(lines, typed)
    if (!typed.trim()) return
    if (!hit) setSaid(`“${typed.trim()}” isn’t on this boat’s required list.`)
    else if (got.has(hit.id)) setSaid(`Already counted: ${hit.item}.`)
    else {
      setGot(g => new Set(g).add(hit.id))
      setSaid(`✓ ${hit.item}`)
    }
    setTyped('')
  }
  const small = b.length <= 8
  return (
    <div className="widget kb">
      <BoatScene b={b} reduce={reduce} />
      <div className="kb-controls">
        <label className="range">
          <span>
            Length <strong>{b.length} m</strong> {isLarge(b) ? '(over 9 m: the 9–12 m list)' : '(the 6–9 m list)'}
          </span>
          <input type="range" min={6.5} max={12} step={0.5} value={b.length} onChange={e => set('length', +e.target.value)} aria-valuetext={`${b.length} metres`} />
        </label>
        <label className="range">
          <span>
            People aboard <strong>{b.people}</strong>
          </span>
          <input type="range" min={1} max={10} value={b.people} onChange={e => set('people', +e.target.value)} />
        </label>
        <fieldset className="kb-flags">
          <legend className="sr-only">The boat and the trip</legend>
          {FLAGS.map(f => {
            const off = f.key === 'inSightOfMarks' && !small
            return (
              <label key={f.key} className={`toggle${off ? ' off' : ''}`}>
                <input type="checkbox" checked={b[f.key] && !off} disabled={off} onChange={e => set(f.key, e.target.checked)} />
                <span>
                  {f.label}
                  {f.hint && <em> ({f.hint})</em>}
                </span>
              </label>
            )
          })}
        </fieldset>
      </div>
      <div className="kb-bar">
        <p className="kb-sum" aria-live="polite">
          <strong>{needed.length}</strong> items to carry, <strong>{lines.length - needed.length}</strong> not needed for this boat
        </p>
        <label className="toggle">
          <input
            type="checkbox"
            checked={test}
            onChange={e => {
              setTest(e.target.checked)
              setGot(new Set())
              setChecked(false)
              setSaid('')
            }}
          />
          <span>Test me (list it from memory)</span>
        </label>
      </div>
      {test && !checked && (
        <div className="kb-test">
          <form onSubmit={submit} className="kb-form">
            <label htmlFor={`${uid}-name`} className="sr-only">
              Name a required item
            </label>
            <input id={`${uid}-name`} value={typed} onChange={e => setTyped(e.target.value)} placeholder="Name an item, then Enter" autoComplete="off" spellCheck={false} />
            <button type="submit" className="btn-ghost">
              Add
            </button>
          </form>
          <p className="kb-said" aria-live="polite">
            {said || `Named ${got.size} of ${needed.length}.`}
            {said && ` Named ${got.size} of ${needed.length}.`}
          </p>
          <button type="button" className="btn-ghost" onClick={() => setChecked(true)}>
            Check my list
          </button>
        </div>
      )}
      {test && checked && (
        <p className="kb-score" aria-live="polite">
          You named <strong>{got.size}</strong> of {needed.length}.{' '}
          <button
            type="button"
            className="kb-again"
            onClick={() => {
              setChecked(false)
              setGot(new Set())
              setSaid('')
            }}
          >
            Try again
          </button>
        </p>
      )}
      {(!test || checked) && (
        <ul className="kb-list" aria-label="This boat’s required equipment">
          <AnimatePresence initial={false}>
            {lines.map(l => (
              <Row key={l.id} l={l} reduce={reduce} got={checked && got.has(l.id)} missed={checked && l.status !== 'not' && !got.has(l.id)} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <p className="widget-note">Exam answers follow the handout and the deck. The radio flare reduction comes from the Small Vessel Regulations (s. 213(3)) and isn’t on the handout; the compass exemption is worded “navigation lights” on the handout and “seamarks” (navigation marks) in the regulations.</p>
    </div>
  )
}
