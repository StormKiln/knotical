import { useRef, useState, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { useTween } from '../../lib/useTween'
import { ANSWERS, BOW, HALF_BEAM, bowTurns, classify, isInWater, matches, positionName, sideSeen, spotFor, type Position, type Side, type Where } from '../../visuals/positions'
import { ArcDiagram, NightView } from '../../visuals/NavLights'
import { TopBoat } from '../../visuals/TopBoat'
import { norm } from '../../visuals/sailing'
import { useFocusRescue } from '../../lib/useFocusRescue'

const INK = '#1c2733'
const HULL = `M0 ${-BOW} C${HALF_BEAM * 0.8} -60 ${HALF_BEAM + 2} 10 ${HALF_BEAM * 0.82} ${BOW - 6} Q0 ${BOW + 2} ${-HALF_BEAM * 0.82} ${BOW - 6} C${-HALF_BEAM - 2} 10 ${-HALF_BEAM * 0.8} -60 0 ${-BOW} Z`

const jitter = () => Math.random() * 2 - 1
const pickOf = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]

const WHY: Record<Where, string> = {
  ahead: 'Ahead is in the water, in front of the boat. (On board towards the bow is forward.)',
  astern: 'Astern is in the water, behind the boat. (On board towards the stern is aft.)',
  abeam: 'Abeam is in the water, out to the side at right angles to the boat.',
  forward: 'Forward is on board, towards the bow. (In the water in front of the boat is ahead.)',
  amidships: 'Amidships is on board, roughly the middle of the boat, about where the mast and shrouds are.',
  aft: 'Aft is on board, towards the stern. (In the water behind the boat is astern.)',
}

const IN_WATER_THINGS = ['the buoy', 'the swimmer', 'the other boat'] as const
const ON_BOARD_THINGS = ['the crew member', 'the cooler', 'the winch handle'] as const

type Thing = (typeof IN_WATER_THINGS)[number] | (typeof ON_BOARD_THINGS)[number]

/** Small top-view pictures of the things that turn up in the drill. */
function ThingIcon({ thing, x, y }: { thing: Thing; x: number; y: number }) {
  if (thing === 'the other boat') return <TopBoat x={x} y={y} heading={90} scale={0.7} showSails={false} hull="#f6d9a8" />
  return (
    <g transform={`translate(${x} ${y})`}>
      {thing === 'the buoy' && (
        <>
          <circle r="11" fill="#e8742a" stroke={INK} strokeWidth="1.4" />
          <circle r="4" fill="#fff" />
        </>
      )}
      {thing === 'the swimmer' && (
        <>
          <path d="M-14 4 Q0 -4 14 4" fill="none" stroke="#e8742a" strokeWidth="4" strokeLinecap="round" />
          <circle r="6.5" cy="-3" fill="#f2c9a0" stroke={INK} strokeWidth="1.2" />
        </>
      )}
      {thing === 'the crew member' && (
        <>
          <circle r="9" fill="#e8742a" stroke={INK} strokeWidth="1.2" />
          <circle r="4.5" fill="#f2c9a0" stroke={INK} strokeWidth="1" />
        </>
      )}
      {thing === 'the cooler' && <rect x="-9" y="-7" width="18" height="14" rx="3" fill="#2f86c9" stroke={INK} strokeWidth="1.2" />}
      {thing === 'the winch handle' && <path d="M-10 0 h20 M6 -5 v10" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />}
    </g>
  )
}

/** The boat seen from above, bow up, for the drills. Faint guides show the named zones once an answer is in. */
function DrillBoat({ guides }: { guides: boolean }) {
  const ray = (deg: number) => {
    const r = (deg * Math.PI) / 180
    return `M0 0 L${Math.sin(r) * 240} ${-Math.cos(r) * 240}`
  }
  return (
    <g>
      {guides && (
        <g className="pos-guides" aria-hidden="true">
          {[25, -25, 155, 205, 65, 115, 245, 295].map(d => (
            <path key={d} d={ray(d)} />
          ))}
          <line x1={-HALF_BEAM} x2={HALF_BEAM} y1={-26} y2={-26} />
          <line x1={-HALF_BEAM} x2={HALF_BEAM} y1={26} y2={26} />
        </g>
      )}
      <path d={HULL} fill="#ffffff" stroke={INK} strokeWidth="2" />
      <path d="M-20 44 L20 44 L22 82 L-22 82 Z" fill="#dfe8ee" stroke={INK} strokeWidth="1" />
      <path d="M-18 -40 L18 -40 L20 36 L-20 36 Z" fill="#f2f6f8" stroke={INK} strokeWidth="1.2" />
      <line x1="0" y1="-10" x2={-HALF_BEAM + 2} y2="-6" stroke={INK} strokeWidth="1" />
      <line x1="0" y1="-10" x2={HALF_BEAM - 2} y2="-6" stroke={INK} strokeWidth="1" />
      <circle cy="-10" r="4" fill="#8b98a5" stroke={INK} />
      <text y={-BOW - 8} textAnchor="middle" className="pos-bow">
        Bow
      </text>
    </g>
  )
}

interface Task {
  answer: Position
  thing: Thing
  at: { x: number; y: number }
}

function newTask(prev?: Task): Task {
  for (;;) {
    const where = pickOf<Where>(['ahead', 'astern', 'abeam', 'abeam', 'forward', 'amidships', 'aft'])
    const side: Side | undefined = where === 'abeam' ? pickOf<Side>(['port', 'starboard']) : undefined
    const answer: Position = side ? { where, side } : { where }
    const thing = isInWater(where) ? pickOf(IN_WATER_THINGS) : pickOf(ON_BOARD_THINGS)
    const at = spotFor(answer, jitter)
    // the spot must really be where we say, and not a repeat of the last question
    if (!matches(classify(at.x, at.y), answer)) continue
    if (prev && positionName(prev.answer) === positionName(answer)) continue
    return { answer, thing, at }
  }
}

/** On-board places to put something, with a side, for the "place it" round. */
const PLACE_ASKS: Position[] = [
  { where: 'forward', side: 'port' },
  { where: 'forward', side: 'starboard' },
  { where: 'amidships', side: 'port' },
  { where: 'amidships', side: 'starboard' },
  { where: 'aft', side: 'port' },
  { where: 'aft', side: 'starboard' },
  { where: 'ahead' },
  { where: 'astern' },
  { where: 'abeam', side: 'port' },
  { where: 'abeam', side: 'starboard' },
]

/** Spots a keyboard user can choose from in the "place it" round (a pointer can tap anywhere). */
const KEY_SPOTS: { x: number; y: number }[] = [
  { x: 0, y: -160 },
  { x: -14, y: -60 },
  { x: 14, y: -60 },
  { x: -16, y: 2 },
  { x: 16, y: 2 },
  { x: -14, y: 62 },
  { x: 14, y: 62 },
  { x: 0, y: 164 },
  { x: -126, y: 0 },
  { x: 126, y: 0 },
]

const placePrompt = (p: Position) =>
  p.where === 'abeam'
    ? `A swimmer is abeam to ${p.side}. Tap where they are.`
    : isInWater(p.where)
      ? `A buoy is dead ${p.where}. Tap where it is.`
      : `Put the cooler ${p.where} on the ${p.side} side.`

/** "Where is it?": name the position of something on or around the boat, or put something in a named place. */
export function PositionsDrill() {
  const reduce = useReducedMotion() ?? false
  const svg = useRef<SVGSVGElement>(null)
  const [mode, setMode] = useState<'name' | 'place'>('name')
  const [task, setTask] = useState<Task>(() => newTask())
  const [ask, setAsk] = useState<Position>(() => pickOf(PLACE_ASKS))
  const [picked, setPicked] = useState<{ pos: Position | null; label: string; at?: { x: number; y: number } } | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root, '.pos-opts .opt, .pos-spots .chip')

  const answer = mode === 'name' ? task.answer : ask
  const right = !!picked && matches(picked.pos, answer)
  const record = (pos: Position | null, label: string, at?: { x: number; y: number }) => {
    if (picked) return
    setPicked({ pos, label, at })
    setScore(s => ({ right: s.right + (matches(pos, answer) ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => {
    setPicked(null)
    if (mode === 'name') setTask(t => newTask(t))
    else setAsk(a => pickOf(PLACE_ASKS.filter(p => positionName(p) + p.side !== positionName(a) + a.side)))
  }
  const switchMode = (m: 'name' | 'place') => {
    setMode(m)
    setPicked(null)
  }
  const place = (e: PointerEvent<SVGSVGElement>) => {
    if (mode !== 'place' || picked) return
    const el = svg.current
    const m = el?.getScreenCTM?.()
    if (!el || !m) return
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    const pos = classify(u.x, u.y)
    record(pos, pos ? positionName(pos) : 'between two names', { x: u.x, y: u.y })
  }
  const shown = mode === 'name' ? task.at : picked?.at
  const correctSpot = spotFor(answer)
  const verdict = picked && (right ? 'Right.' : picked.pos ? `Not quite: that spot is ${describe(picked.pos)}.` : 'That spot is between two names (off the bow or the quarter). Try a clearer spot.')

  return (
    <div ref={root} className="widget positions-drill">
      <div className="row-head">
        <Segmented
          label="Drill"
          value={mode}
          options={[
            { value: 'name', label: 'Name it' },
            { value: 'place', label: 'Place it' },
          ]}
          onChange={switchMode}
        />
        <span className="score-pill" aria-label={`Score ${score.right} of ${score.total}`}>
          {score.right}/{score.total}
        </span>
      </div>
      <p className="widget-sub" aria-live="polite">
        {mode === 'name' ? `Where is ${task.thing}?` : placePrompt(ask)}
      </p>
      <svg ref={svg} viewBox="-200 -215 400 430" className={`pos-svg${mode === 'place' && !picked ? ' placing' : ''}`} role="img" aria-label={mode === 'name' ? `Boat seen from above, bow up, with ${task.thing} marked.` : 'Boat seen from above, bow up. Tap a spot, or choose a numbered spot below the picture.'} onPointerUp={place}>
        <rect x="-200" y="-215" width="400" height="430" rx="14" className="pos-water" />
        <DrillBoat guides={!!picked} />
        <AnimatePresence>
          {shown && (
            <motion.g key={`${mode}-${shown.x}-${shown.y}`} initial={reduce ? false : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              {mode === 'name' ? <ThingIcon thing={task.thing} x={shown.x} y={shown.y} /> : <circle cx={shown.x} cy={shown.y} r="9" className={right ? 'pos-mark ok' : 'pos-mark no'} />}
            </motion.g>
          )}
        </AnimatePresence>
        {mode === 'place' && picked && !right && <circle cx={correctSpot.x} cy={correctSpot.y} r="14" className="pos-answer" />}
      </svg>
      {mode === 'name' ? (
        <div className="row-opts pos-opts">
          {ANSWERS.map(a => {
            const name = positionName(a)
            const isAns = matches(a, task.answer)
            return (
              <button key={name} className={`opt${picked ? (isAns ? ' correct' : picked.label === name ? ' wrong' : '') : ''}`} onClick={() => record(a, name)}>
                {name}
              </button>
            )
          })}
        </div>
      ) : (
        !picked && (
          <div className="chips pos-spots" role="group" aria-label="Or choose a spot">
            {KEY_SPOTS.map((s, i) => (
              <button key={i} className="chip" onClick={() => record(classify(s.x, s.y), `spot ${i + 1}`, s)} aria-label={`Spot ${i + 1}: ${spotWords(s)}`}>
                {i + 1}
              </button>
            ))}
          </div>
        )
      )}
      <AnimatePresence>
        {picked && (
          <motion.div className={`feedback ${right ? 'ok' : 'no'}`} initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }}>
            <p>
              {verdict} {WHY[answer.where]}
            </p>
            <button className="btn" onClick={next}>
              Next
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const describe = (p: Position) => (p.where === 'abeam' ? `abeam to ${p.side}` : isInWater(p.where) ? p.where : `${p.where}${p.side ? ` on the ${p.side} side` : ''}`)

/** A spot described without naming the answer: where it sits in the picture. */
function spotWords(s: { x: number; y: number }) {
  const v = s.y < -100 ? 'above the bow' : s.y > 100 ? 'below the stern' : s.y < -30 ? 'near the bow' : s.y > 30 ? 'near the stern' : 'level with the mast'
  const h = Math.abs(s.x) > 60 ? (s.x < 0 ? ', far left in the water' : ', far right in the water') : s.x < -4 ? ', left of the centreline' : s.x > 4 ? ', right of the centreline' : ''
  return v + h
}

/* ---------- Port or starboard, by day and by night ---------- */

function newAspect(prev?: number) {
  for (;;) {
    const a = Math.round(25 + Math.random() * 130) * (Math.random() < 0.5 ? 1 : -1)
    const n = norm(a)
    if (prev === undefined || sideSeen(prev) !== sideSeen(n) || Math.abs(prev - n) > 30) return n
  }
}

/**
 * Which side of the other boat is facing you? By day you see its shape; at night only its sidelights: red on the
 * port side, green on starboard. Reuses the night-lights view and arcs from the lights lesson.
 */
export function PortStarboardDrill() {
  const [time, setTime] = useState<'day' | 'night'>('day')
  const [aspect, setAspect] = useState(() => newAspect())
  const [picked, setPicked] = useState<Side | null>(null)
  const answer = sideSeen(aspect)!
  const right = picked === answer
  const next = () => {
    setPicked(null)
    setAspect(a => newAspect(a))
  }
  const heading = norm(180 - aspect)
  return (
    <div className="widget ps-drill">
      <div className="row-head">
        <Segmented
          label="Time of day"
          value={time}
          options={[
            { value: 'day', label: 'Day' },
            { value: 'night', label: 'Night' },
          ]}
          onChange={t => {
            setTime(t)
            next()
          }}
        />
      </div>
      <p className="widget-sub">{time === 'day' ? 'You’re at the magenta dot. Which side of the other boat is facing you?' : 'At night you see this boat’s lights. Which side of it are you looking at?'}</p>
      <div className="ps-stage">
        {time === 'day' ? (
          <svg viewBox="-120 -120 240 240" className="ps-day" role="img" aria-label={`A sailboat seen from above, pointing ${Math.round(heading)} degrees clockwise from up; you are below it.`}>
            <rect x="-120" y="-120" width="240" height="240" rx="14" className="pos-water" />
            <TopBoat heading={heading} scale={2.2} showSails={false} />
            <circle cy="104" r="7" fill="#b0157a" stroke="#fff" strokeWidth="2" />
          </svg>
        ) : (
          <NightView vessel="sail" aspect={aspect} />
        )}
        {picked && time === 'night' && (
          <div className="ps-arcs">
            <ArcDiagram vessel="sail" observer={aspect} />
          </div>
        )}
      </div>
      <div className="row-opts">
        {(['port', 'starboard'] as const).map(s => (
          <button key={s} className={`opt${picked ? (s === answer ? ' correct' : s === picked ? ' wrong' : '') : ''}`} onClick={() => !picked && setPicked(s)}>
            {s === 'port' ? 'Its port side' : 'Its starboard side'}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {picked && (
          <motion.div className={`feedback ${right ? 'ok' : 'no'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }}>
            <p>
              {right ? 'Right: ' : 'Not quite: '}
              {time === 'night'
                ? `you see its ${answer === 'port' ? 'red' : 'green'} sidelight, so you’re looking at its ${answer} side. Port is red, starboard is green.`
                : `its bow points to your ${answer === 'port' ? 'left' : 'right'}, so the side facing you is its ${answer} side (${answer === 'port' ? 'left' : 'right'} as its crew face the bow).`}
            </p>
            <button className="btn" onClick={next}>
              Next boat
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Tiller and wheel ---------- */

const MAX_ANGLE = 32

/**
 * Push the tiller (or turn the wheel) and watch the rudder and bow. The tiller and blade are one rigid lever round
 * the rudder stock, so the blade swings the opposite way and the bow turns away from the tiller. A wheel is geared
 * the other way round: the bow follows the wheel.
 */
export function TillerDemo() {
  const reduce = useReducedMotion() ?? false
  const svg = useRef<SVGSVGElement>(null)
  const [control, setControl] = useState<'tiller' | 'wheel'>('tiller')
  const [pos, setPos] = useState(0)
  const [dragging, setDragging] = useState(false)
  const turn = bowTurns(control, pos)
  // rudder blade angle (positive = blade swung to starboard)
  const blade = (control === 'tiller' ? -pos : pos) * MAX_ANGLE
  const yaw = turn ? (turn === 'starboard' ? 1 : -1) * Math.abs(pos) * 22 : 0
  const [shownYaw] = useTween([yaw], { reduce, instant: dragging })
  const setFromPointer = (e: PointerEvent) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    if (!el || !m) return
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    setPos(Math.max(-1, Math.min(1, Math.round((u.x / 70) * 20) / 20)))
  }
  const sideWord = (v: number) => (v < 0 ? 'port' : 'starboard')
  const status =
    pos === 0
      ? `${control === 'tiller' ? 'Tiller' : 'Wheel'} centred: the rudder is straight and the boat goes straight.`
      : control === 'tiller'
        ? `Tiller pushed to ${sideWord(pos)}: the blade swings to ${sideWord(-pos)} and the bow turns to ${turn}, away from the tiller.`
        : `Wheel turned to ${sideWord(pos)}: the blade swings to ${sideWord(pos)} and the bow turns to ${turn}, the way you turned the wheel.`
  return (
    <div className="widget tiller-demo">
      <Segmented
        label="Steering"
        value={control}
        options={[
          { value: 'tiller', label: 'Tiller' },
          { value: 'wheel', label: 'Wheel' },
        ]}
        onChange={c => {
          setControl(c)
          setPos(0)
        }}
      />
      <svg
        ref={svg}
        viewBox="-110 -165 220 325"
        className="tiller-svg"
        role="img"
        aria-label={`Boat seen from above, bow up. ${status}`}
        onPointerDown={e => {
          setDragging(true)
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          setFromPointer(e)
        }}
        onPointerMove={e => dragging && setFromPointer(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <rect x="-110" y="-165" width="220" height="325" rx="14" className="pos-water" />
        <g transform={`rotate(${shownYaw} 0 30)`}>
          <g transform="translate(0 30) scale(0.9)">
            <path d={HULL} fill="#ffffff" stroke={INK} strokeWidth="2" />
            <path d="M-22 40 L22 40 L24 84 L-24 84 Z" fill="#dfe8ee" stroke={INK} strokeWidth="1" />
            <circle cy="-10" r="4" fill="#8b98a5" stroke={INK} />
            {/* rudder blade (under the stern) and tiller: one rigid lever round the stock at the transom */}
            <g transform={`translate(0 ${BOW - 4})`}>
              <g transform={`rotate(${control === 'tiller' ? pos * MAX_ANGLE : -blade})`}>
                <path d="M-4 2 L4 2 L3 40 Q0 44 -3 40 Z" fill="#33475b" stroke={INK} strokeWidth="1.2" />
                {control === 'tiller' && <line x1="0" y1="0" x2="0" y2="-74" stroke="#9b6b3c" strokeWidth="6" strokeLinecap="round" />}
              </g>
              <circle r="4" fill="#8b98a5" stroke={INK} />
            </g>
            {control === 'wheel' && (
              <g transform={`translate(0 52) rotate(${pos * 120})`}>
                <circle r="17" fill="none" stroke={INK} strokeWidth="3.4" />
                {[0, 60, 120, 180, 240, 300].map(a => (
                  <line key={a} x1="0" y1="0" x2={Math.sin((a * Math.PI) / 180) * 17} y2={-Math.cos((a * Math.PI) / 180) * 17} stroke={INK} strokeWidth="1.6" />
                ))}
                <circle cy="-17" r="3" fill="#b0157a" />
              </g>
            )}
          </g>
          {turn && (
            <path d={turn === 'starboard' ? 'M0 -62 Q0 -102 34 -120' : 'M0 -62 Q0 -102 -34 -120'} className="tiller-arrow" markerEnd="url(#tiller-head)" />
          )}
        </g>
        <defs>
          <marker id="tiller-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#b0157a" />
          </marker>
        </defs>
      </svg>
      <label className="range">
        <span>{control === 'tiller' ? 'Tiller' : 'Wheel'}: drag in the picture, or use the slider</span>
        <input type="range" min={-20} max={20} value={Math.round(pos * 20)} onChange={e => setPos(+e.target.value / 20)} aria-valuetext={pos === 0 ? 'centred' : `${Math.round(Math.abs(pos) * 100)}% to ${sideWord(pos)}`} />
        <span className="up-scale" aria-hidden>
          <span>← port</span>
          <span>starboard →</span>
        </span>
      </label>
      <p className="tt-advice" aria-live="polite">
        {status}
      </p>
    </div>
  )
}
