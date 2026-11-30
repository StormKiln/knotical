import { useEffect, useMemo, useState } from 'react'
import { SOURCES, SOURCE_LABEL, CLEAR, NONE, ALARM_AT, MAX, advance, anyBurning, cabinStatus, exhausting, cockpitStatus, isAlarming, levelWord, settled, tick, type Gas, type Settings, type Source } from '../../visuals/coGas'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import '../../coCabin.css'

const TICK_MS = 250
const STEP = 5
const SKIP = 120

/** Fixed positions for the gas dots, so the picture never depends on random numbers. */
const dots = (x: number, y: number, w: number, h: number, n: number) =>
  Array.from({ length: n }, (_, i) => ({ cx: x + 6 + ((i * 37 + 11) % Math.max(1, w - 12)), cy: y + 6 + ((i * 23 + 5) % Math.max(1, h - 12)), d: (i % 7) * 0.35 }))
const CABIN_DOTS = dots(40, 66, 190, 74, 30)
const COCKPIT_DOTS = dots(240, 100, 100, 40, 16)

const SRC_BOX: Record<Source, { x: number; w: number }> = {
  stove: { x: 46, w: 38 },
  heater: { x: 87, w: 42 },
  generator: { x: 132, w: 54 },
  engine: { x: 189, w: 40 },
}

function Section({ gas, s, reduce, live, chirping }: { gas: Gas; s: Settings; reduce: boolean; live: boolean; chirping: boolean }) {
  const cabinOn = Math.round((gas.cabin / MAX) * CABIN_DOTS.length)
  const cockpitOn = Math.round((gas.cockpit / MAX) * COCKPIT_DOTS.length)
  const drift = !reduce && live
  const desc = `Cross-section of a sailboat, bow to the left. Cabin gas: ${levelWord(gas.cabin)}. Cockpit gas: ${levelWord(gas.cockpit, 'cockpit')}. Hatch ${s.hatchOpen ? 'open' : 'shut'}. Ventilation ${s.ventilated ? 'on' : 'off'}. Burning: ${SOURCES.filter(k => s.sources[k]).map(k => SOURCE_LABEL[k].toLowerCase()).join(', ') || 'nothing'}. CO alarm ${s.alarmFitted ? (chirping ? 'chirping' : 'quiet') : 'not fitted'}.`
  return (
    <svg viewBox="0 0 360 200" className="coc-svg" role="img" aria-label={desc}>
      <rect x="0" y="0" width="360" height="200" rx="12" className="coc-sky" />
      <rect x="0" y="152" width="360" height="48" className="coc-sea" />
      {/* hull, cabin and cockpit */}
      <path d="M14 118 L346 100 L326 172 Q180 188 62 172 Q30 150 14 118 Z" className="coc-hull" />
      <rect x="40" y="66" width="190" height="74" className="coc-cabin" />
      <rect x="240" y="100" width="100" height="40" className="coc-cockpit" />
      <rect x="40" y="66" width="190" height="74" className="coc-haze" style={{ opacity: (gas.cabin / MAX) * 0.55 }} />
      <rect x="240" y="100" width="100" height="40" className="coc-haze" style={{ opacity: (gas.cockpit / MAX) * 0.55 }} />
      {CABIN_DOTS.slice(0, cabinOn).map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r="3" className={`coc-dot${drift ? ' moving' : ''}`} style={{ animationDelay: `${d.d}s` }} />
      ))}
      {COCKPIT_DOTS.slice(0, cockpitOn).map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r="3" className={`coc-dot${drift ? ' moving' : ''}`} style={{ animationDelay: `${d.d}s` }} />
      ))}
      {/* roof with the hatch */}
      <line x1="36" y1="66" x2={s.hatchOpen ? 118 : 232} y2="66" className="coc-roof" />
      {s.hatchOpen ? (
        <>
          <line x1="162" y1="66" x2="232" y2="66" className="coc-roof" />
          <line x1="118" y1="66" x2="140" y2="50" className="coc-lid" />
          <path d="M146 62 L146 40 M142 46 L146 40 L150 46" className="coc-air" />
        </>
      ) : (
        <line x1="118" y1="66" x2="162" y2="66" className="coc-lid" />
      )}
      {/* vent */}
      <path d="M56 66 L56 54 Q56 48 64 48 L72 48" className="coc-vent" />
      {s.ventilated && <path d="M60 40 L60 60 M56 54 L60 60 L64 54" className="coc-air" />}
      {/* the sources */}
      {SOURCES.map(k => {
        const { x, w } = SRC_BOX[k]
        return (
          <g key={k} className={`coc-src${s.sources[k] ? ' on' : ''}`}>
            <rect x={x} y="118" width={w} height="22" rx="3" />
            <text x={x + w / 2} y="133" textAnchor="middle">
              {SOURCE_LABEL[k]}
            </text>
            {s.sources[k] && <path d={`M${x + w / 2 - 4} 116 q-3 -6 1 -10 q1 4 4 2 q2 4 -1 8 z`} className="coc-flame" />}
          </g>
        )
      })}
      {/* the alarm */}
      {s.alarmFitted && (
        <g className={`coc-alarm${chirping ? ' chirp' : ''}`}>
          {chirping && <circle cx="82" cy="82" r="14" className="coc-ring" />}
          <rect x="70" y="74" width="24" height="16" rx="3" />
          <text x="82" y="86" textAnchor="middle">
            CO
          </text>
        </g>
      )}
      {/* stern exhaust, blown back into the cockpit while the engine or generator runs */}
      {exhausting(s) && (
        <g className="coc-exhaust">
          <rect x="338" y="124" width="8" height="6" rx="1" />
          <path d="M334 127 L300 127 M306 122 L300 127 L306 132" />
        </g>
      )}
      <text x="6" y="108" className="coc-lab">
        Bow
      </text>
      <text x="326" y="94" className="coc-lab" textAnchor="middle">
        Stern
      </text>
      <text x="135" y="104" className="coc-lab" textAnchor="middle">
        Cabin
      </text>
      <text x="290" y="116" className="coc-lab" textAnchor="middle">
        Cockpit
      </text>
      {chirping && (
        <text x="104" y="60" className="coc-chirp">
          chirp! chirp!
        </text>
      )}
    </svg>
  )
}

/** A cabin and cockpit cross-section: switch on sources, watch gas build, and see when an alarm sounds. */
export function COCabin() {
  const reduce = !!useReducedMotion()
  const [s, setS] = useState<Settings>(NONE)
  const [gas, setGas] = useState<Gas>(CLEAR)
  const [running, setRunning] = useState(false)
  const [ref, live] = useOnScreen<HTMLDivElement>()

  useEffect(() => {
    if (!running || reduce || !live) return
    const id = setInterval(() => setGas(g => tick(g, s)), TICK_MS)
    return () => clearInterval(id)
  }, [running, reduce, live, s])
  // reduced motion or the Pause switch: no autoplay, step through instead
  const playing = running && !reduce

  const set = (patch: Partial<Settings>) => setS(p => ({ ...p, ...patch }))
  const toggleSource = (k: Source) => {
    setS(p => ({ ...p, sources: { ...p.sources, [k]: !p.sources[k] } }))
    if (!reduce) setRunning(true)
  }
  const reset = () => {
    setGas(CLEAR)
    setS(NONE)
    setRunning(false)
  }
  const chirping = isAlarming(gas, s)
  const end = useMemo(() => settled(s), [s])
  const status = cabinStatus(gas, s)
  const cockpit = cockpitStatus(gas, s)

  return (
    <div className="widget coc" ref={ref}>
      <p className="widget-sub">
        Try it: switch on a source, then open the hatch or turn on ventilation. This is an illustration, <strong>not a physical simulation</strong>: it shows how a build-up and an alarm behave, not real gas levels or timings.
      </p>
      <Section gas={gas} s={s} reduce={reduce} live={live} chirping={chirping} />
      <fieldset className="coc-set">
        <legend>Burning fuel</legend>
        {SOURCES.map(k => (
          <label key={k} className="toggle coc-tog">
            <input type="checkbox" checked={s.sources[k]} onChange={() => toggleSource(k)} />
            {SOURCE_LABEL[k]}
            {k === 'engine' ? ' (motoring)' : ''}
          </label>
        ))}
      </fieldset>
      <fieldset className="coc-set">
        <legend>Cabin and alarm</legend>
        <label className="toggle coc-tog">
          <input type="checkbox" checked={s.hatchOpen} onChange={() => set({ hatchOpen: !s.hatchOpen })} />
          Hatch open
        </label>
        <label className="toggle coc-tog">
          <input type="checkbox" checked={s.ventilated} onChange={() => set({ ventilated: !s.ventilated })} />
          Ventilation on
        </label>
        <label className="toggle coc-tog">
          <input type="checkbox" checked={s.alarmFitted} onChange={() => set({ alarmFitted: !s.alarmFitted })} />
          CO alarm fitted
        </label>
      </fieldset>
      <div className="coc-controls">
        {!reduce && (
          <button type="button" className="btn-ghost" onClick={() => setRunning(r => !r)} aria-pressed={playing}>
            {playing ? 'Pause' : 'Run time'}
          </button>
        )}
        <button type="button" className="btn-ghost" onClick={() => setGas(g => advance(g, s, STEP))}>
          Step: a little later
        </button>
        <button type="button" className="btn-ghost" onClick={() => setGas(g => advance(g, s, SKIP))}>
          Skip to the end state
        </button>
        <button type="button" className="btn-ghost" onClick={reset}>
          Reset
        </button>
      </div>
      <div className={`coc-status ${chirping ? 'alarm' : ''}`} aria-live="polite">
        <p>
          <strong>Cabin: {levelWord(gas.cabin)}.</strong> {status}
        </p>
        {cockpit && (
          <p>
            <strong>Cockpit: {levelWord(gas.cockpit, 'cockpit')}.</strong> {cockpit}
          </p>
        )}
      </div>
      <p className="coc-end">
        {anyBurning(s)
          ? `With these settings left alone, the cabin ends up ${end.cabin >= ALARM_AT ? (s.alarmFitted ? 'past the alarm level, so the alarm sounds' : 'past the alarm level, with no alarm to say so') : 'below the alarm level, but the gas is still there. Ventilating lowers it; only an alarm detects it'}.`
          : 'Switch on a source to see where the cabin air ends up.'}
      </p>
      <p className="coc-note">The lesson says ventilate, fit and test an alarm, and keep exhaust from blowing back into the cockpit. It does not say where the gas collects, so the haze is drawn evenly.</p>
    </div>
  )
}
