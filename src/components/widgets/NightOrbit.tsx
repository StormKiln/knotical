import { useRef, type PointerEvent } from 'react'
import { lazy3d, type View } from '../../three/lazy3d'
import { NightView } from '../../visuals/NavLights'
import { dragAspect, lightsReadout } from '../../visuals/lights3d'
import { lampWords } from '../../visuals/nightScene'
import { useReducedMotion } from '../../lib/motion'
import type { LightVessel } from '../../visuals/spec'
import '../../lights3d.css'

/* three.js loads only when the 3D view first shows (#432; src/three/lazy3d.tsx) */
const Lights3D = lazy3d(() => import('../../visuals/Lights3DScene'))

/**
 * What the observer sees from `aspect` (#432): the 3D night scene where WebGL works and the student hasn't chosen the
 * flat picture, otherwise the 2D NightView (also the fallback while three.js loads, or if WebGL fails). Drag across
 * the 3D picture to walk round the vessel. The readout below names the lights in view from the same data in both.
 */
export function NightOrbit({ vessel, aspect, onAspect, view, onError }: { vessel: LightVessel; aspect: number; onAspect: (a: number) => void; view: View; onError?: () => void }) {
  const reduce = useReducedMotion()
  const drag = useRef<{ id: number; x: number; start: number } | null>(null)
  const flat = <NightView vessel={vessel} aspect={aspect} silhouette label={`Lights seen at night: ${lampWords(vessel, aspect)}`} />

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    drag.current = { id: e.pointerId, x: e.clientX, start: aspect }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    onAspect(dragAspect(d.start, e.clientX - d.x, e.currentTarget.clientWidth))
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  return (
    <>
      {view === '3d' ? (
        <div className="night-orbit" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <Lights3D vessel={vessel} aspect={aspect} reduce={reduce} label={`3D night view: ${lampWords(vessel, aspect)}. Drag sideways, or use the slider, to move round the vessel.`} fallback={flat} onError={onError} />
        </div>
      ) : (
        flat
      )}
      <p className="night-readout" aria-live="polite">
        {lightsReadout(vessel, aspect)}
      </p>
      {view === '3d' && <p className="hint">Drag the picture sideways to walk round the vessel. The arcs on the water show where each light can be seen from.</p>}
    </>
  )
}
