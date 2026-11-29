import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArcDiagram, ArcView, NightView } from '../../visuals/NavLights'
import { LIGHT_CASES, type LightCase } from '../../visuals/lightCases'
import { checkLights, gradeId, HEADINGS, SITUATIONS, SWITCHES, WHATS, type HeadingAnswer, type LightSituation, type LightSwitch, type LightWhat } from '../../visuals/lightRules'
import { pick as pickOne } from '../../lib/random'
import type { LightVessel } from '../../visuals/spec'
import { RowView } from '../../visuals/RowView'
import { DECK4B_CASES, rowCase, type RowCase } from '../../visuals/rightOfWay'
import { avoidingAction } from '../../visuals/avoid'
import { Segmented } from '../ui'

const VESSELS: { value: LightVessel; label: string }[] = [
  { value: 'sail', label: 'Under sail' },
  { value: 'tricolour', label: 'Sail, tricolour' },
  { value: 'redgreen', label: 'Sail, red over green' },
  { value: 'power', label: 'Under power' },
  { value: 'anchor', label: 'At anchor' },
  { value: 'small', label: 'Under oars / small sail' },
]

const VESSEL_NOTE: Record<LightVessel, string> = {
  sail: 'Red and green sidelights plus a white sternlight, on the hull. No masthead light while sailing.',
  tricolour: 'A sailing vessel under 20 m may put the same three arcs in one tricolour lantern at the top of the mast, high above the waves. It replaces the hull sidelights and sternlight (never both), never goes with a masthead light, and is for sailing only. At night: coloured light at the top of the mast with nothing below it.',
  redgreen: 'Optional for a sailing vessel: two all-round lights at the masthead, red over green, as well as the hull sidelights and sternlight (Rule 25(c)). Never with the tricolour, and sailing only. At night: two lights stacked high above a low sidelight.',
  power: 'A sailboat with its engine running is a power-driven vessel: add the white masthead (steaming) light, shining forward over 225°. A power-driven vessel under 12 m may instead show sidelights plus one all-round white light.',
  anchor: 'One white all-round light (360°), where it can best be seen.',
  small: 'A canoe, kayak, rowboat or rowing shell, or a sailboat under 7 m, shows the sailing lights if practicable. If not, it must have a flashlight or lantern showing a white light, ready to show in time to prevent a collision. The Section III Part B slides word this as a white light that shines all round (360°).',
}

/** what the engine switch changes, per sailing configuration */
const ENGINE_NOTE: Partial<Record<LightVessel, string>> = {
  sail: 'Engine in gear: now a power-driven vessel, however much sail is up. The hull lights stay on and the white masthead light comes on.',
  tricolour: 'Engine in gear: now a power-driven vessel. The tricolour goes off; the hull sidelights and sternlight and the white masthead light come on.',
  redgreen: 'Engine in gear: now a power-driven vessel. The red over green goes off (it says “I am sailing”); the masthead light comes on. One course slide says red over green may stay on under power; the Collision Regulations allow it only under sail.',
}

/** Plain-English name for a bearing around the vessel, 0 = dead ahead, clockwise. */
function aspectName(a: number) {
  const names = ['Ahead', 'Starboard bow', 'Starboard beam', 'Starboard quarter', 'Astern', 'Port quarter', 'Port beam', 'Port bow']
  return names[Math.round(a / 45) % 8]
}

export function LightsExplorer() {
  const [vessel, setVesselRaw] = useState<LightVessel>('power')
  const [aspect, setAspect] = useState(30)
  const [engine, setEngine] = useState(false)
  const canMotor = vessel in ENGINE_NOTE
  const shown: LightVessel = canMotor && engine ? 'power' : vessel
  const setVessel = (v: LightVessel) => {
    setVesselRaw(v)
    setEngine(false)
  }
  return (
    <div className="widget lights">
      <Segmented label="What is the vessel doing" value={vessel} options={VESSELS} onChange={setVessel} />
      {canMotor && (
        <button type="button" role="switch" aria-checked={engine} className={`engine-switch${engine ? ' on' : ''}`} onClick={() => setEngine(e => !e)}>
          <span className="engine-track" aria-hidden="true">
            <span className="engine-knob" />
          </span>
          Start the engine and put it in gear
        </button>
      )}
      <div className="lights-grid">
        <div>
          <p className="widget-sub">From above: where each light can be seen</p>
          <ArcDiagram vessel={shown} observer={aspect} />
        </div>
        <div>
          <p className="widget-sub">What you see from the magenta dot</p>
          <NightView vessel={shown} aspect={aspect} silhouette />
          <label className="range">
            <span>Move around the vessel</span>
            <input type="range" min={0} max={359} value={aspect} onChange={e => setAspect(+e.target.value)} aria-label="Observer position around the vessel" aria-valuetext={`${aspectName(aspect)}, ${aspect} degrees`} />
          </label>
          <div className="chips">
            {[
              ['Ahead', 0],
              ['Starboard bow', 45],
              ['Starboard beam', 90],
              ['Astern', 180],
              ['Port beam', 270],
            ].map(([l, a]) => (
              <button key={l} className={`chip${aspect === a ? ' on' : ''}`} onClick={() => setAspect(a as number)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="widget-note" aria-live="polite">
        {canMotor && engine ? ENGINE_NOTE[vessel] : VESSEL_NOTE[vessel]}
      </p>
    </div>
  )
}

/* ---------- Night drills (#170) ---------- */

const nightScene = (prev?: LightCase) => {
  let c = pickOne(LIGHT_CASES)
  for (let i = 0; i < 5 && prev && c === prev; i++) c = pickOne(LIGHT_CASES)
  return { c, aspect: c.aspect() }
}

/** “What’s that at night?”: name the vessel and which way it’s heading from its lights alone. */
export function NightIdDrill() {
  const [scene, setScene] = useState(() => nightScene())
  const [what, setWhat] = useState<LightWhat | null>(null)
  const [heading, setHeading] = useState<HeadingAnswer | null>(null)
  const [shown, setShown] = useState(false)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const { c, aspect } = scene
  const g = gradeId(c, what ?? 'sail', heading ?? 'towards')
  const check = () => {
    if (!what || !heading || shown) return
    setShown(true)
    setScore(s => ({ right: s.right + (g.what && g.heading ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => {
    setScene(nightScene(c))
    setWhat(null)
    setHeading(null)
    setShown(false)
  }
  const mark = (ok: boolean, on: boolean) => (!shown ? '' : ok ? ' correct' : on ? ' wrong' : ' dim')
  return (
    <div className="widget night-drill">
      <div className="row-head">
        <p className="widget-sub">What’s that at night? Name the vessel and which way it’s going.</p>
        <span className="score-pill" aria-label={`Score ${score.right} of ${score.total}`}>
          {score.right}/{score.total}
        </span>
      </div>
      <NightView vessel={c.vessel} aspect={aspect} silhouette={shown} label={shown ? `Answer: ${c.ans}. ${c.why}` : 'Lights seen at night. The vessel itself is hidden.'} />
      <fieldset className="drill-group">
        <legend>What is it?</legend>
        <div className="drill-opts">
          {WHATS.map(w => (
            <button key={w.id} type="button" aria-pressed={what === w.id} disabled={shown} className={`opt${what === w.id ? ' chosen' : ''}${mark(gradeId(c, w.id, 'towards').what, what === w.id)}`} onClick={() => setWhat(w.id)}>
              {w.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="drill-group">
        <legend>Which way is it heading?</legend>
        <div className="drill-opts">
          {HEADINGS.map(h => (
            <button key={h.id} type="button" aria-pressed={heading === h.id} disabled={shown} className={`opt${heading === h.id ? ' chosen' : ''}${mark(gradeId(c, 'sail', h.id).heading, heading === h.id)}`} onClick={() => setHeading(h.id)}>
              {h.label}
            </button>
          ))}
        </div>
      </fieldset>
      {!shown && (
        <button type="button" className="btn" disabled={!what || !heading} onClick={check}>
          Check
        </button>
      )}
      <AnimatePresence>
        {shown && (
          <motion.div className={`feedback ${g.what && g.heading ? 'ok' : 'no'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }} aria-live="polite">
            <div className="drill-reveal">
              <ArcDiagram vessel={c.vessel} observer={aspect} />
              <div>
                <p>
                  <strong>{g.what && g.heading ? 'Right.' : 'Not quite.'}</strong> {c.ans}.
                </p>
                <p>{c.why}</p>
                {c.vessel === 'anchor' && <p>A lone white light high up could also be a tricolour seen from astern, so either answer counts.</p>}
                <button type="button" className="btn" onClick={next}>
                  Next boat
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const SITUATION_ORDER: LightSituation[] = ['sailing', 'motoring', 'anchored', 'rowing', 'daysailer']

/** “Set your lights”: switch on the right lights on your own boat for each situation. */
export function SetYourLights() {
  const [i, setI] = useState(0)
  const [on, setOn] = useState<LightSwitch[]>([])
  const [result, setResult] = useState<ReturnType<typeof checkLights> | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const situation = SITUATION_ORDER[i % SITUATION_ORDER.length]
  const rule = SITUATIONS[situation]
  const toggle = (sw: LightSwitch) => {
    setOn(o => (o.includes(sw) ? o.filter(x => x !== sw) : [...o, sw]))
    setResult(null)
  }
  const check = () => {
    const r = checkLights(situation, on)
    setResult(r)
    setScore(s => ({ right: s.right + (r.ok ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => {
    setI(n => n + 1)
    setOn([])
    setResult(null)
  }
  return (
    <div className="widget set-lights">
      <div className="row-head">
        <p className="widget-sub">
          Set your lights · {(i % SITUATION_ORDER.length) + 1} of {SITUATION_ORDER.length}
        </p>
        <span className="score-pill" aria-label={`Score ${score.right} of ${score.total}`}>
          {score.right}/{score.total}
        </span>
      </div>
      <p className="set-lights-situation">{rule.text}</p>
      <div className="set-lights-grid">
        <ArcView on={on} label={on.length ? `Your boat from above with ${on.length} light switch${on.length > 1 ? 'es' : ''} on` : 'Your boat from above, all lights off'} />
        <div className="switch-panel" role="group" aria-label="Light switches">
          {SWITCHES.map(sw => (
            <button key={sw.id} type="button" aria-pressed={on.includes(sw.id)} className={`light-switch${on.includes(sw.id) ? ' on' : ''}`} onClick={() => toggle(sw.id)}>
              <span className={`light-dot dot-${sw.id}`} aria-hidden="true" />
              {sw.label}
            </button>
          ))}
        </div>
      </div>
      {!result || !result.ok ? (
        <button type="button" className="btn" onClick={check}>
          Check my lights
        </button>
      ) : null}
      <AnimatePresence>
        {result && (
          <motion.div key={String(result.ok) + result.problems.join()} className={`feedback ${result.ok ? 'ok' : 'no'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }} aria-live="polite">
            {result.ok ? (
              <>
                <p>
                  <strong>Right.</strong> {rule.done}
                </p>
                <button type="button" className="btn" onClick={next}>
                  Next situation
                </button>
              </>
            ) : (
              <ul className="set-lights-problems">
                {result.problems.map(p => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

type RowMode = 'course' | 'random'

/**
 * Who keeps clear? Two modes: the course slides' figures in order (Section IV Part B, slides 11–13), then random
 * cases; or random cases from the start. After each answer the avoiding action plays on the picture.
 */
export function RowTrainer() {
  const [mode, setMode] = useState<RowMode>('course')
  const [step, setStep] = useState(0)
  const [c, setC] = useState<RowCase>(DECK4B_CASES[0])
  const [pick, setPick] = useState<string | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const [replay, setReplay] = useState(0)
  const avoid = useMemo(() => (pick ? avoidingAction(c) : undefined), [c, pick])
  const choose = (p: string) => {
    if (pick) return
    setPick(p)
    setScore(s => ({ right: s.right + (p === c.answer ? 1 : 0), total: s.total + 1 }))
  }
  const go = (m: RowMode, n: number) => {
    setStep(n)
    setC(m === 'course' && n < DECK4B_CASES.length ? DECK4B_CASES[n] : rowCase())
    setPick(null)
    setReplay(0)
  }
  const opts = c.kind === 'headon' ? ['A', 'B', 'both'] : ['A', 'B']
  const course = mode === 'course' && step < DECK4B_CASES.length
  return (
    <div className="widget row-trainer">
      <Segmented
        label="Which situations"
        value={mode}
        onChange={m => {
          setMode(m)
          go(m, 0)
        }}
        options={[
          { value: 'course', label: 'Course slides' },
          { value: 'random', label: 'Random' },
        ]}
      />
      <div className="row-head">
        <p className="widget-sub">
          {course && (
            <span className="row-source">
              {c.source} · {step + 1} of {DECK4B_CASES.length}
            </span>
          )}
          {mode === 'course' && !course && <span className="row-source">Course slides done: random situations now</span>}
          {c.stem}
        </p>
        <span className="score-pill" aria-label={`Score ${score.right} of ${score.total}`}>
          {score.right}/{score.total}
        </span>
      </div>
      <RowView key={`${mode}-${step}-${replay}-${pick ?? ''}`} scenario={c.scenario} avoid={avoid} />
      <div className="row-opts">
        {opts.map(o => (
          <button key={o} className={`opt${pick ? (o === c.answer ? ' correct' : o === pick ? ' wrong' : ' dim') : ''}`} aria-pressed={pick === o} onClick={() => choose(o)}>
            {o === 'both' ? 'Both alter to starboard' : `Boat ${o} keeps clear`}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {pick && (
          <motion.div className={`feedback ${pick === c.answer ? 'ok' : 'no'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }} aria-live="polite">
            <p>
              <strong>{pick === c.answer ? 'Right.' : 'Not quite.'}</strong> {c.explain}
            </p>
            <p className="widget-note">The orange dashed line is the avoiding action{c.answer === 'both' ? ': both boats alter course to starboard and pass port to port.' : `: Boat ${c.answer} keeps clear while the stand-on boat holds its course and speed (Rule 17).`}</p>
            <div className="row-opts">
              <button className="btn" onClick={() => go(mode, step + 1)}>
                Next scenario
              </button>
              <button className="btn-ghost" onClick={() => setReplay(r => r + 1)}>
                Play the avoiding action again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Sound signals ---------- */

type Blast = 's' | 'p'
const SIGNALS: { name: string; when: string; pattern: Blast[]; bell?: boolean }[] = [
  { name: 'One short', when: 'I am altering my course to starboard (power-driven, in sight of another vessel).', pattern: ['s'] },
  { name: 'Two short', when: 'I am altering my course to port (power-driven, in sight of another vessel).', pattern: ['s', 's'] },
  { name: 'Three short', when: 'I am operating astern propulsion (power-driven, in sight of another vessel).', pattern: ['s', 's', 's'] },
  { name: 'Five or more short', when: 'Danger or doubt: I don’t understand your intentions.', pattern: ['s', 's', 's', 's', 's'] },
  { name: 'One prolonged', when: 'In fog: power-driven vessel making way. Repeat at intervals of not more than 2 minutes. Also used approaching a blind bend.', pattern: ['p'] },
  { name: 'Two prolonged', when: 'In fog: power-driven vessel underway but stopped.', pattern: ['p', 'p'] },
  { name: 'One prolonged, two short', when: 'In fog: sailing vessel (also vessels restricted, constrained, fishing or towing). Every 2 minutes.', pattern: ['p', 's', 's'] },
  { name: 'Rapid bell for 5 seconds', when: 'In fog: vessel at anchor, every minute.', pattern: [], bell: true },
]

/** One AudioContext for the whole page: browsers cap how many may exist, and each holds an audio thread. */
let sharedCtx: AudioContext | null = null
const audioContext = () => (sharedCtx ??= new AudioContext())

export function SoundSignals() {
  const [playing, setPlaying] = useState<string | null>(null)
  /** the signal currently sounding: its output gain, oscillators and the timer that clears the highlight */
  const active = useRef<{ out: GainNode; oscs: OscillatorNode[]; timer?: number } | null>(null)
  const stop = () => {
    const a = active.current
    active.current = null
    if (!a) return
    window.clearTimeout(a.timer)
    for (const o of a.oscs) {
      try {
        o.stop()
      } catch {
        /* already stopped */
      }
    }
    a.out.disconnect()
  }
  // leaving the page silences the signal; the shared context stays for the next visit
  useEffect(() => stop, [])
  const play = (sig: (typeof SIGNALS)[number]) => {
    try {
      stop()
      const ac = audioContext()
      void ac.resume?.()
      let t = ac.currentTime + 0.05
      const out = ac.createGain()
      out.gain.value = 0.18
      out.connect(ac.destination)
      const oscs: OscillatorNode[] = []
      if (sig.bell) {
        for (let i = 0; i < 20; i++) {
          const o = ac.createOscillator()
          const g = ac.createGain()
          o.type = 'triangle'
          o.frequency.value = 1320
          g.gain.setValueAtTime(0.9, t)
          g.gain.exponentialRampToValueAtTime(0.01, t + 0.22)
          o.connect(g).connect(out)
          o.start(t)
          o.stop(t + 0.25)
          oscs.push(o)
          t += 0.25
        }
      } else {
        for (const b of sig.pattern) {
          const len = b === 's' ? 0.9 : 4.5
          for (const f of [196, 247]) {
            const o = ac.createOscillator()
            const g = ac.createGain()
            o.type = 'sawtooth'
            o.frequency.value = f
            g.gain.setValueAtTime(0, t)
            g.gain.linearRampToValueAtTime(0.5, t + 0.04)
            g.gain.setValueAtTime(0.5, t + len - 0.06)
            g.gain.linearRampToValueAtTime(0, t + len)
            o.connect(g).connect(out)
            o.start(t)
            o.stop(t + len)
            oscs.push(o)
          }
          t += len + 0.7
        }
      }
      const timer = window.setTimeout(() => {
        if (active.current?.out === out) active.current = null
        setPlaying(p => (p === sig.name ? null : p))
      }, (t - ac.currentTime) * 1000)
      active.current = { out, oscs, timer }
      setPlaying(sig.name)
    } catch {
      /* audio unavailable */
    }
  }
  return (
    <div className="widget signals">
      <p className="widget-sub">Short blast ≈ 1 second. Prolonged blast = 4 to 6 seconds. Tap to hear each one.</p>
      <ul className="signal-list">
        {SIGNALS.map(s => (
          <li key={s.name}>
            <button className={`signal${playing === s.name ? ' playing' : ''}`} onClick={() => play(s)}>
              <span className="blasts" aria-hidden>
                {s.bell ? <span className="bell">🔔</span> : s.pattern.map((b, i) => <span key={i} className={`blast ${b}`} />)}
              </span>
              <span className="signal-text">
                <strong>{s.name}</strong> <span>{s.when}</span>
              </span>
              <span className="sr-only">, play sound</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
