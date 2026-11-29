import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion'
import { DockLines, FENDER_DEF, FENDERS, linesOf, type DockLayout, type DockMove } from '../../visuals/DockLines'
import { ALL_PARTS, MOVE_TEXT, boatTransform, freedMoves, scrapedAt } from '../../visuals/dockMoves'
import { Segmented } from '../ui'
import { SCOPE_EXAMPLE, SCOPE_RULES, ratio, rodeNeeded, scopeRule, scopeSummary, type ScopeRule } from '../../content/terms'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { KNOTS } from '../../content/knots'

/* ---------- Anchoring scope ---------- */

type ScopeFigures = 'course' | 'common'
const RODE_COLOURS = ['#1f8a4c', '#b0157a', '#0f3a5c']

/**
 * Scope from the Part B deck's slide 10 (#233): height = charted depth + tide (or water-level) rise + bow chock height,
 * rode = height × ratio. Ratios come from SCOPE_RULES; "Compare" draws all three rodes as the slide does.
 */
export function ScopeCalculator() {
  const reduce = useReducedMotion()
  const [charted, setCharted] = useState(12)
  const [tide, setTide] = useState(2)
  const [bow, setBow] = useState(3)
  const [kind, setKind] = useState<ScopeRule['id']>('overnight')
  const [figures, setFigures] = useState<ScopeFigures>('course')
  const [compare, setCompare] = useState(false)
  const height = charted + tide + bow
  const shown = compare ? SCOPE_RULES : [scopeRule(kind)]
  const rodes = shown.map(r => ({ rule: r, ratio: r[figures], rode: rodeNeeded(charted, tide, bow, r[figures]) }))
  const isExample = charted === SCOPE_EXAMPLE.charted && tide === SCOPE_EXAMPLE.tide && bow === SCOPE_EXAMPLE.bow
  // drawing: horizontal to scale with the longest rode; the vertical is exaggerated so shallow water stays readable
  const W = 600
  const boatX = 150
  const bowX = boatX + 38
  const longest = Math.max(...rodes.map(r => r.rode))
  const hs = (W - 40 - bowX) / Math.sqrt(Math.max(longest * longest - height * height, 1))
  const vs = (110 + (charted + tide) * 2.5) / (charted + tide)
  const highY = 44
  const datumY = highY + tide * vs
  const bedY = highY + (charted + tide) * vs
  const chockY = highY - Math.min(bow * vs, 20)
  const H = bedY + 34
  const t = { duration: reduce ? 0 : 0.5 }
  const pathFor = (rode: number, ratio: number) => {
    const ax = bowX + Math.sqrt(Math.max(rode * rode - height * height, 1)) * hs
    const sag = Math.min(bedY - chockY - 8, Math.max(0, ratio - 2) * 9)
    return { ax, d: `M${bowX} ${chockY} Q${(bowX + ax) / 2} ${bedY - sag} ${ax - 12} ${bedY - 4} L${ax} ${bedY - 4}` }
  }
  const example = () => {
    setCharted(SCOPE_EXAMPLE.charted)
    setTide(SCOPE_EXAMPLE.tide)
    setBow(SCOPE_EXAMPLE.bow)
    setFigures('course')
    setCompare(true)
  }
  const sum = `${charted} + ${tide} + ${bow} = ${height} ft`
  return (
    <div className="widget scope">
      <div className="scope-modes">
        <Segmented label="Situation" value={kind} onChange={k => { setKind(k); setCompare(false) }} options={SCOPE_RULES.map(r => ({ value: r.id, label: `${r.label} ${ratio(r[figures])}` }))} />
        <Segmented label="Ratios" value={figures} onChange={setFigures} options={[{ value: 'course', label: 'Course figures' }, { value: 'common', label: 'More conservative' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="scope-svg" role="img" aria-label={`Side view, vertical scale exaggerated. Height from the seabed to the bow chock: ${sum}. ${rodes.map(r => `${r.rule.label} ${ratio(r.ratio)}: ${r.rode} feet of rode`).join('; ')}.`}>
        <rect width={W} height={highY} fill="#f7fafb" />
        <rect y={highY} width={W} height={bedY - highY} fill="#7fb3d5" opacity=".5" />
        <rect y={highY} width={W} height={datumY - highY} fill="#9fcbe6" opacity=".55" />
        <line x1="0" x2={W} y1={datumY} y2={datumY} stroke="#0f3a5c" strokeDasharray="5 5" opacity=".7" />
        <text x={W - 8} y={datumY - 4} textAnchor="end" className="scope-note">
          chart datum (low water)
        </text>
        <path d={`M0 ${bedY} Q300 ${bedY - 8} ${W} ${bedY + 4} V${H} H0 Z`} fill="#c9a96b" />
        <g transform={`translate(${boatX} ${highY})`}>
          <path d="M-50 -16 L40 -16 L30 6 L-40 6 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.5" />
          <line x1="-6" y1="-16" x2="-6" y2="-40" stroke="#1c2733" strokeWidth="2" />
        </g>
        {rodes.map((r, i) => {
          const { ax, d } = pathFor(r.rode, r.ratio)
          const c = compare ? RODE_COLOURS[i] : '#b0157a'
          return (
            <g key={r.rule.id}>
              <motion.path d={d} fill="none" stroke={c} strokeWidth="2.5" initial={false} animate={{ d }} transition={t} />
              <motion.g initial={false} animate={{ x: ax, y: bedY - 6 }} transition={t}>
                <path d="M0 0 L14 -6 M0 0 L14 6 M0 0 L-6 0" stroke="#1c2733" strokeWidth="3" strokeLinecap="round" />
              </motion.g>
              {compare && (
                <motion.text initial={false} animate={{ x: ax }} transition={t} y={bedY + 22} textAnchor="middle" className="scope-tag" fill={c}>
                  {ratio(r.ratio)} · {r.rode} ft
                </motion.text>
              )}
            </g>
          )
        })}
        {/* height brace: tide rise above datum, charted depth below it, bow height above the water */}
        <g className="scope-brace">
          <line x1="14" x2="14" y1={chockY} y2={bedY} stroke="#0f3a5c" strokeWidth="1.5" />
          {[chockY, highY, datumY, bedY].map(y => (
            <line key={y} x1="9" x2="19" y1={y} y2={y} stroke="#0f3a5c" strokeWidth="1.5" />
          ))}
          <text x="24" y={(datumY + bedY) / 2 + 4} className="axis-label">
            {charted} ft charted
          </text>
          {tide > 0 && (
            <text x="24" y={(highY + datumY) / 2 + 4} className="scope-note">
              + {tide} ft tide
            </text>
          )}
        </g>
      </svg>
      <div className="scope-controls">
        <label className="range">
          <span>Charted depth: {charted} ft</span>
          <input type="range" min={4} max={40} value={charted} onChange={e => setCharted(+e.target.value)} aria-valuetext={`${charted} feet`} />
        </label>
        <label className="range">
          <span>Tide or water-level rise: {tide} ft</span>
          <input type="range" min={0} max={15} value={tide} onChange={e => setTide(+e.target.value)} aria-valuetext={`${tide} feet`} />
        </label>
        <label className="range">
          <span>Bow (chock) height above water: {bow} ft</span>
          <input type="range" min={1} max={8} value={bow} onChange={e => setBow(+e.target.value)} aria-valuetext={`${bow} feet`} />
        </label>
      </div>
      <div className="scope-actions">
        <button type="button" className="btn-ghost" onClick={example} aria-pressed={isExample && compare && figures === 'course'}>
          Course example (20 + 5 + 5 ft)
        </button>
        <label className="toggle">
          <input type="checkbox" checked={compare} onChange={e => setCompare(e.target.checked)} /> Compare all three
        </label>
      </div>
      <div className="scope-result" aria-live="polite">
        <p>
          Height = {sum}
        </p>
        {rodes.map(r => (
          <p key={r.rule.id}>
            {r.rule.label}: {height} × {r.ratio} = <strong>{r.rode} ft</strong>
          </p>
        ))}
        {figures === 'common' && <p className="scope-aside">These are the more conservative figures many sailors use. The course (and exam) figures are {scopeSummary('course')}.</p>}
      </div>
    </div>
  )
}

/* ---------- Knots ---------- */

export { KNOTS } from '../../content/knots'

/**
 * The 30-second knot timer (afloat item 23). `race` starts a knot's timer from outside (the step-through's
 * "Race the clock"); `onShow` gives each card a "Show me" button that opens that knot in the step-through.
 */
export interface KnotTimerHandle {
  race: (id: string) => void
}

export function KnotTimer({ ref, onShow, drawn }: { ref?: Ref<KnotTimerHandle>; onShow?: (id: string) => void; drawn?: (id: string) => boolean } = {}) {
  const [active, setActive] = useState<string | null>(null)
  const [left, setLeft] = useState(30)
  const [best, setBest] = useState<Record<string, number>>({})
  const startRef = useRef(0)
  const cards = useRef<Record<string, HTMLDivElement | null>>({})
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => {
      const l = Math.max(0, 30 - (Date.now() - startRef.current) / 1000)
      setLeft(l)
      if (l <= 0) setActive(null)
    }, 100)
    return () => window.clearInterval(id)
  }, [active])
  function start(k: string) {
    startRef.current = Date.now()
    setLeft(30)
    setActive(k)
  }
  useImperativeHandle(ref, () => ({
    race: (id: string) => {
      start(id)
      const card = cards.current[id]
      card?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
      // the "Tied it" button appears once the timer is running
      window.setTimeout(() => card?.querySelector<HTMLButtonElement>('.btn')?.focus({ preventScroll: true }), 60)
    },
  }))
  const done = (k: string) => {
    const t = (Date.now() - startRef.current) / 1000
    setBest(b => ({ ...b, [k]: Math.min(b[k] ?? 99, t) }))
    setActive(null)
  }
  return (
    <div className="widget knots">
      <p className="widget-sub">The afloat test asks you to tie each of these within 30 seconds. Grab a piece of rope and race the clock.</p>
      <div className="knot-grid">
        {KNOTS.map(k => {
          const running = active === k.id
          return (
            <div key={k.id} ref={el => void (cards.current[k.id] = el)} className={`knot-card${running ? ' running' : ''}`}>
              <p className="knot-name">{k.name}</p>
              <p>{k.use}</p>
              <div className="knot-actions">
                {running ? (
                  <>
                    <span className="knot-clock" style={{ ['--p' as string]: `${(left / 30) * 100}%` }}>
                      {left.toFixed(1)}s
                    </span>
                    <button className="btn" onClick={() => done(k.id)}>
                      Tied it
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn-ghost" onClick={() => start(k.id)}>
                      Start 30s timer
                    </button>
                    {onShow && (drawn?.(k.id) ?? true) && (
                      <button className="btn-ghost" onClick={() => onShow(k.id)} aria-label={`Show me how to tie the ${k.name.toLowerCase()}`}>
                        Show me
                      </button>
                    )}
                  </>
                )}
              </div>
              {best[k.id] !== undefined && <p className="knot-best">Best: {best[k.id].toFixed(1)}s</p>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const FENDER_ITEM = { id: 'fender', name: 'Fender', note: 'Cushions the hull', def: FENDER_DEF }

export function DockLinesExplorer() {
  const reduce = useReducedMotion()
  const [layout, setLayout] = useState<DockLayout>('alongside')
  const [mode, setMode] = useState<'look' | 'cast'>('look')
  const [sel, setSel] = useState<string>('breastbow')
  const [off, setOff] = useState<ReadonlySet<string>>(new Set())
  const [cycle, setCycle] = useState({ k: '', n: 0 })
  const [t, setT] = useState(0)

  const lines = linesOf(layout)
  const casting = layout === 'alongside' && mode === 'cast'
  const present = new Set(ALL_PARTS.filter(id => !off.has(id)))
  const moves: (DockMove | 'scrape')[] = casting ? [...freedMoves(present), ...(scrapedAt(present).length ? (['scrape'] as const) : [])] : []
  const movesKey = moves.join()
  const now = moves.length ? moves[(cycle.k === movesKey ? cycle.n : 0) % moves.length] : null

  useEffect(() => {
    if (reduce || !movesKey) return
    // out, hold, back; then on to the next movement that is free
    const run = animate(0, [0, 1, 1, 0], { duration: 3.2, times: [0, 0.4, 0.72, 1], ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.2, onUpdate: setT, onRepeat: () => setCycle(c => ({ k: movesKey, n: (c.k === movesKey ? c.n : 0) + 1 })) })
    return () => run.stop()
  }, [movesKey, reduce])

  const pick = (id: string) => {
    if (casting) setOff(o => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n })
    else setSel(id.startsWith('fender') ? 'fender' : id)
  }
  const changeLayout = (l: DockLayout) => {
    setLayout(l)
    setMode('look')
    setOff(new Set())
    setSel(l === 'alongside' ? 'breastbow' : 'primarybow')
  }
  const shown = sel === 'fender' ? FENDER_ITEM : (lines.find(l => l.id === sel) ?? lines[0])
  const pushMove = now && now !== 'scrape' ? now : null
  const scrapes = scrapedAt(present)
  const showScrape = casting && scrapes.length > 0 && (reduce || now === 'scrape')
  const transform = casting && !reduce ? boatTransform(now === 'scrape' ? null : (now as DockMove | null), t, now === 'scrape' ? (12 * t * scrapes.length) / FENDERS.length : 0) : undefined
  const parts = [...lines.map(l => ({ id: l.id, name: l.name })), ...(layout === 'alongside' ? FENDERS.map((f, i) => ({ id: f.id, name: `Fender ${i + 1}` })) : [])]

  return (
    <div className={`widget docking${layout === 'alongside' ? ' docking-wide' : ''}`}>
      <div className="docking-fig">
        <DockLines layout={layout} highlight={casting ? undefined : sel} onPick={pick} removed={casting ? off : undefined} boatTransform={transform} scrapes={showScrape ? scrapes : []} push={pushMove} />
      </div>
      <div>
        <div className="docking-controls">
          <Segmented<DockLayout> label="Picture" value={layout} onChange={changeLayout} options={[{ value: 'alongside', label: 'Alongside' }, { value: 'bowin', label: 'Bow-in at a finger dock' }]} />
          {layout === 'alongside' && <Segmented<'look' | 'cast'> label="What to do" value={mode} onChange={m => { setMode(m); setOff(new Set()) }} options={[{ value: 'look', label: 'Name the lines' }, { value: 'cast', label: 'Cast off a line' }]} />}
        </div>
        <div className="chips">
          {parts.map(l => {
            const gone = off.has(l.id)
            return casting ? (
              <button key={l.id} className={`chip${gone ? ' on' : ''}`} aria-pressed={gone} onClick={() => pick(l.id)}>
                {gone ? 'Put back' : 'Cast off'} {l.name.toLowerCase()}
              </button>
            ) : l.id.startsWith('fender') ? null : (
              <button key={l.id} className={`chip${sel === l.id ? ' on' : ''}`} onClick={() => pick(l.id)}>
                {l.name}
              </button>
            )
          })}
          {!casting && layout === 'alongside' && (
            <button className={`chip${sel === 'fender' ? ' on' : ''}`} onClick={() => pick('fender')}>
              Fenders
            </button>
          )}
          {casting && off.size > 0 && (
            <button className="btn-ghost" onClick={() => setOff(new Set())}>
              Put everything back
            </button>
          )}
        </div>
        {casting ? (
          <div className="dock-detail" aria-live="polite">
            <p className="buoy-name">{moves.length ? 'What happens now' : 'Everything is holding'}</p>
            {moves.length === 0 && <p>Tap a line, or a fender, in the picture to cast it off, and a gust or current will show the movement it was stopping. The breast lines stop the boat swinging off; the springs stop it moving forward and back; the fenders stop the hull knocking the dock.</p>}
            {moves.map(m => (
              <p key={m} className={m === now ? 'dock-now' : undefined}>
                {m === 'scrape' ? `With ${scrapes.length === FENDERS.length ? 'no fenders' : 'a fender missing'}, the hull touches the dock where the cushion was.` : MOVE_TEXT[m]}
              </p>
            ))}
            {reduce && moves.length > 0 && <p className="tag">Motion is off: the arrow shows the push instead.</p>}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={`${layout}${sel}`} className="dock-detail" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="buoy-name">{shown.name}</p>
              <p className="tag">{shown.note}</p>
              <p>{shown.def}</p>
            </motion.div>
          </AnimatePresence>
        )}
        <p className="widget-note">
          {layout === 'alongside' ? 'Names differ between schools: some call the two breast lines bow and stern lines, and a spring is named by which way it leads. Remember each by what it stops. Your course slides spell it “brest”; “breast” is the usual spelling and both are accepted.' : 'The handout says to tie fenders on with a round turn and two half hitches. Hang them where the hull will touch the dock, just clear of the water.'}
        </p>
      </div>
    </div>
  )
}

/* ---------- Mayday ---------- */

export function MaydayBuilder() {
  const [boat, setBoat] = useState('Knotty Buoy')
  const [where, setWhere] = useState('one mile north of Britannia Point')
  const [what, setWhat] = useState('taking on water and sinking')
  const [people, setPeople] = useState(4)
  const b = boat || 'your boat'
  return (
    <div className="widget mayday">
      <div className="mayday-form">
        <label>
          Boat name <input value={boat} onChange={e => setBoat(e.target.value)} />
        </label>
        <label>
          Position <input value={where} onChange={e => setWhere(e.target.value)} />
        </label>
        <label>
          What’s wrong <input value={what} onChange={e => setWhat(e.target.value)} />
        </label>
        <label>
          People aboard <input type="number" min={1} max={20} value={people} onChange={e => setPeople(+e.target.value)} />
        </label>
      </div>
      <div className="mayday-script" aria-live="polite">
        <p className="radio-head">VHF channel 16. Press and hold the button, speak slowly.</p>
        <p>
          <strong>MAYDAY, MAYDAY, MAYDAY.</strong>
        </p>
        <p>
          This is {b}, {b}, {b} (and your call sign or MMSI, if you have one).
        </p>
        <p>
          <strong>MAYDAY</strong> {b}.
        </p>
        <p>My position is {where}.</p>
        <p>We are {what}.</p>
        <p>We require immediate assistance.</p>
        <p>
          {people} {people === 1 ? 'person' : 'people'} on board.
        </p>
        <p>(Description of the boat, e.g. 8 m white sailboat, and any other useful information.)</p>
        <p>
          <strong>Over.</strong>
        </p>
      </div>
    </div>
  )
}

/* ---------- Engine ---------- */

const ENGINE = [
  { title: 'Pre-start', steps: ['Fuel tank at least ⅓ full', 'Open the vent on the fuel tank cap', 'Connect the fuel line to the engine (listen for the click)', 'Squeeze the primer bulb 2–3 times until firm', 'Attach the red kill cord to the kill switch'] },
  { title: 'First start', steps: ['Throttle to the start position', 'Pull the choke all the way out', 'Make sure the engine is in neutral', 'Slowly pull the cord out about an arm’s length and check it for fraying', 'Let it recoil slowly', 'Start with a short, quick pull, no more than an arm’s length', 'Throttle back to minimum'] },
  { title: 'Once running', steps: ['Push the choke in', 'Throttle to minimum', 'Still tied to the dock, try forward and reverse to check they work'] },
  { title: 'Restarting', steps: ['Throttle at restart', 'Kill switch attached', 'Tank vent open', 'Bulb firm', 'Pull to start', 'Throttle to minimum'] },
  { title: 'Flooded engine', steps: ['Check the tank vent is open', 'Disconnect the fuel line from the engine', 'Close the choke', 'Throttle to maximum', 'Pull the cord a few times to clear the fuel', 'If it starts, throttle down right away', 'Reconnect the fuel line'] },
]

export function EngineChecklist() {
  const [tab, setTab] = useState(0)
  const [done, setDone] = useState<Set<string>>(new Set())
  const sec = ENGINE[tab]
  const count = sec.steps.filter((_, i) => done.has(`${tab}-${i}`)).length
  return (
    <div className="widget engine">
      <div className="tabs" role="tablist">
        {ENGINE.map((e, i) => (
          <button key={e.title} role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
            {e.title}
          </button>
        ))}
      </div>
      <div className="engine-progress">
        <motion.div className="engine-bar" animate={{ width: `${(count / sec.steps.length) * 100}%` }} />
      </div>
      <ol className="check-list">
        {sec.steps.map((s, i) => {
          const k = `${tab}-${i}`
          const on = done.has(k)
          return (
            <li key={k}>
              <button className={`check${on ? ' on' : ''}`} onClick={() => setDone(d => {
                const n = new Set(d)
                if (on) n.delete(k)
                else n.add(k)
                return n
              })} aria-pressed={on}>
                <span className="box" aria-hidden>
                  {on ? '✓' : i + 1}
                </span>
                {s}
              </button>
            </li>
          )
        })}
      </ol>
      {count === sec.steps.length && <p className="widget-note ok-text">Checklist complete.</p>}
    </div>
  )
}

/* ---------- Crew overboard: triangle method ---------- */

const COB_STEPS = [
  { cmd: '“Crew overboard!”', note: 'Shout the alarm, throw buoyant objects and a marker, and point. One person does nothing but watch the victim.', pts: [[178, 192]], h: 90 },
  { cmd: '“Are you OK?”', note: 'Check on the person in the water while keeping them in sight.', pts: [[184, 192]], h: 90 },
  { cmd: '“Adjust sheets for a beam reach”', note: 'Sail away on a beam reach for a few boat lengths, enough room to manoeuvre.', pts: [[184, 192], [290, 190]], h: 90 },
  { cmd: '“Ready about… Helm’s a-lee”', note: 'Tack around onto the other tack.', pts: [[290, 190], [312, 170], [300, 150]], h: 270 },
  { cmd: '“Bearing away, ease sheets for a broad reach”', note: 'Run back on a broad reach until you are downwind of the victim.', pts: [[300, 150], [211, 240]], h: 225 },
  { cmd: '“Adjusting course to a close reach”', note: 'Turn up onto a close reach towards the person. Ease the sheets to luff the sails, slow down and stop with them alongside.', pts: [[211, 240], [160, 211]], h: 300 },
]

export function COBTriangle() {
  const [step, setStep] = useState(0)
  const reduce = useReducedMotion()
  const s = COB_STEPS[step]
  const path = COB_STEPS.slice(0, step + 1).flatMap(c => c.pts)
  const d = path.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')
  const last = path[path.length - 1]
  return (
    <div className="widget cob">
      <svg viewBox="0 0 420 300" className="cob-svg" role="img" aria-label="Triangle method of crew overboard recovery">
        <rect width="420" height="300" rx="12" fill="#cfe6f3" />
        <WindArrow x={30} y={20} len={50} />
        <motion.path d={d} fill="none" stroke="#b0157a" strokeWidth="2.5" strokeDasharray="6 6" initial={false} animate={{ d }} transition={{ duration: reduce ? 0 : 0.6 }} />
        <g transform="translate(150 205)">
          <circle r="12" fill="#e8731a" opacity=".3" className="pulse" />
          <circle r="5" fill="#e8731a" stroke="#fff" strokeWidth="2" />
          <text x="10" y="22" className="axis-label">
            COB
          </text>
        </g>
        <motion.g initial={false} animate={{ x: last[0], y: last[1] }} transition={{ duration: reduce ? 0 : 0.6 }}>
          <TopBoat heading={s.h} scale={1.1} />
        </motion.g>
      </svg>
      <div className="cob-steps">
        <AnimatePresence mode="wait">
          <motion.div key={step} className="cob-bubble" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="cob-n">
              Step {step + 1} of {COB_STEPS.length}
            </p>
            <p className="cob-cmd">{s.cmd}</p>
            <p>{s.note}</p>
          </motion.div>
        </AnimatePresence>
        <div className="cob-nav">
          <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(x => x - 1)}>
            Back
          </button>
          <button className="btn" onClick={() => setStep(x => (x + 1) % COB_STEPS.length)}>
            {step === COB_STEPS.length - 1 ? 'Start over' : 'Next step'}
          </button>
        </div>
      </div>
    </div>
  )
}
