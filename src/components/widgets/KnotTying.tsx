import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { KNOTS, type Knot } from '../../content/knots'
import { KnotFigure } from '../../visuals/KnotSteps'
import { KNOT_DRAWINGS, type KnotId } from '../../visuals/knotShapes'
import { mirrorShape } from '../../visuals/knot3d'
import { lazy3d, useView3D, type View } from '../../three/lazy3d'
import { Segmented } from '../ui'
import '../../knot3d.css'
import { KnotTimer, type KnotTimerHandle } from './Seamanship'
import { useFocusRescue } from '../../lib/useFocusRescue'

export const DRAWN = KNOTS.filter((k): k is Knot & { id: KnotId; steps: string[] } => k.id in KNOT_DRAWINGS && !!k.steps)
const isDrawn = (id: string) => DRAWN.some(k => k.id === id)

/* three.js loads only when the 3D view first shows (#431) */
const Knot3D = lazy3d(() => import('../../visuals/Knot3DScene'))

const PLAY_MS = 2600
const TURN = Math.PI / 4
const GROW_MS = 1100

/**
 * Grow the working end from one cut to the next, frame by frame. Between animations (and always under reduced
 * motion) the target is shown as it is.
 */
function useGrow(target: number[], key: string, reduce: boolean | null) {
  // tagged with the target it grows towards: a growth cut short (by a change of shape, or Next then Prev) is never
  // shown once the target has changed, even if the shape comes back
  const [anim, setAnim] = useState<{ target: number[]; cuts: number[] } | null>(null)
  const prev = useRef<{ key: string; cuts: number[] } | null>(null)
  useEffect(() => {
    const from = prev.current
    prev.current = { key, cuts: target }
    if (reduce || !from || from.key !== key || from.cuts.length !== target.length) return
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const f = Math.min(1, (now - t0) / GROW_MS)
      const e = 1 - Math.pow(1 - f, 3)
      const cur = target.map((t, i) => from.cuts[i] + (t - from.cuts[i]) * e)
      prev.current = { key, cuts: cur }
      setAnim(f < 1 ? { target, cuts: cur } : null)
      if (f < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, key, reduce])
  return anim && anim.target === target && !reduce ? anim.cuts : target
}

export interface KnotViewProps {
  /** 3D or the drawing, and whether 3D is available at all */
  view: View
  onView: (v: View) => void
  can3d: boolean
  mirror: boolean
  onMirror: (on: boolean) => void
  /** the 3D scene failed to load or draw: the widget falls back to the drawing for good */
  on3dError: () => void
}

/**
 * A drawn, animated step-through for one knot: pick a knot, Prev / Next / Play, and race the clock. Where WebGL
 * works it shows the rope in 3D (#431), which the student can turn to see from any side, or mirror.
 */
export function KnotTying({ id, onRace, view = 'flat', onView = () => {}, can3d = false, mirror = false, onMirror = () => {}, on3dError }: { id: KnotId; onRace: (id: KnotId) => void } & Partial<KnotViewProps>) {
  const reduce = useReducedMotion()
  const [yaw, setYaw] = useState(0)
  const [resetKey, setResetKey] = useState(0)
  const k = DRAWN.find(x => x.id === id)!
  const d = KNOT_DRAWINGS[id]
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const n = d.steps.length
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root)
  useEffect(() => {
    if (!playing) return
    const t = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 >= n - 1) setPlaying(false)
    }, PLAY_MS)
    return () => window.clearTimeout(t)
  }, [playing, step, n])

  const frame = d.steps[step]
  const drawn = d.shapes[frame.shape]
  const shape = useMemo(() => (mirror ? mirrorShape(drawn) : drawn), [drawn, mirror])
  // a full cut list for the frame, so a strand that isn't cut still animates from where it was
  const targetKey = shape.strands.map((st, i) => frame.cuts?.[i] ?? st.pts.length - 1).join(',')
  const target = useMemo(() => targetKey.split(',').map(Number), [targetKey])
  const cuts = useGrow(target, `${id}:${frame.shape}`, reduce)
  const nextFrame = d.steps[step + 1]
  const next =
    nextFrame && nextFrame.shape === frame.shape
      ? shape.strands
          .map((st, i) => ({ strand: i, to: nextFrame.cuts?.[i] ?? st.pts.length - 1, from: target[i] }))
          .find(x => x.to > x.from + 0.01) ?? null
      : null

  const label = `${k.name}${mirror ? ' (mirror image)' : ''}, step ${step + 1} of ${n}: ${k.steps[step]}`

  return (
    <div ref={root} className="widget knot-tying">
      <div className="knot-stage">
        {view === '3d' ? (
          <Knot3D shape={drawn} cuts={cuts} next={next} mirror={mirror} yaw={yaw} resetKey={resetKey} reduce={reduce} label={`${label}. 3D view: drag to turn it.`} onError={on3dError} fallback={<KnotFigure shape={shape} cuts={cuts} next={next} label={label} />} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${id}:${frame.shape}`} className="knot-frame" initial={reduce ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0, scale: 0.97 }} transition={{ duration: 0.3 }}>
              <KnotFigure shape={shape} cuts={cuts} next={next} label={label} />
            </motion.div>
          </AnimatePresence>
        )}
        <ol className="knot-dots" aria-hidden="true">
          {d.steps.map((_, i) => (
            <li key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />
          ))}
        </ol>
      </div>
      <p className="knot-say" aria-live="polite">
        <span className="knot-step-n">
          Step {step + 1} of {n}
        </span>{' '}
        {k.steps[step]}
      </p>
      <div className="knot-controls">
        <button type="button" className="btn-ghost" onClick={() => {
            setPlaying(false)
            setStep(s => Math.max(0, s - 1))
          }} disabled={step === 0}>
          ← Prev
        </button>
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={playing}
          data-focus-fallback
          onClick={() => {
            if (playing) {
              setPlaying(false)
              return
            }
            if (step >= n - 1) setStep(0)
            setPlaying(true)
          }}
        >
          {playing ? 'Pause' : step >= n - 1 ? 'Play again' : 'Play'}
        </button>
        <button type="button" className="btn" onClick={() => {
            setPlaying(false)
            setStep(s => Math.min(n - 1, s + 1))
          }} disabled={step >= n - 1}>
          Next →
        </button>
        <button type="button" className="btn-ghost knot-race" onClick={() => onRace(id)}>
          Race the clock
        </button>
      </div>
      <div className="knot-view">
        {can3d && <Segmented label="View" value={view} onChange={onView} options={[{ value: '3d', label: '3D' }, { value: 'flat', label: 'Drawing' }]} />}
        <button type="button" className="btn-ghost" aria-pressed={mirror} onClick={() => onMirror(!mirror)}>
          Mirror image
        </button>
        {view === '3d' && (
          <span className="knot-turn" role="group" aria-label="Turn the 3D knot">
            <button type="button" className="btn-ghost" onClick={() => setYaw(y => y - TURN)}>
              Turn left
            </button>
            <button type="button" className="btn-ghost" onClick={() => setYaw(y => y + TURN)}>
              Turn right
            </button>
            <button type="button" className="btn-ghost" onClick={() => setYaw(y => y + Math.PI)}>
              See the back
            </button>
            <button type="button" className="btn-ghost" onClick={() => {
                setYaw(0)
                setResetKey(r => r + 1)
              }}>
              Reset view
            </button>
          </span>
        )}
      </div>
      <p className="hint">The working end is orange{id === 'reef' || id === 'sheet-bend' ? ' and the other line blue' : ''}; {view === '3d' ? 'the magenta line shows where it goes next. Drag the rope (sideways on a touch screen), or use the turn buttons, to see it from any side.' : 'the dashed arrow shows where it goes next. Where one part crosses another, the gap shows which is underneath.'}{mirror ? ' The mirror image flips the picture left to right, so where a step says left, read right.' : ''}</p>
    </div>
  )
}

/** The step-through above the 30-second timer, wired together: "Show me" on a timer card opens the knot, "Race the clock" starts its timer. */
export default function KnotPractice() {
  const [id, setId] = useState<KnotId>('figure-eight')
  const [view, setView, can3d, on3dError] = useView3D()
  const [mirror, setMirror] = useState(false)
  const timer = useRef<KnotTimerHandle>(null)
  const top = useRef<HTMLDivElement>(null)
  return (
    <>
      <div ref={top} className="knot-practice-top" tabIndex={-1} role="group" aria-label="Knot step-through">
        <div className="knot-pick" role="group" aria-label="Knot to tie">
          {DRAWN.map(x => (
            <button key={x.id} type="button" aria-pressed={x.id === id} className={x.id === id ? 'on' : ''} onClick={() => setId(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
        <KnotTying key={id} id={id} onRace={k => timer.current?.race(k)} view={view} onView={setView} can3d={can3d} mirror={mirror} onMirror={setMirror} on3dError={on3dError} />
      </div>
      <KnotTimer
        ref={timer}
        drawn={isDrawn}
        onShow={k => {
          setId(k as KnotId)
          top.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
          top.current?.focus({ preventScroll: true })
        }}
      />
    </>
  )
}
