import { useEffect, useId, useState } from 'react'
import { Link } from '../transitionLinks'
import { AnimatePresence, motion } from 'framer-motion'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import { DeckPlan } from '../../visuals/DeckPlan'
import { BRIEFING_STOPS, CHECKOUT, FORECAST } from '../../content/briefing'
import '../../briefing.css'
import { ariaDisabled } from '../../lib/ariaDisabled'

const STAGES = [
  { id: 'gear', title: 'Gear check', short: 'Gear' },
  { id: 'brief', title: 'Brief the crew', short: 'Briefing' },
  { id: 'forecast', title: 'Get the forecast', short: 'Forecast' },
  { id: 'checkout', title: 'Pre-trip checkout', short: 'Checkout' },
] as const
type StageId = (typeof STAGES)[number]['id'] | 'ready'

const NO_HOTSPOTS: ReadonlySet<string> = new Set()
const PLAN_W = 840
const PLAN_H = 360
const ZOOM = 1.8

/** Scale about the top-left corner and shift so the point (fx, fy), as fractions of the plan, sits mid-frame. */
export function zoomTo(fx: number, fy: number, zoom = ZOOM) {
  const shift = (f: number) => Math.min(0, Math.max(1 - zoom, 0.5 - f * zoom))
  // a percentage translate is of the element's own (unscaled) size, which is the frame's size
  return {
    scale: zoom,
    x: `${(shift(fx) * 100).toFixed(2)}%`,
    y: `${(shift(fy) * 100).toFixed(2)}%`,
  }
}

function useNarrow(query = '(max-width: 640px)') {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return narrow
}

/** Tick-off list used by the gear check and the checkout. */
function Ticks({ items, done, toggle, label }: { items: { id: string; item: string; note: string }[]; done: Set<string>; toggle: (id: string) => void; label: string }) {
  return (
    <ul className="bw-ticks" aria-label={label}>
      {items.map(it => (
        <li key={it.id}>
          <label className={`bw-tick${done.has(it.id) ? ' on' : ''}`}>
            <input type="checkbox" checked={done.has(it.id)} onChange={() => toggle(it.id)} />
            <span className="bw-box" aria-hidden="true">
              <svg viewBox="0 0 20 20">
                <path d="M4 10.5 L8.5 15 L16 5.5" />
              </svg>
            </span>
            <span className="bw-tick-text">
              {it.item}
              <small>{it.note}</small>
            </span>
          </label>
        </li>
      ))}
    </ul>
  )
}

/**
 * “Before you cast off”: the skipper’s four jobs before leaving the dock (Section VI slide 6), as a walkthrough:
 * check the gear, take the crew on a safety-briefing tour of the boat, get the forecast and make the call, and do
 * the pre-trip checkout (#227).
 */
export default function BriefingWalkthrough() {
  const reduce = useReducedMotion() ?? false
  // the pulse on the current stop loops only while the deck plan is on screen
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const uid = useId()
  const [stage, setStage] = useState<StageId>('gear')
  const [gear, setGear] = useState<Set<string>>(new Set())
  const [stop, setStop] = useState(0)
  const [seen, setSeen] = useState<Set<string>>(new Set([BRIEFING_STOPS[0].id]))
  const [firstTimer, setFirstTimer] = useState(true)
  const [call, setCall] = useState<string | null>(null)
  const [checks, setChecks] = useState<Set<string>>(new Set())

  const flip = (set: (f: (s: Set<string>) => Set<string>) => void) => (id: string) =>
    set(s => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const goStop = (i: number) => {
    setStop(i)
    setSeen(s => new Set(s).add(BRIEFING_STOPS[i].id))
  }
  const done: Record<(typeof STAGES)[number]['id'], boolean> = {
    gear: gear.size === BRIEFING_STOPS.length,
    brief: seen.size === BRIEFING_STOPS.length,
    forecast: !!FORECAST.options.find(o => o.id === call)?.ok,
    checkout: checks.size === CHECKOUT.length,
  }
  const index = STAGES.findIndex(s => s.id === stage)
  const next = () => setStage(index < STAGES.length - 1 ? STAGES[index + 1].id : 'ready')
  const restart = () => {
    setStage('gear')
    setGear(new Set())
    setStop(0)
    setSeen(new Set([BRIEFING_STOPS[0].id]))
    setCall(null)
    setChecks(new Set())
  }
  const s = BRIEFING_STOPS[stop]
  // on a phone the whole deck is too small to read, so zoom in and keep the current stop in view
  const narrow = useNarrow()
  const pan = narrow ? zoomTo(s.x / PLAN_W, s.y / PLAN_H) : { scale: 1, x: '0%', y: '0%' }
  const chosen = FORECAST.options.find(o => o.id === call)
  const fade = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.22 },
      }

  return (
    <div className="widget bw">
      <p className="widget-sub">Before you cast off: the skipper’s four jobs before leaving the dock, on an example 6–9 m boat.</p>
      <ol className="bw-rail" aria-label="Steps">
        {STAGES.map((st, i) => (
          <li key={st.id} className={`${stage === st.id ? 'on' : ''}${done[st.id] ? ' done' : ''}`}>
            <button type="button" onClick={() => setStage(st.id)} aria-current={stage === st.id ? 'step' : undefined}>
              <span className="bw-rail-n" aria-hidden="true">
                {done[st.id] ? '✓' : i + 1}
              </span>
              <span className="bw-rail-t">{st.short}</span>
              {done[st.id] && <span className="sr-only"> (done)</span>}
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.section key={stage} className="bw-panel" aria-labelledby={`${uid}-h`} {...fade}>
          {stage === 'gear' && (
            <>
              <h3 id={`${uid}-h`}>1. Gear check</h3>
              <p>Make sure each piece of safety gear is aboard, in good working order, and stowed in its proper place. Tick each one off.</p>
              <Ticks
                items={BRIEFING_STOPS.map(st => ({
                  id: st.id,
                  item: st.gear,
                  note: st.where,
                }))}
                done={gear}
                toggle={flip(setGear)}
                label="Safety gear"
              />
              <p className="bw-count" aria-live="polite">
                {gear.size} of {BRIEFING_STOPS.length} checked
                {done.gear && ': all aboard, working and stowed.'}
              </p>
            </>
          )}

          {stage === 'brief' && (
            <>
              <h3 id={`${uid}-h`}>2. Brief the crew</h3>
              <p>Walk everyone round the boat and show them where each piece of safety gear is and how to use it, before getting underway. Experienced crew too: every boat keeps things in different places.</p>
              <label className="toggle bw-first">
                <input type="checkbox" checked={firstTimer} onChange={e => setFirstTimer(e.target.checked)} />
                <span>Briefing someone new to boats</span>
              </label>
              <div className="bw-tour">
                <div className="bw-plan" ref={onScreenRef}>
                  <motion.div className="bw-plan-inner" style={{ transformOrigin: '0 0' }} animate={pan} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 160, damping: 26 }}>
                    <DeckPlan label={`Top view of the example boat, bow to the right. Stop ${stop + 1}: ${s.gear}, ${s.where.toLowerCase()}.`} show={NO_HOTSPOTS}>
                      <g aria-hidden="true">
                        {BRIEFING_STOPS.map((st, i) => (
                          <g key={st.id} className={`bw-stop${i === stop ? ' on' : ''}${seen.has(st.id) ? ' seen' : ''}`} transform={`translate(${st.x} ${st.y})`} onClick={() => goStop(i)}>
                            {i === stop && !reduce && onScreen && (
                              <motion.circle
                                r="20"
                                className="bw-pulse"
                                initial={{ scale: 1, opacity: 0.6 }}
                                animate={{ scale: 2.1, opacity: 0 }}
                                transition={{
                                  duration: 1.4,
                                  repeat: Infinity,
                                  ease: 'easeOut',
                                }}
                              />
                            )}
                            <circle r="20" className="bw-dot" />
                            <text y="7.5" textAnchor="middle">
                              {i + 1}
                            </text>
                          </g>
                        ))}
                      </g>
                    </DeckPlan>
                  </motion.div>
                </div>
                <div className="bw-stop-card" aria-live="polite">
                  <p className="bw-stop-where">
                    Stop {stop + 1} of {BRIEFING_STOPS.length} · {s.where}
                  </p>
                  <p className="bw-stop-gear">{s.gear}</p>
                  <blockquote className="bw-say">{s.line}</blockquote>
                  {firstTimer && <p className="bw-more">{s.more}</p>}
                </div>
              </div>
              <div className="bw-stops" role="group" aria-label="Briefing stops">
                {BRIEFING_STOPS.map((st, i) => (
                  <button key={st.id} type="button" className={`bw-chip${i === stop ? ' on' : ''}${seen.has(st.id) ? ' seen' : ''}`} aria-pressed={i === stop} onClick={() => goStop(i)}>
                    <span aria-hidden="true">{i + 1}</span> {st.gear.split(/,| and /)[0]}
                  </button>
                ))}
              </div>
              <div className="bw-nav">
                <button type="button" className="btn-ghost" {...ariaDisabled(stop === 0, () => goStop(Math.max(0, stop - 1)))}>
                  Previous stop
                </button>
                <button type="button" className="btn-ghost" {...ariaDisabled(stop === BRIEFING_STOPS.length - 1, () => goStop(Math.min(BRIEFING_STOPS.length - 1, stop + 1)))}>
                  Next stop
                </button>
              </div>
              <p className="bw-count">
                Shown {seen.size} of {BRIEFING_STOPS.length} stops
                {done.brief && ': everyone knows where it all is.'}
              </p>
            </>
          )}

          {stage === 'forecast' && (
            <>
              <h3 id={`${uid}-h`}>3. Get the forecast, and keep monitoring it</h3>
              <p>
                Get the marine forecast before you leave (see <Link to={{ pathname: '/s/weather', search: '?lesson=sources' }}>weather sources</Link>
                ), decide whether today’s plan suits this boat and crew, and keep checking it while you’re out. Here’s this morning’s forecast:
              </p>
              <p className="bw-forecast">{FORECAST.text}</p>
              <fieldset className="bw-call">
                <legend>What’s your call?</legend>
                {FORECAST.options.map(o => (
                  <label key={o.id} className={`bw-opt${call === o.id ? (o.ok ? ' ok' : ' no') : ''}`}>
                    <input type="radio" name={`${uid}-call`} checked={call === o.id} onChange={() => setCall(o.id)} />
                    <span>{o.label}</span>
                  </label>
                ))}
              </fieldset>
              <p className={`bw-said${chosen ? (chosen.ok ? ' ok' : ' no') : ''}`} aria-live="polite">
                {chosen && (
                  <>
                    <strong>{chosen.ok ? '✓ Good call.' : '✗ Think again.'}</strong> {chosen.why}
                  </>
                )}
              </p>
            </>
          )}

          {stage === 'checkout' && (
            <>
              <h3 id={`${uid}-h`}>4. Pre-trip checkout</h3>
              <p>Review the charts, the tide table and the itinerary, and check the boat’s systems, including the thru-hulls. Then hand out the jobs and make sure everyone, and the boat, is up to the plan.</p>
              <Ticks
                items={CHECKOUT.map(c => ({
                  id: c.id,
                  item: c.item,
                  note: c.why,
                }))}
                done={checks}
                toggle={flip(setChecks)}
                label="Pre-trip checkout"
              />
              <p className="bw-count" aria-live="polite">
                {checks.size} of {CHECKOUT.length} done
              </p>
            </>
          )}

          {stage === 'ready' && (
            <>
              <h3 id={`${uid}-h`}>Ready to cast off</h3>
              <ul className="bw-summary" aria-label="The four jobs">
                {STAGES.map(st => (
                  <li key={st.id} className={done[st.id] ? 'done' : 'todo'}>
                    <span aria-hidden="true">{done[st.id] ? '✓' : '·'}</span> {st.title}
                    {!done[st.id] && <em> (not finished)</em>}
                  </li>
                ))}
              </ul>
              <p>
                Those four are your slides’ answer to “What must the skipper do before leaving the dock?”: check the safety gear, make sure the crew know where it is and how to use it, get the forecast and keep monitoring it, and do a
                pre-trip checkout.
              </p>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="bw-foot">
        {stage === 'ready' ? (
          <button type="button" className="btn-ghost" onClick={restart}>
            Start again
          </button>
        ) : (
          <button type="button" className="btn" onClick={next}>
            {index === STAGES.length - 1 ? 'Finish' : `Next: ${STAGES[index + 1].title}`}
          </button>
        )}
      </div>
    </div>
  )
}
