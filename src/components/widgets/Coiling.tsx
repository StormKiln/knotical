import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { COIL_SECURING, COIL_STYLES } from '../../content/terms'
import { COIL_OPTIONS, LOOPS, SECURING_OPTIONS, coilLabel, coilLoops, type CoilStyle, type Securing } from '../../visuals/coil'
import { MAX_TURNS, NOTES, describeWinch, hasOverride, initialWinch, freeTurns, loadLine, setTension, takeLoadOff, toggleHandle, wrapAnticlockwise, wrapClockwise, type WinchState } from '../../visuals/winch'
import '../../coiling.css'

const defOf = (list: [string, string][], term: string) => list.find(([t]) => t === term)?.[1] ?? ''

/** Lay a coil loop by loop (perfect or figure eight), then see each of the three ways the lesson secures it. */
export function CoilingDemo() {
  const reduce = useReducedMotion()
  const [style, setStyle] = useState<CoilStyle>('perfect')
  const [laid, setLaid] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [secure, setSecure] = useState<Securing>('temporary')
  const loops = coilLoops(style)

  const running = playing && !reduce && laid < LOOPS
  useEffect(() => {
    if (!running) return
    const t = window.setTimeout(() => setLaid(n => n + 1), 700)
    return () => window.clearTimeout(t)
  }, [running, laid])

  const pickStyle = (s: CoilStyle) => {
    setStyle(s)
    setLaid(0)
    setPlaying(false)
    setSecure('temporary')
  }
  const done = laid >= LOOPS
  return (
    <div className="widget coil-x">
      <p className="widget-sub">Coiling a line</p>
      <Segmented label="Kind of coil" value={style} options={COIL_OPTIONS} onChange={pickStyle} />
      <div className="cx-stage">
        <svg viewBox="0 0 220 200" role="img" aria-label={coilLabel(style, laid)} className="cx-svg">
          {loops.slice(0, laid).map((l, i) => (
            <motion.path
              key={`${style}${i}`}
              d={l.d}
              fill="none"
              stroke={l.sense === 1 ? '#0f3a5c' : '#b0157a'}
              strokeWidth={4}
              strokeLinecap="round"
              className="cx-loop"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6 }}
            />
          ))}
          {laid === 0 && (
            <text x="110" y="104" textAnchor="middle" className="cx-hint">
              No loops yet
            </text>
          )}
        </svg>
        <p className="cx-def" aria-live="polite">
          <strong>{COIL_OPTIONS.find(o => o.value === style)?.term}.</strong> {defOf(COIL_STYLES, COIL_OPTIONS.find(o => o.value === style)?.term ?? '')}
          {style === 'eight' && ' (Blue and magenta loops show the line turning one way, then the other.)'}
        </p>
      </div>
      <div className="cx-actions">
        <button type="button" className="btn-ghost" onClick={() => setLaid(n => Math.min(LOOPS, n + 1))} disabled={done}>
          Lay the next loop
        </button>
        {!reduce && (
          <button type="button" className="btn-ghost" onClick={() => setPlaying(!running)} disabled={done}>
            {running ? 'Pause' : 'Play'}
          </button>
        )}
        <button type="button" className="btn-ghost" onClick={() => pickStyle(style)} disabled={laid === 0}>
          Start again
        </button>
      </div>
      <p className="cx-count">
        {laid} of {LOOPS} loops laid (the drawing is schematic)
      </p>

      {done && (
        <div className="cx-secure">
          <p className="widget-sub">Now secure it</p>
          <Segmented label="Way of securing the coil" value={secure} options={SECURING_OPTIONS} onChange={setSecure} />
          <SecureDrawing way={secure} />
          <p className="cx-def" aria-live="polite">
            <strong>{SECURING_OPTIONS.find(o => o.value === secure)?.term}.</strong> {defOf(COIL_SECURING, SECURING_OPTIONS.find(o => o.value === secure)?.term ?? '')}
          </p>
          <p className="widget-note">Schools vary in the details, so your instructor’s version is the one to learn.</p>
        </div>
      )}
    </div>
  )
}

/** A schematic of the coil hanging, with the securing drawn on it. Turn counts are not the lesson’s. */
function SecureDrawing({ way }: { way: Securing }) {
  const label: Record<Securing, string> = {
    temporary: 'Temporary: a couple of quick turns of the tail round the coil',
    'sea-coil': 'Sea-coil: the tail wrapped several times round the top of the coil, then a loop pushed through the coil and back over its top',
    'pull-through': 'Pull-through: a loop of the cleated line pulled back through the coil, twisted and hung over the cleat',
  }
  const turns = way === 'temporary' ? 2 : way === 'sea-coil' ? 4 : 0
  return (
    <svg viewBox="0 0 220 200" role="img" aria-label={label[way]} className="cx-svg cx-secure-svg">
      {way === 'pull-through' && (
        <>
          <rect x="90" y="14" width="40" height="10" rx="4" fill="#4a5967" />
          <rect x="102" y="24" width="16" height="12" fill="#4a5967" />
          <path d="M110 30 C 104 50, 116 56, 110 78" fill="none" stroke="#b0157a" strokeWidth="6" strokeLinecap="round" />
          <path d="M96 18 C 90 8, 130 8, 124 18" fill="none" stroke="#b0157a" strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="110" cy="124" rx="46" ry="56" fill="none" stroke="#0f3a5c" strokeWidth="6" />
      <ellipse cx="110" cy="124" rx="34" ry="44" fill="none" stroke="#0f3a5c" strokeWidth="6" opacity="0.6" />
      {Array.from({ length: turns }, (_, i) => (
        <rect key={i} x="62" y={82 + i * 9} width="96" height="6" rx="3" fill="#b0157a" />
      ))}
      {way === 'sea-coil' && <path d="M110 84 C 110 54, 140 54, 140 84" fill="none" stroke="#b0157a" strokeWidth="6" strokeLinecap="round" />}
      {way === 'temporary' && <path d="M110 84 L 104 64" stroke="#b0157a" strokeWidth="6" strokeLinecap="round" />}
    </svg>
  )
}

const TURN_Y0 = 150
const TURN_STEP = 16

/** Wrap a winch with buttons and see an override form and be cleared, as the Winch safety box describes it. */
export function WinchPractice() {
  const reduce = useReducedMotion()
  const [s, setS] = useState<WinchState>(initialWinch)
  const over = hasOverride(s)
  const act = (f: (x: WinchState) => WinchState) => setS(f)
  return (
    <div className="widget winch-x">
      <p className="widget-sub">Wrap a winch</p>
      <div className="wn-stage">
        <svg viewBox="0 0 240 210" role="img" aria-label={describeWinch(s)} className="cx-svg wn-svg">
          <rect x="70" y="30" width="100" height="140" rx="12" fill="#e4edf3" stroke="#4a5967" strokeWidth="3" />
          <rect x="60" y="160" width="120" height="16" rx="6" fill="#4a5967" />
          <rect x="60" y="24" width="120" height="12" rx="6" fill="#4a5967" />
          <g aria-hidden="true">
            <circle cx="30" cy="30" r="14" fill="#e4edf3" stroke="#4a5967" strokeWidth="2" />
            <path d="M 30 16 A 14 14 0 1 1 16 30" fill="none" stroke="#0f3a5c" strokeWidth="3" />
            <polygon points="16,22 11,31 21,31" fill="#0f3a5c" />
            <text x="30" y="58" textAnchor="middle" className="cx-hint">
              from above
            </text>
          </g>
          {s.handle && <rect x="170" y="24" width="50" height="8" rx="4" fill="#d2232a" />}
          {s.turns.map((trapped, i) => (
            <motion.path
              key={i}
              d={`M 172 ${TURN_Y0 - i * TURN_STEP + 8} L 68 ${TURN_Y0 - i * TURN_STEP + (trapped ? 8 : -6)}`}
              stroke={trapped ? '#d2232a' : '#0f3a5c'}
              strokeWidth={trapped ? 8 : 6}
              strokeLinecap="round"
              fill="none"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4 }}
            />
          ))}
          {s.turns.map((trapped, i) => trapped && <circle key={`t${i}`} cx={120} cy={TURN_Y0 - i * TURN_STEP + 2} r={6} fill="none" stroke="#d2232a" strokeWidth={2} strokeDasharray="3 3" />)}
          <path d="M 172 158 C 210 160, 220 190, 230 200" stroke="#0f3a5c" strokeWidth="6" fill="none" strokeLinecap="round" />
          <text x="226" y="196" textAnchor="end" className="cx-hint">
            line in
          </text>
          <path d={`M 68 ${TURN_Y0 - Math.max(0, s.turns.length - 1) * TURN_STEP - 6} C 35 ${TURN_Y0 - 30}, 25 ${TURN_Y0 + 20}, 15 ${TURN_Y0 + 40}`} stroke="#0f3a5c" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={s.tension ? undefined : '4 8'} />
          <text x="14" y="196" className="cx-hint">
            tail
          </text>
          {s.relieved && <text x="120" y="14" textAnchor="middle" className="cx-hint">rolling hitch to a second winch</text>}
        </svg>
        <p className="cx-def">Clockwise as you look down on the winch (the small drawing), from the bottom up. Each new turn goes on above the last; keep tension on the tail.</p>
      </div>

      <div className="wn-controls">
        <label className="wn-tension">
          <input type="checkbox" checked={s.tension} onChange={e => act(x => setTension(x, e.target.checked))} disabled={s.loaded || s.relieved} />
          <span>Keep tension on the tail</span>
        </label>
        <div className="cx-actions">
          <button type="button" className="btn-ghost" onClick={() => act(wrapClockwise)} disabled={s.loaded || s.relieved || s.turns.length >= MAX_TURNS}>
            Wrap one turn clockwise
          </button>
          <button type="button" className="btn-ghost" onClick={() => act(wrapAnticlockwise)} disabled={s.loaded || s.relieved}>
            Wrap anticlockwise
          </button>
          <button type="button" className="btn-ghost" onClick={() => act(loadLine)} disabled={s.loaded || s.relieved}>
            Put the load on
          </button>
          <button type="button" className="btn-ghost" onClick={() => act(toggleHandle)} disabled={!s.handle && (!s.loaded || over)}>
            {s.handle ? 'Take the handle out' : 'Fit the handle'}
          </button>
        </div>
        {(over && s.loaded) || s.relieved ? (
          <div className="cx-actions wn-fix" role="group" aria-label="Clearing an override">
            <button type="button" className="btn-ghost" onClick={() => act(takeLoadOff)} disabled={s.relieved}>
              1. Take the load off with another line
            </button>
            <button type="button" className="btn-ghost" onClick={() => act(freeTurns)} disabled={!s.relieved}>
              2. Free the turns
            </button>
          </div>
        ) : null}
        <button type="button" className="btn-ghost" onClick={() => setS(initialWinch())}>
          Start again
        </button>
      </div>
      <p className="cx-def wn-note" aria-live="polite">
        <strong>{describeWinch(s)}.</strong> {NOTES[s.note]}
      </p>
      <p className="widget-note">The course text says usually three or four turns. Hands flat and well away from the drum; never wrap the line around your hand.</p>
    </div>
  )
}
