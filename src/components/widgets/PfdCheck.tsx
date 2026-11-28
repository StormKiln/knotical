import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/**
 * Checking a PFD, step by step (Section II deck, slide 19): inspect it, check the fit, test it in the water, and
 * look after it. Follows the step pattern of the jiffy-reef explainer.
 */

const INK = '#1c2733'
const ORANGE = '#f26b1d'

/* ---------- 1. inspect ---------- */

export const FAULTS = [
  { id: 'tear', name: 'Torn shell', x: 102, y: 150, note: 'A rip in the shell: foam can work out and the PFD is no longer approved.' },
  { id: 'buckle', name: 'Broken buckle', x: 150, y: 176, note: 'A cracked buckle can let go just when you need it.' },
  { id: 'zip', name: 'Sticky zip', x: 150, y: 116, note: 'Teeth out of line: a zip that jams won’t close in a hurry.' },
  { id: 'strap', name: 'Frayed strap', x: 196, y: 214, note: 'Worn where it’s stitched: give each strap a tug to check it holds.' },
] as const
type FaultId = (typeof FAULTS)[number]['id']

const press = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn()
  }
}

function Inspect({ reduce }: { reduce: boolean }) {
  const [found, setFound] = useState<Set<FaultId>>(new Set())
  const [tug, setTug] = useState(0)
  const last = FAULTS.find(f => found.has(f.id) && [...found].pop() === f.id)
  const all = found.size === FAULTS.length
  return (
    <div className="pc-stage">
      <svg viewBox="0 0 300 280" className="pc-svg" role="group" aria-label="A worn PFD. Find the four faults.">
        <rect width="300" height="280" rx="14" fill="#e6f1f8" />
        <path d="M96 40 L128 30 Q150 66 172 30 L204 40 L230 92 L226 236 Q150 254 74 236 L70 92 Z" fill={ORANGE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M70 92 Q96 100 100 130 L100 232 M230 92 Q204 100 200 130 L200 232" fill="none" stroke="#c2510f" strokeWidth="3" />
        {/* zip, with a few teeth out of line */}
        <path d="M150 70 V244" stroke={INK} strokeWidth="3" strokeDasharray="4 3" />
        <path d="M144 108 L156 112 M143 116 L157 122 M146 124 L154 126" stroke={INK} strokeWidth="2.4" />
        {/* tear */}
        <path d="M88 136 l8 6 l-4 6 l10 4 l-6 8 l10 4" fill="none" stroke={INK} strokeWidth="2.4" />
        <path d="M90 140 l6 4 l-2 6 l8 3 l-4 6" fill="#f7e2c8" />
        {/* straps */}
        <motion.g initial={{ y: 0 }} animate={{ y: tug ? [0, 4, 0] : 0 }} transition={{ duration: reduce ? 0 : 0.5 }} key={`u${tug}`}>
          <rect x="72" y="170" width="156" height="12" fill={INK} />
          <rect x="138" y="166" width="24" height="20" rx="4" fill="#f2c230" stroke={INK} strokeWidth="2" />
          <path d="M146 166 L152 176 L148 186" stroke={INK} strokeWidth="2" fill="none" />
        </motion.g>
        <motion.g initial={{ y: 0 }} animate={{ y: tug ? [0, 10, 6] : 0 }} transition={{ duration: reduce ? 0 : 0.6 }} key={`l${tug}`}>
          <rect x="74" y="208" width="152" height="12" fill={INK} />
          <path d="M226 208 l8 2 l-6 3 l8 3 l-8 4" fill="none" stroke={INK} strokeWidth="2" />
          <rect x="138" y="204" width="24" height="20" rx="4" fill="#f2c230" stroke={INK} strokeWidth="2" />
        </motion.g>
        {FAULTS.map(f => {
          const on = found.has(f.id)
          const pick = () => setFound(s => new Set(s).add(f.id))
          return (
            <g key={f.id} className={`pc-spot${on ? ' on' : ''}`} role="button" tabIndex={0} aria-pressed={on} aria-label={on ? `${f.name}: found` : 'A spot to check'} onClick={pick} onKeyDown={press(pick)}>
              <circle cx={f.x} cy={f.y} r="22" className="pc-hit" />
              {on && <motion.circle cx={f.x} cy={f.y} r="20" className="pc-ring" initial={reduce ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
            </g>
          )
        })}
      </svg>
      <div className="pc-side">
        <p>
          Tap each fault on this PFD. <strong>{found.size} of 4</strong> found.
        </p>
        <button type="button" className="btn-ghost" onClick={() => (setTug(n => n + 1), setFound(s => new Set(s).add('strap')))}>
          Tug the straps
        </button>
        <ul className="pc-found">
          {FAULTS.map(f => (
            <li key={f.id} className={found.has(f.id) ? 'on' : ''}>
              {found.has(f.id) ? `✓ ${f.name}` : 'Not found yet'}
            </li>
          ))}
        </ul>
        <p className="pc-say" aria-live="polite">
          {all ? 'Four faults: ripped or worn like this, it no longer counts as approved. Repair what the maker allows, or replace it.' : last ? last.note : tug ? 'The top strap holds; the lower one gives where it’s stitched.' : 'Look at the shell, the zip, the buckles and the straps.'}
        </p>
      </div>
    </div>
  )
}

/* ---------- 2. fit ---------- */

function Fit({ reduce }: { reduce: boolean }) {
  const [fastened, setFastened] = useState(false)
  const [lifted, setLifted] = useState(false)
  const rise = lifted ? (fastened ? -6 : -46) : 0
  const t = { type: 'spring' as const, stiffness: 180, damping: 16, duration: reduce ? 0 : undefined }
  return (
    <div className="pc-stage">
      <svg viewBox="0 0 300 280" className="pc-svg" role="img" aria-label={lifted ? (fastened ? 'Lifted by the shoulders, the fastened PFD stays put below the chin.' : 'Lifted by the shoulders, the loose PFD rides up over the chin and ears.') : 'A person wearing a PFD.'}>
        <rect width="300" height="280" rx="14" fill="#e6f1f8" />
        <path d="M60 280 Q64 196 150 190 Q236 196 240 280 Z" fill="#7fb3d5" />
        <rect x="134" y="148" width="32" height="36" fill="#e8b48a" />
        <ellipse cx="150" cy="112" rx="40" ry="48" fill="#e8b48a" stroke={INK} strokeWidth="2" />
        <path d="M112 96 Q150 52 188 96 Q182 64 150 60 Q118 64 112 96 Z" fill="#5b3a24" />
        <circle cx="136" cy="112" r="3.5" fill={INK} />
        <circle cx="164" cy="112" r="3.5" fill={INK} />
        <path d="M140 136 Q150 142 160 136" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="70" y1="150" x2="230" y2="150" className="pc-chin" />
        <text x="232" y="146" className="pc-tag" textAnchor="end">
          chin
        </text>
        <motion.g initial={false} animate={{ y: rise }} transition={t}>
          <path d={fastened ? 'M88 176 L124 166 Q150 198 176 166 L212 176 L228 280 H72 Z' : 'M76 180 L118 162 Q150 204 182 162 L224 180 L246 280 H54 Z'} fill={ORANGE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d={fastened ? 'M150 190 V280' : 'M138 196 L130 280 M162 196 L170 280'} stroke={INK} strokeWidth="2.5" strokeDasharray="4 3" />
          <rect x={fastened ? 80 : 66} y="236" width={fastened ? 140 : 168} height="10" fill={INK} />
          <rect x="140" y="232" width="20" height="18" rx="3" fill="#f2c230" stroke={INK} strokeWidth="2" />
          {lifted && <path d="M110 150 V120 M190 150 V120" stroke="#4a5967" strokeWidth="5" strokeLinecap="round" className="pc-hands" />}
        </motion.g>
      </svg>
      <div className="pc-side">
        <label className="toggle">
          <input type="checkbox" checked={fastened} onChange={e => (setFastened(e.target.checked), setLifted(false))} />
          <span>Fasten every buckle and zip, and snug the straps</span>
        </label>
        <button type="button" className="btn-ghost" onClick={() => setLifted(l => !l)}>
          {lifted ? 'Let go' : 'Lift it by the shoulders'}
        </button>
        <p className="pc-say" aria-live="polite">
          {!lifted ? 'Put it on, then have someone lift it by the shoulders.' : fastened ? '✓ It stays below your chin: a good fit.' : '✕ It rides up past the chin and ears: too loose or too big. Fasten it all and tighten the straps, or try a smaller size.'}
        </p>
      </div>
    </div>
  )
}

/* ---------- 3. buoyancy test ---------- */

const WADE = ['On the shore, all straps fastened', 'Wade out to chest-deep water', 'Bend your knees, lean back and float'] as const

function Swimmer({ stage }: { stage: number }) {
  return (
    <g>
      <circle cx="0" cy="-58" r="11" fill="#e8b48a" stroke={INK} strokeWidth="1.6" />
      <path d="M-13 -44 H13 L15 -6 H-15 Z" fill={ORANGE} stroke={INK} strokeWidth="1.6" />
      <path d={stage === 2 ? 'M-8 -6 L-16 16 L-6 30 M8 -6 L12 18 L22 30' : 'M-7 -6 L-8 30 M7 -6 L8 30'} stroke="#2f4a63" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M-14 -40 L-24 -14 M14 -40 L24 -14" stroke="#e8b48a" strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Buoyancy({ reduce }: { reduce: boolean }) {
  const [stage, setStage] = useState(0)
  const pos = [
    { x: 60, y: 120, r: 0 },
    { x: 180, y: 170, r: 0 },
    { x: 214, y: 148, r: -82 },
  ][stage]
  return (
    <div className="pc-stage">
      <svg viewBox="0 0 300 220" className="pc-svg" role="img" aria-label={`Buoyancy test: ${WADE[stage]}.`}>
        <rect width="300" height="220" rx="14" fill="#e6f1f8" />
        <path d="M0 150 Q60 146 96 160 L300 210 V220 H0 Z" fill="#ebd9a6" />
        <path d="M100 140 H300 V220 H140 Q110 180 100 140 Z" fill="#7fb3d5" opacity=".85" />
        <path className={reduce ? undefined : 'pc-swell'} d="M100 140 q12 -5 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#fff" strokeWidth="2" opacity=".7" />
        <motion.g initial={false} animate={{ x: pos.x, y: pos.y, rotate: pos.r }} transition={{ duration: reduce ? 0 : 1.1, ease: 'easeInOut' }}>
          <Swimmer stage={stage} />
        </motion.g>
        <path d="M100 140 H300 V220 H140 Q110 180 100 140 Z" fill="#7fb3d5" opacity=".35" pointerEvents="none" />
        {stage === 2 && (
          <motion.text x="150" y="40" textAnchor="middle" className="pc-tag" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 1 }}>
            Chin clear of the water, breathing easily
          </motion.text>
        )}
      </svg>
      <div className="pc-side">
        <ol className="pc-wade">
          {WADE.map((w, i) => (
            <li key={w} className={i === stage ? 'on' : i < stage ? 'done' : ''}>
              {w}
            </li>
          ))}
        </ol>
        <button type="button" className="btn-ghost" onClick={() => setStage(s => (s + 1) % 3)}>
          {stage === 2 ? 'Start again' : stage === 0 ? 'Wade in' : 'Bend your knees'}
        </button>
        <p className="pc-say" aria-live="polite">
          {stage === 2 ? 'It should float you on your back with your chin well above the water. Test it regularly, in a pool or by wading out from shore.' : 'Your Section II slides say waist-deep water; the lesson says chest-deep. Either way, bend your knees and see how well it floats you.'}
        </p>
      </div>
    </div>
  )
}

/* ---------- 4. care ---------- */

export const CARE_CARDS: { text: string; ok: boolean; why: string }[] = [
  { text: 'Wash it with mild soap and running water', ok: true, why: 'Gentle cleaning keeps the shell and foam sound.' },
  { text: 'Dry-clean it', ok: false, why: 'Solvents break down the foam.' },
  { text: 'Air-dry it in the open, away from direct heat', ok: true, why: 'Heat hardens and shrinks the foam.' },
  { text: 'Dry it on the engine or a heater', ok: false, why: 'Direct heat damages the foam and fabric.' },
  { text: 'Store it dry, ventilated and easy to reach', ok: true, why: 'Damp breeds mildew, and you need it fast.' },
  { text: 'Sit or kneel on it as a cushion', ok: false, why: 'Crushed foam loses buoyancy.' },
  { text: 'Hang it over the side as a fender', ok: false, why: 'It gets crushed and torn; it’s life-saving gear.' },
  { text: 'Tug the straps and work the buckles and zips', ok: true, why: 'Catch wear before you need it.' },
]

function Care({ reduce }: { reduce: boolean }) {
  const [answers, setAnswers] = useState<(boolean | undefined)[]>(() => CARE_CARDS.map(() => undefined))
  const done = answers.filter(a => a !== undefined).length
  const right = answers.filter((a, i) => a === CARE_CARDS[i].ok).length
  return (
    <div>
      <p className="pc-say" aria-live="polite">
        Sort each card: do, or don’t? {done === CARE_CARDS.length ? `${right} of ${CARE_CARDS.length} right.` : `${done} of ${CARE_CARDS.length} sorted.`}
      </p>
      <ul className="pc-cards">
        {CARE_CARDS.map((c, i) => {
          const a = answers[i]
          const verdict = a === undefined ? '' : a === c.ok ? ' right' : ' wrong'
          const choose = (v: boolean) => setAnswers(old => old.map((x, j) => (j === i ? v : x)))
          return (
            <motion.li key={c.text} className={`pc-card${verdict}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.04 }}>
              <p className="pc-card-t">{c.text}</p>
              {a === undefined ? (
                <div className="pc-card-btns" role="group" aria-label={c.text}>
                  <button type="button" onClick={() => choose(true)}>
                    Do
                  </button>
                  <button type="button" onClick={() => choose(false)}>
                    Don’t
                  </button>
                </div>
              ) : (
                <p className="pc-card-v">
                  <strong>{c.ok ? 'Do.' : 'Don’t.'}</strong> {a === c.ok ? '✓' : '✕'} {c.why}
                </p>
              )}
            </motion.li>
          )
        })}
      </ul>
      {done === CARE_CARDS.length && (
        <button type="button" className="btn-ghost" onClick={() => setAnswers(CARE_CARDS.map(() => undefined))}>
          Shuffle back and try again
        </button>
      )}
    </div>
  )
}

const STEPS: { title: string; body: (reduce: boolean) => ReactNode }[] = [
  { title: 'Inspect', body: reduce => <Inspect reduce={reduce} /> },
  { title: 'Fit', body: reduce => <Fit reduce={reduce} /> },
  { title: 'Buoyancy test', body: reduce => <Buoyancy reduce={reduce} /> },
  { title: 'Care', body: reduce => <Care reduce={reduce} /> },
]

export function PfdCheck() {
  const reduce = useReducedMotion() ?? false
  const [i, setI] = useState(0)
  return (
    <div className="widget pc">
      <ol className="jx-steps" aria-label="Steps">
        {STEPS.map((s, j) => (
          <li key={s.title}>
            <button type="button" className={j === i ? 'on' : j < i ? 'done' : ''} aria-current={j === i ? 'step' : undefined} onClick={() => setI(j)}>
              <span className="jx-n">{j + 1}</span>
              <span className="jx-t">{s.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <motion.div key={i} initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
        {STEPS[i].body(reduce)}
      </motion.div>
      <div className="jx-nav">
        <button type="button" className="btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
          ← Back
        </button>
        <button type="button" className="btn-ghost" onClick={() => setI((i + 1) % STEPS.length)}>
          {i === STEPS.length - 1 ? 'Start again' : 'Next →'}
        </button>
      </div>
    </div>
  )
}
