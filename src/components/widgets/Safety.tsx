import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Segmented } from '../ui'
import { sailSelection } from '../../visuals/sailArea'
import { planWords, rowRange, rowWords, type SailPlanChoice } from '../../content/sails'

/* ---------- Transport Canada equipment ---------- */

type Size = 'small' | 'large'
const EQUIP: Record<Size, { group: string; items: string[] }[]> = {
  small: [
    { group: 'Personal', items: ['A PFD or lifejacket of the right size for everyone aboard', 'A 15 m buoyant heaving line, or a lifebuoy on a 15 m buoyant line', 'A reboarding device, if the freeboard is over 0.5 m'] },
    { group: 'Boat', items: ['A manual propelling device, or an anchor with at least 15 m of rode', 'A bailer or manual bilge pump'] },
    { group: 'Visual signals', items: ['A watertight flashlight', '6 flares of Type A, B, C or D (no more than 2 Type D smoke), within 4 years of manufacture*'] },
    { group: 'Navigation', items: ['A sound-signalling device', 'Navigation lights (if out between sunset and sunrise or in poor visibility)', 'A magnetic compass (not needed if 8 m or less and within sight of navigation marks)', 'A radar reflector (with exceptions for small boats, light traffic and good conditions)'] },
    { group: 'Fire', items: ['A 5BC fire extinguisher if the boat has a motor', 'Another 5BC if it has a fuel-burning stove, heater or fridge'] },
  ],
  large: [
    { group: 'Personal', items: ['A PFD or lifejacket of the right size for everyone aboard', 'A 15 m buoyant heaving line', 'A lifebuoy attached to a 15 m buoyant line', 'A reboarding device, if the freeboard is over 0.5 m'] },
    { group: 'Boat', items: ['An anchor with at least 30 m of rode', 'A manual bilge pump or bilge-pumping arrangements'] },
    { group: 'Visual signals', items: ['A watertight flashlight', '12 flares of Type A, B, C or D (no more than 6 Type D smoke), within 4 years of manufacture*'] },
    { group: 'Navigation', items: ['A sound-signalling device', 'Navigation lights', 'A magnetic compass', 'A radar reflector (same exceptions as smaller boats)'] },
    { group: 'Fire', items: ['A 10BC fire extinguisher if the boat has a motor', 'Another 10BC if it has a fuel-burning stove, heater or fridge'] },
  ],
}

export function EquipmentChecklist() {
  const [size, setSize] = useState<Size>('small')
  const [hide, setHide] = useState(false)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const groups = EQUIP[size]
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  return (
    <div className="widget equip">
      <div className="equip-bar">
        <Segmented
          label="Boat length"
          value={size}
          onChange={v => {
            setSize(v)
            setOpen(new Set())
          }}
          options={[
            { value: 'small', label: 'Sailboat 6–9 m' },
            { value: 'large', label: 'Sailboat 9–12 m' },
          ]}
        />
        <label className="toggle">
          <input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} />
          <span>Test me (hide the items)</span>
        </label>
      </div>
      <p className="widget-sub">
        {total} items in five groups. {hide && `Revealed ${[...open].filter(k => k.startsWith(size)).length} of ${total}.`}
      </p>
      <div className="equip-groups">
        {groups.map(g => (
          <section key={g.group} className="equip-group">
            <p className="equip-head">
              {g.group} <span>{g.items.length}</span>
            </p>
            <ul>
              {g.items.map(it => {
                const k = `${size}:${it}`
                const shown = !hide || open.has(k)
                return (
                  <li key={it}>
                    <button className={`equip-item${shown ? '' : ' hidden'}`} onClick={() => setOpen(s => new Set(s).add(k))} disabled={!hide}>
                      {shown ? it : 'Tap to reveal'}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="widget-note">*Flares are not required on a river, canal or lake where you can never be more than 1 nautical mile from shore, or on a boat with no sleeping quarters that is in (or preparing for) an official competition. On boats over 6 m, the number of flares can be reduced by up to half (keeping smoke flares to no more than half of the permitted number) if the boat carries a means of two-way radio communication, a 406 MHz EPIRB, or a 406 MHz personal locator beacon worn by the operator (Small Vessel Regulations, s. 213).</p>
      <p className="widget-note">A bailer or manual pump isn’t needed on a boat that can’t hold enough water to capsize, or whose watertight compartments are sealed and not readily accessible. The radar reflector applies to boats under 20 m or built mostly of non-metallic materials.</p>
    </div>
  )
}

/* ---------- Cold water 1-10-1 ---------- */

export function ColdWaterTimeline() {
  const reduce = useReducedMotion()
  const phases = [
    { t: '1 minute', title: 'Cold water shock', body: 'A sudden gasp, then rapid breathing, a racing heart and high blood pressure. It passes in about a minute. Get your breathing under control; a PFD keeps your head up while you do.', w: 12, color: '#d2232a' },
    { t: '10 minutes', title: 'Cold incapacitation', body: 'Fingers, arms and legs stop working. Use these minutes for meaningful movement: get out, or onto something that floats.', w: 30, color: '#b34f0a' },
    { t: '1 hour', title: 'Hypothermia', body: 'Core temperature drops. Even in ice water it can take about an hour before you lose consciousness, so stay still, keep your clothes on, and adopt HELP or huddle.', w: 58, color: '#0f3a5c' },
  ]
  return (
    <div className="widget coldwater">
      <div className="cw-bar">
        {phases.map((p, i) => (
          <motion.div key={p.t} className="cw-seg" style={{ background: p.color, flexGrow: p.w }} initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.35, duration: 0.6 }}>
            <span>{p.t}</span>
          </motion.div>
        ))}
      </div>
      <div className="cw-cards">
        {phases.map(p => (
          <div key={p.t} className="cw-card" style={{ borderTopColor: p.color }}>
            <p className="cw-t">{p.t}</p>
            <p className="cw-title box-title">{p.title}</p>
            <p>{p.body}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- Wind & sea state ---------- */

export function windCategory(kn: number) {
  if (kn < 12) return { name: 'Light winds', range: 'under 12 knots', tone: 'ok' }
  if (kn < 20) return { name: 'Moderate winds', range: '12 to 19 knots', tone: 'ok' }
  if (kn < 34) return { name: 'Strong winds: strong wind warning', range: '20 to 33 knots', tone: 'warn' }
  if (kn < 48) return { name: 'Gale warning', range: '34 to 47 knots', tone: 'bad' }
  if (kn < 64) return { name: 'Storm warning', range: '48 to 63 knots', tone: 'bad' }
  return { name: 'Hurricane force wind warning', range: '64 knots and over', tone: 'bad' }
}

/** The boat's sails in the wind-scale picture: the course table's plan, or a storm jib alone beyond it. */
function BoatSails({ plan }: { plan: SailPlanChoice | null }) {
  const main = plan?.main ?? 'none'
  const head = plan ? plan.headsail : 'storm'
  return (
    <g aria-hidden="true">
      {main === 'full' && <path d="M2 -82 Q26 -40 4 -6 Z" fill="#f7fafb" stroke="#1c2733" strokeWidth="1.5" />}
      {main === 'reefed' && <path d="M2 -62 Q22 -30 4 -6 Z" fill="#f7fafb" stroke="#1c2733" strokeWidth="1.5" />}
      {main !== 'full' && <path d="M3 -8 Q14 -12 26 -7 Q16 -2 3 -3 Z" fill="#dfe8ee" stroke="#1c2733" strokeWidth="1.2" />}
      {head === 'genoa' && <path d="M-3 -78 L-42 -2 L14 -4 Z" fill="#f7fafb" stroke="#1c2733" strokeWidth="1.5" />}
      {head === 'jib' && <path d="M-3 -70 L-36 -3 L-4 -4 Z" fill="#f7fafb" stroke="#1c2733" strokeWidth="1.5" />}
      {head === 'storm' && <path d="M-3 -46 L-26 -6 L-6 -6 Z" fill="#f2c9a8" stroke="#1c2733" strokeWidth="1.5" />}
    </g>
  )
}

export function WindScale() {
  const [kn, setKn] = useState(10)
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    if (reduce) return
    let raf = 0
    const loop = (t: number) => {
      setPhase(t / 1000)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [reduce])
  const cat = windCategory(kn)
  const amp = 2 + Math.min(kn, 60) * 0.55
  const speed = 0.8 + kn / 20
  const wave = (offset: number, yBase: number) => {
    let d = `M0 ${yBase}`
    for (let x = 0; x <= 600; x += 10) {
      const y = yBase + Math.sin(x / (40 + kn) + phase * speed + offset) * amp * (0.6 + 0.4 * Math.sin(x / 130 + offset))
      d += ` L${x} ${y.toFixed(1)}`
    }
    return d + ` L600 200 L0 200 Z`
  }
  const heel = Math.min(kn * 1.6, 38)
  const go = kn < 15
  // the course table's first choice for this wind (Section V slide 24), shared with the headsail explainer
  const sel = sailSelection(kn)
  const plan = sel ? sel.row.plans[0] : null
  return (
    <div className="widget windscale">
      <svg viewBox="0 0 600 200" className="ws-svg" role="img" aria-label={`Sea state at ${kn} knots; the boat carries ${plan ? planWords(plan) : 'a storm jib alone'}`}>
        <rect width="600" height="200" fill={kn >= 34 ? '#5b6b78' : kn >= 20 ? '#8fa7b8' : '#cfe6f3'} />
        <g transform={`translate(300 ${96 + Math.sin(phase * speed) * amp * 0.5}) rotate(${heel + Math.sin(phase * speed * 1.3) * Math.min(kn, 40) * 0.12})`}>
          <path d="M-46 0 L46 0 L36 14 L-38 14 Z" fill="#fff" stroke="#1c2733" strokeWidth="2" />
          <line x1="0" y1="0" x2="0" y2="-86" stroke="#1c2733" strokeWidth="3" />
          <BoatSails plan={plan} />
        </g>
        <path d={wave(0, 112)} fill="#7fb3d5" opacity=".75" />
        <path d={wave(2, 124)} fill="#0f3a5c" opacity=".55" />
        {kn >= 12 &&
          [...Array(Math.min(14, Math.floor(kn / 4)))].map((_, i) => (
            <path key={i} d={`M${(i * 83 + phase * 30 * speed) % 640 - 20} ${130 + (i % 4) * 16} q6 -5 12 0`} stroke="#fff" strokeWidth="2.5" fill="none" opacity=".9" />
          ))}
      </svg>
      <label className="range">
        <span>
          Wind speed <strong>{kn} knots</strong> ({Math.round(kn * 1.852)} km/h)
        </span>
        <input type="range" min={0} max={70} value={kn} onChange={e => setKn(+e.target.value)} aria-label="Wind speed in knots" aria-valuetext={`${kn} knots, ${cat.name}`} />
      </label>
      <div className={`ws-readout ${cat.tone}`}>
        <p className="ws-cat">{cat.name}</p>
        <p>Environment Canada range: {cat.range}.</p>
        <p>{go ? 'Within the Basic Cruising scope (under 15 knots, by day, in familiar waters).' : 'Beyond the Basic Cruising scope of under 15 knots. Stay in, or reef early and head for shelter.'}</p>
        <p className="ws-sails">
          <strong>Suggested sails:</strong> {sel ? `${rowWords(sel.row)} (Section V course table, ${rowRange(sel.row)} true wind).` : 'beyond the course table (it stops at 34 knots). Storm sails, or better, stay in harbour.'}{' '}
          <Link to={{ pathname: '/s/parts', search: '?lesson=sailtypes' }}>Headsails and the wind</Link>
        </p>
      </div>
    </div>
  )
}
