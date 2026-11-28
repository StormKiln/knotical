import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BoatProfile } from '../../visuals/BoatProfile'
import { PARTS, type Part } from '../../content/parts'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { BANDS, NO_GO, bandOf, norm, pointOfSail, tackOf, trim, twa } from '../../visuals/sailing'
import { sailAngle } from '../../visuals/windGeometry'
import { Segmented } from '../ui'

const GROUPS: { value: Part['group'] | 'all'; label: string }[] = [
  { value: 'hull', label: 'Hull' },
  { value: 'deck', label: 'Deck' },
  { value: 'rig', label: 'Rigging' },
  { value: 'sail', label: 'Sails' },
  { value: 'all', label: 'All' },
]

/** Park the name card in the corner of the diagram farthest from the part it describes. */
function cardCorner(p: Part) {
  const right = (p.x - 80) / 680 < 0.5
  const bottom = (p.y - 20) / 590 < 0.5
  return `${bottom ? 'b' : 't'}${right ? 'r' : 'l'}`
}

export function AnatomyExplorer() {
  const [active, setActive] = useState<string | null>('hull')
  const [group, setGroup] = useState<Part['group'] | 'all'>('hull')
  const part = PARTS.find(p => p.id === active)
  const list = PARTS.filter(p => group === 'all' || p.group === group)
  const shown = useMemo(() => new Set(list.map(p => p.id)), [list])
  const pickGroup = (g: Part['group'] | 'all') => {
    setGroup(g)
    setActive(PARTS.find(p => g === 'all' || p.group === g)?.id ?? null)
  }
  return (
    <div className="widget anatomy">
      <div className="anatomy-stage">
        <BoatProfile active={active} onPick={setActive} show={shown} />
        <AnimatePresence mode="wait">
          {part && (
            <motion.div key={part.id} className="anatomy-card" data-corner={cardCorner(part)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
              <p className="anatomy-name">{part.name}</p>
              <p>{part.def}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="anatomy-list">
        <Segmented label="Filter parts" value={group} options={GROUPS} onChange={pickGroup} />
        <div className="chips">
          {list.map(p => (
            <button key={p.id} className={`chip${active === p.id ? ' on' : ''}`} onClick={() => setActive(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Dial sectors, mirrored either side of the wind, straight from the band table in sailing.ts. */
const DIAL_SECTORS = BANDS.flatMap((b, i) => {
  if (b.from === 0) return [{ from: -NO_GO, to: NO_GO, fill: '#d2232a', op: 0.13 }]
  const op = b.name === 'Close-hauled' ? 0.3 : i % 2 ? 0.2 : 0.12
  return [
    { from: b.from, to: b.to, fill: '#0f3a5c', op },
    { from: -b.to, to: -b.from, fill: '#0f3a5c', op },
  ]
})

/** Where each band's name sits on the dial: its middle, nudged off the thin close-hauled band and the stern. */
const DIAL_LABELS = BANDS.filter(b => b.from > 0).map(b => [b.short, b.name === 'Running' ? 180 : b.name === 'Close-hauled' ? b.to - 1 : (b.from + b.to) / 2] as const)

/** Drag the boat around the wind to explore points of sail and tacks. */
export function PointsOfSailDial() {
  const [heading, setHeading] = useState(110)
  const [wing, setWing] = useState(false)
  const ref = useRef<SVGSVGElement>(null)
  const drag = (e: React.PointerEvent) => {
    if (e.type === 'pointermove' && e.buttons !== 1) return
    const r = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    setHeading(Math.round(norm((Math.atan2(dx, -dy) * 180) / Math.PI)))
  }
  const band = bandOf(heading)
  const name = band.name
  const tack = tackOf(heading)
  const angle = Math.round(twa(heading))
  const nearRun = angle >= 160
  const wingOnWing = wing && nearRun
  const sail = sailAngle(heading)
  const arc = (a: number, b: number, r: number) => {
    const p = (d: number) => [Math.sin((d * Math.PI) / 180) * r, -Math.cos((d * Math.PI) / 180) * r]
    const [x1, y1] = p(a)
    const [x2, y2] = p(b)
    return `M0 0 L${x1} ${y1} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2} Z`
  }
  return (
    <div className="widget dial">
      <svg ref={ref} viewBox="-170 -170 340 340" className="dial-svg" onPointerDown={drag} onPointerMove={drag} role="slider" aria-label="Boat heading relative to the wind" aria-valuenow={heading} aria-valuemin={0} aria-valuemax={359} aria-valuetext={`${name}${tack === 'none' ? '' : `, ${tack} tack`}, wind ${angle} degrees off the bow`} tabIndex={0} onKeyDown={e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setHeading(h => norm(h + 5))
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setHeading(h => norm(h - 5))
      }}>
        <circle r="160" fill="#e6f1f8" />
        {DIAL_SECTORS.map((s, i) => (
          <path key={i} d={arc(s.from, s.to, 150)} fill={s.fill} opacity={s.op} />
        ))}
        <circle r="150" fill="none" stroke="#7fb3d5" />
        {DIAL_LABELS.map(([l, a]) => (
          <g key={l as string}>
            {[a as number, -(a as number)].map(d => (
              <text key={d} x={Math.sin((d * Math.PI) / 180) * 128} y={-Math.cos((d * Math.PI) / 180) * 128 + 4} textAnchor="middle" className="dial-label">
                {l === 'Run' && d < 0 ? '' : l}
              </text>
            ))}
          </g>
        ))}
        <text y="-128" textAnchor="middle" className="dial-label nogo">
          No-go zone
        </text>
        <WindArrow x={-150} y={-168} len={42} />
        <text x="-166" y="164" className="dial-label tack-half stbd-half">
          Starboard tack
        </text>
        <text x="166" y="164" textAnchor="end" className="dial-label tack-half port-half">
          Port tack
        </text>
        <motion.g animate={{ rotate: 0 }}>
          <line x1="0" y1="0" x2={Math.sin((heading * Math.PI) / 180) * 150} y2={-Math.cos((heading * Math.PI) / 180) * 150} stroke="#b0157a" strokeWidth="2" strokeDasharray="4 5" />
          <circle cx={Math.sin((heading * Math.PI) / 180) * 150} cy={-Math.cos((heading * Math.PI) / 180) * 150} r="9" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
        </motion.g>
        <TopBoat heading={heading} scale={2.4} wingOnWing={wingOnWing} />
      </svg>
      <div className="dial-readout" aria-live="polite">
        <p className="dial-pos">{name}</p>
        <p className="dial-range">{band.range}</p>
        <p>
          {tack === 'none' ? (angle === 0 ? 'Head to wind' : <>Dead downwind: the tack is named opposite the boom, so <strong className={trim(heading).side > 0 ? 'port' : 'starboard'}>{trim(heading).side > 0 ? 'port' : 'starboard'} tack</strong></>) : <>On <strong className={tack}>{tack} tack</strong></>}, with the wind {angle}° off the bow
        </p>
        <p>{sail === 0 ? 'Sails flapping, no drive.' : <>Sails eased about {sail}° off the centreline{wingOnWing ? ', jib out on the other side: wing on wing' : ''}.</>}</p>
        {nearRun && (
          <label className="dial-wing">
            <input type="checkbox" checked={wing} onChange={e => setWing(e.target.checked)} /> Wing on wing (jib on the opposite side)
          </label>
        )}
        <p className="hint">Drag the magenta handle around the circle, or use the arrow keys.</p>
        <div className="chips">
          {[
            ['Starboard close-hauled', 314],
            ['Port beam reach', 90],
            ['Starboard broad reach', 228],
            ['Run', 180],
            ['In irons', 0],
          ].map(([l, h]) => (
            <button key={l as string} className="chip" onClick={() => setHeading(h as number)}>
              {l}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Animated comparison of tacking (bow through the wind) and gybing (stern through the wind). */
export function TackGybeDemo() {
  const [mode, setMode] = useState<'tack' | 'gybe'>('tack')
  const [h, setH] = useState(45)
  const reduce = useReducedMotion()
  useEffect(() => {
    const start = mode === 'tack' ? 45 : 140
    const end = mode === 'tack' ? -45 : 220
    if (reduce) return
    let raf = 0
    let t0 = 0
    const dur = 4200
    const loop = (t: number) => {
      if (!t0) t0 = t
      const p = ((t - t0) % (dur * 2)) / dur
      const f = p < 1 ? p : 2 - p
      const e = f < 0.25 ? 0 : f > 0.75 ? 1 : (1 - Math.cos(Math.PI * ((f - 0.25) / 0.5))) / 2
      setH(start + (end - start) * e)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, reduce])
  const heading = reduce ? (mode === 'tack' ? 45 : 140) : h
  return (
    <div className="widget tackgybe">
      <Segmented
        label="Manoeuvre"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'tack', label: 'Tacking' },
          { value: 'gybe', label: 'Gybing' },
        ]}
      />
      <svg viewBox="-140 -120 280 240" className="tg-svg" role="img" aria-label={mode === 'tack' ? 'A boat tacking: bow turns through the wind' : 'A boat gybing: stern turns through the wind'}>
        <rect x="-140" y="-120" width="280" height="240" rx="12" fill="#cfe6f3" />
        <WindArrow x={-120} y={-110} len={46} />
        <TopBoat heading={norm(heading)} scale={2.6} />
        <text x="0" y="108" textAnchor="middle" className="dial-label">
          {pointOfSail(norm(heading)) === 'In irons (no-go zone)' ? 'Bow passing through the wind' : `${tackOf(norm(heading))} tack`}
        </text>
      </svg>
      <p className="hint">
        {mode === 'tack'
          ? 'Tacking: the bow passes through the wind. Commands: “Ready about” / “Ready” / “Helm’s a-lee”.'
          : 'Gybing: the stern passes through the wind and the boom swings across fast. Commands: “Ready to gybe” / “Ready” / “Gybe-ho”. Sheet the main in first and keep heads down.'}
      </p>
    </div>
  )
}
