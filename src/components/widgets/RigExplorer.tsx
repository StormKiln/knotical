import { useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { boomState, boomWords, liftWords, mastBow, shroudSag, swingEnd, swingWords, tensionWords, threadGap } from '../../visuals/rigInteractions'

type Tab = 'turnbuckle' | 'gooseneck' | 'boom'

const INK = '#1c2733'
const STEEL = '#8b98a5'
const DARK = '#5f6f7d'
const MAG = '#b0157a'

function useMove() {
  const reduce = useReducedMotion() ?? false
  return reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 140, damping: 20 }
}

/** Bow-on rig: turn the turnbuckle, the shrouds tighten and the mast straightens. */
function TurnbuckleScene({ tension }: { tension: number }) {
  const move = useMove()
  const bow = mastBow(tension)
  const sag = shroudSag(tension)
  const gap = threadGap(tension)
  // mast from step (260,330) to masthead (260,40); the bow pushes the middle sideways
  const mast = `M260 330 Q${260 + bow * 2} 185 260 40`
  // shrouds: tang (260,70) to chainplates, sagging inward when slack
  const left = `M260 70 Q${(260 + 100) / 2 + sag} ${(70 + 330) / 2 + sag / 2} 100 330`
  const right = `M260 70 Q${(260 + 420) / 2 - sag} ${(70 + 330) / 2 + sag / 2} 420 330`
  const turns = Math.round(tension * 100)
  return (
    <svg viewBox="0 0 520 380" className="rig-x-svg" role="img" aria-label={`Bow-on view of the rig: the mast bows ${bow} units sideways and the shrouds sag ${sag} units. ${tensionWords(tension)}`}>
      <rect x="0" y="330" width="520" height="50" fill="#cfe6f3" opacity=".7" />
      <path d="M60 330 L460 330 Q440 362 400 368 L120 368 Q80 362 60 330 Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <motion.path initial={false} animate={{ d: left }} transition={move} fill="none" stroke={INK} strokeWidth="2" />
      <motion.path initial={false} animate={{ d: right }} transition={move} fill="none" stroke={INK} strokeWidth="2" />
      <motion.path initial={false} animate={{ d: mast }} transition={move} fill="none" stroke={STEEL} strokeWidth="11" strokeLinecap="round" />
      <rect x="252" y="62" width="16" height="10" rx="2" fill={DARK} stroke={INK} />
      {[100, 420].map(x => (
        <g key={x}>
          <rect x={x - 4} y="318" width="8" height="12" rx="2" fill={STEEL} stroke={INK} />
          <rect x={x - 3} y="330" width="6" height="16" rx="1.5" fill={DARK} stroke={INK} />
        </g>
      ))}
      <text x="86" y="312" textAnchor="middle" className="rig-x-t" aria-hidden="true">turnbuckle</text>
      <text x="434" y="312" textAnchor="middle" className="rig-x-t" aria-hidden="true">turnbuckle</text>
      <text x="260" y="28" textAnchor="middle" className="rig-x-t" aria-hidden="true">mast</text>
      {/* turnbuckle close-up: the body turns, the studs draw together */}
      <g aria-hidden="true" transform="translate(12 40)">
        <rect x="0" y="0" width="116" height="104" rx="12" fill="#f4f8fa" stroke={DARK} />
        <line x1="12" y1="52" x2={44 - gap / 2} y2="52" stroke={INK} strokeWidth="4" />
        <line x1={72 + gap / 2} y1="52" x2="104" y2="52" stroke={INK} strokeWidth="4" />
        <rect x={44 - gap / 2} y="38" width={28 + gap} height="28" rx="8" fill="none" stroke={INK} strokeWidth="3" />
        <motion.g initial={false} animate={{ rotate: turns * 3.6 }} transition={move} style={{ transformOrigin: '58px 52px' }}>
          <line x1="50" y1="44" x2="66" y2="44" stroke={MAG} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="50" y1="52" x2="66" y2="52" stroke={MAG} strokeWidth="2.4" strokeLinecap="round" />
        </motion.g>
        <text x="58" y="90" textAnchor="middle" className="rig-x-t">{gap === 0 ? 'threads closed' : 'threads showing'}</text>
      </g>
    </svg>
  )
}

/** Top view for the side-to-side swing; side view for the lift. */
function GooseneckScene({ swing, lift }: { swing: number; lift: number }) {
  const move = useMove()
  const top = swingEnd(swing, 120)
  const side = swingEnd(lift, 200)
  return (
    <div className="rig-x-pair">
      <svg viewBox="0 0 320 260" className="rig-x-svg" role="img" aria-label={`Seen from above: ${swingWords(swing)}`}>
        <path d="M30 130 Q60 30 170 20 Q260 18 300 70 L300 190 Q260 242 170 240 Q60 230 30 130 Z" fill="#fff" stroke={INK} strokeWidth="1.6" opacity=".85" />
        <line x1="40" y1="130" x2="300" y2="130" stroke={DARK} strokeWidth="1" strokeDasharray="4 4" />
        <motion.line initial={false} animate={{ x2: 70 + top.x, y2: 130 + top.y }} transition={move} x1="70" y1="130" stroke={STEEL} strokeWidth="9" strokeLinecap="round" />
        <circle cx="70" cy="130" r="11" fill={DARK} stroke={INK} strokeWidth="2" />
        <circle cx="70" cy="130" r="3.5" fill={MAG} />
        <text x="86" y="112" className="rig-x-t" aria-hidden="true">gooseneck</text>
        <text x="10" y="252" className="rig-x-t" aria-hidden="true">from above: swing</text>
        <text x="26" y="166" className="rig-x-t" aria-hidden="true">bow</text>
      </svg>
      <svg viewBox="0 0 320 260" className="rig-x-svg" role="img" aria-label={`From the side: ${liftWords(lift)}`}>
        <rect x="0" y="206" width="320" height="54" fill="#cfe6f3" opacity=".7" />
        <path d="M0 196 L320 196 L320 206 L0 206 Z" fill="#fff" stroke={INK} strokeWidth="1.4" />
        <rect x="64" y="20" width="12" height="176" fill={STEEL} stroke={INK} strokeWidth="1.2" />
        <motion.line initial={false} animate={{ x2: 70 + side.x, y2: 120 - side.y }} transition={move} x1="70" y1="120" stroke={STEEL} strokeWidth="9" strokeLinecap="round" />
        <circle cx="70" cy="120" r="11" fill={DARK} stroke={INK} strokeWidth="2" />
        <circle cx="70" cy="120" r="3.5" fill={MAG} />
        <text x="96" y="104" className="rig-x-t" aria-hidden="true">gooseneck</text>
        <text x="10" y="252" className="rig-x-t" aria-hidden="true">from the side: lift</text>
      </svg>
    </div>
  )
}

/** Side view: vang pulling the boom down with the main up; topping lift holding it up with the main down. */
function BoomScene({ sailUp, vang, liftHeld }: { sailUp: boolean; vang: number; liftHeld: boolean }) {
  const move = useMove()
  const s = boomState(sailUp, vang, liftHeld)
  const a = (s.deg * Math.PI) / 180
  const L = 230
  const gx = 150
  const gy = 240
  const end = { x: gx + L * Math.cos(a), y: gy - L * Math.sin(a) }
  const vangAt = { x: gx + 95 * Math.cos(a), y: gy - 95 * Math.sin(a) }
  const head = { x: gx, y: 30 }
  // slack lines hang in a curve; taut ones run straight
  const lift = s.liftTaut ? `M${head.x + 6} ${head.y + 6} L${end.x} ${end.y}` : `M${head.x + 6} ${head.y + 6} Q${(head.x + end.x) / 2 + 24} ${(head.y + end.y) / 2 + 80} ${end.x} ${end.y}`
  const vangPath = s.vangTaut ? `M${gx} 316 L${vangAt.x} ${vangAt.y}` : `M${gx} 316 Q${gx + 40} ${(316 + vangAt.y) / 2 + 22} ${vangAt.x} ${vangAt.y}`
  const twist = s.twist * 34
  const sail = sailUp ? `M${gx + 6} ${gy - 8} L${gx + 6} ${head.y + 14} Q${(end.x + gx) / 2 + 50 + twist} ${(head.y + end.y) / 2 + 20} ${end.x - 4} ${end.y - 5} Z` : `M${gx + 6} ${gy - 8} L${gx + 6} ${gy - 8} Q${gx + 20} ${gy - 8} ${gx + 6} ${gy - 8} Z`
  return (
    <svg viewBox="0 0 440 380" className="rig-x-svg" role="img" aria-label={`Side view of the boom. ${boomWords(sailUp, vang, liftHeld)}`}>
      <rect x="0" y="330" width="440" height="50" fill="#cfe6f3" opacity=".7" />
      <path d="M10 316 L430 316 L420 340 Q400 360 360 362 L90 362 Q40 360 20 336 Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <rect x="144" y="30" width="12" height="286" fill={STEEL} stroke={INK} strokeWidth="1.2" />
      <motion.path initial={false} animate={{ d: lift }} transition={move} fill="none" stroke={s.liftTaut ? MAG : DARK} strokeWidth={s.liftTaut ? 3 : 1.6} />
      <motion.path initial={false} animate={{ d: sail }} transition={move} fill="#e6f0f6" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <motion.path initial={false} animate={{ d: vangPath }} transition={move} fill="none" stroke={s.vangTaut ? MAG : DARK} strokeWidth={s.vangTaut ? 3 : 1.6} />
      <motion.line initial={false} animate={{ x2: end.x, y2: end.y }} transition={move} x1={gx} y1={gy} stroke={STEEL} strokeWidth="9" strokeLinecap="round" />
      <circle cx={gx} cy={gy} r="9" fill={DARK} stroke={INK} strokeWidth="2" />
      <text x={gx - 12} y={gy + 24} textAnchor="end" className="rig-x-t" aria-hidden="true">gooseneck</text>
      <text x={gx - 12} y="312" textAnchor="end" className="rig-x-t" aria-hidden="true">vang base</text>
      <text x={gx - 12} y="40" textAnchor="end" className="rig-x-t" aria-hidden="true">topping lift: masthead</text>
      <motion.text initial={false} animate={{ x: end.x + 10, y: end.y + 16 }} transition={move} className="rig-x-t" aria-hidden="true">boom end</motion.text>
    </svg>
  )
}

/**
 * Part B slides 8, 9, 14, 16: three things to try on the rig. Turn a turnbuckle and watch the shrouds tighten and the
 * mast straighten; swing the boom on its gooseneck; compare the boom vang (pulls the boom down) with the topping lift
 * (holds it up when the sail is down).
 */
export function RigExplorer() {
  const [tab, setTab] = useState<Tab>('turnbuckle')
  const [tension, setTension] = useState(0.35)
  const [swing, setSwing] = useState(40)
  const [lift, setLift] = useState(8)
  const [sailUp, setSailUp] = useState(true)
  const [vang, setVang] = useState(0.2)
  const [liftHeld, setLiftHeld] = useState(false)
  const turn = (d: number) => setTension(t => Math.min(1, Math.max(0, Math.round((t + d) * 100) / 100)))
  return (
    <div className="widget rig-x">
      <Segmented
        label="Rig interaction"
        value={tab}
        options={[
          { value: 'turnbuckle', label: 'Turnbuckle' },
          { value: 'gooseneck', label: 'Gooseneck' },
          { value: 'boom', label: 'Vang & topping lift' },
        ]}
        onChange={setTab}
      />
      {tab === 'turnbuckle' && (
        <>
          <TurnbuckleScene tension={tension} />
          <label className="range">
            <span>
              Turn the turnbuckle body: <strong>{tension >= 0.7 ? 'tight' : tension < 0.2 ? 'loose' : 'part-tight'}</strong>
            </span>
            <input type="range" min={0} max={100} step={5} value={Math.round(tension * 100)} onChange={e => setTension(+e.target.value / 100)} aria-valuetext={tensionWords(tension)} />
            <span className="up-scale" aria-hidden>
              <span>← unscrew: loosen</span>
              <span>screw in: tighten →</span>
            </span>
          </label>
          <div className="fx-actions">
            <button type="button" className="btn-ghost" onClick={() => turn(0.2)} disabled={tension >= 1}>Tighten</button>
            <button type="button" className="btn-ghost" onClick={() => turn(-0.2)} disabled={tension <= 0}>Loosen</button>
          </div>
          <p className="fx-readout" aria-live="polite">{tensionWords(tension)}</p>
          <p className="widget-note">You turn the frame of the turnbuckle, not the wire: that screws both ends in or out and shortens or lengthens the shroud. Rig tension is a set-up job: the owner or a rigger tunes it at the dock, with the mast straight, rather than the crew adjusting it while sailing. If a turnbuckle looks very loose or the mast looks bent, tell the skipper.</p>
        </>
      )}
      {tab === 'gooseneck' && (
        <>
          <GooseneckScene swing={swing} lift={lift} />
          <label className="range">
            <span>Swing the boom side to side: <strong>{swing === 0 ? 'centred' : `${Math.abs(swing)}° ${swing > 0 ? 'starboard' : 'port'}`}</strong></span>
            <input type="range" min={-80} max={80} step={5} value={swing} onChange={e => setSwing(+e.target.value)} aria-valuetext={swingWords(swing)} />
          </label>
          <label className="range">
            <span>Lift or drop the boom end: <strong>{lift}°</strong></span>
            <input type="range" min={-15} max={25} step={1} value={lift} onChange={e => setLift(+e.target.value)} aria-valuetext={liftWords(lift)} />
          </label>
          <p className="fx-readout" aria-live="polite">{swingWords(swing)} {liftWords(lift)}</p>
          <p className="widget-note">The gooseneck works like your elbow: your forearm swings from side to side and lifts up and down on the same joint.</p>
        </>
      )}
      {tab === 'boom' && (
        <>
          <div className="rig-x-sub"><Segmented label="Mainsail" value={sailUp ? 'up' : 'down'} options={[{ value: 'up', label: 'Main up' }, { value: 'down', label: 'Main down' }]} onChange={v => setSailUp(v === 'up')} /></div>
          <BoomScene sailUp={sailUp} vang={vang} liftHeld={liftHeld} />
          {sailUp ? (
            <label className="range">
              <span>Boom vang: <strong>{vang > 0.6 ? 'tight' : vang > 0.05 ? 'part-on' : 'off'}</strong></span>
              <input type="range" min={0} max={100} step={5} value={Math.round(vang * 100)} onChange={e => setVang(+e.target.value / 100)} aria-valuetext={boomWords(true, vang, liftHeld)} />
            </label>
          ) : (
            <div className="fx-actions">
              <button type="button" className="btn-ghost" aria-pressed={liftHeld} onClick={() => setLiftHeld(h => !h)}>
                {liftHeld ? 'Ease the topping lift' : 'Take up the topping lift'}
              </button>
            </div>
          )}
          <p className="fx-readout" aria-live="polite">{boomWords(sailUp, vang, liftHeld)}</p>
          <p className="widget-note">Vang: pulls the boom down (block and tackle from the base of the mast to part way along the boom). Topping lift: supports the end of the boom when the main is down. Different jobs, so do not mix them up.</p>
        </>
      )}
    </div>
  )
}
