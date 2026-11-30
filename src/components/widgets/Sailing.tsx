import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BoatProfile } from '../../visuals/BoatProfile'
import { DECK_PARTS, PARTS, RIG_FRONT_PARTS, type Part } from '../../content/parts'
import { DeckPlan } from '../../visuals/DeckPlan'
import { RigFront } from '../../visuals/RigFront'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { BANDS, NO_GO, bandOf, norm, tackOf, trim, twa } from '../../visuals/sailing'
import { sailAngle } from '../../visuals/windGeometry'
import { useTouchSafeDrag } from '../../lib/touchDrag'
import { Segmented } from '../ui'
import { StableSlot } from '../StableSlot'
import { LiveReadout } from '../LiveReadout'
import { lazy3d, useView3D } from '../../three/lazy3d'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import '../../pos3d.css'

/* three.js loads only when the 3D boat first shows (#433) */
const PointsOfSail3D = lazy3d(() => import('../../visuals/PointsOfSail3DScene'))

const GROUPS: { value: Part['group'] | 'all'; label: string }[] = [
  { value: 'hull', label: 'Hull' },
  { value: 'deck', label: 'Deck' },
  { value: 'rig', label: 'Rigging' },
  { value: 'sail', label: 'Sails' },
  { value: 'all', label: 'All' },
]

type View = 'side' | 'top' | 'front'

const VIEWS: Record<View, { label: string; parts: readonly Part[]; box: [x: number, y: number, w: number, h: number] }> = {
  side: { label: 'Side', parts: PARTS, box: [80, 20, 680, 590] },
  top: { label: 'Top', parts: DECK_PARTS, box: [0, 0, 840, 360] },
  front: { label: 'Bow-on', parts: RIG_FRONT_PARTS, box: [0, 0, 520, 640] },
}

/**
 * Tap the dots (or the names) to learn the parts. With more than one view, a Side / Top / Bow-on switch picks the
 * diagram; the side view keeps its Hull / Deck / Rigging / Sails filter.
 */
export function AnatomyExplorer({ views = ['side', 'top'], group: initialGroup = 'hull' }: { views?: View[]; group?: Part['group'] | 'all' }) {
  const [view, setView] = useState<View>(views[0])
  const [group, setGroup] = useState<Part['group'] | 'all'>(initialGroup)
  const parts = VIEWS[view].parts
  const filtered = view === 'side'
  const list = parts.filter(p => !filtered || group === 'all' || p.group === group)
  const [active, setActive] = useState<string | null>(list[0]?.id ?? null)
  const part = parts.find(p => p.id === active)
  const shown = useMemo(() => new Set(list.map(p => p.id)), [list])
  const pickGroup = (g: Part['group'] | 'all') => {
    setGroup(g)
    setActive(PARTS.find(p => g === 'all' || p.group === g)?.id ?? null)
  }
  const pickView = (v: View) => {
    setView(v)
    // keep the same part selected when the new view shows it too
    const next = VIEWS[v].parts
    const keep = next.find(p => p.id === active && (v !== 'side' || group === 'all' || p.group === group))
    setActive(keep?.id ?? (v === 'side' ? PARTS.find(p => group === 'all' || p.group === group)?.id : next[0]?.id) ?? null)
  }
  const diagram = { active, onPick: setActive, show: shown }
  return (
    <div className="widget anatomy" data-view={view}>
      {views.length > 1 && <Segmented label="View" value={view} options={views.map(v => ({ value: v, label: VIEWS[v].label }))} onChange={pickView} />}
      <div className="anatomy-stage">
        {view === 'side' ? <BoatProfile {...diagram} /> : view === 'top' ? <DeckPlan {...diagram} /> : <RigFront {...diagram} />}
      </div>
      {/* the card sits under the diagram, never over a hotspot; the hidden copies of every card in this view size the
          slot to the longest one, so the chips below don't jump as the selection changes (#278, #279) */}
      <StableSlot
        className="anatomy-card-slot"
        sizes={parts.map(p => (
          <div key={p.id} className="anatomy-card">
            <p className="anatomy-name">{p.name}</p>
            <p>{p.def}</p>
          </div>
        ))}
      >
        <AnimatePresence mode="wait">
          {part && (
            <motion.div key={`${view}-${part.id}`} className="anatomy-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
              <p className="anatomy-name">{part.name}</p>
              <p>{part.def}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </StableSlot>
      <div className="anatomy-list">
        {filtered && <Segmented label="Filter parts" value={group} options={GROUPS} onChange={pickGroup} />}
        <div className="chips">
          {list.map(p => (
            <button key={p.id} className={`chip${active === p.id ? ' on' : ''}`} aria-pressed={active === p.id} onClick={() => setActive(p.id)}>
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

/**
 * Drag the boat around the wind to explore points of sail and tacks. Where WebGL works, a 3D boat seen from astern
 * follows the dial (#433): the boom and jib trim as trim() says, the hull heels (illustratively, never in words) and
 * the sails luff in irons. The dial alone is the default under reduced motion or the Pause switch, and the fallback
 * without WebGL or if the 3D scene fails (the Boat view switch then goes for good).
 */
export function PointsOfSailDial() {
  const [heading, setHeading] = useState(110)
  const [wing, setWing] = useState(false)
  const [view, setView, can3d, on3dError] = useView3D()
  const [resetKey, setResetKey] = useState(0)
  const reduce = useReducedMotion()
  // the sails' flapping in irons loops every frame: only while the 3D boat is on screen (#297)
  const [panel, live] = useOnScreen<HTMLDivElement>()
  const ref = useRef<SVGSVGElement>(null)
  const drag = (e: React.PointerEvent) => {
    if (e.type === 'pointermove' && e.buttons !== 1) return
    const r = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    setHeading(Math.round(norm((Math.atan2(dx, -dy) * 180) / Math.PI)))
  }
  const touch = useTouchSafeDrag(drag, '.drag-handle', ref)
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
      <svg ref={ref} viewBox="-170 -170 340 340" className="dial-svg" {...touch} role="slider" aria-label="Boat heading relative to the wind" aria-valuenow={heading} aria-valuemin={0} aria-valuemax={359} aria-valuetext={`${name}${tack === 'none' ? '' : `, ${tack} tack`}, wind ${angle} degrees off the bow`} tabIndex={0} onKeyDown={e => {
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
          <g className="drag-handle">
            <circle cx={Math.sin((heading * Math.PI) / 180) * 150} cy={-Math.cos((heading * Math.PI) / 180) * 150} r="24" fill="transparent" />
            <circle cx={Math.sin((heading * Math.PI) / 180) * 150} cy={-Math.cos((heading * Math.PI) / 180) * 150} r="9" fill="#b0157a" stroke="#fff" strokeWidth="3" className="dial-handle" />
          </g>
        </motion.g>
        <TopBoat heading={heading} scale={2.4} wingOnWing={wingOnWing} />
      </svg>
      <div className="dial-side">
        <div className="chips dial-presets" role="group" aria-label="Preset headings">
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
        <LiveReadout className="dial-readout">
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
        </LiveReadout>
        <p className="hint">Drag the magenta handle around the circle, or use the arrow keys.</p>
        {can3d && <Segmented label="Boat view" value={view} onChange={setView} options={[{ value: 'flat', label: 'Dial' }, { value: '3d', label: 'Dial and 3D boat' }]} />}
      </div>
      {view === '3d' && (
        <div ref={panel} className="pos-3d-panel">
          <PointsOfSail3D heading={heading} wingOnWing={wingOnWing} reduce={!!reduce} live={live} resetKey={resetKey} label={boat3dLabel(heading, wingOnWing)} onError={on3dError} fallback={null} />
          <div className="pos-3d-foot">
            <p className="hint">
              The boat starts seen from dead astern, so port is on the left and starboard on the right, and the navy arrow on the water shows the wind; drag (sideways on a touch screen) to turn the view. The wind pushes sideways on the sails and hull, and the boom and sails swing out to leeward. The heel is only illustrative, not to scale. In irons the sails flap and give no drive.
            </p>
            <button type="button" className="btn-ghost" onClick={() => setResetKey(k => k + 1)}>
              Reset view
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** What the 3D boat shows, for screen readers. */
export function boat3dLabel(heading: number, wingOnWing: boolean) {
  const t = trim(heading)
  const side = t.side > 0 ? 'starboard' : 'port'
  const other = t.side > 0 ? 'port' : 'starboard'
  const tack = tackOf(heading)
  const what = t.luffing ? 'sails flapping on the centreline, no drive' : `boom out to ${side}${wingOnWing ? `, jib out to ${other}: wing on wing` : ' with the jib'}`
  return `3D boat, seen at first from dead astern: ${bandOf(heading).name}${tack === 'none' ? '' : `, ${tack} tack`}, ${what}. Drag to turn it.`
}
