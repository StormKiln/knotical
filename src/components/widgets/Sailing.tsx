import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BoatProfile } from '../../visuals/BoatProfile'
import { PARTS, type Part } from '../../content/parts'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { norm, pointOfSail, tackOf, twa } from '../../visuals/sailing'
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

/** Drag the boat around the wind to explore points of sail and tacks. */
export function PointsOfSailDial() {
  const [heading, setHeading] = useState(110)
  const ref = useRef<SVGSVGElement>(null)
  const drag = (e: React.PointerEvent) => {
    if (e.type === 'pointermove' && e.buttons !== 1) return
    const r = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    setHeading(Math.round(norm((Math.atan2(dx, -dy) * 180) / Math.PI)))
  }
  const name = pointOfSail(heading)
  const tack = tackOf(heading)
  const angle = Math.round(twa(heading))
  const sectors = [
    { from: -40, to: 40, label: 'No-go', fill: '#d2232a', op: 0.13 },
    { from: 40, to: 56, label: 'Close-hauled', fill: '#0f3a5c', op: 0.18 },
    { from: 56, to: 80, label: 'Close reach', fill: '#0f3a5c', op: 0.12 },
    { from: 80, to: 100, label: 'Beam reach', fill: '#0f3a5c', op: 0.2 },
    { from: 100, to: 160, label: 'Broad reach', fill: '#0f3a5c', op: 0.12 },
    { from: 160, to: 200, label: 'Run', fill: '#0f3a5c', op: 0.2 },
    { from: 200, to: 260, label: '', fill: '#0f3a5c', op: 0.12 },
    { from: 260, to: 280, label: '', fill: '#0f3a5c', op: 0.2 },
    { from: 280, to: 304, label: '', fill: '#0f3a5c', op: 0.12 },
    { from: 304, to: 320, label: '', fill: '#0f3a5c', op: 0.18 },
  ]
  const arc = (a: number, b: number, r: number) => {
    const p = (d: number) => [Math.sin((d * Math.PI) / 180) * r, -Math.cos((d * Math.PI) / 180) * r]
    const [x1, y1] = p(a)
    const [x2, y2] = p(b)
    return `M0 0 L${x1} ${y1} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2} Z`
  }
  return (
    <div className="widget dial">
      <svg ref={ref} viewBox="-170 -170 340 340" className="dial-svg" onPointerDown={drag} onPointerMove={drag} role="slider" aria-label="Boat heading relative to the wind" aria-valuenow={heading} aria-valuemin={0} aria-valuemax={359} aria-valuetext={`${name}${tack === 'none' ? '' : `, ${tack} tack`}, heading ${heading} degrees`} tabIndex={0} onKeyDown={e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setHeading(h => norm(h + 5))
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setHeading(h => norm(h - 5))
      }}>
        <circle r="160" fill="#e6f1f8" />
        {sectors.map((s, i) => (
          <path key={i} d={arc(s.from, s.to, 150)} fill={s.fill} opacity={s.op} />
        ))}
        <circle r="150" fill="none" stroke="#7fb3d5" />
        {[
          ['Close-hauled', 48],
          ['Close reach', 68],
          ['Beam reach', 90],
          ['Broad reach', 130],
          ['Run', 180],
        ].map(([l, a]) => (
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
        <motion.g animate={{ rotate: 0 }}>
          <line x1="0" y1="0" x2={Math.sin((heading * Math.PI) / 180) * 150} y2={-Math.cos((heading * Math.PI) / 180) * 150} stroke="#b0157a" strokeWidth="2" strokeDasharray="4 5" />
          <circle cx={Math.sin((heading * Math.PI) / 180) * 150} cy={-Math.cos((heading * Math.PI) / 180) * 150} r="9" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
        </motion.g>
        <TopBoat heading={heading} scale={2.4} />
      </svg>
      <div className="dial-readout" aria-live="polite">
        <p className="dial-pos">{name}</p>
        <p>
          {tack === 'none' ? 'Head to wind or dead downwind' : <>On <strong className={tack}>{tack} tack</strong></>}, with the wind {angle}° off the bow
        </p>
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
