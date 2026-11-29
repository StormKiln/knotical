import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { BEARING_STEPS, bearingPreset, bearingSeries, type BearingPreset, type BearingSample } from '../../visuals/bearing'
import { CHANNEL, CHANNEL_STEPS, channelAt, stepAt, type SceneBoat } from '../../visuals/channelScene'
import { Can, Nun } from '../../visuals/Channel'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { Segmented } from '../ui'
import { useOnScreen } from '../../lib/motion'

/** 0..1 progress that loops every `ms` (holding a moment at the end); stopped when `run` is false. */
function useLoop(ms: number, run: boolean, restart: unknown) {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!run) return
    let raf = 0
    let t0 = performance.now()
    const tick = (now: number) => {
      const u = (now - t0) / ms
      if (u > 1.15) t0 = now
      setT(Math.min(1, Math.max(0, u)))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [ms, run, restart])
  return run ? t : null
}

const SEA = (
  <>
    {[...Array(8)].map((_, i) => (
      <path key={i} d={`M${(i * 97) % 380} ${30 + ((i * 61) % 240)} q10 -5 20 0 t20 0`} fill="none" stroke="#7fb3d5" strokeWidth="1.3" />
    ))}
  </>
)

/* ---------- Steady bearing (Rule 7) ---------- */

const STILLS = [0, 0.45, 0.85]

function TopDown({ series, shown, preset }: { series: BearingSample[]; shown: number[]; preset: BearingPreset }) {
  const { you, other } = bearingPreset(preset)
  const last = series[shown[shown.length - 1]]
  return (
    <svg viewBox="0 0 400 290" className="row-view bearing-top" aria-hidden="true">
      <rect width="400" height="290" rx="12" fill="#cfe6f3" />
      {SEA}
      <WindArrow x={30} y={14} len={48} />
      {shown.map((i, k) => {
        const s = series[i]
        const ghost = k < shown.length - 1
        return (
          <g key={i} opacity={ghost ? 0.35 : 1}>
            <line x1={s.you.x} y1={s.you.y} x2={s.other.x} y2={s.other.y} stroke={preset === 'collision' ? '#d2232a' : '#1f8a4c'} strokeWidth={ghost ? 1.5 : 2.5} strokeDasharray="6 5" />
            {ghost && (
              <>
                <circle cx={s.you.x} cy={s.you.y} r="4" fill="#0f3a5c" />
                <circle cx={s.other.x} cy={s.other.y} r="4" fill="#0f3a5c" />
              </>
            )}
          </g>
        )
      })}
      <TopBoat x={last.other.x} y={last.other.y} heading={other.heading} label="B" scale={0.9} />
      <circle cx={last.you.x} cy={last.you.y} r="30" fill="none" stroke="#b0157a" strokeWidth="2.5" />
      <TopBoat x={last.you.x} y={last.you.y} heading={you.heading} label="A" scale={0.9} />
      <text x={last.you.x + 34} y={last.you.y + 26} fontSize="13" fontWeight="700" fill="#b0157a" fontFamily="IBM Plex Sans Condensed">
        You
      </text>
      <g transform="translate(392 22)">
        <rect x={-150} y={-14} width="150" height="24" rx="12" fill={preset === 'collision' ? '#d2232a' : '#176c3b'} />
        <text x={-75} y={3} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="IBM Plex Sans Condensed">
          {preset === 'collision' ? 'Risk of collision' : 'Bearing changing'}
        </text>
      </g>
    </svg>
  )
}

/** Looking forward from the helm: the other boat against a stanchion on your starboard bow. */
function HelmView({ s, stanchion, frames }: { s: BearingSample; stanchion: number; frames?: BearingSample[] }) {
  const xOf = (rel: number) => 200 + (rel > 180 ? rel - 360 : rel) * 2.1
  const sail = (b: BearingSample, opacity = 1) => {
    const h = Math.max(10, Math.min(70, 3600 / b.range))
    const x = xOf(b.relative)
    return (
      <g opacity={opacity}>
        <path d={`M${x} ${62 - h} L${x + h * 0.42} 60 L${x - h * 0.08} 60 Z`} fill="#fff" stroke="#1c2733" strokeWidth="1.2" />
        <path d={`M${x - h * 0.3} 60 L${x + h * 0.5} 60 L${x + h * 0.4} ${60 + h * 0.12} L${x - h * 0.22} ${60 + h * 0.12} Z`} fill="#0f3a5c" />
      </g>
    )
  }
  const sx = xOf(stanchion)
  return (
    <svg viewBox="0 0 400 130" className="helm-view" aria-hidden="true">
      <rect width="400" height="62" fill="#e8f2f8" />
      <rect y="60" width="400" height="70" fill="#9ec9e2" />
      {frames?.map((f, i) => (
        <g key={i}>{sail(f, 0.3 + (0.7 * i) / frames.length)}</g>
      ))}
      {sail(s)}
      {/* your boat: foredeck, lifeline and one stanchion */}
      <path d="M0 130 L0 112 Q200 88 400 112 L400 130 Z" fill="#f4f1ea" stroke="#1c2733" strokeWidth="1.5" />
      <line x1="0" y1="76" x2="400" y2="70" stroke="#1c2733" strokeWidth="1.5" />
      <rect x={sx - 3} y="62" width="6" height="44" rx="2" fill="#7c8a96" stroke="#1c2733" strokeWidth="1" />
      <text x="8" y="16" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        From your helm, looking forward
      </text>
    </svg>
  )
}

function SteadyBearingScene() {
  const [preset, setPreset] = useState<BearingPreset>('collision')
  const reduce = useReducedMotion() ?? false
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const t = useLoop(7000, !reduce && onScreen, preset)
  const { you, other } = bearingPreset(preset)
  const series = bearingSeries(you, other, BEARING_STEPS)
  const idx = (u: number) => Math.round(u * (series.length - 1))
  const now = t === null ? series.length - 1 : idx(t)
  const marks = reduce ? STILLS.map(idx) : [0, 1, 2, 3, 4].map(k => idx(k / 4)).filter(i => i < now).concat(now)
  const first = series[0]
  const s = series[now]
  const change = Math.round(s.relative - first.relative)
  const desc =
    preset === 'collision'
      ? 'Collision course: the other boat stays lined up with the same stanchion while it gets bigger. The bearing line keeps the same angle as the range closes: risk of collision.'
      : 'Will pass clear: the other boat moves aft against the stanchion as it closes. The bearing line swings: it will pass astern.'
  return (
    <div ref={onScreenRef}>
      <Segmented
        label="What the other boat does"
        value={preset}
        onChange={setPreset}
        options={[
          { value: 'collision', label: 'Collision course' },
          { value: 'clear', label: 'Will pass clear' },
        ]}
      />
      <figure className="bearing-figure" role="img" aria-label={desc}>
        <TopDown series={series} shown={marks} preset={preset} />
        {reduce ? (
          <div className="helm-stills">
            {STILLS.map(u => (
              <HelmView key={u} s={series[idx(u)]} stanchion={first.relative} />
            ))}
          </div>
        ) : (
          <HelmView s={s} stanchion={first.relative} />
        )}
      </figure>
      <p className="widget-note" aria-live="polite">
        {preset === 'collision' ? `Bearing steady (moved ${Math.abs(change)}°) while the range closes from ${Math.round(first.range)} to ${Math.round(s.range)}: risk of collision. Act early (Rule 8).` : `Bearing has moved ${Math.abs(change)}° aft: it will pass astern of you. Keep watching: with a big ship or at close range, even a changing bearing can be risky (Rule 7(d)).`}
      </p>
    </div>
  )
}

/* ---------- Narrow channel (Rules 9 and 13) ---------- */

function SceneBoatView({ b }: { b: SceneBoat }) {
  if (b.type === 'ship')
    return (
      <g transform={`translate(${b.x} ${b.y}) rotate(${b.heading})`}>
        <path d="M0 -55 C9 -44 12 -28 12 -18 L12 50 Q0 56 -12 50 L-12 -18 C-12 -28 -9 -44 0 -55 Z" fill="#7a2e2e" stroke="#1c2733" strokeWidth="1.5" />
        <rect x="-9" y="28" width="18" height="16" rx="2" fill="#f4f1ea" stroke="#1c2733" strokeWidth="1" />
        {[-28, -10, 8].map(y => (
          <rect key={y} x="-8" y={y} width="16" height="14" fill="#d9a441" stroke="#1c2733" strokeWidth="0.8" />
        ))}
      </g>
    )
  return <TopBoat x={b.x} y={b.y} heading={b.heading} type={b.type} label={b.label} scale={0.7} hull={b.type === 'power' ? '#fdf1d8' : '#ffffff'} />
}

function ChannelScene() {
  const reduce = useReducedMotion() ?? false
  const [still, setStill] = useState<number | null>(null)
  const [restart, setRestart] = useState(0)
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const playing = !reduce && still === null
  const loop = useLoop(14000, playing && onScreen, restart)
  const t = loop ?? (still === null ? 0.6 : CHANNEL_STEPS[still].from + 0.06)
  const step = stepAt(t)
  const boats = channelAt(t)
  return (
    <div ref={onScreenRef}>
      <svg viewBox="0 0 400 300" className="row-view channel-scene" role="img" aria-label={`A buoyed channel: ${CHANNEL_STEPS[step].title}. ${CHANNEL_STEPS[step].text}`}>
        <rect width="400" height="300" rx="12" fill="#cfe6f3" />
        <rect x={CHANNEL.left} width={CHANNEL.right - CHANNEL.left} height="300" fill="#a9d0e8" />
        {SEA}
        {[40, 120, 200, 280].map(y => (
          <g key={y}>
            <Can x={CHANNEL.left - 8} y={y} />
            <Nun x={CHANNEL.right + 8} y={y} />
          </g>
        ))}
        <WindArrow x={30} y={14} len={44} />
        <text x="392" y="18" textAnchor="end" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
          Upstream ↑ (red buoys on the right going up)
        </text>
        {boats.map(b => (
          <SceneBoatView key={b.id} b={b} />
        ))}
      </svg>
      <ol className="channel-steps">
        {CHANNEL_STEPS.map((s, i) => (
          <li key={s.title} className={i === step ? 'on' : ''} aria-current={i === step ? 'step' : undefined}>
            <button type="button" aria-pressed={still === i} onClick={() => setStill(still === i ? null : i)}>
              <strong>{s.title}.</strong> {s.text}
            </button>
          </li>
        ))}
      </ol>
      {!reduce && still !== null && (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setStill(null)
            setRestart(r => r + 1)
          }}
        >
          Play the whole scene
        </button>
      )}
    </div>
  )
}

/** Rule 7 (steady bearing) and Rules 9 and 13 (narrow channel, overtaking): two animated scenes. */
export function SteadyBearing() {
  const [scene, setScene] = useState<'bearing' | 'channel'>('bearing')
  return (
    <div className="widget steady-bearing">
      <Segmented
        label="Which scene"
        value={scene}
        onChange={setScene}
        options={[
          { value: 'bearing', label: 'Steady bearing (Rule 7)' },
          { value: 'channel', label: 'Narrow channel (Rules 9, 13)' },
        ]}
      />
      {scene === 'bearing' ? <SteadyBearingScene /> : <ChannelScene />}
    </div>
  )
}
